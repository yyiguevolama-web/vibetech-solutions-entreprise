import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function hasVerifiedMfaLevel(token: string) {
  try {
    // The JWT is first validated with Supabase auth.getUser(token).
    // Its signed AAL claim is therefore safe to use for this authorization check.
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
    return payload.aal === "aal2";
  } catch {
    return false;
  }
}

function fail(error:string,status:number){return NextResponse.json({error},{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});}
export async function POST(request:NextRequest){
 try{
  const origin=request.headers.get("origin");
  if(origin){try{if(new URL(origin).origin!==request.nextUrl.origin)return fail("Origine non autorisée.",403);}catch{return fail("Origine invalide.",403);}}
  if(!request.headers.get("content-type")?.toLowerCase().includes("application/json"))return fail("Format invalide.",415);
  const token=(request.headers.get("authorization")||"").replace(/^Bearer /,"");
  if(!token||token.length>8192)return fail("Connexion requise.",401);
  const raw=await request.text();if(raw.length>2048)return fail("Requête trop volumineuse.",413);
  let body:any;try{body=JSON.parse(raw);}catch{return fail("Corps invalide.",400);}
  const memberId=body?.member_id;const fullName=typeof body?.full_name==="string"?body.full_name.trim():"";
  const jobTitle=typeof body?.job_title==="string"?body.job_title:"";
  const titles=["Directeur technique","Chef de projet","Développeur web et mobile","Designer UI/UX","Responsable commercial","Responsable marketing et communication","Responsable administratif et financier","Testeur qualité (QA)","Collaborateur"];
  if(typeof memberId!=="string"||!/^[0-9a-f-]{36}$/i.test(memberId)||fullName.length>120||!titles.includes(jobTitle))return fail("Informations du collaborateur invalides.",400);
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;const pub=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;const secret=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!pub||!secret)return fail("Configuration serveur incomplète.",503);
  const auth=createClient(url,pub,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error}=await auth.auth.getUser(token);if(error||!user)return fail("Session invalide.",401);
  if(!hasVerifiedMfaLevel(token))return fail("Validation MFA administrateur requise.",403);
  const actor=createClient(url,pub,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:"Bearer "+token}}});
  const {data:profile}=await actor.from("profiles").select("role").eq("id",user.id).maybeSingle();
  if(profile?.role!=="admin")return fail("Réservé à l'administrateur.",403);
  const admin=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:target,error:targetError}=await admin.from("profiles").select("id,role,invited").eq("id",memberId).maybeSingle();
  if(targetError||!target||target.role!=="member"||!target.invited)return fail("Collaborateur actif introuvable.",404);
  const {error:updateError}=await admin.from("profiles").update({full_name:fullName||null,job_title:jobTitle}).eq("id",memberId);
  if(updateError)return fail("Modification impossible.",500);
  return NextResponse.json({ok:true},{headers:{"Cache-Control":"no-store"}});
 }catch(e){console.error("Team member update failed",e);return fail("Erreur inattendue.",500);}
}
