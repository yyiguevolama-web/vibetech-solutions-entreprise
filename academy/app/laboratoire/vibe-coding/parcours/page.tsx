"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../../lib/supabase";
import MonacoCodeEditor from "../../../../components/MonacoCodeEditor";

const modules = [
  { title: "Cadrer le besoin", goal: "Comprendre le problème réel avant de demander du code à l’IA.", lesson: ["Décris la situation actuelle et les difficultés rencontrées.", "Identifie les utilisateurs concernés et leurs besoins.", "Formule un objectif mesurable et les critères de réussite."], task: "Rédige le problème en 5 à 8 lignes, désigne les utilisateurs et définis trois critères de réussite.", deliverable: "Une fiche de cadrage validée." },
  { title: "Rédiger le cahier des charges", goal: "Transformer l’idée en exigences compréhensibles et vérifiables.", lesson: ["Sépare les fonctionnalités indispensables des améliorations futures.", "Décris les parcours utilisateurs et les règles métier.", "Précise les contraintes : appareils, langues, délais et données."], task: "Écris au moins cinq exigences fonctionnelles et trois exigences non fonctionnelles.", deliverable: "Un cahier des charges priorisé." },
  { title: "Concevoir les écrans", goal: "Préparer une expérience utilisateur cohérente avant le développement.", lesson: ["Dessine les écrans principaux et leur hiérarchie.", "Décris la navigation et les états vides, chargements et erreurs.", "Prévois l’affichage mobile et l’accessibilité."], task: "Réalise le plan de trois écrans et décris le parcours principal.", deliverable: "Un mini-maquettage et un parcours utilisateur." },
  { title: "Choisir l’architecture", goal: "Choisir une structure technique proportionnée au besoin.", lesson: ["Identifie les pages, composants et données nécessaires.", "Choisis les technologies selon les contraintes du projet.", "Sépare interface, logique métier et stockage des données."], task: "Propose une architecture simple avec les pages, composants et données.", deliverable: "Un schéma d’architecture argumenté." },
  { title: "Donner des règles à l’IA", goal: "Créer un cadre de collaboration fiable avec l’assistant IA.", lesson: ["Donne à l’IA son rôle, le contexte et les contraintes.", "Demande des changements petits, explicables et vérifiables.", "Exige que l’IA signale ses hypothèses et ne fabrique pas de résultats."], task: "Rédige un prompt système de projet avec règles de qualité et de sécurité.", deliverable: "Le guide d’instructions de l’IA." },
  { title: "Préparer l’environnement avec Git", goal: "Travailler proprement et pouvoir revenir en arrière.", lesson: ["Initialise le projet et organise les fichiers.", "Utilise Git pour enregistrer des étapes cohérentes.", "Ne place jamais de clés secrètes dans le code public."], task: "Prépare l’arborescence et décris les commandes Git de démarrage et de sauvegarde.", deliverable: "Un environnement initialisé et un premier point de sauvegarde." },
  { title: "Construire avec méthode", goal: "Développer progressivement en gardant le contrôle du résultat.", lesson: ["Commence par une version minimale utilisable.", "Construis une fonctionnalité à la fois.", "Relis le code généré et demande des explications avant d’accepter."], task: "Construis le premier parcours fonctionnel, puis note les fichiers modifiés et leur rôle.", deliverable: "Un premier incrément fonctionnel." },
  { title: "Tester et déboguer", goal: "Vérifier le comportement réel et corriger les défauts.", lesson: ["Teste les parcours normaux et les cas limites.", "Reproduis les erreurs avant de demander une correction.", "Vérifie sur mobile et sur plusieurs tailles d’écran."], task: "Établis une liste de dix tests, exécute-les et consigne les résultats.", deliverable: "Un rapport de tests et les corrections associées." },
  { title: "Sécuriser", goal: "Réduire les risques pour les utilisateurs et leurs données.", lesson: ["Valide les données côté serveur lorsque nécessaire.", "Protège les accès et vérifie les permissions.", "Garde les secrets dans des variables d’environnement et limite les données collectées."], task: "Effectue une revue des accès, formulaires, données et secrets de ton application.", deliverable: "Une checklist de sécurité complétée." },
  { title: "Faire valider et publier", goal: "Préparer une version stable et obtenir une validation avant publication.", lesson: ["Présente le résultat au regard du cahier des charges.", "Corrige les défauts bloquants et vérifie la configuration.", "Prépare les informations de publication et un plan de retour arrière."], task: "Réalise une recette finale et liste les éléments à vérifier avant mise en ligne.", deliverable: "Un procès-verbal de recette et une version candidate." },
  { title: "Livrer et assurer le suivi", goal: "Transmettre un projet maintenable et suivre son fonctionnement.", lesson: ["Rédige les consignes d’installation et d’utilisation.", "Documente les limites, dépendances et choix techniques.", "Prévois le suivi des retours et les mises à jour."], task: "Rédige un README, un guide utilisateur court et un plan de maintenance.", deliverable: "Un dossier de livraison." },
  { title: "Présenter son projet", goal: "Expliquer la valeur du produit, les choix et les apprentissages.", lesson: ["Présente le problème, la solution et les utilisateurs.", "Fais une démonstration du parcours principal.", "Explique les limites connues et les prochaines évolutions."], task: "Prépare une présentation de 3 à 5 minutes avec démonstration.", deliverable: "Une démonstration et un bilan de projet." }
];

const storageKey = "vibetech-vibe-course-progress-v1";
const starterSite = `<!doctype html>\n<html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mon projet Vibe Coding</title><style>*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;background:#eef3ff;color:#17233d;min-height:100vh;display:grid;place-items:center;padding:24px}.card{max-width:680px;background:white;padding:40px;border-radius:24px;box-shadow:0 20px 70px #243d7020}.tag{color:#3868e8;font-size:12px;font-weight:bold;letter-spacing:2px}h1{font-size:clamp(32px,6vw,54px);margin:18px 0}p{line-height:1.7;color:#62708a}button{background:#3868e8;color:white;border:0;border-radius:10px;padding:13px 18px;cursor:pointer}</style></head><body><main class="card"><span class="tag">VIBETECH · VIBE CODING</span><h1>Ton idée devient un site web.</h1><p>Décris ton projet au coach IA. Il t’aidera à construire ton site étape par étape.</p><button type="button">Tester mon site</button></main></body></html>`;

function htmlMatchForMessage(reply: string) { return reply.replace(/```(?:html)?[\s\S]*?```/gi, "Le site a été généré et intégré directement dans ton espace de création. Ouvre l’aperçu ou l’éditeur pour le consulter et demander des modifications."); }

export default function VibeCodingPathPage() {
  const [active, setActive] = useState(0);
  const [done, setDone] = useState<number[]>([]);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [ready, setReady] = useState(false);
  const [chat, setChat] = useState<{role:"user"|"assistant";content:string}[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [sending, setSending] = useState(false);
  const [canAdvance, setCanAdvance] = useState(false);
  const [chatError, setChatError] = useState("");
  const [siteCode, setSiteCode] = useState(starterSite);
  const [siteView, setSiteView] = useState<"code"|"preview">("code");
  const [siteCreated, setSiteCreated] = useState(false);
  const [showSite, setShowSite] = useState(false);
  const [suggestedCode, setSuggestedCode] = useState("");
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.done)) setDone(parsed.done.filter((n: unknown) => Number.isInteger(n) && Number(n) >= 0 && Number(n) < modules.length));
        if (parsed.notes && typeof parsed.notes === "object") setNotes(parsed.notes);
        if (Number.isInteger(parsed.active)) setActive(Math.min(modules.length - 1, Math.max(0, parsed.active)));
        const savedSite = localStorage.getItem("vibetech-vibe-student-site");
        if (savedSite && savedSite.includes("<html")) { setSiteCode(savedSite); setSiteCreated(savedSite !== starterSite); }
        const savedChat = localStorage.getItem("vibetech-vibe-chat-v1");
        if (savedChat) {
          const parsedChat = JSON.parse(savedChat);
          if (Array.isArray(parsedChat)) setChat(parsedChat.filter((m: any) => ["user", "assistant"].includes(m?.role) && typeof m?.content === "string"));
        }
      }
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) {
      localStorage.setItem(storageKey, JSON.stringify({ active, done, notes }));
      localStorage.setItem("vibetech-vibe-student-site", siteCode);
      localStorage.setItem("vibetech-vibe-chat-v1", JSON.stringify(chat.slice(-80)));
    }
  }, [active, done, notes, ready, siteCode, chat]);
  useEffect(() => {
    setCanAdvance(false);
    setChatError("");
    setSuggestedCode("");
  }, [active]);
  async function sendToCoach(event?: React.FormEvent) {
    event?.preventDefault();
    const value=chatInput.trim();
    if(!value||sending)return;
    if(value.toLowerCase()==="suivant"){
      if(!canAdvance){setChat(old=>[...old,{role:"user",content:value},{role:"assistant",content:"Pas encore ! Termine d’abord l’exercice avec moi. Je te demanderai d’écrire suivant lorsque ton travail sera suffisant."}]);setChatInput("");return;}
      setDone(old=>old.includes(active)?old:[...old,active]);setChatInput("");setCanAdvance(false);
      if(active<modules.length-1)setActive(active+1);
      else setChat(old=>[...old,{role:"assistant",content:"Félicitations ! Tu as terminé les 12 modules du parcours."}]);
      return;
    }
    const next=[...chat,{role:"user" as const,content:value}];setChat(next);setChatInput("");setSending(true);setChatError("");
    try{
      const {data:{session}}=await supabase.auth.getSession();
      if(!session?.access_token)throw new Error("Connecte-toi à ton compte VibeTech pour utiliser le coach IA.");
      const response=await fetch("/api/assistant",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},body:JSON.stringify({mode:"vibe-course",course:{title:current.title,goal:current.goal,lesson:current.lesson,task:current.task,deliverable:current.deliverable,project:"Travail de l’apprenant : "+(notes[active]||"")+". Code HTML actuel : "+siteCode},messages:next})});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Le coach IA n’a pas pu répondre.");
      const completed=typeof data.reply==="string"&&data.reply.includes("[ETAPE_TERMINEE]");
      const reply=String(data.reply).replace("[ETAPE_TERMINEE]","").trim();
      const htmlMatch=reply.match(/```(?:html)?\s*([\s\S]*?<html[\s\S]*?)```/i);
      if(htmlMatch){const candidate=htmlMatch[1].trim();setSiteCode(candidate);setSiteCreated(true);setSuggestedCode("");setChat(old=>[...old,{role:"assistant",content:"J’ai préparé une première version de ton site. Tu peux maintenant l’ouvrir avec le bouton « Voir mon site », puis me dire ce que tu souhaites améliorer."}]);}
      setChat(old=>[...old,{role:"assistant",content:htmlMatchForMessage(reply)}]);setCanAdvance(completed);
    }catch(error:any){setChatError(error?.message||"Une erreur est survenue.");}finally{setSending(false);}
  }
  const current = modules[active];
  const progress = Math.round(done.length / modules.length * 100);
  const canOpen = (index: number) => index === 0 || done.includes(index - 1) || done.includes(index);
  function validate() {
    setDone(old => old.includes(active) ? old : [...old, active]);
    if (active < modules.length - 1) setActive(active + 1);
  }
  return <main className="path">
    <header><Link href="/laboratoire/vibe-coding">← Retour au laboratoire</Link><div className="brand"><span>✦</span> VIBETECH <small>VIBE CODING</small></div><div className="headerActions">{siteCreated&&<button className="viewSiteButton" onClick={()=>setShowSite(true)}>↗ Voir mon site</button>}<div className="headerProgress">{done.length} / 12 étapes terminées</div></div></header>
    <div className="workspace">
      <aside className="stepsPanel">
        <div className="panelEyebrow">TON PARCOURS</div>
        <h1>Construisons ton projet.</h1>
        <p className="stepsIntro">Avance avec ton coach IA, une étape à la fois.</p>
        <div className="progressTrack"><span style={{width:progress+"%"}}/></div>
        <div className="progressText">{progress}% du parcours</div>
        <nav className="stepsList" aria-label="Étapes de formation">
          {modules.map((m,i)=><button key={m.title} disabled={!canOpen(i)} className={active===i?"selected":done.includes(i)?"completed":""} onClick={()=>setActive(i)}>
            <span className="stepNumber">{done.includes(i)?"✓":String(i+1).padStart(2,"0")}</span><span className="stepName">{m.title}</span><span className="stepState">{done.includes(i)?"Terminé":active===i?"En cours":canOpen(i)?"À venir":"Verrouillé"}</span>
          </button>)}
        </nav>
      </aside>
      <section className="conversation">
        <div className="conversationHeader">
          <div className="moduleIdentity"><span>ÉTAPE {String(active+1).padStart(2,"0")} / 12</span><h2>{current.title}</h2><p>{current.goal}</p></div>
          <div className="coachStatus"><i/> COACH IA ACTIF</div>
        </div>
        <div className="conversationBody">
          <div className="chatMessages">
            {chat.length===0&&<div className="welcome"><div className="welcomeIcon">✦</div><h3>On construit ton projet ensemble.</h3><p>Explique-moi ton idée, même simplement. Je vais te guider dans cette étape, te poser les bonnes questions et construire ton site avec toi, progressivement.</p><div className="suggestion">Commence par me parler de ton idée de projet.</div></div>}
            {chat.map((m,i)=><div key={i} className={"bubble "+m.role}><small>{m.role==="assistant"?"✦ COACH IA":"TOI"}</small><p>{m.content}</p></div>)}
            {sending&&<div className="bubble assistant"><small>✦ COACH IA</small><p>Je réfléchis avec toi…</p><span className="typing"><i/><i/><i/></span></div>}
            <div aria-live="polite"/>
          </div>
          {chatError&&<p className="chatError">{chatError}</p>}
          {canAdvance&&<div className="nextHint"><strong>✓ Étape validée !</strong> Écris « suivant » pour commencer l’étape suivante.</div>}
          <form className="chatForm" onSubmit={sendToCoach}>
            <textarea value={chatInput} onChange={e=>setChatInput(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();void sendToCoach();}}} placeholder={canAdvance?'Écris « suivant » pour continuer…':'Écris ton message au coach IA…'} disabled={sending} rows={2}/>
            <button disabled={sending||!chatInput.trim()} aria-label="Envoyer le message">{sending?"…":"➤"}</button>
          </form>
          <div className="chatFooter"><span>Entrée pour envoyer · Maj + Entrée pour un retour à la ligne</span><span>VibeTech AI · Apprentissage accompagné</span></div>
        </div>
      </section>
    </div>
    <style jsx>{`
      .path{position:relative;isolation:isolate;min-height:100vh;background:linear-gradient(115deg,rgba(13,7,25,.88),rgba(25,10,38,.76) 48%,rgba(8,17,31,.88)),url("https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=2400&q=90") center/cover fixed;color:#eef4ff;padding:0 3vw 28px;font-family:Inter,Arial,sans-serif}
      header{height:66px;border-bottom:1px solid #ffffff1c;display:flex;align-items:center;justify-content:space-between;gap:16px}.headerActions{display:flex;align-items:center;gap:14px}.viewSiteButton{border:1px solid #6b9ff477;background:linear-gradient(100deg,#a855f7,#18bfae);color:white;padding:9px 13px;border-radius:9px;font-size:10px;font-weight:800;cursor:pointer}
      header a{color:#a9c7f4;text-decoration:none;font-size:12px}.brand{font-weight:900;letter-spacing:2px;font-size:12px;color:#e8f1ff}.brand>span{color:#9bbcff;font-size:19px;margin-right:7px}.brand small{display:block;margin:3px 0 0 28px;font-size:8px;letter-spacing:2px;color:#8199bb}.headerProgress{font-size:10px;color:#9eb6d7}
      .workspace{max-width:1540px;height:calc(100vh - 104px);min-height:590px;margin:22px auto 0;display:grid;grid-template-columns:270px minmax(0,1fr);gap:22px;align-items:stretch}
      .stepsPanel,.conversation{min-height:0;border:1px solid rgba(174,204,255,.22);border-radius:18px;background:linear-gradient(145deg,rgba(34,18,48,.82),rgba(12,20,34,.78));backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);overflow:hidden;box-shadow:0 22px 65px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.07)}
      .stepsPanel{padding:25px 17px;display:flex;flex-direction:column;position:relative;border-radius:20px}.stepsPanel:before{content:"";position:absolute;left:0;top:0;width:100%;height:2px;background:linear-gradient(90deg,transparent,#a78bfa,#42e8d2,transparent);opacity:.9}.panelEyebrow{font-size:9px;letter-spacing:2px;color:#c3a5ff;font-weight:900}.stepsPanel h1{font-size:25px;line-height:1.2;letter-spacing:-.8px;margin:11px 0 7px}.stepsIntro{font-size:11px;color:#9eb2cf;line-height:1.6;margin:0}.progressTrack{height:5px;background:#302747;border-radius:10px;overflow:hidden;margin-top:22px}.progressTrack span{display:block;height:100%;background:linear-gradient(90deg,#a855f7,#36d9c5);border-radius:10px}.progressText{font-size:9px;color:#91a6c5;margin:7px 0 14px}
      .stepsList{display:grid;gap:5px;overflow-y:auto;padding-right:3px}.stepsList button{display:grid;grid-template-columns:29px minmax(0,1fr);gap:2px 9px;align-items:center;text-align:left;padding:9px 8px;border:1px solid transparent;border-radius:9px;background:transparent;color:#dce8f9;cursor:pointer}.stepsList button:disabled{opacity:.35;cursor:not-allowed}.stepsList button.selected{background:#49265f;border-color:#a56be8}.stepNumber{grid-row:span 2;width:27px;height:27px;display:grid;place-items:center;border-radius:8px;background:#352444;color:#d7baff;font-size:9px}.completed .stepNumber{background:#14564e;color:#82f5dc}.stepName{font-size:10px;font-weight:750;line-height:1.35}.stepState{font-size:8px;color:#b4a4c9}
      .conversation{display:flex;flex-direction:column;background:linear-gradient(150deg,rgba(39,20,55,.82),rgba(10,23,37,.84));border-radius:20px}.conversationHeader{padding:25px 32px;border-bottom:1px solid rgba(255,255,255,.13);display:flex;align-items:center;justify-content:space-between;gap:15px;background:linear-gradient(90deg,rgba(159,85,210,.18),transparent 70%)}.moduleIdentity>span{font-size:9px;letter-spacing:1.7px;color:#c3a5ff;font-weight:900}.moduleIdentity h2{font-size:21px;margin:7px 0 4px}.moduleIdentity p{font-size:10px;color:#a5b9d4;margin:0;line-height:1.5}.coachStatus{white-space:nowrap;border:1px solid #3c8d7b66;background:#164c4655;color:#a6f5df;padding:8px 10px;border-radius:20px;font-size:8px;letter-spacing:.8px;font-weight:900}.coachStatus i{display:inline-block;width:6px;height:6px;background:#52e6cb;border-radius:50%;margin-right:6px;box-shadow:0 0 9px #52e6cb}
      .conversationBody{display:flex;flex:1;min-height:0;flex-direction:column;padding:24px 32px 18px}.chatMessages{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:16px;padding:10px 9px 20px}.welcome{max-width:590px;margin:auto;text-align:center;padding:34px 30px}.welcomeIcon{width:58px;height:58px;display:grid;place-items:center;border-radius:14px;background:#53316d;color:#ead4ff;font-size:22px;margin:0 auto 14px}.welcome h3{font-size:25px;margin:0 0 10px}.welcome p{font-size:13px;line-height:1.9;color:#a9bdd8}.suggestion{display:inline-block;margin-top:10px;padding:10px 13px;border:1px solid #ffffff20;background:#382747;border-radius:9px;color:#e5d5f6;font-size:10px}
      .bubble{max-width:min(820px,82%);padding:16px 19px;border-radius:13px;background:rgba(18,12,29,.82);border:1px solid rgba(221,180,255,.19);backdrop-filter:blur(10px);align-self:flex-start;box-shadow:0 8px 24px rgba(0,0,0,.12)}.bubble.user{align-self:flex-end;background:#49265f;border-color:#a56be855}.bubble small{font-size:8px;letter-spacing:1px;color:#d5b2ff;font-weight:900}.bubble p{white-space:pre-wrap;font-size:13px;line-height:1.8;color:#d5e2f4;margin:6px 0 0}.typing{display:flex;gap:4px;margin-top:9px}.typing i{width:5px;height:5px;border-radius:50%;background:#d5b2ff;animation:pulse 1s infinite alternate}.typing i:nth-child(2){animation-delay:.2s}.typing i:nth-child(3){animation-delay:.4s}@keyframes pulse{to{opacity:.25;transform:translateY(-3px)}}
      .chatForm{display:flex;align-items:end;gap:12px;padding:14px;border:1px solid rgba(213,170,255,.30);background:rgba(17,11,28,.82);backdrop-filter:blur(14px);border-radius:14px;box-shadow:0 10px 35px rgba(0,0,0,.2)}.chatForm textarea{flex:1;min-width:0;max-height:170px;resize:vertical;border:0;outline:0;background:transparent;color:white;font:12px/1.6 Arial,sans-serif;padding:7px}.chatForm textarea::placeholder{color:#a99ab8}.chatForm button{width:46px;height:46px;flex:0 0 40px;border:0;border-radius:10px;background:linear-gradient(100deg,#a855f7,#18bfae);color:white;font-size:19px;cursor:pointer}.chatForm button:disabled{opacity:.45;cursor:not-allowed}.chatFooter{display:flex;justify-content:space-between;gap:10px;padding:8px 3px 0;color:#a99ab8;font-size:8px}.chatError{color:#ffaaaa;font-size:10px;margin:8px}.nextHint{padding:11px 13px;border-radius:9px;background:#17483d;color:#baf8e8;font-size:11px;margin:0 0 10px}.nextHint strong{margin-right:5px}
      .siteOverlay{position:fixed;z-index:1000;inset:0;background:#020916eF;backdrop-filter:blur(12px);padding:3vh 3vw;display:grid;place-items:center}.siteWindow{width:min(1200px,100%);height:94vh;background:#21152d;border:1px solid #ffffff30;border-radius:15px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 25px 100px #0009}.siteWindowBar{min-height:58px;padding:10px 15px;display:flex;align-items:center;justify-content:space-between;gap:10px;background:#352044;border-bottom:1px solid #ffffff20}.siteWindowBar strong{display:block;font-size:12px}.siteWindowBar span{display:block;font-size:9px;color:#9eb2cf;margin-top:3px}.siteWindowActions{display:flex;gap:8px}.siteWindowActions button{border:1px solid #ffffff24;border-radius:8px;padding:9px 12px;background:#4a2a62;color:#e8f1ff;font-size:10px;cursor:pointer}.siteWindowActions .closeSite{width:34px;padding:0}.siteFrame{width:100%;flex:1;border:0;background:white}\n      @media(max-width:850px){.workspace{height:auto;min-height:calc(100vh - 90px);grid-template-columns:1fr;gap:12px;margin-top:12px}.stepsPanel{padding:15px}.stepsPanel h1{font-size:20px}.stepsList{grid-template-columns:repeat(2,minmax(0,1fr));max-height:210px}.conversation{min-height:520px}.conversationBody{min-height:400px}.stepsIntro{display:none}}
      @media(max-width:520px){.path{padding:0 10px 12px}.conversationHeader{padding:15px}.conversationBody{padding:12px}header{height:58px}.headerActions{gap:7px}.viewSiteButton{padding:7px 8px;font-size:8px}header a{font-size:10px}.headerProgress{font-size:9px}.brand{display:none}.workspace{margin-top:10px;gap:10px}.stepsPanel{padding:12px}.stepsList{grid-template-columns:1fr 1fr;gap:3px}.stepsList button{padding:7px 5px;gap:2px 6px}.stepName{font-size:9px}.stepState{font-size:7px}.conversationHeader{padding:15px}.moduleIdentity h2{font-size:17px}.coachStatus{font-size:7px;padding:7px}.conversationBody{padding:12px}.chatFooter span:last-child{display:none}.bubble{max-width:96%}}
    `}</style>
  </main>;
}
