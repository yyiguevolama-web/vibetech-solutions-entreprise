"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../../lib/supabase";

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
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.done)) setDone(parsed.done.filter((n: unknown) => Number.isInteger(n) && Number(n) >= 0 && Number(n) < modules.length));
        if (parsed.notes && typeof parsed.notes === "object") setNotes(parsed.notes);
        if (Number.isInteger(parsed.active)) setActive(Math.min(modules.length - 1, Math.max(0, parsed.active)));
      }
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(storageKey, JSON.stringify({ active, done, notes }));
  }, [active, done, notes, ready]);
  useEffect(() => {
    setChat([{role:"assistant",content:"Bonjour ! Je suis ton coach IA VibeTech. Lis la leçon, réalise l’exercice puis partage ton travail. Je vais t’aider à l’améliorer et vérifier le livrable avant de débloquer la suite."}]);
    setCanAdvance(false); setChatError("");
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
      const response=await fetch("/api/assistant",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},body:JSON.stringify({mode:"vibe-course",course:{title:current.title,goal:current.goal,lesson:current.lesson,task:current.task,deliverable:current.deliverable,project:notes[active]||""},messages:next})});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Le coach IA n’a pas pu répondre.");
      const completed=typeof data.reply==="string"&&data.reply.includes("[ETAPE_TERMINEE]");
      setChat(old=>[...old,{role:"assistant",content:String(data.reply).replace("[ETAPE_TERMINEE]","").trim()}]);setCanAdvance(completed);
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
    <header><Link href="/laboratoire/vibe-coding">← Retour au Studio Vibe Coding</Link><span>VIBETECH ACADEMY · PARCOURS PROFESSIONNEL</span></header>
    <section className="intro"><div className="eyebrow">FORMATION GUIDÉE · 12 MODULES</div><h1>De l’idée à la <em>mise en ligne.</em></h1><p>Avance étape par étape sur un même projet. Chaque module te donne une leçon, un exercice et un livrable à produire avant de poursuivre.</p><div className="progress"><span style={{width: progress + "%"}} /></div><small>{done.length} module(s) validé(s) sur 12 · {progress}%</small></section>
    <div className="layout"><nav className="modules"><h2>Ton parcours</h2>{modules.map((m,i)=><button key={m.title} disabled={!canOpen(i)} className={active===i?"selected":done.includes(i)?"completed":""} onClick={()=>setActive(i)}><span>{done.includes(i)?"✓":String(i+1).padStart(2,"0")}</span><b>{m.title}</b><small>{done.includes(i)?"Validé":canOpen(i)?"À travailler":"Verrouillé"}</small></button>)}</nav>
    <article className="lesson"><div className="lessonTop"><span>MODULE {String(active+1).padStart(2,"0")} / 12</span><span>{done.includes(active)?"MODULE VALIDÉ":"EN COURS"}</span></div><h2>{current.title}</h2><p className="goal">{current.goal}</p><h3>Leçon à maîtriser</h3><ol>{current.lesson.map(x=><li key={x}>{x}</li>)}</ol><div className="exercise"><h3>Atelier pratique</h3><p>{current.task}</p><label htmlFor="notes">Ton travail / tes réponses</label><textarea id="notes" value={notes[active]||""} onChange={e=>setNotes(old=>({...old,[active]:e.target.value}))} placeholder="Décris ici ton travail, tes décisions et les résultats obtenus…" /></div><div className="deliverable"><b>Livrable attendu</b><p>{current.deliverable}</p></div><section className="coach"><div className="coachHead"><div><span>✦ COACH IA VIBETECH</span><h3>Ton assistant pédagogique</h3><p>Présente ton travail. L’IA t’accompagne, vérifie l’exercice et le livrable avant de débloquer la suite.</p></div><b>{canAdvance?"✓ Étape validée par l’IA":"Étape en cours"}</b></div><div className="chatMessages">{chat.map((m,i)=><div key={i} className={"bubble "+m.role}><small>{m.role==="assistant"?"COACH IA":"TOI"}</small><p>{m.content}</p></div>)}{sending&&<div className="bubble assistant"><small>COACH IA</small><p>Je réfléchis à ton travail…</p></div>}</div>{chatError&&<p className="chatError">{chatError}</p>}{canAdvance&&<div className="nextHint">Excellent travail ! Écris exactement <strong>suivant</strong> pour passer au module suivant.</div>}<form className="chatForm" onSubmit={sendToCoach}><input value={chatInput} onChange={e=>setChatInput(e.target.value)} placeholder={canAdvance?'Écris « suivant » pour continuer…':'Pose une question ou présente ton travail…'} disabled={sending}/><button disabled={sending||!chatInput.trim()}>{sending?"Envoi…":"Envoyer"}</button></form><p className="coachNote">Le coach IA nécessite une session connectée et une clé OpenAI configurée côté serveur.</p></section><div className="actions"><button className="secondary" disabled={active===0} onClick={()=>setActive(active-1)}>← Précédent</button><button className="primary" disabled={!canAdvance} onClick={()=>setChatInput("suivant")}>Préparer « suivant » →</button></div><p className="footnote">La validation est une déclaration de progression enregistrée sur cet appareil. La validation pédagogique par un formateur et la synchronisation sur ton compte seront ajoutées dans une prochaine étape.</p></article></div>
    <style jsx>{`
      .path{min-height:100vh;background:radial-gradient(ellipse at 15% 0%,#244d8c55,transparent 36%),#071326;color:#eef4ff;padding:0 4vw 50px;font-family:Inter,Arial,sans-serif}header{height:68px;border-bottom:1px solid #ffffff20;display:flex;align-items:center;justify-content:space-between;gap:15px}header a{color:#a9c7f4;text-decoration:none;font-size:12px}header span{font-size:9px;letter-spacing:1.5px;color:#8199bb}.intro{max-width:1200px;margin:48px auto 30px}.eyebrow{color:#86adff;font-size:10px;font-weight:800;letter-spacing:2px}.intro h1{font-size:clamp(38px,6vw,65px);letter-spacing:-3px;margin:14px 0}.intro h1 em{font-style:normal;color:#91aaff}.intro p{color:#a7bad4;max-width:680px;line-height:1.7}.progress{height:8px;background:#1c3453;border-radius:20px;overflow:hidden;margin-top:25px;max-width:500px}.progress span{display:block;height:100%;background:linear-gradient(90deg,#3985ff,#a06bff);border-radius:20px}.intro small{display:block;margin-top:9px;color:#91a6c5;font-size:10px}.layout{max-width:1200px;margin:auto;display:grid;grid-template-columns:290px minmax(0,1fr);gap:20px;align-items:start}.modules,.lesson{border:1px solid #ffffff20;background:#10233b;border-radius:16px;padding:19px}.modules h2{font-size:16px;margin:2px 0 15px}.modules button{width:100%;display:grid;grid-template-columns:30px 1fr;gap:2px 10px;text-align:left;align-items:center;padding:11px 9px;border:1px solid transparent;border-radius:9px;background:transparent;color:#dce8f9;cursor:pointer;margin:3px 0}.modules button:disabled{opacity:.38;cursor:not-allowed}.modules button.selected{background:#1b3d68;border-color:#477dcc}.modules button.completed span{background:#175b50;color:#8bf0c9}.modules button span{grid-row:span 2;width:28px;height:28px;display:grid;place-items:center;border-radius:8px;background:#1a3454;color:#9dbfff;font-size:10px}.modules button b{font-size:11px}.modules button small{font-size:9px;color:#8da6c7}.lesson{padding:28px}.lessonTop{display:flex;justify-content:space-between;color:#8eaff0;font-size:9px;font-weight:800;letter-spacing:1.2px}.lesson h2{font-size:30px;margin:18px 0 8px}.goal{font-size:14px;line-height:1.7;color:#a9bdd8}.lesson h3{font-size:14px;margin:25px 0 12px}.lesson ol{padding-left:22px;color:#c5d3e7;font-size:12px;line-height:2}.exercise,.deliverable{padding:17px;border-radius:12px;background:#0a192c;border:1px solid #ffffff16;margin-top:20px}.exercise h3{margin:0 0 10px}.exercise p,.deliverable p{font-size:12px;line-height:1.7;color:#b4c6df}.exercise label{display:block;font-size:10px;color:#91b5f6;margin:16px 0 7px}.exercise textarea{width:100%;min-height:130px;resize:vertical;border:1px solid #ffffff25;background:#10233b;border-radius:9px;padding:12px;color:white;font:12px/1.6 inherit}.deliverable{background:#172e4d}.deliverable b{font-size:11px;color:#9fc0ff}.deliverable p{margin-bottom:0}.actions{display:flex;justify-content:space-between;gap:12px;margin-top:24px}.actions button{padding:12px 16px;border-radius:9px;border:0;font-size:11px;font-weight:800;cursor:pointer}.actions button:disabled{opacity:.4;cursor:not-allowed}.primary{background:linear-gradient(100deg,#3678f6,#7759e9);color:white}.secondary{background:#203b5e;color:#c6d8f2}.coach{margin-top:24px;padding:18px;border:1px solid #5489dc66;border-radius:13px;background:linear-gradient(145deg,#142d4c,#101d35)}.coachHead{display:flex;justify-content:space-between;gap:12px;align-items:start}.coachHead span{font-size:9px;letter-spacing:1.4px;color:#9bbcff;font-weight:900}.coachHead h3{margin:8px 0;font-size:17px}.coachHead p,.coachNote{font-size:10px;line-height:1.6;color:#9eb2cf}.coachHead>b{font-size:9px;color:#a9c7ff;white-space:nowrap}.chatMessages{display:grid;gap:10px;max-height:390px;overflow:auto;margin:16px 0}.bubble{max-width:92%;padding:12px 14px;border-radius:11px;background:#0a192c;border:1px solid #ffffff16}.bubble.user{justify-self:end;background:#1a3b66}.bubble small{font-size:8px;letter-spacing:1px;color:#8fb5ff;font-weight:900}.bubble p{white-space:pre-wrap;font-size:11px;line-height:1.7;color:#d5e2f4;margin:6px 0 0}.chatForm{display:flex;gap:8px}.chatForm input{flex:1;min-width:0;padding:12px;border-radius:9px;border:1px solid #ffffff25;background:#09182a;color:white;font-size:11px}.chatForm button{padding:0 16px;border:0;border-radius:9px;background:linear-gradient(100deg,#3678f6,#7759e9);color:white;font-size:10px;font-weight:800}.chatForm button:disabled{opacity:.5}.chatError{color:#ffaaaa;font-size:10px}.nextHint{padding:11px;border-radius:9px;background:#17483f;color:#b8f3df;font-size:11px;margin:10px 0}.coachNote{margin-bottom:0}.footnote{font-size:9px;color:#8197b5;line-height:1.6;margin-top:18px}@media(max-width:800px){.layout{grid-template-columns:1fr}.modules{display:grid;grid-template-columns:1fr 1fr;gap:2px}.modules h2{grid-column:1/-1}header span{display:none}.lesson{padding:19px}.lesson h2{font-size:25px}}@media(max-width:480px){.modules{grid-template-columns:1fr}.actions{flex-direction:column}.actions button{width:100%}}
    `}</style>
  </main>;
}
