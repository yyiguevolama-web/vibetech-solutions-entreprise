import {NextRequest,NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
export const runtime="nodejs";
export const dynamic="force-dynamic";

export async function POST(request:NextRequest){
 try{
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!anon||!service)return NextResponse.json({error:"Service de connexion momentanément indisponible."},{status:503,headers:{"Cache-Control":"no-store"}});
  const body=await request.json();
  const login=typeof body.username==="string"?body.username.trim().toLowerCase():"";
  if(login!=="yyiguevolama")return NextResponse.json({error:"Identifiant administrateur non reconnu."},{status:401,headers:{"Cache-Control":"no-store"}});
  const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:profile,error:profileError}=await admin.from("profiles").select("id,email,username,role").eq("username","yyiguevolama").maybeSingle();
  if(profileError||!profile?.id||!profile.email||profile.role!=="admin")return NextResponse.json({error:"Compte administrateur introuvable ou rôle incorrect."},{status:401,headers:{"Cache-Control":"no-store"}});
  const {data:linkData,error:linkError}=await admin.auth.admin.generateLink({type:"magiclink",email:profile.email});
  const tokenHash=linkData?.properties?.hashed_token;
  if(linkError||!tokenHash||linkData.user?.id!==profile.id)return NextResponse.json({error:"Impossible d’ouvrir la session administrateur."},{status:401,headers:{"Cache-Control":"no-store"}});
  const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:sessionData,error:verifyError}=await auth.auth.verifyOtp({token_hash:tokenHash,type:"magiclink"});
  if(verifyError||!sessionData.session||sessionData.user?.id!==profile.id)return NextResponse.json({error:"La session administrateur n’a pas pu être créée."},{status:401,headers:{"Cache-Control":"no-store"}});
  return NextResponse.json({access_token:sessionData.session.access_token,refresh_token:sessionData.session.refresh_token},{headers:{"Cache-Control":"no-store"}});
 }catch(error:any){
  return NextResponse.json({error:"Connexion impossible. Réessaie."},{status:500,headers:{"Cache-Control":"no-store"}});
 }
}
