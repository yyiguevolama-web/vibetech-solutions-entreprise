import {NextRequest,NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";

export const runtime="nodejs";

function makeBaseUsername(fullName:string){
 const normalized=fullName.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 const parts=normalized.split(/[^a-z0-9]+/).filter(Boolean);
 const first=parts[0]||"etudiant";
 const last=parts.length>1?parts[parts.length-1]:"";
 return (last&&last!==first?first+"."+last:first).slice(0,32).replace(/[.]+$/,"")||"etudiant";
}

export async function POST(request:NextRequest){
 let createdUserId:string|null=null;
 try{
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!service)return NextResponse.json({error:"Service d'inscription momentanément indisponible."},{status:503});
  const body=await request.json();
  const fullName=typeof body.fullName==="string"?body.fullName.trim().replace(/\s+/g," "):"";
  const password=typeof body.password==="string"?body.password:"";
  if(fullName.length<2||fullName.length>80)return NextResponse.json({error:"Le nom complet doit contenir entre 2 et 80 caractères."},{status:400});
  if(password.length<8||password.length>128)return NextResponse.json({error:"Le mot de passe doit contenir entre 8 et 128 caractères."},{status:400});
  const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const base=makeBaseUsername(fullName);
  let username=base;
  let suffix=2;
  while(true){
   const {data,error}=await admin.from("profiles").select("id").ilike("username",username).maybeSingle();
   if(error)return NextResponse.json({error:"Vérification de l'identifiant impossible."},{status:500});
   if(!data)break;
   const tail=String(suffix++);
   username=base.slice(0,Math.max(1,32-tail.length))+tail;
   if(suffix>10000)return NextResponse.json({error:"Impossible de générer un identifiant disponible. Contacte l'administration."},{status:409});
  }
  // Adresse technique interne, non consultée par l'étudiant et non destinée à recevoir des messages.
  const internalEmail=username+"@accounts.vibetech.invalid";
  const {data:userData,error:createError}=await admin.auth.admin.createUser({
   email:internalEmail,
   password,
   email_confirm:true,
   user_metadata:{full_name:fullName,username,account_type:"student"}
  });
  if(createError||!userData.user)return NextResponse.json({error:createError?.message||"Création du compte impossible."},{status:400});
  createdUserId=userData.user.id;
  const {error:profileError}=await admin.from("profiles").update({
   email:internalEmail,
   username,
   full_name:fullName,
   role:"member",
   job_title:"Étudiant"
  }).eq("id",createdUserId);
  if(profileError){
   await admin.auth.admin.deleteUser(createdUserId);
   createdUserId=null;
   return NextResponse.json({error:"Le profil étudiant n'a pas pu être enregistré. Réessaie."},{status:500});
  }
  const anon=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if(!anon){
   await admin.auth.admin.deleteUser(createdUserId);
   createdUserId=null;
   return NextResponse.json({error:"Service de connexion momentanément indisponible."},{status:503});
  }
  const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:sessionData,error:signInError}=await auth.auth.signInWithPassword({email:internalEmail,password});
  if(signInError||!sessionData.session){
   await admin.auth.admin.deleteUser(createdUserId);
   createdUserId=null;
   return NextResponse.json({error:"Compte créé, mais la connexion automatique a échoué. Essaie de te connecter avec ton identifiant."},{status:502});
  }
  return NextResponse.json({
   username,
   access_token:sessionData.session.access_token,
   refresh_token:sessionData.session.refresh_token
  },{status:201});
 }catch(error:any){
  return NextResponse.json({error:error?.message||"Création du compte impossible."},{status:500});
 }
}
