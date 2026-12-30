"use client";
import {useCallback,useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import Link from "next/link";
import {supabase} from "../../lib/supabase";
type Course={id:string;title:string;published:boolean};
type Overview={course_id:string;course_title:string;session_id:string|null;published:boolean|null;is_open:boolean|null;duration_minutes:number|null;attempt_id:string|null;candidate_id:string|null;candidate_name:string|null;candidate_email:string|null;status:string;started_at:string|null;last_seen_at:string|null;submitted_at:string|null;answers_count:number;alert_count:number};
export default function TrainerDashboard(){
 const router=useRouter();
 const [role,setRole]=useState("");const [courses,setCourses]=useState<Course[]>([]);
 const [rows,setRows]=useState<Overview[]>([]);const [results,setResults]=useState<any[]>([]);const [events,setEvents]=useState<any[]>([]);const [courseId,setCourseId]=useState("");const [trainerEmail,setTrainerEmail]=useState("");
 const [duration,setDuration]=useState("60");const [busy,setBusy]=useState(false);const [loading,setLoading]=useState(true);const [message,setMessage]=useState("");const [error,setError]=useState("");
 const load=useCallback(async(silent=false)=>{
  if(!silent)setLoading(true);setError("");
  const {data:{session}}=await supabase.auth.getSession();if(!session){router.replace("/");return;}
  const {data:profile}=await supabase.from("profiles").select("role").eq("id",session.user.id).single();
  if(!profile||!["admin","formateur"].includes(profile.role)){setError("Accès réservé aux administrateurs et formateurs.");if(!silent)setLoading(false);return;}
  setRole(profile.role);
  const [c,o,p,res,ev]=await Promise.all([
   supabase.from("academy_courses").select("id,title,published").order("title"),
   supabase.rpc("academy_trainer_exam_overview"),
   supabase.rpc("academy_trainer_exam_results"),
   supabase.rpc("academy_trainer_exam_event_history")
  ]);
  if(c.error||o.error||res.error||ev.error){setError((c.error||o.error||res.error||ev.error)?.message||"Erreur de chargement");if(!silent)setLoading(false);return;}
  setCourses((c.data||[]) as Course[]);setRows((o.data||[]) as Overview[]);setResults(res.data||[]);setEvents(ev.data||[]);
  setCourseId(v=>v||(c.data?.[0]?.id||""));if(!silent)setLoading(false);
 },[router]);
 useEffect(()=>{void load();const refresh=window.setInterval(()=>void load(true),15000);return()=>window.clearInterval(refresh);},[load]);
 async function configure(published:boolean,isOpen:boolean){
  if(!courseId)return;setBusy(true);setError("");setMessage("");
  const {error:e}=await supabase.rpc("academy_set_exam_session",{p_course_id:courseId,p_published:published,p_is_open:isOpen,p_duration_minutes:Number(duration),p_opens_at:null,p_closes_at:null});
  if(e)setError(e.message);else{setMessage(published?(isOpen?"Examen publié et session ouverte.":"Examen publié, session fermée."):"Examen dépublié.");await load();}
  setBusy(false);
 }
 async function assign(){
  const email=trainerEmail.trim().toLowerCase();
  if(!email||!courseId)return;
  if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)){setError("Saisis une adresse e-mail valide.");return;}
  setBusy(true);setError("");setMessage("");
  const {data:person,error:lookupError}=await supabase.from("profiles").select("id,role").ilike("email",email).maybeSingle();
  if(lookupError){setError("Impossible de rechercher ce compte : "+lookupError.message);setBusy(false);return;}
  if(!person){setError("Aucun compte ne correspond à cette adresse. Le formateur doit d’abord créer son compte VibeTech Academy avec cette adresse e-mail.");setBusy(false);return;}
  if(person.role==="admin"){setError("Ce compte est déjà administrateur et ne peut pas être affecté comme formateur.");setBusy(false);return;}
  const {error:e}=await supabase.rpc("academy_admin_assign_trainer",{p_trainer_id:person.id,p_course_id:courseId,p_assign:true});
  if(e)setError(e.message);else{setMessage("Formateur affecté à cette formation. Son rôle Formateur lui donne accès uniquement aux formations qui lui sont attribuées.");setTrainerEmail("");await load();}
  setBusy(false);
 }
 const uniqueCourses=courses.filter(c=>rows.some(r=>r.course_id===c.id)||role==="admin");
 const fmt=(v:string|null)=>v?new Date(v).toLocaleString("fr-FR"):"—";
 return <main className="shell"><style jsx>{`
 .shell{min-height:100vh;background:#f3f6fb;color:#14243a;padding:26px clamp(14px,4vw,52px);font-family:Arial,sans-serif}.wrap{max-width:1250px;margin:auto}.top{display:flex;justify-content:space-between;align-items:center;gap:12px}.link,.btn{border:0;border-radius:10px;padding:11px 15px;text-decoration:none;font-weight:800;cursor:pointer}.link{background:#e7edf7;color:#23405e}.btn{background:#2858d8;color:#fff}.btn:disabled{opacity:.5}.hero{margin:22px 0;background:linear-gradient(120deg,#101f3b,#1c4770);color:#fff;padding:30px;border-radius:22px}.hero small{letter-spacing:2px;color:#a9c9ff;font-weight:800}.hero h1{font-size:clamp(28px,4vw,42px);margin:10px 0}.hero p{color:#d7e3f4;line-height:1.6;margin:0}.panel{background:white;border:1px solid #dfe7f1;border-radius:18px;padding:22px;margin:16px 0}.panel h2{margin:0 0 8px;font-size:21px}.muted{color:#64748b;font-size:13px;line-height:1.6}.grid{display:grid;grid-template-columns:2fr 1fr 1fr;gap:12px;align-items:end}label{display:block;font-size:12px;font-weight:800;color:#53647a}select,input{width:100%;box-sizing:border-box;margin-top:7px;padding:12px;border:1px solid #ccd7e5;border-radius:10px;background:white;color:#172b44;font:inherit}.actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}.secondary{background:#eaf0f8;color:#304965}.danger{background:#fff0eb;color:#a4432d}.notice{padding:12px 15px;border-radius:10px;background:#e8f6ef;color:#176143;margin:12px 0}.err{background:#fff0ee;color:#a63b2e}.tablewrap{overflow:auto}table{width:100%;border-collapse:collapse;min-width:760px}th,td{text-align:left;padding:12px 10px;border-bottom:1px solid #e9eef5;font-size:12px}th{color:#718096}td{color:#26384e}.status{font-weight:800}.waiting{color:#9b741d}.active{color:#2563c7}.completed{color:#168052}.expired{color:#a43d31}.tag{display:inline-block;border-radius:20px;padding:5px 8px;background:#edf2f8;color:#465b75;font-size:11px;font-weight:800}.metrics{display:flex;gap:10px;flex-wrap:wrap}.metric{background:#f4f7fb;border-radius:12px;padding:12px 15px;font-size:12px;color:#66768a}.metric b{display:block;color:#1b3555;font-size:22px;margin-bottom:3px}@media(max-width:760px){.grid{grid-template-columns:1fr}.panel{padding:16px}.hero{padding:22px}}`}</style>
 <div className="wrap"><div className="top"><Link className="link" href="/">← Retour à l’académie</Link><button className="link" onClick={()=>void load()}>Actualiser</button></div>
 <header className="hero"><small>VIBETECH ACADEMY · ESPACE PÉDAGOGIQUE</small><h1>Gestion des examens</h1><p>Publie les examens, ouvre les sessions et suis les candidats en direct. Les alertes de changement d’onglet sont des signaux à examiner, pas une preuve automatique de fraude.</p></header>
 {error&&<div className="notice err">{error}</div>}{message&&<div className="notice">{message}</div>}
 {!loading&&role&&<><section className="panel"><h2>Contrôle de publication et des sessions</h2><p className="muted">Un examen non publié reste invisible aux apprenants. Pour commencer une épreuve, il doit être publié et sa session ouverte.</p>
 <div className="grid"><label>Formation<select value={courseId} onChange={e=>setCourseId(e.target.value)}>{courses.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label><label>Durée (minutes)<input type="number" min="5" max="240" value={duration} onChange={e=>setDuration(e.target.value)}/></label><div className="tag">{role==="admin"?"Administrateur":"Formateur"}</div></div>
 <div className="actions"><button className="btn" disabled={busy||!courseId||Number(duration)<5||Number(duration)>240} onClick={()=>void configure(true,false)}>Publier · session fermée</button><button className="btn" disabled={busy||!courseId||Number(duration)<5||Number(duration)>240} onClick={()=>void configure(true,true)}>Publier et ouvrir</button><button className="btn secondary" disabled={busy||!courseId} onClick={()=>void configure(true,false)}>Fermer la session</button><button className="btn danger" disabled={busy||!courseId} onClick={()=>void configure(false,false)}>Dépublier</button></div></section>
 {role==="admin"&&<section className="panel"><h2>Affecter un formateur</h2><p className="muted">Saisis directement l’adresse e-mail du formateur et choisis une formation. Le compte doit déjà être créé sur VibeTech Academy. L’affectation lui donnera accès à cette formation, sans droits d’administration globaux.</p><div className="grid"><label>E-mail du formateur<input type="email" placeholder="formateur@exemple.com" value={trainerEmail} onChange={e=>setTrainerEmail(e.target.value)} /></label><label>Formation<select value={courseId} onChange={e=>setCourseId(e.target.value)}>{courses.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label><button className="btn" disabled={busy||!trainerEmail.trim()||!courseId} onClick={()=>void assign()}>Affecter le formateur</button></div></section>}
 <section className="panel"><h2>Surveillance des candidats</h2><p className="muted">Actualisation automatique toutes les 15 secondes : connexions, progression, dernières activités et alertes.</p><div className="metrics"><div className="metric"><b>{rows.filter(r=>r.status==="in_progress").length}</b>En cours</div><div className="metric"><b>{rows.filter(r=>r.status==="completed").length}</b>Terminés</div><div className="metric"><b>{rows.reduce((n,r)=>n+Number(r.alert_count||0),0)}</b>Alertes enregistrées</div></div>
 <div className="tablewrap"><table><thead><tr><th>Formation / candidat</th><th>Statut</th><th>Début</th><th>Dernière activité</th><th>Progression</th><th>Alertes</th></tr></thead><tbody>{rows.map((r,i)=><tr key={r.attempt_id||r.course_id+"-"+i}><td><b>{r.course_title}</b><br/>{r.candidate_name||"Aucun candidat"}{r.candidate_email?<><br/><span className="muted">{r.candidate_email}</span></>:null}</td><td><span className={"status "+(r.status==="in_progress"?"active":r.status==="completed"?"completed":r.status==="expired"?"expired":"waiting")}>{r.status==="in_progress"?"En cours":r.status==="completed"?"Terminé":r.status==="expired"?"Temps écoulé":"En attente"}</span></td><td>{fmt(r.started_at)}</td><td>{fmt(r.last_seen_at)}</td><td>{r.answers_count||0}/20</td><td>{r.alert_count||0}</td></tr>)}</tbody></table></div>
 {rows.length===0&&<p className="muted">Aucune tentative enregistrée pour le moment.</p>}</section>
 <section className="panel"><h2>Résultats des examens</h2><p className="muted">Historique des notes obtenues par les candidats des formations que tu gères.</p><div className="tablewrap"><table><thead><tr><th>Formation</th><th>Apprenant</th><th>Note</th><th>Décision</th><th>Soumis le</th></tr></thead><tbody>{results.map((r,i)=><tr key={i}><td>{r.course_title}</td><td>{r.candidate_name}<br/><span className="muted">{r.candidate_email}</span></td><td><b>{r.score}%</b></td><td>{r.passed?"Réussi":"À reprendre"}</td><td>{fmt(r.submitted_at)}</td></tr>)}</tbody></table></div>{results.length===0&&<p className="muted">Aucun résultat pour le moment.</p>}</section>
 <section className="panel"><h2>Historique des alertes</h2><p className="muted">Les changements d’onglet, pertes de focus et sorties de page sont enregistrés pour examen humain. Ils ne constituent pas une preuve automatique de fraude.</p><div className="tablewrap"><table><thead><tr><th>Formation</th><th>Apprenant</th><th>Événement</th><th>Date</th></tr></thead><tbody>{events.map((e,i)=><tr key={i}><td>{e.course_title}</td><td>{e.candidate_name}</td><td>{e.event_type==="tab_hidden"?"Changement d’onglet":e.event_type==="window_blur"?"Fenêtre inactive":"Sortie de page"}</td><td>{fmt(e.occurred_at)}</td></tr>)}</tbody></table></div>{events.length===0&&<p className="muted">Aucune alerte enregistrée.</p>}</section></>}
 {loading&&<p>Chargement de l’espace formateur…</p>}
 </div></main>
}
