"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {createClient} from "@supabase/supabase-js";
const url=process.env.NEXT_PUBLIC_SUPABASE_URL||"",key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||"";
const db=url&&key?createClient(url,key):null;
type Member={id:string;email:string|null;full_name:string|null;job_title:string|null};
type Task={id:string;title:string;status:string;assigned_to:string|null;due_date:string|null};
export default function PerformancePage(){
 const [members,setMembers]=useState<Member[]>([]),[tasks,setTasks]=useState<Task[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState("");
 useEffect(()=>{void load()},[]);
 async function load(){
  if(!db){setError("Connexion à la base de données indisponible.");setLoading(false);return}
  const {data:{user}}=await db.auth.getUser();if(!user){window.location.href="/equipe";return}
  const {data:p}=await db.from("profiles").select("role,invited").eq("id",user.id).maybeSingle();
  if(!p||!(p.role==="admin"||(p.role==="member"&&p.invited))){window.location.href="/equipe";return}
  const [m,t]=await Promise.all([db.from("profiles").select("id,email,full_name,job_title").eq("invited",true),db.from("project_tasks").select("id,title,status,assigned_to,due_date")]);
  if(m.error||t.error)setError("Les données de performance ne sont pas toutes accessibles.");
  setMembers(m.data||[]);setTasks(t.data||[]);setLoading(false);
 }
 if(loading)return <main><section className="section"><div className="team-card">Calcul des performances…</div></section></main>;
 return <main><section className="pagehero"><span className="eyebrow">Management · VibeTech</span><h1>Performances de l’équipe.</h1><p>Suivez la répartition des missions et l’avancement collectif à partir des tâches réellement enregistrées.</p></section><section className="section"><div className="project-shell">
 <div className="project-toolbar"><div><span className="eyebrow">Suivi des collaborateurs</span><h2>Activité de l’équipe</h2></div><div className="project-actions"><Link className="secondary" href="/equipe">Espace équipe</Link><Link className="secondary" href="/equipe/analytique">Vue analytique →</Link></div></div>
 {error&&<p className="team-message" role="status">{error}</p>}
 <div className="project-stats"><div className="project-stat"><strong>{members.length}</strong><span>Collaborateurs invités</span></div><div className="project-stat"><strong>{tasks.length}</strong><span>Tâches attribuées</span></div><div className="project-stat"><strong>{tasks.filter(t=>t.status==="done").length}</strong><span>Tâches terminées</span></div><div className="project-stat"><strong>{tasks.filter(t=>t.due_date&&t.due_date<new Date().toISOString().slice(0,10)&&t.status!=="done").length}</strong><span>En retard</span></div></div>
 {members.length===0?<div className="project-empty">Aucun collaborateur invité n’est encore enregistré.</div>:<div className="project-grid">{members.map(m=>{const mine=tasks.filter(t=>t.assigned_to===m.id),done=mine.filter(t=>t.status==="done").length,pct=mine.length?Math.round(done/mine.length*100):0;return <article className="project-card" key={m.id}><span className="eyebrow">{m.job_title||"Collaborateur"}</span><h3>{m.full_name||m.email||"Membre de l’équipe"}</h3><div style={{display:"flex",gap:18,flexWrap:"wrap",margin:"14px 0"}}><strong>{mine.length} mission(s)</strong><span>{done} terminée(s)</span></div><div style={{height:10,background:"#edf0f7",borderRadius:99,overflow:"hidden"}}><div style={{height:"100%",width:pct+"%",background:"linear-gradient(90deg,#4169e8,#8158e8)",borderRadius:99}}/></div><p style={{marginTop:9}}>{pct}% de tâches terminées</p><small style={{color:"#7b8499"}}>{mine.filter(t=>t.status==="in_progress").length} en cours · {mine.filter(t=>t.status==="todo").length} à faire</small></article>})}</div>}
 <p style={{color:"#7b8499",fontSize:12,marginTop:24}}>Ces indicateurs mesurent l’avancement des tâches, pas la qualité individuelle ni le temps de travail. Ils doivent servir au dialogue, pas à une évaluation automatique.</p>
 </div></section></main>
}