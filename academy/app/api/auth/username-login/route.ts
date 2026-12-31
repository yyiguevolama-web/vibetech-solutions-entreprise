import {NextRequest,NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
export const runtime="nodejs";

export async function POST(request:NextRequest){
 try{
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!anon||!service)return NextResponse.json({error:"Service de connexion momentanément indisponible."},{status:503});
  const body=await request.json();
  const login=typeof body.username==="string"?body.username.trim().toLowerCase():"";
  const password=typeof body.password==="string"?body.password:"";
  if(!login||login.length>254||!password)return NextResponse.json({error:"Identifiant ou mot de passe incorrect."},{status:400});
  const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const profileQuery=admin.from("profiles").select("email");
  const {data:profile,error:profileError}=login.includes("@")
    ? await profileQuery.ilike("email",login).maybeSingle()
    : await profileQuery.ilike("username",login).maybeSingle();
  if(profileError||!profile?.email)return NextResponse.json({error:"Identifiant ou mot de passe incorrect."},{status:401});
  const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await auth.auth.signInWithPassword({email:profile.email,password});
  if(error||!data.session)return NextResponse.json({error:"Identifiant ou mot de passe incorrect."},{status:401});
  return NextResponse.json({access_token:data.session.access_token,refresh_token:data.session.refresh_token});
 }catch(error:any){
  return NextResponse.json({error:error?.message||"Connexion impossible."},{status:500});
 }
}
