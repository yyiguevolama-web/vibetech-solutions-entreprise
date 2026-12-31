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
  const anon=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!anon||!service)return NextResponse.json({error:"Service d'accès momentanément indisponible."},{status:503});
  const body=await request.json();
  const fullName=typeof body.fullName==="string"?body.fullName.trim().replace(/\s+/g," "):"";
  if(fullName.length<2||fullName.length>80)return NextResponse.json({error:"Le nom complet doit contenir entre 2 et 80 caractères."},{status:400});
  const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const base=makeBaseUsername(fullName);
  let username=base;
  let suffix=2;
  while(true){
   const {data,error}=await admin.from("profiles").select("id").ilike("username",username).limit(1);
   if(error)return NextResponse.json({error:"Vérification de l'identifiant impossible : "+error.message},{status:500});
   if(!data?.length)break;
   const tail=String(suffix++);
   username=base.slice(0,Math.max(1,32-tail.length))+tail;
   if(suffix>10000)return NextResponse.json({error:"Impossible de générer un identifiant disponible."},{status:409});
  }
  const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:authData,error:authError}=await auth.auth.signInAnonymously();
  if(authError||!authData.user||!authData.session)return NextResponse.json({error:"L'accès sans mot de passe n'est pas activé dans Supabase. Active les connexions anonymes, puis réessaie."},{status:503});
  createdUserId=authData.user.id;
  const {error:profileError}=await admin.from("profiles").upsert({
   id:createdUserId,
   email:null,
   username,
   full_name:fullName,
   role:"member",
   job_title:"Étudiant"
  },{onConflict:"id"});
  if(profileError){
   await admin.auth.admin.deleteUser(createdUserId);
   createdUserId=null;
   return NextResponse.json({error:"L'espace étudiant n'a pas pu être enregistré : "+profileError.message},{status:500});
  }
  return NextResponse.json({
   username,
   access_token:authData.session.access_token,
   refresh_token:authData.session.refresh_token
  },{status:201});
 }catch(error:any){
  if(createdUserId){
   const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
   const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
   if(url&&service){const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});await admin.auth.admin.deleteUser(createdUserId).catch(()=>{});}
  }
  return NextResponse.json({error:error?.message||"Création de l'espace étudiant impossible."},{status:500});
 }
}
