"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { createClient, User } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
const supabase = url && key ? createClient(url, key) : null;

type Project = { id:string; name:string; description:string; status:"planning"|"in_progress"|"on_hold"|"completed"; priority:"low"|"normal"|"high"|"urgent"; due_date:string|null; created_at:string };
type Task = { id:string; project_id:string; title:string; description:string; status:"todo"|"in_progress"|"done"; due_date:string|null; assigned_to:string|null };
type Member = { id:string; email:string|null; full_name:string|null };
const statusLabels = {planning:"À planifier",in_progress:"En cours",on_hold:"En pause",completed:"Terminé"};
const priorityLabels = {low:"Faible",normal:"Normale",high:"Élevée",urgent:"Urgente"};
const taskLabels = {todo:"À faire",in_progress:"En cours",done:"Terminée"};

export default function ProjectsPage(){
 const [user,setUser]=useState<User|null>(null);
 const [projects,setProjects]=useState<Project[]>([]);
 const [tasks,setTasks]=useState<Task[]>([]);
 const [members,setMembers]=useState<Member[]>([]);
 const [loading,setLoading]=useState(true);
 const [message,setMessage]=useState("");
 const [showForm,setShowForm]=useState(false);
 const [editing,setEditing]=useState<string|null>(null);
 const [name,setName]=useState("");
 const [description,setDescription]=useState("");
 const [priority,setPriority]=useState<Project["priority"]>("normal");
 const [dueDate,setDueDate]=useState("");
 const [selected,setSelected]=useState<string|null>(null);
 const [taskTitle,setTaskTitle]=useState("");
 const [taskDue,setTaskDue]=useState("");
 const [taskAssignee,setTaskAssignee]=useState("");
 const [search,setSearch]=useState("");
 const [filter,setFilter]=useState("all");
 const [busy,setBusy]=useState(false);

 async function load(){
  if(!supabase)return;
  setLoading(true);
  const {data:{user:current}}=await supabase.auth.getUser();
  if(!current){window.location.href="/equipe";return;}
  const {data:profile}=await supabase.from("profiles").select("role,invited").eq("id",current.id).maybeSingle();
  if(!profile || !(profile.role==="admin" || (profile.role==="member" && profile.invited===true))){await supabase.auth.signOut();window.location.href="/equipe";return;}
  setUser(current);
  const [p,t,m]=await Promise.all([
   supabase.from("projects").select("*").order("created_at",{ascending:false}),
   supabase.from("project_tasks").select("id,project_id,title,description,status,due_date,assigned_to").order("created_at",{ascending:true}),
   supabase.from("profiles").select("id,email,full_name").eq("invited",true).order("email")
  ]);
  if(p.error || t.error){setMessage("La base de données des projets n'est pas prête ou vos droits sont insuffisants. Vérifiez le dernier script SQL dans Supabase.");}
  else {setProjects((p.data||[]) as Project[]);setTasks((t.data||[]) as Task[]);}
  setMembers((m.data||[]) as Member[]);
  setLoading(false);
 }
 useEffect(()=>{void load();},[]);
 const inProgress=projects.filter(p=>p.status==="in_progress").length;
 const completed=projects.filter(p=>p.status==="completed").length;
 const overdue=projects.filter(p=>p.due_date && p.due_date<new Date().toISOString().slice(0,10) && p.status!=="completed").length;
 const visibleProjects=useMemo(()=>projects.filter(p=>(filter==="all"||p.status===filter)&&((p.name+" "+p.description).toLowerCase().includes(search.toLowerCase()))),[projects,filter,search]);
 const visibleTasks=useMemo(()=>tasks.filter(t=>t.project_id===selected),[tasks,selected]);

 function resetProjectForm(){setName("");setDescription("");setDueDate("");setPriority("normal");setEditing(null);setShowForm(false);}
 function editProject(project:Project){setName(project.name);setDescription(project.description);setPriority(project.priority);setDueDate(project.due_date||"");setEditing(project.id);setShowForm(true);window.scrollTo({top:0,behavior:"smooth"});}
 async function saveProject(e:FormEvent){
  e.preventDefault();if(!supabase||!user)return;
  setBusy(true);setMessage("");
  const values={name:name.trim(),description:description.trim(),priority,due_date:dueDate||null};
  const result=editing
   ? await supabase.from("projects").update(values).eq("id",editing)
   : await supabase.from("projects").insert({...values,created_by:user.id});
  if(result.error)setMessage(result.error.message);
  else{resetProjectForm();await load();setMessage(editing?"Projet mis à jour.":"Projet créé.");}
  setBusy(false);
 }
 async function changeStatus(project:Project,status:Project["status"]){
  if(!supabase)return;const {error}=await supabase.from("projects").update({status}).eq("id",project.id);
  if(error)setMessage(error.message);else await load();
 }
 async function removeProject(project:Project){
  if(!supabase || !window.confirm("Supprimer le projet « "+project.name+" » et toutes ses tâches ?"))return;
  const {error}=await supabase.from("projects").delete().eq("id",project.id);
  if(error)setMessage(error.message);else{if(selected===project.id)setSelected(null);await load();setMessage("Projet supprimé.");}
 }
 async function addTask(e:FormEvent){
  e.preventDefault();if(!supabase||!user||!selected)return;
  setBusy(true);const {error}=await supabase.from("project_tasks").insert({project_id:selected,title:taskTitle.trim(),due_date:taskDue||null,assigned_to:taskAssignee||null,created_by:user.id});
  if(error)setMessage(error.message);else{setTaskTitle("");setTaskDue("");setTaskAssignee("");await load();setMessage("Tâche ajoutée.");}
  setBusy(false);
 }
 async function changeTask(task:Task,values:Partial<Task>){
  if(!supabase)return;const {error}=await supabase.from("project_tasks").update(values).eq("id",task.id);
  if(error)setMessage(error.message);else await load();
 }
 async function removeTask(task:Task){
  if(!supabase||!window.confirm("Supprimer cette tâche ?"))return;
  const {error}=await supabase.from("project_tasks").delete().eq("id",task.id);
  if(error)setMessage(error.message);else{await load();setMessage("Tâche supprimée.");}
 }
 function memberName(id:string|null){const m=members.find(x=>x.id===id);return m?(m.full_name||m.email||"Membre"):"Non assignée";}

 if(loading)return <main><section className="section"><div className="team-card"><h2>Chargement de vos projets…</h2></div></section></main>;
 return <main>
  <section className="pagehero"><span className="eyebrow">Espace collaboratif · VibeTech</span><h1>Gestion des projets.</h1><p>Organisez le travail, partagez les responsabilités et suivez chaque avancée avec toute l'équipe.</p></section>
  <section className="section"><div className="project-shell">
   <div className="project-toolbar"><div><span className="eyebrow">Tableau de bord</span><h2 style={{margin:"8px 0"}}>Bonjour · {user?.email}</h2></div><div className="project-actions"><Link className="secondary" href="/equipe">← Espace équipe</Link><button className="button" onClick={()=>{resetProjectForm();setShowForm(true);}}>＋ Nouveau projet</button></div></div>
   <div className="project-stats">
    <div className="project-stat"><strong>{projects.length}</strong><span>Projets au total</span></div>
    <div className="project-stat"><strong>{inProgress}</strong><span>En cours</span></div>
    <div className="project-stat"><strong>{completed}</strong><span>Terminés</span></div>
    <div className="project-stat"><strong>{overdue}</strong><span>En retard</span></div>
   </div>
   {showForm&&<form className="project-form" onSubmit={saveProject}><h3>{editing?"Modifier le projet":"Créer un projet"}</h3><label>Nom du projet</label><input required minLength={2} maxLength={120} value={name} onChange={e=>setName(e.target.value)} placeholder="Ex. Refonte du site web"/><label>Description</label><textarea value={description} onChange={e=>setDescription(e.target.value)} placeholder="Objectifs et informations utiles…"/><div className="project-stats" style={{gridTemplateColumns:"repeat(2,minmax(0,1fr))"}}><div><label>Priorité</label><select value={priority} onChange={e=>setPriority(e.target.value as Project["priority"])}><option value="low">Faible</option><option value="normal">Normale</option><option value="high">Élevée</option><option value="urgent">Urgente</option></select></div><div><label>Échéance</label><input type="date" value={dueDate} onChange={e=>setDueDate(e.target.value)}/></div></div><div className="project-actions"><button className="button" disabled={busy}>{busy?"Enregistrement…":editing?"Enregistrer les modifications":"Créer le projet"}</button><button type="button" onClick={resetProjectForm}>Annuler</button></div></form>}
   {message&&<p className="team-message" role="status">{message}</p>}
   <div className="project-toolbar"><input aria-label="Rechercher un projet" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Rechercher un projet…"/><select aria-label="Filtrer par statut" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Tous les statuts</option>{Object.entries(statusLabels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div>
   {visibleProjects.length===0?<div className="project-empty"><h3>Aucun projet trouvé</h3><p>Créez un projet ou modifiez vos filtres de recherche.</p></div>:<div className="project-grid">{visibleProjects.map(project=>{const projectTasks=tasks.filter(t=>t.project_id===project.id);const progress=projectTasks.length?Math.round(projectTasks.filter(t=>t.status==="done").length/projectTasks.length*100):0;return <article className="project-card" key={project.id}><span className="eyebrow">{priorityLabels[project.priority]}</span><h3>{project.name}</h3><p>{project.description||"Aucune description renseignée."}</p><div className="project-meta"><span className="project-pill">{statusLabels[project.status]}</span><span className="project-pill">{projectTasks.length} tâche(s)</span>{project.due_date&&<span className="project-pill">Échéance : {new Date(project.due_date+"T00:00:00").toLocaleDateString("fr-FR")}</span>}</div><div className="project-progress"><span style={{width:progress+"%"}}/></div><small>{progress}% des tâches terminées</small><div className="project-actions" style={{marginTop:16}}><button onClick={()=>setSelected(selected===project.id?null:project.id)}>{selected===project.id?"Fermer les tâches":"Gérer les tâches"}</button><button onClick={()=>editProject(project)}>Modifier</button><select aria-label="Statut du projet" value={project.status} onChange={e=>void changeStatus(project,e.target.value as Project["status"])}>{Object.entries(statusLabels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><button onClick={()=>void removeProject(project)}>Supprimer</button></div>{selected===project.id&&<div className="project-task-list"><h4>Tâches du projet</h4>{projectTasks.length===0?<p>Aucune tâche pour ce projet.</p>:projectTasks.map(task=><div className="project-task" key={task.id}><div><strong>{task.title}</strong><small>{taskLabels[task.status]} · {memberName(task.assigned_to)}{task.due_date?" · Échéance "+new Date(task.due_date+"T00:00:00").toLocaleDateString("fr-FR"):""}</small></div><div className="project-actions"><select aria-label={"Statut de "+task.title} value={task.status} onChange={e=>void changeTask(task,{status:e.target.value as Task["status"]})}>{Object.entries(taskLabels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><select aria-label={"Responsable de "+task.title} value={task.assigned_to||""} onChange={e=>void changeTask(task,{assigned_to:e.target.value||null})}><option value="">Non assignée</option>{members.map(m=><option key={m.id} value={m.id}>{m.full_name||m.email||"Membre"}</option>)}</select><button onClick={()=>void removeTask(task)}>Retirer</button></div></div>)}<form onSubmit={addTask} className="project-form" style={{padding:12,marginTop:12}}><h4>Ajouter une tâche</h4><label>Intitulé</label><input required minLength={2} maxLength={160} value={taskTitle} onChange={e=>setTaskTitle(e.target.value)} placeholder="Ex. Préparer la maquette"/><label>Responsable</label><select value={taskAssignee} onChange={e=>setTaskAssignee(e.target.value)}><option value="">Choisir plus tard</option>{members.map(m=><option key={m.id} value={m.id}>{m.full_name||m.email||"Membre"}</option>)}</select><label>Échéance</label><input type="date" value={taskDue} onChange={e=>setTaskDue(e.target.value)}/><button className="button" disabled={busy}>{busy?"Ajout…":"Ajouter la tâche"}</button></form></div>}</article>})}</div>}
   <p style={{marginTop:24}}><Link href="/equipe" className="secondary">Retour à l'espace équipe</Link></p>
  </div></section>
 </main>;
}
