"use client";
import {useEffect,useState,useCallback} from "react";
import {useParams,useRouter} from "next/navigation";
import Link from "next/link";
import {supabase} from "../../../lib/supabase";
type Question={question:string;options:string[]};
export default function FinalExamPage(){
 const params=useParams(); const router=useRouter(); const courseId=String(params.courseId);
 const [exam,setExam]=useState<any>(null); const [answers,setAnswers]=useState<number[]>(Array(20).fill(-1));
 const [loading,setLoading]=useState(true); const [busy,setBusy]=useState(false); const [error,setError]=useState(""); const [result,setResult]=useState<any>(null); const [attemptId,setAttemptId]=useState(""); const [secondsLeft,setSecondsLeft]=useState<number|null>(null);
 useEffect(()=>{let active=true;(async()=>{
  const {data:{session}}=await supabase.auth.getSession();if(!session){router.replace("/");return;}
  const {data:attempt,error:attemptError}=await supabase.rpc("academy_start_exam_attempt",{p_course_id:courseId});
  if(!active)return;if(attemptError){setError(attemptError.message);setLoading(false);return;}
  setAttemptId(attempt.attempt_id);
  const {data,error}=await supabase.rpc("academy_get_final_exam",{p_course_id:courseId});
  if(!active)return;if(error)setError(error.message);else{setExam(data);const endAt=new Date(attempt.started_at).getTime()+Number(attempt.duration_minutes)*60000;setSecondsLeft(Math.max(0,Math.ceil((endAt-Date.now())/1000)));}
  setLoading(false);
 })();return()=>{active=false};},[courseId,router]);
 const submit=useCallback(async(auto=false)=>{
  if(!auto&&answers.some(a=>a<0)){setError("Réponds aux 20 questions avant de valider.");return;}
  if(busy||result)return;
  setBusy(true);setError("");
  const {data,error}=await supabase.rpc("academy_submit_final_exam",{p_course_id:courseId,p_answers:answers});
  if(error)setError(error.message);
  else if(data.passed){const proposal=await supabase.rpc("academy_submit_job_proposal",{p_course_id:courseId});setResult({...data,jobProposal:proposal.data||null,jobProposalError:proposal.error?.message||null});}
  else setResult(data);
  setBusy(false);
 },[answers,busy,result,courseId]);
 useEffect(()=>{
  if(!attemptId||result)return;
  const tick=()=>setSecondsLeft(prev=>{if(prev===null)return prev;if(prev<=1){window.setTimeout(()=>void submit(true),0);return 0;}return prev-1;});
  const timer=window.setInterval(tick,1000);
  const heartbeat=window.setInterval(()=>{void supabase.rpc("academy_exam_heartbeat",{p_attempt_id:attemptId,p_answers_count:answers.filter(a=>a>=0).length});},15000);
  const onVisibility=()=>{if(document.visibilityState==="hidden")void supabase.rpc("academy_exam_log_event",{p_attempt_id:attemptId,p_event_type:"tab_hidden",p_details:{visibility:document.visibilityState}});};
  const onBlur=()=>void supabase.rpc("academy_exam_log_event",{p_attempt_id:attemptId,p_event_type:"window_blur",p_details:{}});
  const onExit=()=>void supabase.rpc("academy_exam_log_event",{p_attempt_id:attemptId,p_event_type:"page_exit",p_details:{}});
  document.addEventListener("visibilitychange",onVisibility);window.addEventListener("blur",onBlur);window.addEventListener("pagehide",onExit);
  return()=>{window.clearInterval(timer);window.clearInterval(heartbeat);document.removeEventListener("visibilitychange",onVisibility);window.removeEventListener("blur",onBlur);window.removeEventListener("pagehide",onExit);};
 },[attemptId,result,answers,submit]);
 if(loading)return <main className="exam-shell"><p>Préparation de ton examen…</p></main>;
 return <main className="exam-shell"><header><Link href="/">← Retour à VibeTech Academy</Link><span>VIBETECH ACADEMY · ÉVALUATION FINALE</span></header>
 {error&&<div className="exam-alert">{error}</div>}
 {result?<section className="exam-result"><div className="exam-mark">{result.passed?"🏆":"📘"}</div><p className="exam-kicker">RÉSULTAT OFFICIEL</p><h1>{result.passed?"Félicitations !":"Continue tes efforts"}</h1><strong className="exam-score">{result.score}%</strong><p>{result.correct} bonne(s) réponse(s) sur 20. {result.passed?"Tu as réussi l’examen final. Ton certificat est prêt.":"Il faut obtenir au moins 80 %. Revois les leçons puis retente ta chance."}</p>
 {result.passed&&<><div className="job-proposal"><strong>🎯 Proposition de poste provisoire</strong>{result.jobProposal?.proposed_title?<><div className="job-title">{result.jobProposal.proposed_title}</div><p>Ton profil est transmis à l’administration de VibeTech Solutions Entreprise. Statut : <b>{result.jobProposal.status==="approved"?"Validé":result.jobProposal.status==="rejected"?"Refusé":"En attente de validation"}</b>.</p></>:<p>{result.jobProposalError||"La proposition de poste sera disponible après activation du module de validation."}</p>}</div><Link className="exam-primary" href={"/certificat/"+result.certificate_code}>Voir mon certificat</Link></>}
 <Link className="exam-secondary" href="/">Retour à mes formations</Link></section>
 :!exam?<section className="exam-result"><h1>Examen indisponible</h1><p>Le questionnaire de cette formation n’a pas encore été configuré par l’équipe pédagogique.</p><Link className="exam-secondary" href="/">Retour à la plateforme</Link></section>
 :<><section className="exam-intro"><p className="exam-kicker">CERTIFICATION VIBETECH</p><h1>{exam.title||"Examen final"}</h1><p>20 questions · 80 % minimum · Une seule réponse par question</p><p className="exam-timer">Temps restant : {secondsLeft===null?"—":Math.floor(secondsLeft/60).toString().padStart(2,"0")+":"+String(secondsLeft%60).padStart(2,"0")}</p><div className="exam-progress"><i style={{width:(answers.filter(a=>a>=0).length/20*100)+"%"}}/></div><small>{answers.filter(a=>a>=0).length} / 20 réponses sélectionnées</small></section>
 <section className="exam-questions">{(exam.questions as Question[]).map((q,i)=><article className="exam-question" key={i}><div className="exam-question-title"><span>QUESTION {String(i+1).padStart(2,"0")}</span><b>{i+1}/20</b></div><h2>{q.question}</h2><div className="exam-options">{q.options.map((option,j)=><label className={answers[i]===j?"chosen":""} key={j}><input type="radio" name={"q"+i} checked={answers[i]===j} onChange={()=>setAnswers(v=>v.map((a,k)=>k===i?j:a))}/><span>{String.fromCharCode(65+j)}.</span>{option}</label>)}</div></article>)}</section>
 <button className="exam-primary exam-submit" disabled={busy||answers.some(a=>a<0)} onClick={()=>void submit(false)}>{busy?"Correction en cours…":"Soumettre mon examen"}</button></>}
 <style jsx>{`
 .exam-shell{max-width:900px;margin:0 auto;padding:32px 22px 80px;color:#17243b}.exam-shell header{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;border-bottom:1px solid #e4eaf2;padding-bottom:18px;font-size:13px}.exam-shell a{color:#315be8;text-decoration:none}.exam-shell header span,.exam-kicker,.exam-question-title{font-size:11px;letter-spacing:1.5px;font-weight:800;color:#64748b}.exam-intro{padding:42px 0 24px}.exam-timer{display:inline-block;background:#fff2e8;color:#9a4b10;padding:9px 13px;border-radius:9px;font-weight:900}.exam-intro h1,.exam-result h1{font-size:clamp(28px,5vw,42px);margin:8px 0}.exam-progress{height:8px;background:#e9eef7;border-radius:9px;overflow:hidden;margin:22px 0 8px}.exam-progress i{display:block;height:100%;background:#315be8}.exam-question{background:white;border:1px solid #e5eaf2;border-radius:18px;padding:24px;margin:16px 0;box-shadow:0 8px 28px #18345b0a}.exam-question-title{display:flex;justify-content:space-between}.exam-question h2{font-size:19px;line-height:1.45;margin:16px 0}.exam-options{display:grid;gap:10px}.exam-options label{display:flex;align-items:center;gap:12px;padding:13px 14px;border:1px solid #e1e7f0;border-radius:12px;cursor:pointer}.exam-options label.chosen{border-color:#315be8;background:#f2f5ff}.exam-options input{accent-color:#315be8}.exam-options label span{font-weight:800;color:#315be8}.exam-primary,.exam-secondary{display:inline-flex;justify-content:center;align-items:center;border:0;border-radius:12px;padding:14px 20px;font-weight:800;cursor:pointer;text-decoration:none}.exam-primary{background:#315be8;color:white!important}.exam-primary:disabled{opacity:.45;cursor:not-allowed}.exam-secondary{background:#edf1f7;color:#24344e!important;margin-left:10px}.exam-submit{width:100%;margin:18px 0}.exam-alert{padding:14px 16px;border-radius:12px;background:#fff2e8;color:#9a4b10;margin:20px 0}.exam-result{text-align:center;background:white;border:1px solid #e5eaf2;border-radius:22px;padding:48px 24px;margin:45px auto;max-width:650px}.exam-mark{font-size:48px}.exam-score{display:block;font-size:64px;color:#315be8;margin:16px}.exam-result p{line-height:1.7;color:#59677d}.exam-result .exam-primary{margin-top:14px}.job-proposal{max-width:520px;margin:24px auto;padding:18px;border:1px solid #b9c8e3;border-radius:16px;background:#f5f8ff;text-align:left}.job-title{font-size:23px;font-weight:900;color:#315be8;margin:10px 0}.job-proposal p{font-size:14px;margin:6px 0}@media(max-width:600px){.exam-shell{padding:20px 14px 60px}.exam-question{padding:18px}.exam-secondary{margin:10px 0 0}.exam-result{padding:35px 18px}}`}</style></main>
}