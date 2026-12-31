"use client";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {supabase} from "../../../lib/supabase";

type Credentials={fullName:string;email:string;username:string;password:string};
export default function AdminStudentsPage(){
 const router=useRouter();
 const [fullName,setFullName]=useState("");
 const [email,setEmail]=useState("");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [credentials,setCredentials]=useState<Credentials|null>(null);\n useEffect(()=>{let active=true;supabase.auth.getSession().then(async({data})=>{if(!data.session){router.replace("/");return}const {data:profile}=await supabase.from("profiles").select("role").eq("id",data.session.user.id).single();if(active&&profile?.role!=="admin")router.replace("/")});return()=>{active=false}},[router]);
 async function createStudent(e:React.FormEvent){
  e.preventDefault();setBusy(true);setError("");setCredentials(null);
  const {data:{session}}=await supabase.auth.getSession();
  if(!session){setError("Session expirée. Reconnecte-toi.");setBusy(false);return}
  try{
   const response=await fetch("/api/admin/students",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},body:JSON.stringify({fullName,email})});
   const result=await response.json();
   if(!response.ok)throw new Error(result.error||"Création impossible.");
   setCredentials(result.student);setFullName("");setEmail("");
  }catch(err:any){setError(err.message||"Une erreur est survenue.")}
  finally{setBusy(false)}
 }
 async function copyCredentials(){
  if(!credentials)return;
  await navigator.clipboard.writeText("VibeTech Academy\\nNom : "+credentials.fullName+"\\nIdentifiant : "+credentials.username+"\\nMot de passe : "+credentials.password+"\\nConnexion : "+window.location.origin);
 }
 return <main style={{minHeight:"100vh",background:"#f3f6fa",padding:"28px 16px",color:"#172b42",fontFamily:"Arial,sans-serif"}}>
  <div style={{maxWidth:760,margin:"auto"}}>
   <button onClick={()=>router.push("/")} style={{border:0,background:"#17334d",color:"white",padding:"11px 16px",borderRadius:10,cursor:"pointer"}}>← Retour à VibeTech Academy</button>
   <section style={{marginTop:24,padding:28,borderRadius:20,background:"linear-gradient(125deg,#10263c,#245575)",color:"white"}}>
    <div style={{fontSize:12,letterSpacing:2,opacity:.8}}>ADMINISTRATION · VIBETECH ACADEMY</div>
    <h1 style={{fontSize:32,margin:"12px 0"}}>Créer un compte apprenant</h1>
    <p style={{lineHeight:1.6,margin:0,color:"#e1edf5"}}>Le système génère un identifiant à partir du nom et un mot de passe officiel aléatoire. Les accès sont affichés une seule fois après la création.</p>
   </section>
   <section style={{background:"white",padding:24,borderRadius:18,marginTop:18,border:"1px solid #dce5ed"}}>
    <form onSubmit={createStudent}>
     <label style={{display:"block",fontWeight:700,marginBottom:7}}>Nom complet</label>
     <input required minLength={3} value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Ex. Jean Kouassi" style={field}/>
     <label style={{display:"block",fontWeight:700,margin:"16px 0 7px"}}>Adresse e-mail de l'apprenant</label>
     <input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="jean@example.com" style={field}/>
     <button disabled={busy} style={{marginTop:18,border:0,borderRadius:10,padding:"13px 18px",background:"#1b5678",color:"white",fontWeight:700,cursor:"pointer",opacity:busy ? 0.6 : 1}}>{busy?"Création en cours…":"Créer le compte et générer les accès"}</button>
    </form>
    {error&&<p style={{color:"#b42318",background:"#fff0ee",padding:12,borderRadius:9}}>{error}</p>}
   </section>
   {credentials&&<section style={{background:"#eff8f4",border:"1px solid #b9dfcc",padding:24,borderRadius:18,marginTop:18}}>
    <h2 style={{marginTop:0,color:"#145b3d"}}>Compte créé avec succès</h2>
    <p>Transmets ces informations à l'apprenant. Le mot de passe ne sera plus affiché après avoir quitté cette page ou actualisé celle-ci.</p>
    <div style={credential}><small>APPRENANT</small><strong>{credentials.fullName}</strong></div>
    <div style={credential}><small>IDENTIFIANT DE CONNEXION</small><strong>{credentials.username}</strong></div>
    <div style={credential}><small>MOT DE PASSE OFFICIEL</small><strong style={{overflowWrap:"anywhere"}}>{credentials.password}</strong></div>
    <div style={credential}><small>ADRESSE E-MAIL ASSOCIÉE</small><strong>{credentials.email}</strong></div>
    <button onClick={copyCredentials} style={{marginTop:14,border:0,borderRadius:10,padding:"12px 16px",background:"#176443",color:"white",fontWeight:700,cursor:"pointer"}}>Copier les identifiants</button>
   </section>}
  </div>
 </main>
}
const field:React.CSSProperties={boxSizing:"border-box",width:"100%",padding:13,border:"1px solid #cbd6e0",borderRadius:10,fontSize:15,color:"#172b42",background:"white"};
const credential:React.CSSProperties={display:"grid",gap:5,padding:"12px 14px",background:"white",border:"1px solid #d6e9df",borderRadius:10,marginTop:10};
