"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient, User } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
const supabase = url && key ? createClient(url, key) : null;

type Task = { id:string; title:string; status:"todo"|"in_progress"|"done"; due_date:string|null; project_id:string };
type Project = { id:string; name:string; status:string; due_date:string|null };
const roleInfo: Record<string,{mission:string;focus:string[]}> = {
 "Direction générale":{mission:"Piloter la vision, suivre les résultats et coordonner les responsables.",focus:["Suivre les projets et leurs échéances","Consulter l’activité de toute l’équipe","Définir les priorités de l’entreprise"]},
 "Directeur technique":{mission:"Garantir la qualité, la sécurité et la fiabilité des solutions numériques.",focus:["Superviser les tâches techniques","Suivre les livrables et les incidents","Contrôler la qualité des développements"]},
 "Chef de projet":{mission:"Planifier les activités, coordonner les collaborateurs et respecter les délais.",focus:["Suivre les projets et leurs échéances","Vérifier la répartition des tâches","Signaler les retards et les blocages"]},
 "Développeur web et mobile":{mission:"Concevoir, développer et maintenir les sites web et applications.",focus:["Traiter les tâches de développement assignées","Mettre à jour l’avancement de ses missions","Partager les difficultés techniques"]},
 "Designer UI/UX":{mission:"Créer des interfaces intuitives, cohérentes et agréables à utiliser.",focus:["Réaliser les maquettes et prototypes demandés","Suivre les retours et validations","Préparer les ressources graphiques"]},
 "Responsable commercial":{mission:"Développer le portefeuille clients et transformer les opportunités en contrats.",focus:["Suivre les prospects et demandes clients","Préparer les propositions commerciales","Faire remonter les opportunités"]},
 "Responsable marketing et communication":{mission:"Développer la visibilité de VibeTech et valoriser ses réalisations.",focus:["Préparer les contenus et publications","Suivre les campagnes de communication","Valoriser les projets livrés"]},
 "Responsable administratif et financier":{mission:"Assurer le suivi administratif, budgétaire et financier de l’entreprise.",focus:["Suivre les dépenses et recettes","Préparer les factures et documents","Alerter sur les échéances administratives"]},
 "Testeur qualité (QA)":{mission:"Vérifier le fonctionnement des livrables et détecter les anomalies.",focus:["Tester les fonctionnalités livrées","Documenter les bugs et anomalies","Vérifier les corrections"]},
 "Collaborateur":{mission:"Contribuer aux objectifs de l’entreprise et assurer le suivi de ses missions.",focus:["Consulter les tâches assignées","Mettre à jour son avancement","Collaborer avec les autres membres"]}
};

export default function MyWorkspacePage(){
 const [user,setUser]=useState<User|null>(null);
 const [jobTitle,setJobTitle]=useState("Collaborateur");
 const [projects,setProjects]=useState<Project[]>([]);
 const [tasks,setTasks]=useState<Task[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const info=roleInfo[jobTitle]||roleInfo["Collaborateur"];
 useEffect(()=>{void load();},[]);
 async function load(){
  if(!supabase){setError("La connexion à la base de données n'est pas configurée.");setLoading(false);return;}
  const {data:{user:current}}=await supabase.auth.getUser();
  if(!current){window.location.href="/equipe";return;}
  const {data:profile,error:profileError}=await supabase.from("profiles").select("role,invited,job_title").eq("id",current.id).maybeSingle();
  if(profileError||!profile||(profile.role!=="admin"&&!(profile.role==="member"&&profile.invited===true))){await supabase.auth.signOut();window.location.href="/equipe";return;}
  setUser(current);
  setJobTitle(profile.role==="admin"?"Direction générale":(profile.job_title||"Collaborateur"));
  const [p,t]=await Promise.all([
   supabase.from("projects").select("id,name,status,due_date").order("created_at",{ascending:false}),
   supabase.from("project_tasks").select("id,title,status,due_date,project_id").eq("assigned_to",current.id).order("due_date",{ascending:true})
  ]);
  if(p.error||t.error)setError("Certaines données ne sont pas disponibles. Vérifiez que le dernier script SQL a été exécuté dans Supabase.");
  setProjects((p.data||[]) as Project[]);
  setTasks((t.data||[]) as Task[]);
  setLoading(false);
 }
 const taskLabels={todo:"À faire",in_progress:"En cours",done:"Terminée"};
 const projectName=(id:string)=>projects.find(p=>p.id===id)?.name||"Projet";
 async function updateTaskStatus(task:Task,status:Task["status"]){
  if(!supabase)return;
  const {error}=await supabase.from("project_tasks").update({status}).eq("id",task.id);
  if(error)setError("Impossible de mettre à jour cette tâche : "+error.message);
  else setTasks(current=>current.map(item=>item.id===task.id?{...item,status}:item));
 }
 if(loading)return <main><section className="section"><div className="team-card"><h2>Préparation de votre espace…</h2></div></section></main>;
 return <main>
  <section className="pagehero hero-mon-espace"><span className="eyebrow">Espace professionnel · VibeTech</span><h1>Bonjour, bienvenue dans votre espace.</h1><p>Votre poste : {jobTitle}. Retrouvez ici vos missions, vos priorités professionnelles et les projets communs de l’entreprise.</p></section>
  <section className="section"><div className="project-shell">
   <div className="project-toolbar"><div><span className="eyebrow">Mon tableau de bord</span><h2 style={{margin:"8px 0"}}>{jobTitle}</h2><p style={{color:"#74809a"}}>{user?.email}</p></div><div className="project-actions"><Link className="secondary" href="/equipe">Espace équipe</Link><Link className="secondary" href="/equipe/outils">Mes outils métier</Link><Link className="secondary" href="/equipe/collaboration">Messagerie & activité</Link><Link className="secondary" href="/equipe/analytique">Analytique</Link><Link className="secondary" href="/equipe/clients">Clients</Link><Link className="secondary" href="/equipe/performance">Performances</Link><Link className="button" href="/equipe/projets">Tous les projets</Link></div></div>
   {error&&<p className="team-message" role="status">{error}</p>}
   <div className="team-card" style={{marginBottom:24}}><span className="eyebrow">Votre mission</span><h2>{jobTitle}</h2><p>{info.mission}</p><h3>Vos priorités</h3><ul>{info.focus.map(item=><li key={item} style={{margin:"9px 0",color:"#53617e"}}>{item}</li>)}</ul></div>
   <div className="project-stats">
    <div className="project-stat"><strong>{tasks.length}</strong><span>Mes tâches assignées</span></div>
    <div className="project-stat"><strong>{tasks.filter(t=>t.status==="todo").length}</strong><span>À faire</span></div>
    <div className="project-stat"><strong>{tasks.filter(t=>t.status==="in_progress").length}</strong><span>En cours</span></div>
    <div className="project-stat"><strong>{tasks.filter(t=>t.status==="done").length}</strong><span>Terminées</span></div>
   </div>
   <div className="project-toolbar"><div><span className="eyebrow">Mes missions</span><h2 style={{margin:"8px 0"}}>Tâches qui me sont confiées</h2></div></div>
   {tasks.length===0?<div className="project-empty"><h3>Aucune tâche assignée pour le moment</h3><p>Les tâches qui vous seront confiées apparaîtront ici.</p></div>:<div className="project-grid">{tasks.map(task=><article className="project-card" key={task.id}><span className="eyebrow">{taskLabels[task.status]}</span><h3>{task.title}</h3><p>{projectName(task.project_id)}</p>{task.due_date&&<span className="project-pill">Échéance : {new Date(task.due_date+"T00:00:00").toLocaleDateString("fr-FR")}</span>}<label style={{display:"block",marginTop:14,fontSize:13,fontWeight:700}}>Mettre à jour mon avancement</label><select value={task.status} onChange={e=>void updateTaskStatus(task,e.target.value as Task["status"])}><option value="todo">À faire</option><option value="in_progress">En cours</option><option value="done">Terminée</option></select></article>)}</div>}
   <div className="project-toolbar" style={{marginTop:42}}><div><span className="eyebrow">Travail collectif</span><h2 style={{margin:"8px 0"}}>Les projets de l’entreprise</h2></div></div>
   {projects.length===0?<div className="project-empty"><p>Aucun projet n’a encore été créé.</p></div>:<div className="project-grid">{projects.map(project=><article className="project-card" key={project.id}><span className="eyebrow">{project.status==="completed"?"Terminé":project.status==="in_progress"?"En cours":project.status==="on_hold"?"En pause":"À planifier"}</span><h3>{project.name}</h3>{project.due_date&&<p>Échéance : {new Date(project.due_date+"T00:00:00").toLocaleDateString("fr-FR")}</p>}</article>)}</div>}
   <p style={{marginTop:28}}><Link className="secondary" href="/equipe/projets">Accéder à l’espace collaboratif complet →</Link></p>
  </div></section>
 </main>;
}
