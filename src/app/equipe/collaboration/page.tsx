"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { createClient, User } from "@supabase/supabase-js";
const supabase=process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY):null;
type Message={id:string;sender_id:string;recipient_id:string|null;body:string;created_at:string};
type Activity={id:number;actor_id:string|null;entity_type:string;entity_id:string;action:string;details:Record<string,string>;created_at:string};\ntype Notification={id:string;title:string;body:string;href:string|null;read_at:string|null;created_at:string};
export default function CollaborationPage(){
 const [user,setUser]=useState<User|null>(null);
 const [messages,setMessages]=useState<Message[]>([]);
 const [activity,setActivity]=useState<Activity[]>([]);\n const [notifications,setNotifications]=useState<Notification[]>([]);
 const [body,setBody]=useState("");
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 useEffect(()=>{void init();},[]);
 async function init(){
  if(!supabase){setError("Supabase n'est pas configuré.");setLoading(false);return;}
  const {data:{user:u}}=await supabase.auth.getUser();
  if(!u){window.location.href="/equipe";return;}
  const {data:p}=await supabase.from("profiles").select("role,invited").eq("id",u.id).maybeSingle();
  if(!p||(p.role!=="admin"&&!(p.role==="member"&&p.invited))){await supabase.auth.signOut();window.location.href="/equipe";return;}
  setUser(u);
  await Promise.all([loadMessages(),loadActivity(),loadNotifications()]);
  supabase.channel("vt-team-live")
   .on("postgres_changes",{event:"*",schema:"public",table:"team_messages"},()=>{void loadMessages();})
   .on("postgres_changes",{event:"*",schema:"public",table:"team_activity_logs"},()=>{void loadActivity();})\n   .on("postgres_changes",{event:"*",schema:"public",table:"team_notifications",filter:`user_id=eq.${u.id}`},()=>{void loadNotifications();})
   .subscribe();
  setLoading(false);
 }
 async function loadMessages(){
  if(!supabase)return;
  const {data,error}=await supabase.from("team_messages").select("id,sender_id,recipient_id,body,created_at").order("created_at",{ascending:false}).limit(60);
  if(error)setError("Messagerie indisponible : exécutez les scripts SQL de collaboration et temps réel.");
  else setMessages((data||[]).reverse() as Message[]);
 }
 async function loadActivity(){
  if(!supabase)return;
  const {data}=await supabase.from("team_activity_logs").select("*").order("created_at",{ascending:false}).limit(40);
  setActivity((data||[]) as Activity[]);
 }
 async function loadNotifications(){\n  if(!supabase)return;\n  const {data}=await supabase.from("team_notifications").select("*").order("created_at",{ascending:false}).limit(12);\n  setNotifications((data||[]) as Notification[]);\n }\n async function markRead(id:string){\n  if(!supabase)return;\n  const {error}=await supabase.from("team_notifications").update({read_at:new Date().toISOString()}).eq("id",id);\n  if(!error)setNotifications(items=>items.map(item=>item.id===id?{...item,read_at:new Date().toISOString()}:item));\n }\n async function send(e:FormEvent){
  e.preventDefault();if(!supabase||!user||!body.trim())return;
  setBusy(true);setError("");
  const {error}=await supabase.from("team_messages").insert({sender_id:user.id,body:body.trim()});
  if(error)setError("Message non envoyé : "+error.message);
  else{setBody("");await loadMessages();}
  setBusy(false);
 }
 if(loading)return <main><section className="section"><div className="team-card">Connexion à l'espace collaboratif…</div></section></main>;
 return <main><section className="pagehero"><span className="eyebrow">Collaboration interne · VibeTech</span><h1>Travaillons ensemble.</h1><p>Échangez avec l'équipe et consultez les dernières activités des projets et des tâches.</p></section>
 <section className="section"><div className="project-shell">
  <div className="project-toolbar"><div><span className="eyebrow">Espace collectif</span><h2 style={{margin:"8px 0"}}>Messagerie & activité</h2></div><div className="project-actions"><Link className="secondary" href="/equipe/mon-espace">Mon espace</Link><Link className="button" href="/equipe/projets">Projets</Link></div></div>
  {error&&<p className="team-message" role="status">{error}</p>}
  <section className="team-card notifications-panel"><span className="eyebrow">Alertes en direct</span><h2>Mes notifications</h2>{notifications.length===0?<p>Aucune notification pour le moment.</p>:<div className="activity-list">{notifications.map(n=><article className="activity-item" key={n.id}><span className="activity-dot"/><div><strong>{n.title}</strong><p>{n.body}</p><small>{new Date(n.created_at).toLocaleString("fr-FR")}</small>{!n.read_at&&<button className="notification-read" onClick={()=>void markRead(n.id)}>Marquer comme lue</button>}{n.href&&<Link className="notification-link" href={n.href}>Ouvrir →</Link>}</div></article>)}</div>}</section>\n  <div className="collab-grid">
   <section className="team-card"><span className="eyebrow">Messagerie générale</span><h2>Salon de l'équipe</h2><p>Les messages envoyés ici sont visibles par les membres actifs de l'équipe.</p>
    <div className="chat-list">{messages.length===0?<p>Aucun message pour le moment. Lancez la conversation !</p>:messages.map(m=><article className={m.sender_id===user?.id?"chat-message mine":"chat-message"} key={m.id}><strong>{m.sender_id===user?.id?"Vous":"Membre de l'équipe"}</strong><p>{m.body}</p><small>{new Date(m.created_at).toLocaleString("fr-FR")}</small></article>)}</div>
    <form className="chat-compose" onSubmit={send}><textarea rows={3} maxLength={4000} placeholder="Écrire un message à l'équipe…" value={body} onChange={e=>setBody(e.target.value)}/><button className="button" disabled={busy||!body.trim()}>{busy?"Envoi…":"Envoyer le message"}</button></form>
   </section>
   <section className="team-card"><span className="eyebrow">Journal de l'entreprise</span><h2>Activité récente</h2><p>Les créations, modifications et suppressions de projets et tâches sont consignées ici.</p>
    <div className="activity-list">{activity.length===0?<p>Aucune activité enregistrée pour le moment.</p>:activity.map(a=><article className="activity-item" key={a.id}><span className="activity-dot"/><div><strong>{a.action==="created"?"Création":a.action==="updated"?"Modification":"Suppression"} · {a.entity_type==="project"?"Projet":"Tâche"}</strong><p>{a.details?.name||"Élément de travail"}</p><small>{a.actor_id===user?.id?"Par vous":"Membre de l'équipe"} · {new Date(a.created_at).toLocaleString("fr-FR")}</small></div></article>)}</div>
   </section>
  </div>
 </div></section></main>;
}
