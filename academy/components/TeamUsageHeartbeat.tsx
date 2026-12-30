"use client";
import {useEffect,useState} from "react";
import {supabase} from "../lib/supabase";

function formatTime(seconds:number){const safe=Math.max(0,seconds);const m=Math.floor(safe/60);const s=safe%60;return m+" min"+(s?" "+s+" s":"");}
export default function TeamUsageHeartbeat(){
 const [remaining,setRemaining]=useState<number|null>(null);
 const [notice,setNotice]=useState("");
 useEffect(()=>{
  let stopped=false;
  let interval:ReturnType<typeof setInterval>|undefined;
  const ping=async()=>{
   const {data}=await supabase.auth.getSession();
   const token=data.session?.access_token;
   if(!token){if(!stopped)setNotice("Connecte-toi pour accéder au temps IA.");return;}
   try{
    const response=await fetch("/api/team-usage/heartbeat",{method:"POST",headers:{Authorization:"Bearer "+token},cache:"no-store"});
    const result=await response.json();
    if(stopped)return;
    if(!response.ok||!result.allowed){setRemaining(0);setNotice(result.error||"Accès IA réservé aux membres d'une équipe TEAM active.");return;}
    setRemaining(Number(result.seconds_remaining)||0);
    setNotice("");
   }catch{if(!stopped)setNotice("Impossible de vérifier le temps IA.");}
  };
  const start=()=>{if(interval)clearInterval(interval);void ping();interval=setInterval(()=>{if(document.visibilityState==="visible")void ping();},60000);};
  start();
  const onVisibility=()=>{if(document.visibilityState==="visible")void ping();};
  document.addEventListener("visibilitychange",onVisibility);
  return()=>{stopped=true;if(interval)clearInterval(interval);document.removeEventListener("visibilitychange",onVisibility);};
 },[]);
 return <div style={{display:"flex",alignItems:"center",gap:9,flexWrap:"wrap",padding:"9px 12px",border:"1px solid #d8e2eb",borderRadius:11,background:"#f7fafc",color:"#1c3448",fontSize:13,margin:"10px 0"}}>
  <span aria-hidden="true">⏱️</span>
  <strong>Temps IA aujourd’hui :</strong>
  <span>{remaining===null?"Vérification…":formatTime(remaining)}</span>
  {notice&&<span role="status" style={{color:"#a13c32"}}>{notice}</span>}
  <span style={{color:"#66798a"}}>Quota : 1 heure par jour, par membre.</span>
 </div>;
}
