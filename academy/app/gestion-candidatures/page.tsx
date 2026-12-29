"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

type Proposal = { id:string; user_id:string; course_id:string; proposed_title:string; course_category:string|null; exam_score:number; rationale:string; status:"pending"|"approved"|"rejected"; created_at:string; review_note:string|null };
type Person = { id:string; full_name:string|null; email:string };
type Course = { id:string; title:string };

export default function GestionCandidaturesPage() {
  const router = useRouter();
  const [items,setItems] = useState<Proposal[]>([]);
  const [people,setPeople] = useState<Record<string,Person>>({});
  const [courses,setCourses] = useState<Record<string,string>>({});
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState("");
  const [error,setError] = useState("");
  const [notes,setNotes] = useState<Record<string,string>>({});

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const {data:auth} = await supabase.auth.getSession();
    if(!auth.session?.user){router.replace("/");return}
    const {data:profile,error:profileError} = await supabase.from("profiles").select("role").eq("id",auth.session.user.id).single();
    if(profileError || profile?.role!=="admin"){setError("Cette page est réservée à l’administration de VibeTech Solutions Entreprise.");setLoading(false);return}
    const {data,error:queryError} = await supabase.from("academy_job_proposals").select("*").order("created_at",{ascending:false});
    if(queryError){setError(`Erreur Supabase lors du chargement : ${queryError.message} (code : ${queryError.code || "inconnu"}). Vérifie que la table academy_job_proposals existe et que les droits SELECT sont accordés à authenticated.`);setLoading(false);return}
    const rows=(data||[]) as Proposal[]; setItems(rows);
    const userIds=Array.from(new Set(rows.map(x=>x.user_id))); const courseIds=Array.from(new Set(rows.map(x=>x.course_id)));
    const [p,c]=await Promise.all([
      userIds.length?supabase.from("profiles").select("id,full_name,email").in("id",userIds):Promise.resolve({data:[],error:null}),
      courseIds.length?supabase.from("academy_courses").select("id,title").in("id",courseIds):Promise.resolve({data:[],error:null})
    ]);
    setPeople(Object.fromEntries(((p.data||[]) as Person[]).map(x=>[x.id,x])));
    setCourses(Object.fromEntries(((c.data||[]) as Course[]).map(x=>[x.id,x.title])));
    setLoading(false);
  },[router]);

  useEffect(()=>{load()},[load]);

  async function decide(item:Proposal,decision:"approved"|"rejected"){
    setBusy(item.id);setError("");
    const {error:rpcError}=await supabase.rpc("academy_review_job_proposal",{p_proposal_id:item.id,p_decision:decision,p_note:notes[item.id]||null});
    if(rpcError)setError(rpcError.message);else await load();
    setBusy("");
  }

  const pending=items.filter(x=>x.status==="pending");
  return <main className="manage"><style jsx>{`
    .manage{min-height:100vh;padding:30px clamp(16px,4vw,58px);background:radial-gradient(ellipse at 5% 0%,#21415b,#0b1729 58%,#07111d);color:#eff6ff;font-family:Arial,sans-serif}
    .wrap{max-width:1150px;margin:auto}.top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
    button{cursor:pointer;border:1px solid #3c5a75;background:#142b42;color:#edf7ff;border-radius:12px;padding:11px 15px;font-weight:800}.title{font-size:clamp(30px,5vw,46px);margin:34px 0 8px}.intro{color:#a9bdd0;line-height:1.6;margin-bottom:28px}
    .summary{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:20px}.metric{border:1px solid #35516b;background:#142a40;border-radius:14px;padding:14px 18px}.metric strong{font-size:24px;color:#ffd66b;display:block}.metric span{font-size:12px;color:#a9bdd0}
    .card{border:1px solid #304b65;background:#102238;border-radius:18px;padding:20px;margin:14px 0}.cardhead{display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap}.person{font-weight:900;font-size:18px}.muted{color:#a9bdd0;font-size:13px;line-height:1.6}.role{font-size:22px;font-weight:900;color:#ffd66b;margin:15px 0 5px}.score{background:#183b4c;color:#7be0d6;border-radius:99px;padding:7px 11px;font-weight:900;font-size:12px;height:max-content}.actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:16px}.approve{background:#145b50;border-color:#2c9a84}.reject{background:#512d39;border-color:#9a5064}.textarea{width:100%;box-sizing:border-box;margin-top:14px;border:1px solid #38546e;border-radius:12px;background:#0b1a2b;color:#eff6ff;padding:12px;min-height:72px;font:inherit}.state{padding:28px;text-align:center;border:1px solid #304b65;border-radius:18px;color:#a9bdd0;line-height:1.6}.error{color:#ffd0a0}
  `}</style>
  <div className="wrap">
    <div className="top"><button onClick={()=>router.push("/")}>← Retour à l’académie</button><button onClick={load}>Actualiser</button></div>
    <h1 className="title">Validation des postes provisoires</h1>
    <p className="intro">Examine les propositions générées après une formation et un examen final réussis. Aucune fonction n’est attribuée automatiquement : seule ton approbation officielle valide le poste et l’inscrit au profil du membre.</p>
    {error&&<div className="state error">{error}</div>}
    {!loading&&!error&&<div className="summary"><div className="metric"><strong>{pending.length}</strong><span>À examiner</span></div><div className="metric"><strong>{items.filter(x=>x.status==="approved").length}</strong><span>Validées</span></div><div className="metric"><strong>{items.filter(x=>x.status==="rejected").length}</strong><span>Refusées</span></div></div>}
    {loading?<div className="state">Chargement des dossiers…</div>:!error&&items.length===0?<div className="state">Aucune proposition pour le moment. Les dossiers apparaîtront ici lorsqu’un apprenant aura terminé une formation et réussi son examen final.</div>:!error&&items.map(item=><article className="card" key={item.id}>
      <div className="cardhead"><div><div className="person">{people[item.user_id]?.full_name||"Apprenant"}</div><div className="muted">{people[item.user_id]?.email||"Adresse non disponible"} · {new Date(item.created_at).toLocaleDateString("fr-FR")}</div></div><span className="score">EXAMEN : {item.exam_score}%</span></div>
      <div className="muted" style={{marginTop:14}}>Formation : {courses[item.course_id]||item.course_category||"Formation VibeTech"}</div>
      <div className="role">{item.proposed_title}</div><div className="muted">{item.rationale}</div>
      {item.status==="pending"?<>
        <textarea className="textarea" placeholder="Note interne (facultative) : entretien, vérification ou motif de décision…" value={notes[item.id]||""} onChange={e=>setNotes(v=>({...v,[item.id]:e.target.value}))}/>
        <div className="actions"><button className="approve" disabled={busy===item.id} onClick={()=>decide(item,"approved")}>{busy===item.id?"Traitement…":"✓ Valider le poste"}</button><button className="reject" disabled={busy===item.id} onClick={()=>decide(item,"rejected")}>Refuser la proposition</button></div>
      </>:<div className="muted" style={{marginTop:14}}>Décision : <strong>{item.status==="approved"?"Poste validé":"Proposition refusée"}</strong>{item.review_note?" · "+item.review_note:""}</div>}
    </article>)}
  </div></main>;
}
