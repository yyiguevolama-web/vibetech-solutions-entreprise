import {NextRequest,NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
export const runtime="nodejs";
export async function POST(request:NextRequest){
 try{
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!service)return NextResponse.json({error:"Service momentanément indisponible."},{status:503});
  const body=await request.json();const login=typeof body.login==="string"?body.login.trim().toLowerCase():"";
  if(!login||login.length>254)return NextResponse.json({error:"Identifiant invalide."},{status:400});
  const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const query=admin.from("profiles").select("id,email,full_name,username");
  const {data:profile,error}=login.includes("@")?await query.ilike("email",login).maybeSingle():await query.ilike("username",login).maybeSingle();
  if(!error&&profile?.id){
   const {data:pending}=await admin.from("academy_password_reset_requests").select("id").eq("user_id",profile.id).eq("status","pending").maybeSingle();
   if(!pending)await admin.from("academy_password_reset_requests").insert({user_id:profile.id,email:profile.email,full_name:profile.full_name,username:profile.username,status:"pending"});
  }
  return NextResponse.json({success:true});
 }catch{return NextResponse.json({error:"Impossible d’enregistrer la demande."},{status:500});}
}
