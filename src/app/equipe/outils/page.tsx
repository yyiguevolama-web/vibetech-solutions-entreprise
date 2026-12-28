"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { createClient, User } from "@supabase/supabase-js";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ? createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
  : null;

type Field = { key:string; label:string; kind?:"text"|"email"|"number"|"date"|"textarea"|"select"; options?:string[]; required?:boolean };
type Module = { key:string; title:string; description:string; table:string; fields:Field[]; roles:string[] };
const modules:Module[] = [
 {key:"crm",title:"Prospects & clients",description:"Centralisez les contacts, suivez les opportunités et faites progresser chaque prospect.",table:"crm_leads",roles:["Direction générale","Responsable commercial"],fields:[{key:"name",label:"Nom du prospect",required:true},{key:"email",label:"E-mail",kind:"email"},{key:"phone",label:"Téléphone"},{key:"company",label:"Entreprise"},{key:"source",label:"Origine"},{key:"stage",label:"Étape",kind:"select",options:["new","contacted","qualified","proposal","won","lost"]},{key:"notes",label:"Notes",kind:"textarea"}]},
 {key:"marketing",title:"Campagnes marketing",description:"Planifiez les campagnes, suivez leur budget et leur état d'avancement.",table:"marketing_campaigns",roles:["Direction générale","Responsable marketing et communication"],fields:[{key:"name",label:"Nom de la campagne",required:true},{key:"channel",label:"Canal (réseaux sociaux, e-mail…)"},{key:"budget",label:"Budget",kind:"number"},{key:"status",label:"État",kind:"select",options:["draft","scheduled","active","completed"]},{key:"starts_on",label:"Date de début",kind:"date"},{key:"ends_on",label:"Date de fin",kind:"date"},{key:"notes",label:"Objectif et notes",kind:"textarea"}]},
 {key:"finance",title:"Budget & dépenses",description:"Enregistrez les recettes et dépenses et visualisez les totaux.",table:"finance_entries",roles:["Direction générale","Responsable administratif et financier"],fields:[{key:"label",label:"Libellé",required:true},{key:"entry_type",label:"Type",kind:"select",options:["expense","income"]},{key:"amount",label:"Montant",kind:"number",required:true},{key:"category",label:"Catégorie"},{key:"entry_date",label:"Date",kind:"date"},{key:"notes",label:"Justificatif / notes",kind:"textarea"}]},
 {key:"qa",title:"Qualité & anomalies",description:"Déclarez les bugs, classez leur gravité et suivez leur correction.",table:"qa_issues",roles:["Direction générale","Directeur technique","Testeur qualité (QA)"],fields:[{key:"title",label:"Titre de l'anomalie",required:true},{key:"severity",label:"Gravité",kind:"select",options:["low","medium","high","critical"]},{key:"status",label:"État",kind:"select",options:["open","in_progress","fixed","verified"]},{key:"description",label:"Étapes pour reproduire / détails",kind:"textarea"}]},
 {key:"design",title:"Maquettes & validations",description:"Centralisez les livrables de design et les retours de validation.",table:"design_deliverables",roles:["Direction générale","Designer UI/UX"],fields:[{key:"title",label:"Nom du livrable",required:true},{key:"asset_url",label:"Lien vers la maquette"},{key:"status",label:"Validation",kind:"select",options:["draft","review","approved","rejected"]},{key:"feedback",label:"Commentaires",kind:"textarea"}]},
 {key:"dev",title:"Développement & livraisons",description:"Suivez les versions, dépôts, demandes de fusion et mises en production.",table:"development_deliveries",roles:["Direction générale","Directeur technique","Développeur web et mobile"],fields:[{key:"title",label:"Livrable / fonctionnalité",required:true},{key:"repository_url",label:"Lien du dépôt"},{key:"pull_request_url",label:"Pull request"},{key:"version",label:"Version"},{key:"status",label:"État",kind:"select",options:["planned","in_progress","review","released"]},{key:"notes",label:"Notes techniques",kind:"textarea"}]}
];

export default function ToolsWorkspacePage(){
 const [user,setUser]=useState<User|null>(null);
 const [role,setRole]=useState("Collaborateur");
 const [active,setActive]=useState("");
 const [rows,setRows]=useState<Record<string,any[]>>({});
 const [values,setValues]=useState<Record<string,string>>({});
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const available=useMemo(()=>modules.filter(m=>m.roles.includes(role)),[role]);
 const selected=available.find(m=>m.key===active)||available[0];
 useEffect(()=>{void load();},[]);
 useEffect(()=>{if(selected)void loadRows(selected);},[active,role,user?.id]);
 async function load(){
  if(!supabase){setMessage("Connexion Supabase non configurée.");setLoading(false);return;}
  const {data:{user:u}}=await supabase.auth.getUser();
  if(!u){window.location.href="/equipe";return;}
  const {data:p}=await supabase.from("profiles").select("role,invited,job_title").eq("id",u.id).maybeSingle();
  if(!p||(p.role!=="admin"&&!(p.role==="member"&&p.invited))){await supabase.auth.signOut();window.location.href="/equipe";return;}
  setUser(u);setRole(p.role==="admin"?"Direction générale":(p.job_title||"Collaborateur"));
  setLoading(false);
 }
 async function loadRows(module:Module){
  if(!supabase||!user)return;
  const {data,error}=await supabase.from(module.table).select("*").order("created_at",{ascending:false}).limit(50);
  if(error)setMessage("Impossible de charger ce module. Vérifiez que le script enterprise-upgrade.sql a été exécuté.");
  else setRows(old=>({...old,[module.key]:data||[]}));
 }
 async function save(e:FormEvent){
  e.preventDefault();if(!supabase||!user||!selected)return;
  setBusy(true);setMessage("");
  const payload:Record<string,unknown>={created_by:user.id};
  for(const f of selected.fields){const v=values[f.key]??"";if(f.required&&!v.trim()){setMessage("Veuillez remplir : "+f.label);setBusy(false);return;}if(v!=="")payload[f.key]=f.kind==="number"?Number(v):v;}
  const {error}=await supabase.from(selected.table).insert(payload);
  if(error)setMessage("Enregistrement impossible : "+error.message);
  else {setValues({});setMessage("Enregistrement ajouté.");await loadRows(selected);}
  setBusy(false);
 }
 if(loading)return <main><section className="section"><div className="team-card">Chargement de vos outils professionnels…</div></section></main>;
 return <main>
  <section className="pagehero"><span className="eyebrow">Suite professionnelle · VibeTech</span><h1>Vos outils de travail.</h1><p>Des espaces métiers pour transformer les missions de chaque poste en activités concrètes et suivies.</p></section>
  <section className="section"><div className="project-shell">
   <div className="project-toolbar"><div><span className="eyebrow">Espace métier</span><h2 style={{margin:"8px 0"}}>{role}</h2><p style={{color:"#74809a"}}>Connecté : {user?.email}</p></div><div className="project-actions"><Link className="secondary" href="/equipe/mon-espace">Mon espace</Link><Link className="button" href="/equipe/projets">Projets</Link></div></div>
   {message&&<p className="team-message" role="status">{message}</p>}
   {available.length===0?<div className="project-empty"><h3>Aucun module métier attribué</h3><p>Demandez à l'administrateur de mettre à jour votre poste dans la gestion de l'équipe.</p></div>:<>
    <div className="tool-tabs">{available.map(m=><button key={m.key} className={selected.key===m.key?"tool-tab active":"tool-tab"} onClick={()=>{setActive(m.key);setValues({});setMessage("");}}>{m.title}</button>)}</div>
    <div className="team-card tool-panel"><span className="eyebrow">Module métier</span><h2>{selected.title}</h2><p>{selected.description}</p>
     <form className="team-form tool-form" onSubmit={save}>
      {selected.fields.map(f=><label key={f.key}>{f.label}{f.kind==="textarea"?<textarea rows={3} value={values[f.key]||""} required={f.required} onChange={e=>setValues(v=>({...v,[f.key]:e.target.value}))}/>:f.kind==="select"?<select value={values[f.key]||f.options?.[0]||""} required={f.required} onChange={e=>setValues(v=>({...v,[f.key]:e.target.value}))}>{f.options?.map(o=><option key={o} value={o}>{o.replaceAll("_"," ")}</option>)}</select>:<input type={f.kind||"text"} min={f.kind==="number"?"0":undefined} step={f.kind==="number"?"0.01":undefined} value={values[f.key]||""} required={f.required} onChange={e=>setValues(v=>({...v,[f.key]:e.target.value}))}/>}</label>)}
      <button className="button" type="submit" disabled={busy}>{busy?"Enregistrement…":"Ajouter un élément"}</button>
     </form>
    </div>
    <div className="project-toolbar" style={{marginTop:32}}><div><span className="eyebrow">Suivi</span><h2 style={{margin:"8px 0"}}>Derniers éléments</h2></div></div>
    {(rows[selected.key]||[]).length===0?<div className="project-empty"><p>Aucun élément enregistré dans ce module.</p></div>:<div className="project-grid">{(rows[selected.key]||[]).map((r:any)=><article className="project-card" key={r.id}><span className="eyebrow">{String(r.status||r.stage||r.entry_type||"Enregistré").replaceAll("_"," ")}</span><h3>{r.name||r.label||r.title}</h3><p>{r.company||r.category||r.channel||r.version||r.description||r.notes||r.feedback||""}</p>{r.amount!==undefined&&<strong>{Number(r.amount).toLocaleString("fr-FR")} </strong>}{r.created_at&&<small style={{color:"#74809a"}}>{new Date(r.created_at).toLocaleDateString("fr-FR")}</small>}</article>)}</div>}
   </>}
  </div></section>
 </main>;
}
