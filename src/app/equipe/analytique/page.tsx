"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {createClient} from "@supabase/supabase-js";
const url=process.env.NEXT_PUBLIC_SUPABASE_URL||"",key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||"";
const db=url&&key?createClient(url,key):null;
type Project={id:string;name:string;status:string;due_date:string|null};
type Task={id:string;title:string;status:string;due_date:string|null;project_id:string;assigned_to:string|null};
export default function AnalyticsPage(){
 const [projects,setProjects]=useState<Project[]>([]),[tasks,setTasks]=useState<Task[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState("");
 useEffect(()=>{void load()},[]);
 async function load(){
  if(!db){setError("Connexion à la base de données indisponible.");setLoading(false);return}
  const {data:{user}}=await db.auth.getUser();if(!user){window.location.href="/equipe";return}
  const {data:p}=await db.from("profiles").select("role,invited").eq("id",user.id).maybeSingle();
  if(!p||!(p.role==="admin"||(p.role==="member"&&p.invited))){window.location.href="/equipe";return}
  const [pr,ta]=await Promise.all([db.from("projects").select("id,name,status,due_date"),db.from("project_tasks").select("id,title,status,due_date,project_id,assigned_to")]);
  if(pr.error||ta.error)setError("Certaines statistiques sont indisponibles. Vérifiez les permissions Supabase.");
  setProjects(pr.data||[]);setTasks(ta.data||[]);setLoading(false);
 }
 const done=tasks.filter(t=>t.status==="done").length,active=tasks.filter(t=>t.status==="in_progress").length,todo=tasks.filter(t=>t.status==="todo").length;
 const overdue=tasks.filter(t=>t.due_date&&t.due_date<new Date().toISOString().slice(0,10)&&t.status!=="done").length;
 const percent=tasks.length?Math.round(done/tasks.length*100):0;
 const bars=[{label:"Terminées",value:done,color:"#16a374"},{label:"En cours",value:active,color:"#5474e8"},{label:"À faire",value:todo,color:"#a2abc0"}];
 if(loading)return <main><section className="section"><div className="team-card">Chargement des indicateurs…</div></section></main>;
 return <main><section className="pagehero"><span className="eyebrow">Pilotage · VibeTech</span><h1>Vue d’ensemble de l’entreprise.</h1><p>Un aperçu actualisé de l’activité des projets et des tâches de l’équipe.</p></section><section className="section"><div className="project-shell">
 <div className="project-toolbar"><div><span className="eyebrow">Analytique</span><h2>Indicateurs clés</h2></div><div className="project-actions"><Link className="secondary" href="/equipe">Espace équipe</Link><Link className="secondary" href="/equipe/performance">Performances →</Link></div></div>
 {error&&<p className="team-message" role="status">{error}</p>}
 <div className="project-stats"><div className="project-stat"><strong>{projects.length}</strong><span>Projets</span></div><div className="project-stat"><strong>{tasks.length}</strong><span>Tâches suivies</span></div><div className="project-stat"><strong>{percent}%</strong><span>Taux d’achèvement</span></div><div className="project-stat"><strong>{overdue}</strong><span>Tâches en retard</span></div></div>
 <div className="project-grid" style={{marginTop:24}}>
 <article className="project-card"><span className="eyebrow">Progression globale</span><h2 style={{fontSize:36,margin:"12px 0"}}>{percent}%</h2><div style={{height:12,background:"#edf0f7",borderRadius:99,overflow:"hidden"}}><div style={{height:"100%",width:percent+"%",background:"linear-gradient(90deg,#4169e8,#8158e8)",borderRadius:99}}/></div><p>{done} tâche(s) terminée(s) sur {tasks.length}.</p></article>
 <article className="project-card"><span className="eyebrow">Répartition des tâches</span>{bars.map(b=><div key={b.label} style={{marginTop:16}}><div style={{display:"flex",justifyContent:"space-between",gap:8,fontSize:14}}><strong>{b.label}</strong><span>{b.value}</span></div><div style={{height:9,background:"#edf0f7",borderRadius:99,marginTop:7,overflow:"hidden"}}><div style={{height:"100%",width:(tasks.length?b.value/tasks.length*100:0)+"%",background:b.color,borderRadius:99}}/></div></div>)}</article>
 </div>
 <div className="project-toolbar" style={{marginTop:32}}><div><span className="eyebrow">Portefeuille</span><h2>État des projets</h2></div><Link className="button" href="/equipe/projets">Gérer les projets</Link></div>
 {projects.length===0?<div className="project-empty">Aucun projet n’est encore enregistré.</div>:<div className="project-grid">{projects.map(p=><article className="project-card" key={p.id}><span className="eyebrow">{p.status==="completed"?"Terminé":p.status==="in_progress"?"En cours":p.status==="on_hold"?"En pause":"À planifier"}</span><h3>{p.name}</h3><p>{tasks.filter(t=>t.project_id===p.id&&t.status==="done").length} / {tasks.filter(t=>t.project_id===p.id).length} tâches terminées</p>{p.due_date&&<small>Échéance : {new Date(p.due_date+"T00:00:00").toLocaleDateString("fr-FR")}</small>}</article>)}</div>}
 <p style={{color:"#7b8499",fontSize:12,marginTop:24}}>Les indicateurs sont calculés à partir des projets et tâches enregistrés. Ils ne représentent pas encore le chiffre d’affaires.</p>
 </div></section></main>
}