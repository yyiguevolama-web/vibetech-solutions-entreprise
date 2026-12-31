import {NextRequest,NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {randomBytes} from "node:crypto";

export const runtime="nodejs";

function normalizePart(value:string){
 return value.normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"").trim();
}
function makeBaseUsername(fullName:string){
 const parts=fullName.trim().split(/\\s+/).filter(Boolean);
 if(parts.length<2)return normalizePart(parts[0]||"apprenant");
 const first=normalizePart(parts[0]);
 const last=normalizePart(parts[parts.length-1]);
 return [first,last].filter(Boolean).join(".");
}
function makePassword(){
 return randomBytes(18).toString("base64url")+"A7!";
}

export async function POST(request:NextRequest){
 try{
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!anon||!service)return NextResponse.json({error:"Configuration serveur incomplète : vérifie les clés Supabase."},{status:503});
  const authorization=request.headers.get("authorization")||"";
  const token=authorization.startsWith("Bearer ")?authorization.slice(7):"";
  if(!token)return NextResponse.json({error:"Connexion administrateur requise."},{status:401});
  const authClient=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error:userError}=await authClient.auth.getUser(token);
  if(userError||!user)return NextResponse.json({error:"Session invalide. Reconnecte-toi."},{status:401});
  const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:adminProfile,error:profileError}=await admin.from("profiles").select("role").eq("id",user.id).single();
  if(profileError||adminProfile?.role!=="admin")return NextResponse.json({error:"Action réservée à l'administration."},{status:403});
  const body=await request.json();
  const fullName=typeof body.fullName==="string"?body.fullName.trim().replace(/\\s+/g," "):"";
  const email=typeof body.email==="string"?body.email.trim().toLowerCase():"";
  if(fullName.length<3||fullName.length>120)return NextResponse.json({error:"Saisis le nom complet de l'apprenant."},{status:400});
  if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email))return NextResponse.json({error:"Adresse e-mail invalide."},{status:400});
  const base=makeBaseUsername(fullName);
  if(!base)return NextResponse.json({error:"Impossible de créer un identifiant à partir de ce nom."},{status:400});
  let username=base;
  for(let i=1;i<=100;i++){
   const {data:existing,error:lookupError}=await admin.from("profiles").select("id").ilike("username",username).maybeSingle();
   if(lookupError)return NextResponse.json({error:"Vérification de l'identifiant impossible : "+lookupError.message},{status:500});
   if(!existing)break;
   username=base+(i+1).toString().padStart(2,"0");
   if(i===100)return NextResponse.json({error:"Impossible de trouver un identifiant disponible pour ce nom."},{status:409});
  }
  const password=makePassword();
  const {data:created,error:createError}=await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{full_name:fullName,name:fullName,username}});
  if(createError)return NextResponse.json({error:createError.message},{status:400});
  const {error:updateError}=await admin.from("profiles").update({full_name:fullName,username,email}).eq("id",created.user.id);
  if(updateError){
   await admin.auth.admin.deleteUser(created.user.id);
   return NextResponse.json({error:"Profil non enregistré, le compte a été annulé : "+updateError.message},{status:500});
  }
  return NextResponse.json({success:true,student:{fullName,email,username,password}});
 }catch(error:any){
  return NextResponse.json({error:error?.message||"Erreur interne."},{status:500});
 }
}
