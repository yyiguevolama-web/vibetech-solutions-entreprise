import {NextRequest,NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {randomBytes} from "node:crypto";
export const runtime="nodejs";
async function authorize(request:NextRequest){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;const anon=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!anon||!service)throw new Error("Configuration serveur incomplète.");
 const token=(request.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");if(!token)throw new Error("Connexion requise.");
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});const {data:{user},error}=await auth.auth.getUser(token);if(error||!user)throw new Error("Session invalide.");
 const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});const {data:profile}=await admin.from("profiles").select("role").eq("id",user.id).single();
 if(!profile||!["admin","formateur"].includes(profile.role))throw new Error("Accès réservé aux formateurs et administrateurs.");
 return admin;
}
export async function GET(request:NextRequest){
 try{const admin=await authorize(request);const {data,error}=await admin.from("academy_password_reset_requests").select("id,user_id,email,full_name,username,created_at").eq("status","pending").order("created_at",{ascending:true});if(error)throw error;return NextResponse.json({requests:data||[]});}
 catch(error:any){return NextResponse.json({error:error?.message||"Accès refusé."},{status:401});}
}
export async function POST(request:NextRequest){
 try{
  const admin=await authorize(request);const body=await request.json();const id=typeof body.requestId==="string"?body.requestId:"";if(!id)return NextResponse.json({error:"Demande invalide."},{status:400});
  const {data:row,error}=await admin.from("academy_password_reset_requests").select("id,user_id,status").eq("id",id).eq("status","pending").single();if(error||!row)return NextResponse.json({error:"Cette demande n’est plus disponible."},{status:404});
  const password=randomBytes(18).toString("base64url")+"A7!";
  const {error:updateError}=await admin.auth.admin.updateUserById(row.user_id,{password});if(updateError)throw updateError;
  const {error:closeError}=await admin.from("academy_password_reset_requests").update({status:"completed",resolved_at:new Date().toISOString()}).eq("id",id);if(closeError)throw closeError;
  return NextResponse.json({success:true,password});
 }catch(error:any){return NextResponse.json({error:error?.message||"Impossible de réinitialiser le mot de passe."},{status:500});}
}
