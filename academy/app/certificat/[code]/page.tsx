"use client";
import {useEffect,useState} from "react";
import {useParams, useRouter} from "next/navigation";
import Link from "next/link";
import {supabase} from "../../../lib/supabase";
export default function CertificatePage(){
 const params=useParams();const code=String(params.code);const router=useRouter();const [cert,setCert]=useState<any>(null);const [error,setError]=useState("");
 useEffect(()=>{let active=true;(async()=>{const {data,error}=await supabase.rpc("academy_verify_certificate",{p_code:code});if(!active)return;if(error)setError(error.message);else if(data?.length)setCert(data[0]);else setError("Ce certificat est introuvable ou invalide.")})();return()=>{active=false}},[code]);
 if(error)return <main className="cert-wrap"><p>{error}</p><Link href="/">Retour à VibeTech Academy</Link></main>;
 if(!cert)return <main className="cert-wrap">Vérification du certificat…</main>;
 const verifyUrl=typeof window!=="undefined"?window.location.origin+"/verification/"+encodeURIComponent(code):"";
 const qr="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data="+encodeURIComponent(verifyUrl);
 return <main className="cert-wrap"><nav className="cert-actions"><Link href="/">← VibeTech Academy</Link><button onClick={()=>window.print()}>Imprimer / Enregistrer en PDF</button></nav><article className="certificate"><div className="cert-topline">VIBETECH SOLUTIONS · ACADEMY</div><div className="cert-emblem">VT</div><p className="cert-eyebrow">CERTIFICAT DE RÉUSSITE</p><h1>Certificat de formation</h1><p className="cert-intro">Ce certificat est décerné à</p><h2>{cert.student_name}</h2><p className="cert-intro">pour avoir achevé avec succès le parcours de formation</p><h3>{cert.course_title}</h3><p className="cert-copy">et satisfait aux exigences de progression et de réussite à l’examen final de VibeTech Academy.</p><div className="cert-bottom"><div><span>DÉLIVRÉ LE</span><strong>{new Date(cert.issued_at).toLocaleDateString("fr-FR",{day:"2-digit",month:"long",year:"numeric"})}</strong><span>IDENTIFIANT : {cert.certificate_code}</span></div><div className="cert-qr"><img src={qr} alt="QR code de vérification"/><small>Scanner pour vérifier</small></div><div className="cert-sign"><strong>VibeTech Academy</strong><span>Direction pédagogique</span></div></div><div className="cert-seal">CERTIFIÉ<br/>VIBETECH</div></article>
 <style jsx>{`
 .cert-wrap{min-height:100vh;background:radial-gradient(ellipse at 85% 0%,#e8efff 0,transparent 32%),#f2f5fa;padding:26px;color:#17243b}
 .cert-actions{max-width:1180px;margin:0 auto 18px;display:flex;justify-content:space-between;align-items:center;gap:12px}
 .cert-actions a{color:#315be8;text-decoration:none;font-weight:700}
 .cert-actions button{border:0;border-radius:11px;background:#172b4d;color:white;padding:13px 18px;font-weight:800;cursor:pointer}
 .certificate{position:relative;isolation:isolate;overflow:hidden;max-width:1180px;min-height:760px;margin:auto;background:linear-gradient(135deg,#fff 0%,#fbfcff 68%,#edf3ff 100%);border:10px solid #142747;outline:2px solid #c5a45e;outline-offset:-18px;padding:62px clamp(24px,6vw,82px) 55px;text-align:center;box-shadow:0 22px 65px #14274720}
 .certificate:before{content:"";position:absolute;z-index:-1;inset:17px;border:1px solid #d7bd7b;pointer-events:none}
 .certificate:after{content:"";position:absolute;z-index:-1;width:330px;height:330px;border:1px solid #dce6f5;border-radius:50%;right:-150px;top:-145px;box-shadow:0 0 0 28px #eaf0fa,0 0 0 58px #f2f5fb}
 .cert-topline{letter-spacing:4px;font-size:12px;font-weight:900;color:#243b63}
 .cert-emblem{width:62px;height:62px;border-radius:50%;display:grid;place-items:center;margin:20px auto 15px;background:linear-gradient(145deg,#203b66,#0e1c35);color:#e8cc88;font-weight:900;font-size:20px;box-shadow:0 0 0 5px #f4ead2,0 0 0 7px #c5a45e}
 .cert-eyebrow{letter-spacing:5px;font-size:12px;font-weight:900;color:#a17d37;margin:28px 0 8px}
 .certificate h1{font-family:Georgia,serif;font-size:clamp(34px,5vw,58px);font-weight:500;letter-spacing:1px;margin:10px 0 25px;color:#142747}
 .cert-intro{color:#65728a;font-size:16px;line-height:1.6;margin:12px 0}
 .certificate h2{font-family:Georgia,serif;font-size:clamp(27px,4vw,43px);font-weight:500;color:#a17d37;margin:17px auto 20px;overflow-wrap:anywhere}
 .certificate h3{font-size:clamp(20px,2.5vw,27px);color:#172b4d;margin:12px 0}
 .cert-copy{max-width:650px;margin:18px auto;color:#65728a;line-height:1.7}
 .cert-bottom{display:grid;grid-template-columns:1fr 145px 1fr;gap:22px;align-items:end;text-align:left;margin-top:58px}
 .cert-bottom>div:first-child{display:grid;gap:9px;min-width:0}
 .cert-bottom span{font-size:10px;letter-spacing:1.2px;color:#7b879a;overflow-wrap:anywhere}
 .cert-bottom strong{font-size:14px;color:#172b4d;overflow-wrap:anywhere}
 .cert-qr{text-align:center}
 .cert-qr img{width:108px;height:108px;object-fit:contain;padding:5px;background:#fff;border:1px solid #e4eaf2;border-radius:8px}
 .cert-qr small{display:block;font-size:10px;color:#7b879a;margin-top:5px}
 .cert-sign{display:grid;text-align:center;gap:8px;border-top:1px solid #b9a06b;padding-top:12px}
 .cert-seal{position:absolute;right:7%;top:115px;border:2px solid #c5a45e;border-radius:50%;width:82px;height:82px;display:grid;place-content:center;color:#a17d37;font-size:9px;font-weight:900;line-height:1.5;transform:rotate(12deg);background:#fff9}
 @media(max-width:760px){
  .cert-wrap{padding:12px 10px 24px}
  .cert-actions{align-items:stretch;flex-direction:column;margin-bottom:12px}
  .cert-actions a{font-size:13px;padding:5px 2px}
  .cert-actions button{width:100%;min-height:46px}
  .certificate{min-height:0;border-width:7px;outline-offset:-13px;padding:34px 17px 25px}
  .certificate:before{inset:12px}
  .certificate:after{width:190px;height:190px;right:-110px;top:-100px}
  .cert-topline{font-size:9px;letter-spacing:2px;padding:0 25px}
  .cert-emblem{width:49px;height:49px;font-size:16px;margin:15px auto}
  .cert-eyebrow{font-size:9px;letter-spacing:3px;margin:22px 0 7px}
  .certificate h1{font-size:clamp(27px,8vw,38px);line-height:1.08;margin:10px 0 18px}
  .cert-intro{font-size:13px;margin:10px 0}
  .certificate h2{font-size:clamp(22px,6.4vw,31px);line-height:1.18;margin:14px 0;overflow-wrap:anywhere}
  .certificate h3{font-size:19px;line-height:1.3}
  .cert-copy{font-size:12px;line-height:1.6;margin:13px auto}
  .cert-bottom{grid-template-columns:minmax(0,1fr) 92px;gap:14px;margin-top:28px;align-items:center}
  .cert-bottom span{font-size:8px;letter-spacing:.7px}
  .cert-bottom strong{font-size:11px;line-height:1.4}
  .cert-qr img{width:78px;height:78px}
  .cert-qr small{font-size:8px}
  .cert-sign{grid-column:1/-1;margin:4px 18px 0}
  .cert-seal{right:18px;top:78px;width:49px;height:49px;font-size:6px;border-width:1px}
 }
 @media(max-width:360px){
  .certificate{padding-left:13px;padding-right:13px}
  .cert-topline{font-size:8px;letter-spacing:1.5px}
  .cert-bottom{grid-template-columns:minmax(0,1fr) 78px;gap:8px}
  .cert-qr img{width:68px;height:68px}
  .cert-seal{right:14px;top:72px}
 }
 @media print{
  .cert-wrap{padding:0;background:white}
  .cert-actions{display:none}
  .certificate{box-shadow:none;max-width:none;min-height:100vh;break-inside:avoid}
  @page{size:landscape;margin:8mm}
 }
`}</style></main>
}