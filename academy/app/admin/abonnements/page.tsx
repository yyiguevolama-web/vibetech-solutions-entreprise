"use client";
import {useCallback,useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {supabase} from "../../../lib/supabase";

type Person={id:string;email:string;full_name:string|null};
type Subscription={id:string;user_id:string;credits_granted:number;credits_remaining:number;status:string;expires_at:string;created_at:string};
type Team={id:string;name:string;owner_id:string;credits_granted:number;credits_remaining:number;status:string;expires_at:string;created_at:string};
export default function PremiumSubscriptionsPage(){
 const router=useRouter();
 const [people,setPeople]=useState<Person[]>([]);
 const [subs,setSubs]=useState<Subscription[]>([]);
 const [teams,setTeams]=useState<Team[]>([]);
 const [teamName,setTeamName]=useState("Équipe VibeTech");
 const [teamOwner,setTeamOwner]=useState("");
 const [teamCredits,setTeamCredits]=useState("4000");
 const [search,setSearch]=useState("");
 const [selected,setSelected]=useState("");
 const [credits,setCredits]=useState("800");
 const [days,setDays]=useState("30");
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(true);
 const [message,setMessage]=useState("");
 const [error,setError]=useState("");
 const load=useCallback(async()=>{
  setLoading(true);setError("");
  const {data:sessionData}=await supabase.auth.getSession();
  if(!sessionData.session?.user){router.replace("/");return}
  const {data:profile}=await supabase.from("profiles").select("role").eq("id",sessionData.session.user.id).single();
  if(profile?.role!=="admin"){setError("Accès réservé à l’administration.");setLoading(false);return}
  const [p,s,t]=await Promise.all([
   supabase.from("profiles").select("id,email,full_name").order("email").limit(500),
   supabase.from("academy_ai_subscriptions").select("id,user_id,credits_granted,credits_remaining,status,expires_at,created_at").order("created_at",{ascending:false}).limit(200),
   supabase.from("academy_ai_teams").select("id,name,owner_id,credits_granted,credits_remaining,status,expires_at,created_at").order("created_at",{ascending:false}).limit(200)
  ]);
  if(p.error||s.error||t.error){setError("Impossible de charger les abonnements. Vérifie que le script SQL Premium a bien été exécuté dans Supabase. "+(p.error?.message||s.error?.message||t.error?.message||""));setLoading(false);return}
  setPeople((p.data||[]) as Person[]);setSubs((s.data||[]) as Subscription[]);setTeams((t.data||[]) as Team[]);setLoading(false);
 },[router]);
 useEffect(()=>{load()},[load]);
 async function activate(){
  if(!selected)return;
  setBusy(true);setError("");setMessage("");
  const {data,error:rpcError}=await supabase.rpc("academy_admin_activate_premium",{p_user_id:selected,p_credits:Number(credits),p_days:Number(days)});
  if(rpcError)setError(rpcError.message);
  else {setMessage("Abonnement Premium activé : "+Number(credits).toLocaleString("fr-FR")+" crédits pour 30 jours.");await load();}
  setBusy(false);
 }
 async function createTeam(){
  if(!teamOwner||!teamName.trim())return;
  setBusy(true);setError("");setMessage("");
  const {data,error:rpcError}=await supabase.rpc("academy_admin_create_team",{p_owner_id:teamOwner,p_name:teamName.trim(),p_credits:Number(teamCredits),p_days:30});
  if(rpcError)setError(rpcError.message);
  else {setMessage("Portefeuille TEAM créé avec "+Number(teamCredits).toLocaleString("fr-FR")+" crédits partagés pour 30 jours.");setTeamName("Équipe VibeTech");await load();}
  setBusy(false);
 }
 const filtered=people.filter(p=>(p.email||"").toLowerCase().includes(search.toLowerCase())||(p.full_name||"").toLowerCase().includes(search.toLowerCase()));
 const active=subs.filter(s=>s.status==="active"&&new Date(s.expires_at)>new Date()).length;
 return <main className="page"><style jsx>{`
 .page{min-height:100vh;background:#f3f5f8;color:#172536;padding:28px clamp(16px,4vw,56px);font-family:Arial,sans-serif}.wrap{max-width:1120px;margin:auto}.top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}.btn{border:0;border-radius:11px;padding:12px 16px;background:#18344f;color:white;font-weight:800;cursor:pointer}.hero{margin:30px 0;background:linear-gradient(120deg,#10263c,#1d4962);color:white;border-radius:22px;padding:28px}.hero h1{font-size:clamp(28px,4vw,42px);margin:0 0 10px}.hero p{color:#d5e2eb;line-height:1.6;margin:0}.metrics{display:flex;gap:12px;flex-wrap:wrap;margin:18px 0}.metric{background:white;border:1px solid #dce3e9;border-radius:15px;padding:16px 20px;min-width:150px}.metric strong{font-size:25px;display:block;color:#174b6b}.metric span{font-size:12px;color:#617181}.panel{background:white;border:1px solid #dce3e9;border-radius:18px;padding:22px;margin:16px 0}.panel h2{margin:0 0 8px;font-size:21px}.muted{color:#627284;font-size:13px;line-height:1.6}.grid{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:12px;margin-top:18px}label{display:block;font-size:13px;font-weight:700;color:#42566a}input,select{box-sizing:border-box;width:100%;margin-top:7px;padding:12px;border:1px solid #cbd5df;border-radius:10px;background:#fff;color:#152638;font:inherit}.activate{margin-top:16px;background:#b98527;color:#fff}.notice{padding:13px 15px;border-radius:12px;margin:12px 0;background:#e8f5ef;color:#17603f}.err{background:#fff0ed;color:#a43b2b}.tablewrap{overflow:auto}table{width:100%;border-collapse:collapse;min-width:620px}th,td{text-align:left;padding:13px 10px;border-bottom:1px solid #e7edf1;font-size:13px}th{color:#637487}td{color:#24384a}.status{font-weight:800;color:#18724e}.expired{color:#a23b36}@media(max-width:680px){.grid{grid-template-columns:1fr}.hero{padding:22px}.panel{padding:16px}.metrics{display:grid;grid-template-columns:1fr 1fr}.metric{min-width:0}}`}</style>
 <div className="wrap">
  <div className="top"><button className="btn" onClick={()=>router.push("/")}>← Retour à VibeTech</button><button className="btn" onClick={load}>Actualiser</button></div>
  <section className="hero"><h1>Gestion des abonnements IA</h1><p>Valide manuellement les paiements reçus, puis active l’accès Premium et attribue les crédits. Aucun paiement n’est encaissé automatiquement par la plateforme.</p></section>
  {error&&<div className="notice err">{error}</div>}{message&&<div className="notice">{message}</div>}
  {!loading&&<div className="metrics"><div className="metric"><strong>{active}</strong><span>Abonnements actifs</span></div><div className="metric"><strong>{subs.length}</strong><span>Activations Premium</span></div><div className="metric"><strong>{teams.length}</strong><span>Portefeuilles TEAM</span></div><div className="metric"><strong>10 000 FCFA</strong><span>Prix Premium / 30 jours</span></div></div>}
  <section className="panel"><h2>Activer un abonnement après vérification du paiement</h2><p className="muted">Recherche le compte de l’apprenant. Vérifie son versement avant de confirmer l’activation.</p>
   <div className="grid"><label>Rechercher un apprenant<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Nom ou adresse e-mail"/></label>
    <label>Compte à activer<select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Sélectionner un apprenant</option>{filtered.map(p=><option key={p.id} value={p.id}>{p.full_name||p.email} — {p.email}</option>)}</select></label>
    <label>Crédits IA<input type="number" min="1" max="100000" value={credits} onChange={e=>setCredits(e.target.value)}/></label>
   </div>
   <div className="muted" style={{marginTop:12}}>Durée standard : 30 jours. Tarif de référence : 10 000 FCFA. Les crédits par défaut sont 800.</div>
   <button className="btn activate" disabled={!selected||busy||Number(credits)<1} onClick={activate}>{busy?"Activation…":"Confirmer le paiement et activer Premium"}</button>
  </section>
  <section className="panel"><h2>Créer un portefeuille TEAM partagé</h2><p className="muted">Après vérification du paiement de l’équipe, crée un portefeuille commun. Tous les membres rattachés consommeront le même solde.</p>
   <div className="grid"><label>Nom de l’équipe<input value={teamName} onChange={e=>setTeamName(e.target.value)} placeholder="Nom de l’équipe"/></label>
    <label>Responsable<select value={teamOwner} onChange={e=>setTeamOwner(e.target.value)}><option value="">Sélectionner le responsable</option>{people.map(p=><option key={p.id} value={p.id}>{p.full_name||p.email} — {p.email}</option>)}</select></label>
    <label>Crédits partagés<input type="number" min="1" max="1000000" value={teamCredits} onChange={e=>setTeamCredits(e.target.value)}/></label>
   </div><div className="muted" style={{marginTop:12}}>Durée : 30 jours. Ajout des membres depuis leur compte par l’administration ou le responsable de l’équipe.</div>
   <button className="btn activate" disabled={!teamOwner||!teamName.trim()||busy||Number(teamCredits)<1} onClick={createTeam}>{busy?"Création…":"Confirmer le paiement et créer le TEAM"}</button>
  </section>
  <section className="panel"><h2>Portefeuilles TEAM</h2>{loading?<p className="muted">Chargement…</p>:teams.length===0?<p className="muted">Aucun portefeuille TEAM créé.</p>:<div className="tablewrap"><table><thead><tr><th>Équipe</th><th>Responsable</th><th>Solde commun</th><th>Crédits initiaux</th><th>Échéance</th></tr></thead><tbody>{teams.map(t=>{const p=people.find(x=>x.id===t.owner_id);return <tr key={t.id}><td>{t.name}</td><td>{p?.full_name||p?.email||t.owner_id.slice(0,8)}</td><td>{t.credits_remaining.toLocaleString("fr-FR")}</td><td>{t.credits_granted.toLocaleString("fr-FR")}</td><td>{new Date(t.expires_at).toLocaleDateString("fr-FR")}</td></tr>})}</tbody></table></div>}</section>
  <section className="panel"><h2>Historique des activations</h2>{loading?<p className="muted">Chargement…</p>:subs.length===0?<p className="muted">Aucune activation enregistrée.</p>:<div className="tablewrap"><table><thead><tr><th>Apprenant</th><th>Crédits restants</th><th>Crédits initiaux</th><th>Échéance</th><th>État</th></tr></thead><tbody>{subs.map(s=>{const p=people.find(x=>x.id===s.user_id);const isActive=s.status==="active"&&new Date(s.expires_at)>new Date();return <tr key={s.id}><td>{p?.full_name||p?.email||s.user_id.slice(0,8)}</td><td>{s.credits_remaining}</td><td>{s.credits_granted}</td><td>{new Date(s.expires_at).toLocaleDateString("fr-FR")}</td><td className={isActive?"status":"expired"}>{isActive?"Actif":"Expiré / suspendu"}</td></tr>})}</tbody></table></div>}</section>
 </div></main>
}
