"use client";
import Link from "next/link";
import {FormEvent,useEffect,useState} from "react";
import {createClient} from "@supabase/supabase-js";
const url=process.env.NEXT_PUBLIC_SUPABASE_URL||"",key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||"";
const db=url&&key?createClient(url,key):null;
type Lead={id:string;name:string;email:string|null;phone:string|null;company:string|null;source:string|null;notes:string;stage:string;created_at:string};
const stages=[["new","Nouveau"],["contacted","Contacté"],["qualified","Qualifié"],["proposal","Proposition envoyée"],["won","Gagné"],["lost","Perdu"]];
export default function ClientsPage(){
 const [rows,setRows]=useState<Lead[]>([]),[loading,setLoading]=useState(true),[allowed,setAllowed]=useState(false),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[search,setSearch]=useState("");
 const [name,setName]=useState(""),[email,setEmail]=useState(""),[phone,setPhone]=useState(""),[company,setCompany]=useState(""),[source,setSource]=useState("Site web"),[notes,setNotes]=useState("");
 useEffect(()=>{void load()},[]);
 async function load(){
  if(!db){setMessage("Connexion à la base de données indisponible.");setLoading(false);return}
  const {data:{user}}=await db.auth.getUser();if(!user){window.location.href="/equipe";return}
  const {data:p}=await db.from("profiles").select("role,invited").eq("id",user.id).maybeSingle();
  if(!p||!(p.role==="admin"||(p.role==="member"&&p.invited))){window.location.href="/equipe";return}
  const {data:access}=await db.rpc("can_access_workspace_module",{module_name:"crm"});
  if(!access){setAllowed(false);setLoading(false);return}
  setAllowed(true);const {data,error}=await db.from("crm_leads").select("id,name,email,phone,company,source,notes,stage,created_at").order("created_at",{ascending:false});
  if(error)setMessage("Impossible de charger les contacts : "+error.message);else setRows(data||[]);
  setLoading(false);
 }
 async function add(e:FormEvent){
  e.preventDefault();if(!db)return;setBusy(true);setMessage("");
  const {data:{user}}=await db.auth.getUser();if(!user){setMessage("Session expirée. Reconnectez-vous.");setBusy(false);return}
  const {error}=await db.from("crm_leads").insert({name:name.trim(),email:email.trim()||null,phone:phone.trim()||null,company:company.trim()||null,source,notes:notes.trim(),created_by:user.id,owner_id:user.id});
  if(error)setMessage("Enregistrement impossible : "+error.message);else{setName("");setEmail("");setPhone("");setCompany("");setNotes("");setMessage("Contact ajouté au portefeuille.");await load()}
  setBusy(false);
 }
 async function changeStage(row:Lead,stage:string){if(!db)return;const {error}=await db.from("crm_leads").update({stage}).eq("id",row.id);if(error)setMessage(error.message);else setRows(current=>current.map(x=>x.id===row.id?{...x,stage}:x))}
 const visible=rows.filter(r=>(r.name+" "+(r.company||"")+" "+(r.email||"")).toLowerCase().includes(search.toLowerCase()));
 if(loading)return <main><section className="section"><div className="team-card">Chargement du portefeuille clients…</div></section></main>;
 return <main><section className="pagehero"><span className="eyebrow">Développement commercial · VibeTech</span><h1>Portefeuille clients.</h1><p>Centralisez les prospects, suivez les échanges et faites progresser vos opportunités commerciales.</p></section><section className="section"><div className="project-shell">
 <div className="project-toolbar"><div><span className="eyebrow">CRM</span><h2>Suivi des contacts</h2></div><Link className="secondary" href="/equipe">← Espace équipe</Link></div>
 {!allowed?<div className="team-card"><h2>Accès réservé au service commercial</h2><p>Ce module est accessible au responsable commercial et à la direction. Si ton poste vient d’être modifié, reconnecte-toi pour actualiser tes droits.</p></div>:<>
 {message&&<p className="team-message" role="status">{message}</p>}
 <div className="project-stats"><div className="project-stat"><strong>{rows.length}</strong><span>Contacts</span></div><div className="project-stat"><strong>{rows.filter(r=>r.stage==="proposal").length}</strong><span>Propositions</span></div><div className="project-stat"><strong>{rows.filter(r=>r.stage==="won").length}</strong><span>Clients gagnés</span></div><div className="project-stat"><strong>{rows.filter(r=>r.stage==="new").length}</strong><span>Nouveaux prospects</span></div></div>
 <form className="project-form" onSubmit={add}><h3>Ajouter un contact</h3><label>Nom / personne à contacter</label><input required minLength={2} maxLength={140} value={name} onChange={e=>setName(e.target.value)} placeholder="Nom du contact"/><div className="project-stats" style={{gridTemplateColumns:"repeat(2,minmax(0,1fr))"}}><div><label>Entreprise</label><input value={company} onChange={e=>setCompany(e.target.value)} placeholder="Entreprise"/></div><div><label>E-mail</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="contact@entreprise.com"/></div><div><label>Téléphone</label><input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+225…"/></div><div><label>Origine du contact</label><select value={source} onChange={e=>setSource(e.target.value)}><option>Site web</option><option>Réseaux sociaux</option><option>Recommandation</option><option>Prospection</option><option>Autre</option></select></div></div><label>Notes</label><textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Besoin exprimé, prochain suivi…"/><button className="button" disabled={busy}>{busy?"Enregistrement…":"Ajouter au CRM"}</button></form>
 <div className="project-toolbar"><h2>Contacts enregistrés</h2><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Rechercher un contact…"/></div>
 {visible.length===0?<div className="project-empty">Aucun contact correspondant.</div>:<div className="project-grid">{visible.map(row=><article className="project-card" key={row.id}><span className="eyebrow">{row.company||"Contact"}</span><h3>{row.name}</h3><p>{row.email||"E-mail non renseigné"}{row.phone?" · "+row.phone:""}</p><label>Étape commerciale</label><select value={row.stage} onChange={e=>void changeStage(row,e.target.value)}>{stages.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>{row.notes&&<p>{row.notes}</p>}<small style={{color:"#7b8499"}}>Ajouté le {new Date(row.created_at).toLocaleDateString("fr-FR")}</small></article>)}</div>}
 </>}
 </div></section></main>
}