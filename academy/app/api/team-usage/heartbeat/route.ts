import {NextRequest,NextResponse} from "next/server";
export const runtime="nodejs";
export async function POST(request:NextRequest){
 const authorization=request.headers.get("authorization")||"";
 const token=authorization.startsWith("Bearer ")?authorization.slice(7):"";
 if(!token)return NextResponse.json({allowed:false,error:"Connecte-toi pour accéder à l’espace TEAM."},{status:401});
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key)return NextResponse.json({allowed:false,error:"Configuration Supabase indisponible."},{status:503});
 const response=await fetch(url+"/rest/v1/rpc/academy_team_track_usage",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:"{}",cache:"no-store"});
 const result=await response.json().catch(()=>({}));
 if(!response.ok)return NextResponse.json({allowed:false,error:"Impossible de vérifier ton accès TEAM."},{status:502});
 if(!result.allowed&&result.reason==="team_required")return NextResponse.json({allowed:false,error:"Tu dois être membre d’un abonnement TEAM actif pour utiliser l’IA."},{status:403});
 if(!result.allowed&&result.reason==="daily_time_limit")return NextResponse.json({allowed:false,error:"Tu as utilisé ton heure quotidienne. Ton accès sera réinitialisé demain."},{status:403});
 return NextResponse.json(result);
}
