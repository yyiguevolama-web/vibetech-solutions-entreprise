"use client";
import {useCallback,useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {supabase} from "../../../lib/supabase";

type Person={id:string;email:string;full_name:string|null};
type Team={id:string;name:string;owner_id:string;credits_granted:number;credits_remaining:number;status:string;expires_at:string;created_at:string};
type Member={team_id:string;user_id:string;member_role:string;joined_at:string};
type Usage={user_id:string;usage_date:string;used_seconds:number};
type Ledger={team_id:string;user_id:string;change_amount:number;reason:string;created_at:string};
async function fetchAllRows<T>(makeQuery:(from:number,to:number)=>any):Promise<T[]>{
 const rows:T[]=[];const pageSize=1000;let from=0;
 while(true){
  const {data,error}=await makeQuery(from,from+pageSize-1);
  if(error)throw error;
  const page=(data||[]) as T[];rows.push(...page);
  if(page.length<pageSize)break;
  from+=pageSize;
 }
 return rows;
}
const fmt=(n:number)=>Number(n||0).toLocaleString("fr-FR");
const fmtTime=(seconds:number)=>Math.floor(seconds/60)+" min "+(seconds%60)+" s";
export default function TeamSubscriptionsPage(){
 const router=useRouter();
 const [people,setPeople]=useState<Person[]>([]);
 const [teams,setTeams]=useState<Team[]>([]);
 const [members,setMembers]=useState<Member[]>([]);
 const [usage,setUsage]=useState<Usage[]>([]);
 const [ledger,setLedger]=useState<Ledger[]>([]);
 const [teamName,setTeamName]=useState("Équipe VibeTech");
 const [teamOwner,setTeamOwner]=useState("");
 const [teamCredits,setTeamCredits]=useState("4000");
 const [teamDays,setTeamDays]=useState("30");
 const [selectedTeam,setSelectedTeam]=useState("");
 const [selectedMember,setSelectedMember]=useState("");
 const [search,setSearch]=useState("");
 const [bulkEmails,setBulkEmails]=useState("");
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(true);
 const [message,setMessage]=useState("");
 const [error,setError]=useState("");
 const load=useCallback(async()=>{
  setLoading(true);setError("");
  const {data:sessionData}=await supabase.auth.getSession();
  if(!sessionData.session?.user){router.replace("/");return;}
  const {data:profile}=await supabase.from("profiles").select("role").eq("id",sessionData.session.user.id).single();
  if(profile?.role!=="admin"){setError("Accès réservé à l’administration.");setLoading(false);return;}
  try{
   const [allPeople,allMembers,t,u,l]=await Promise.all([
    fetchAllRows<Person>((from,to)=>supabase.from("profiles").select("id,email,full_name").order("email").range(from,to)),
    fetchAllRows<Member>((from,to)=>supabase.from("academy_ai_team_members").select("team_id,user_id,member_role,joined_at").range(from,to)),
    supabase.from("academy_ai_teams").select("id,name,owner_id,credits_granted,credits_remaining,status,expires_at,created_at").order("created_at",{ascending:false}).limit(300),
    supabase.from("academy_ai_team_daily_usage").select("user_id,usage_date,used_seconds").eq("usage_date",new Date().toISOString().slice(0,10)).limit(2000),
    supabase.from("academy_ai_team_ledger").select("team_id,user_id,change_amount,reason,created_at").order("created_at",{ascending:false}).limit(2000)
   ]);
   const failure=t.error||u.error||l.error;
   if(failure)throw failure;
   setPeople(allPeople);setTeams((t.data||[]) as Team[]);setMembers(allMembers);setUsage((u.data||[]) as Usage[]);setLedger((l.data||[]) as Ledger[]);
   setSelectedTeam(current=>current||(t.data?.[0]?.id||""));
  }catch(failure:any){
   setError("Impossible de charger les données TEAM : "+(failure?.message||"erreur inconnue"));setLoading(false);return;
  }
  setLoading(false);
 },[router]);
 useEffect(()=>{void load();},[load]);
 async function createTeam(){
  if(!teamOwner||!teamName.trim())return;
  const days=Number(teamDays),creditsValue=Number(teamCredits);
  if(!Number.isInteger(days)||days<1||days>365||!Number.isInteger(creditsValue)||creditsValue<1||creditsValue>1000000){setError("Vérifie le nombre de crédits et la durée (1 à 365 jours).");return;}
  setBusy(true);setError("");setMessage("");
  const {error:rpcError}=await supabase.rpc("academy_admin_create_team",{p_owner_id:teamOwner,p_name:teamName.trim(),p_credits:creditsValue,p_days:days});
  if(rpcError)setError(rpcError.message);
  else{setMessage("Portefeuille TEAM créé : "+fmt(creditsValue)+" crédits partagés pour "+days+" jour(s).");setTeamName("Équipe VibeTech");await load();}
  setBusy(false);
 }
 async function addMember(){
  if(!selectedTeam||!selectedMember)return;
  setBusy(true);setError("");setMessage("");
  const {error:rpcError}=await supabase.rpc("academy_admin_add_team_member",{p_team_id:selectedTeam,p_user_id:selectedMember});
  if(rpcError)setError(rpcError.message);
  else{setMessage("Membre ajouté au portefeuille TEAM.");setSelectedMember("");await load();}
  setBusy(false);
 }
 async function addMultipleMembers(){
  if(!selectedTeam||!bulkEmails.trim())return;
  const emails=Array.from(new Set(bulkEmails.split(/[\\s,;]+/).map(value=>value.trim().toLowerCase()).filter(Boolean)));
  const invalid=emails.filter(email=>!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email));
  const matched=emails.map(email=>({email,person:people.find(person=>(person.email||"").toLowerCase()===email)}));
  const unknown=matched.filter(item=>!item.person).map(item=>item.email);
  const already=matched.filter(item=>item.person&&teamMembers.some(member=>member.user_id===item.person!.id)).map(item=>item.email);
  const candidates=matched.filter(item=>item.person&&!teamMembers.some(member=>member.user_id===item.person!.id));
  if(invalid.length){setError("Adresse(s) invalide(s) : "+invalid.join(", "));return;}
  if(!candidates.length){setError(unknown.length?"Aucun compte existant trouvé pour ces adresses. Les apprenants doivent d’abord créer leur compte.":"Tous ces apprenants sont déjà membres de cette équipe.");return;}
  setBusy(true);setError("");setMessage("");
  let added=0;const failed:string[]=[];
  for(const item of candidates){
   const {error:rpcError}=await supabase.rpc("academy_admin_add_team_member",{p_team_id:selectedTeam,p_user_id:item.person!.id});
   if(rpcError)failed.push(item.email+" ("+rpcError.message+")");else added++;
  }
  const details=[added+" apprenant(s) ajouté(s)."];
  if(already.length)details.push(already.length+" déjà membre(s) ignoré(s).");
  if(unknown.length)details.push("Compte(s) introuvable(s) : "+unknown.join(", ")+".");
  if(failed.length)details.push("Échec(s) : "+failed.join("; "));
  setMessage(details.join(" "));
  if(added)setBulkEmails("");
  await load();setBusy(false);
 }
 async function removeMember(userId:string){
  if(!selectedTeam||!window.confirm("Retirer ce membre du portefeuille TEAM ?"))return;
  setBusy(true);setError("");setMessage("");
  const {error:rpcError}=await supabase.rpc("academy_admin_remove_team_member",{p_team_id:selectedTeam,p_user_id:userId});
  if(rpcError)setError(rpcError.message);
  else{setMessage("Membre retiré de l’équipe.");await load();}
  setBusy(false);
 }
 const filtered=people.filter(p=>(p.email||"").toLowerCase().includes(search.toLowerCase())||(p.full_name||"").toLowerCase().includes(search.toLowerCase()));
 const activeTeams=teams.filter(t=>t.status==="active"&&new Date(t.expires_at)>new Date()).length;
 const team=teams.find(t=>t.id===selectedTeam);
 const teamMembers=members.filter(m=>m.team_id===selectedTeam);
 const today=new Date().toISOString().slice(0,10);
 const todayUsage=(userId:string)=>usage.find(u=>u.user_id===userId&&u.usage_date===today)?.used_seconds||0;
 const creditsUsed=(teamId:string,userId:string)=>ledger.filter(x=>x.team_id===teamId&&x.user_id===userId&&x.change_amount<0).reduce((sum,x)=>sum+Math.abs(x.change_amount),0);
 return <main className="page"><style jsx>{`
 .page{min-height:100vh;background:#f3f5f8;color:#172536;padding:28px clamp(16px,4vw,56px);font-family:Arial,sans-serif}.wrap{max-width:1180px;margin:auto}.top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}.btn{border:0;border-radius:11px;padding:12px 16px;background:#18344f;color:white;font-weight:800;cursor:pointer}.btn:disabled{opacity:.45;cursor:not-allowed}.hero{margin:24px 0;background:linear-gradient(120deg,#10263c,#1d4962);color:white;border-radius:22px;padding:28px}.hero h1{font-size:clamp(28px,4vw,42px);margin:0 0 10px}.hero p{color:#d5e2eb;line-height:1.6;margin:0}.metrics{display:flex;gap:12px;flex-wrap:wrap;margin:18px 0}.metric{background:white;border:1px solid #dce3e9;border-radius:15px;padding:16px 20px;min-width:160px}.metric strong{font-size:25px;display:block;color:#174b6b}.metric span{font-size:12px;color:#617181}.panel{background:white;border:1px solid #dce3e9;border-radius:18px;padding:22px;margin:16px 0}.panel h2{margin:0 0 8px;font-size:21px}.muted{color:#627284;font-size:13px;line-height:1.6}.bulkbox{box-sizing:border-box;width:100%;min-height:130px;margin-top:7px;padding:12px;border:1px solid #cbd5df;border-radius:10px;background:#fff;color:#152638;font:inherit;resize:vertical}.grid{display:grid;grid-template-columns:1.2fr 1fr 1fr  .7fr;gap:12px;margin-top:18px}label{display:block;font-size:13px;font-weight:700;color:#42566a}input,select{box-sizing:border-box;width:100%;margin-top:7px;padding:12px;border:1px solid #cbd5df;border-radius:10px;background:#fff;color:#152638;font:inherit}.activate{margin-top:16px;background:#b98527}.notice{padding:13px 15px;border-radius:12px;margin:12px 0;background:#e8f5ef;color:#17603f}.err{background:#fff0ed;color:#a43b2b}.tablewrap{overflow:auto}table{width:100%;border-collapse:collapse;min-width:650px}th,td{text-align:left;padding:13px 10px;border-bottom:1px solid #e7edf1;font-size:13px}th{color:#637487}td{color:#24384a}.status{font-weight:800;color:#18724e}.expired{color:#a23b36}.subgrid{display:grid;grid-template-columns:1fr 1fr;gap:14px}.smallbtn{border:1px solid #d6dee6;background:#fff;color:#35495d;border-radius:8px;padding:7px 10px;font-weight:700;cursor:pointer}.smallbtn.remove{color:#a23b36}.quota{display:inline-block;border-radius:99px;background:#edf4f8;color:#31546e;padding:5px 9px;font-size:11px;font-weight:800}@media(max-width:760px){.grid,.subgrid{grid-template-columns:1fr}.hero{padding:22px}.panel{padding:16px}.metrics{display:grid;grid-template-columns:1fr 1fr}.metric{min-width:0}}
 `}</style>
 <div className="wrap">
  <div className="top"><button className="btn" onClick={()=>router.push("/")}>← Retour à VibeTech</button><button className="btn" onClick={()=>void load()}>Actualiser</button></div>
  <section className="hero"><h1>Abonnement TEAM — portefeuille commun</h1><p>Un seul abonnement pour les apprenants rattachés à l’équipe. Tous consomment le même solde de crédits Claude. Aucun abonnement individuel ne donne accès à l’IA.</p></section>
  {error&&<div className="notice err">{error}</div>}{message&&<div className="notice">{message}</div>}
  {!loading&&<div className="metrics"><div className="metric"><strong>{activeTeams}</strong><span>Équipes actives</span></div><div className="metric"><strong>{teams.length}</strong><span>Portefeuilles créés</span></div><div className="metric"><strong>{members.length}</strong><span>Adhésions TEAM</span></div><div className="metric"><strong>1 h / jour</strong><span>Temps IA par membre</span></div></div>}
  <section className="panel"><h2>Créer un abonnement TEAM</h2><p className="muted">Après vérification manuelle du paiement, définis le portefeuille partagé et sa durée de validité. La durée est personnalisable de 1 à 365 jours.</p>
   <div className="grid"><label>Nom de l’équipe<input value={teamName} onChange={e=>setTeamName(e.target.value)} placeholder="Nom de l’équipe"/></label>
    <label>Responsable<select value={teamOwner} onChange={e=>setTeamOwner(e.target.value)}><option value="">Sélectionner le responsable</option>{people.map(p=><option key={p.id} value={p.id}>{p.full_name||p.email} — {p.email}</option>)}</select></label>
    <label>Crédits partagés<input type="number" min="1" max="1000000" value={teamCredits} onChange={e=>setTeamCredits(e.target.value)}/></label>
    <label>Validité (jours)<input type="number" min="1" max="365" value={teamDays} onChange={e=>setTeamDays(e.target.value)}/></label>
   </div><p className="muted">Chaque membre dispose de 60 minutes d’utilisation active par jour. Le solde de crédits est commun à toute l’équipe.</p>
   <button className="btn activate" disabled={!teamOwner||!teamName.trim()||busy||Number(teamCredits)<1||Number(teamDays)<1} onClick={()=>void createTeam()}>{busy?"Traitement…":"Confirmer le paiement et créer le TEAM"}</button>
  </section>
  <section className="panel"><h2>Gérer les membres et leur consommation</h2><p className="muted">Sélectionne une équipe pour ajouter ou retirer des comptes et suivre leur utilisation quotidienne et leurs crédits consommés.</p>
   <div className="subgrid"><label>Portefeuille TEAM<select value={selectedTeam} onChange={e=>setSelectedTeam(e.target.value)}><option value="">Sélectionner une équipe</option>{teams.map(t=><option key={t.id} value={t.id}>{t.name} — {fmt(t.credits_remaining)} crédits</option>)}</select></label>
    <label>Ajouter un apprenant (un par un)<input type="email" value={search} onChange={e=>{const value=e.target.value.trim().toLowerCase();setSearch(e.target.value);const match=people.find(p=>(p.email||"").toLowerCase()===value&&!teamMembers.some(m=>m.user_id===p.id));setSelectedMember(match?.id||"");}} placeholder="apprenant@exemple.com" autoComplete="off"/></label>
   </div>{search.trim()&&!selectedMember&&<p className="muted">Aucun compte apprenant correspondant à cette adresse e-mail. L’apprenant doit d’abord créer son compte VibeTech Academy et apparaître dans les profils.</p>}<button className="btn activate" disabled={!selectedTeam||!selectedMember||busy} onClick={()=>void addMember()}>Ajouter ce membre</button>
   <div style={{marginTop:22,borderTop:"1px solid #e7edf1",paddingTop:18}}><label>Ajouter plusieurs apprenants en une seule fois</label><p className="muted">Colle plusieurs adresses e-mail, séparées par des retours à la ligne, des virgules ou des points-virgules. Les doublons et les membres déjà présents seront ignorés.</p><textarea className="bulkbox" value={bulkEmails} onChange={e=>setBulkEmails(e.target.value)} placeholder={"apprenant1@exemple.com\\napprenant2@exemple.com\\napprenant3@exemple.com"} /><button className="btn activate" disabled={!selectedTeam||!bulkEmails.trim()||busy} onClick={()=>void addMultipleMembers()}>{busy?"Ajout en cours…":"Ajouter tous les apprenants"}</button></div>
   {team&&<p className="muted">Portefeuille : <b>{team.name}</b> · Solde : <b>{fmt(team.credits_remaining)} / {fmt(team.credits_granted)}</b> · Expiration : <b>{new Date(team.expires_at).toLocaleDateString("fr-FR")}</b> · <span className="quota">1 h / jour / membre</span></p>}
   {!loading&&selectedTeam&&teamMembers.length===0?<p className="muted">Aucun membre dans cette équipe.</p>:selectedTeam&&<div className="tablewrap"><table><thead><tr><th>Membre</th><th>Rôle</th><th>Temps utilisé aujourd’hui</th><th>Crédits consommés</th><th>Action</th></tr></thead><tbody>{teamMembers.map(m=>{const p=people.find(x=>x.id===m.user_id);return <tr key={m.user_id}><td>{p?.full_name||p?.email||m.user_id.slice(0,8)}<br/><span className="muted">{p?.email||""}</span></td><td>{m.member_role==="owner"?"Responsable":"Membre"}</td><td>{fmtTime(todayUsage(m.user_id))} / 60 min</td><td>{fmt(creditsUsed(selectedTeam,m.user_id))}</td><td>{m.member_role!=="owner"&&<button className="smallbtn remove" disabled={busy} onClick={()=>void removeMember(m.user_id)}>Retirer</button>}</td></tr>})}</tbody></table></div>}
  </section>
  <section className="panel"><h2>Portefeuilles TEAM</h2>{loading?<p className="muted">Chargement…</p>:teams.length===0?<p className="muted">Aucun portefeuille TEAM créé.</p>:<div className="tablewrap"><table><thead><tr><th>Équipe</th><th>Responsable</th><th>Solde partagé</th><th>Membres</th><th>Validité</th><th>État</th></tr></thead><tbody>{teams.map(t=>{const p=people.find(x=>x.id===t.owner_id);const isActive=t.status==="active"&&new Date(t.expires_at)>new Date();return <tr key={t.id}><td>{t.name}</td><td>{p?.full_name||p?.email||t.owner_id.slice(0,8)}</td><td>{fmt(t.credits_remaining)} / {fmt(t.credits_granted)}</td><td>{members.filter(m=>m.team_id===t.id).length}</td><td>{new Date(t.expires_at).toLocaleDateString("fr-FR")}</td><td className={isActive?"status":"expired"}>{isActive?"Actif":"Expiré / suspendu"}</td></tr>})}</tbody></table></div>}</section>
 </div></main>;
}
