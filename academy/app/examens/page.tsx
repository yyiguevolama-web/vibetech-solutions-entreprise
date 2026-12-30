"use client";

import {useEffect,useState} from "react";
import Link from "next/link";
import {supabase} from "../../lib/supabase";

type ExamRow={
  course_id:string;
  course_title:string;
  course_description:string|null;
  question_count:number;
  total_lessons:number;
  completed_lessons:number;
  available:boolean;
};

export default function ExamsPage(){
  const [rows,setRows]=useState<ExamRow[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [signedIn,setSignedIn]=useState(false);

  useEffect(()=>{
    let active=true;
    (async()=>{
      const {data:{session}}=await supabase.auth.getSession();
      if(!active)return;
      if(!session){setSignedIn(false);setLoading(false);return;}
      setSignedIn(true);
      const {data,error}=await supabase.rpc("academy_list_final_exams");
      if(!active)return;
      if(error)setError(error.message);
      else setRows((data||[]) as ExamRow[]);
      setLoading(false);
    })();
    return()=>{active=false};
  },[]);

  return <main className="exams-page">
    <header className="exams-header">
      <Link href="/" className="back-link">← Retour à VibeTech Academy</Link>
      <span className="eyebrow">VIBETECH ACADEMY · CERTIFICATION</span>
      <h1>Les examens ouverts</h1>
      <p>Évalue tes compétences avec des examens gratuits, conçus autour des cinq formations officielles.</p>
      <div className="exam-rules"><span>100 % gratuits</span><span>20 questions par examen</span><span>80 % pour réussir</span><span>Certificat gratuit</span></div>
    </header>

    {!signedIn&&!loading&&<section className="exam-notice"><h2>Connecte-toi pour accéder aux examens</h2><p>Les examens sont gratuits et réservés aux apprenants connectés.</p><Link href="/" className="exam-button">Se connecter / Créer un compte</Link></section>}
    {loading&&<p className="loading">Chargement des examens…</p>}
    {error&&<p className="error">Impossible de charger les examens : {error}</p>}
    {signedIn&&!loading&&!error&&<section className="exam-grid">
      {rows.map((exam,i)=>{
        const ready=exam.question_count===20;
        const remaining=Math.max(0,exam.total_lessons-exam.completed_lessons);
        return <article className="exam-card" key={exam.course_id}>
          <div className="exam-card-top"><span>EXAMEN {String(i+1).padStart(2,"0")}</span><span className={ready?"free-tag":"pending-tag"}>{ready?"GRATUIT":"EN PRÉPARATION"}</span></div>
          <div className="exam-icon">✦</div>
          <h2>{exam.course_title}</h2>
          <p>{exam.course_description||"Évalue les compétences acquises dans ce parcours."}</p>
          <div className="exam-meta"><span>20 questions</span><span>Seuil : 80 %</span></div>
          {ready&&<div className="exam-progress"><div><span>Progression des leçons</span><b>{exam.completed_lessons}/{exam.total_lessons}</b></div><i><span style={{width:(exam.total_lessons?Math.min(100,exam.completed_lessons/exam.total_lessons*100):0)+"%"}}/></i></div>}
          {ready&&exam.available?<Link className="exam-button" href={"/examen/"+exam.course_id}>Commencer l’examen gratuit →</Link>
          :ready?<Link className="exam-button secondary" href="/">Terminer les {remaining} leçon(s) restantes</Link>
          :<button className="exam-button secondary" disabled>Questionnaire bientôt disponible</button>}
        </article>;
      })}
      {rows.length===0&&<div className="exam-notice"><h2>Aucune formation publiée</h2><p>Les examens apparaîtront ici lorsque le formateur aura publié et ouvert une session.</p></div>}
    </section>}

    <footer className="exams-footer">Aucun paiement n’est demandé pour passer un examen ou obtenir un certificat. L’abonnement payant concerne uniquement les fonctionnalités IA.</footer>
    <style jsx>{`
      .exams-page{min-height:100vh;background:#f4f7fc;color:#15233b;padding:34px max(20px,calc((100vw - 1160px)/2)) 60px}
      .exams-header{background:linear-gradient(120deg,#0c1c38,#183b68);color:#fff;border-radius:26px;padding:38px 42px;margin-bottom:28px;box-shadow:0 18px 50px #10294a20}
      .back-link{display:inline-block;color:#d7e4ff;text-decoration:none;font-size:14px;margin-bottom:28px}
      .eyebrow{display:block;color:#9fc1ff;font-size:11px;font-weight:900;letter-spacing:2px}
      h1{font-size:clamp(32px,5vw,48px);margin:10px 0}
      .exams-header p{color:#d9e4f5;max-width:680px;line-height:1.7}
      .exam-rules{display:flex;gap:10px;flex-wrap:wrap;margin-top:24px}
      .exam-rules span{border:1px solid #ffffff30;background:#ffffff12;border-radius:30px;padding:9px 13px;font-size:12px;font-weight:700}
      .exam-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:18px}
      .exam-card,.exam-notice{background:white;border:1px solid #e2e9f3;border-radius:20px;padding:24px;box-shadow:0 8px 26px #172d4b0a}
      .exam-card-top{display:flex;justify-content:space-between;align-items:center;font-size:10px;letter-spacing:1.4px;font-weight:900;color:#687891}
      .free-tag,.pending-tag{border-radius:20px;padding:7px 9px;background:#e8f8f0;color:#13734b;letter-spacing:.5px}
      .pending-tag{background:#fff3df;color:#9a5b08}
      .exam-icon{width:46px;height:46px;border-radius:14px;background:#edf3ff;color:#315be8;display:grid;place-items:center;font-size:24px;margin:22px 0 12px}
      .exam-card h2,.exam-notice h2{font-size:20px;line-height:1.35;margin:8px 0}
      .exam-card p,.exam-notice p{color:#65738a;font-size:14px;line-height:1.65;min-height:68px}
      .exam-meta{display:flex;gap:8px;flex-wrap:wrap;margin:18px 0;color:#53637a;font-size:12px;font-weight:700}
      .exam-meta span{background:#f2f5fa;border-radius:8px;padding:7px 9px}
      .exam-progress{margin:16px 0 20px}.exam-progress div{display:flex;justify-content:space-between;font-size:11px;color:#63728a;margin-bottom:8px}
      .exam-progress>i{display:block;height:7px;border-radius:9px;background:#e9eef6;overflow:hidden}
      .exam-progress>i>span{display:block;height:100%;background:#315be8;border-radius:9px}
      .exam-button{display:flex;align-items:center;justify-content:center;text-align:center;width:100%;min-height:46px;border:0;border-radius:12px;background:#315be8;color:white;text-decoration:none;font-size:13px;font-weight:800;padding:12px 14px;cursor:pointer}
      .exam-button.secondary{background:#edf1f7;color:#53637a}.exam-button:disabled{cursor:not-allowed;opacity:.7}
      .exam-notice{max-width:620px;margin:40px auto;text-align:center;padding:34px}
      .loading,.error{padding:20px}.error{color:#a33434;background:#fff0f0;border-radius:12px}
      .exams-footer{text-align:center;color:#748198;font-size:12px;line-height:1.6;margin:32px auto 0;max-width:750px}
      @media(max-width:600px){.exams-page{padding:16px 13px 40px}.exams-header{padding:26px 22px;border-radius:20px}.exam-card{padding:20px}}
    `}</style>
  </main>;
}
