import {NextRequest,NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";

export const runtime="nodejs";

export async function POST(request:NextRequest){
 try{
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  const publishable=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if(!url||!service||!publishable)return NextResponse.json({error:"Service momentanément indisponible."},{status:503});

  const body=await request.json();
  const login=typeof body.login==="string"?body.login.trim().toLowerCase():"";
  if(!login||login.length>254)return NextResponse.json({error:"Saisis ton identifiant ou ton adresse e-mail."},{status:400});

  const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const query=admin.from("profiles").select("email");
  const {data:profile,error}=login.includes("@")
   ?await query.ilike("email",login).maybeSingle()
   :await query.ilike("username",login).maybeSingle();

  // Toujours renvoyer le même message pour ne pas révéler si un compte existe.
  if(!error&&profile?.email){
   const authClient=createClient(url,publishable,{auth:{persistSession:false,autoRefreshToken:false}});
   const redirectTo=new URL("/",request.nextUrl.origin).toString();
   const {error:sendError}=await authClient.auth.resetPasswordForEmail(profile.email,{redirectTo});
   if(sendError)console.error("Password recovery email error:",sendError.message);
  }
  return NextResponse.json({success:true,message:"Si ce compte existe, un e-mail de réinitialisation vient d’être envoyé."});
 }catch(error){
  console.error("Password reset request failed:",error);
  return NextResponse.json({error:"Impossible de traiter la demande pour le moment."},{status:500});
 }
}
