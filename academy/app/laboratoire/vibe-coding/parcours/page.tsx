"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../../lib/supabase";
import MonacoCodeEditor from "../../../../components/MonacoCodeEditor";
import TeamUsageHeartbeat from "../../../../components/TeamUsageHeartbeat";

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
  const [attachment, setAttachment] = useState<{name:string;text:string}|null>(null);
  const [imageAttachment, setImageAttachment] = useState<{name:string;mediaType:string;data:string;preview:string}|null>(null);
  const [publishing, setPublishing] = useState(false);
  const [publishedUrl, setPublishedUrl] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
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
  async function importChatFile(file?: File) {
    if (!file) return;
    const imageTypes = ["image/png","image/jpeg","image/webp","image/gif"];
    if (imageTypes.includes(file.type)) {
      if (file.size > 5 * 1024 * 1024) { setChatError("Image trop volumineuse. Limite : 5 Mo."); return; }
      try {
        const data = await new Promise<string>((resolve,reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(",")[1] || ""); reader.onerror = reject; reader.readAsDataURL(file); });
        setImageAttachment({name:file.name,mediaType:file.type,data,preview:URL.createObjectURL(file)}); setAttachment(null); setChatError("");
      } catch { setChatError("Impossible de lire cette image sur cet appareil."); }
      return;
    }
    const allowed = /\.(txt|md|html|htm|css|js|jsx|ts|tsx|json|csv|py|sql|xml|yaml|yml)$/i.test(file.name);
    if (!allowed) { setChatError("Format non pris en charge. Ajoute un fichier texte/code ou une image PNG, JPG, WEBP ou GIF. PDF et Word ne sont pas encore pris en charge."); return; }
    if (file.size > 100 * 1024) { setChatError("Le fichier est trop volumineux. Limite : 100 Ko par fichier."); return; }
    try { const text = await file.text(); setAttachment({name:file.name,text}); setImageAttachment(null); setChatError(""); }
    catch { setChatError("Impossible de lire ce fichier sur cet appareil."); }
  }
  async function publishSite() {
    if (!siteCode.trim() || !siteCode.toLowerCase().includes("<html")) { setChatError("Le code HTML du site n’est pas prêt à être publié."); return; }
    setPublishing(true); setChatError("");
    try {
      const {data:{session}} = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Connecte-toi pour publier ton site.");
      const response = await fetch("/api/vibe-sites", {method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},body:JSON.stringify({title:current.title,html:siteCode})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "La publication a échoué.");
      const url = window.location.origin + "/sites/" + data.slug;
      setPublishedUrl(url);
      try { await navigator.clipboard.writeText(url); } catch {}
    } catch (error:any) { setChatError(error?.message || "Impossible de publier le site."); }
    finally { setPublishing(false); }
  }
  async function sendToCoach(event?: React.FormEvent) {
    event?.preventDefault();
    const value=chatInput.trim();
    if((!value&&!attachment&&!imageAttachment)||sending)return;
    if(value.toLowerCase()==="suivant"){
      if(!canAdvance){setChat(old=>[...old,{role:"user",content:value},{role:"assistant",content:"Pas encore ! Termine d’abord l’exercice avec moi. Je te demanderai d’écrire suivant lorsque ton travail sera suffisant."}]);setChatInput("");return;}
      setDone(old=>old.includes(active)?old:[...old,active]);setChatInput("");setCanAdvance(false);
      if(active<modules.length-1)setActive(active+1);
      else setChat(old=>[...old,{role:"assistant",content:"Félicitations ! Tu as terminé les 12 modules du parcours."}]);
      return;
    }
    const messageContent = value + (attachment ? "\\n\\n[FICHIER IMPORTÉ : "+attachment.name+"]\\n"+attachment.text+"\\n[FIN DU FICHIER]" : "") + (imageAttachment ? "\\n[IMAGE JOINTE : "+imageAttachment.name+"]" : "");
    const next=[...chat,{role:"user" as const,content:messageContent}];setChat(next);setChatInput("");setAttachment(null);if(imageAttachment){URL.revokeObjectURL(imageAttachment.preview);setImageAttachment(null);}setSending(true);setChatError("");
    try{
      const {data:{session}}=await supabase.auth.getSession();
      if(!session?.access_token)throw new Error("Connecte-toi à ton compte VibeTech pour utiliser le coach IA.");
      const response=await fetch("/api/assistant",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},body:JSON.stringify({mode:"vibe-course",course:{title:current.title,goal:current.goal,lesson:current.lesson,task:current.task,deliverable:current.deliverable,project:"Travail de l’apprenant : "+(notes[active]||"")+". Code HTML actuel : "+siteCode},messages:next,images:imageAttachment?[{mediaType:imageAttachment.mediaType,data:imageAttachment.data}]:[]})});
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
    <header><Link href="/laboratoire/vibe-coding">← Retour au laboratoire</Link><div className="brand"><span>✦</span> VIBETECH <small>VIBE CODING</small></div><div className="headerActions">{siteCreated&&<><button className="viewSiteButton" onClick={()=>setShowSite(true)}>↗ Voir mon site</button><button className="publishButton" onClick={publishSite} disabled={publishing}>{publishing?"Publication…":"↗ Publier mon site"}</button></>}{publishedUrl&&<a className="publishedLink" href={publishedUrl} target="_blank" rel="noreferrer">Site en ligne ↗</a>}<div className="headerProgress">{done.length} / 12 étapes terminées</div></div></header>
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
            {chat.map((m,i)=><div key={i} className={"bubble "+m.role}><div className="bubbleTop"><small>{m.role==="assistant"?"✦ COACH IA":"TOI"}</small><button type="button" className="deleteMessage" onClick={()=>setChat(old=>old.filter((_,index)=>index!==i))} aria-label="Supprimer ce message" title="Supprimer ce message">×</button></div><p>{m.content}</p></div>)}
            {sending&&<div className="bubble assistant"><small>✦ COACH IA</small><p>Je réfléchis avec toi…</p><span className="typing"><i/><i/><i/></span></div>}
            <div aria-live="polite"/>
          </div>
          {chatError&&<p className="chatError">{chatError}</p>}
          {canAdvance&&<div className="nextHint"><strong>✓ Étape validée !</strong> Écris « suivant » pour commencer l’étape suivante.</div>}
          <>{attachment&&<div className="attachmentChip"><span>📎 {attachment.name}</span><button type="button" onClick={()=>setAttachment(null)} aria-label="Retirer le fichier">×</button></div>}{imageAttachment&&<div className="attachmentChip"><span>🖼️ {imageAttachment.name} · image jointe</span><img src={imageAttachment.preview} alt="Aperçu de l’image jointe" style={{width:48,height:38,objectFit:"cover",borderRadius:5}}/><button type="button" onClick={()=>{URL.revokeObjectURL(imageAttachment.preview);setImageAttachment(null);}} aria-label="Retirer l’image">×</button></div>}</>
          <form className="chatForm" onSubmit={sendToCoach}>
            <input ref={fileInputRef} type="file" hidden accept=".txt,.md,.html,.htm,.css,.js,.jsx,.ts,.tsx,.json,.csv,.py,.sql,.xml,.yaml,.yml,.png,.jpg,.jpeg,.webp,.gif,image/png,image/jpeg,image/webp,image/gif" onChange={e=>void importChatFile(e.target.files?.[0])}/>
            <button type="button" className="attachButton" aria-label="Importer un fichier" title="Importer un fichier" onClick={()=>fileInputRef.current?.click()}>📎</button>
            <textarea value={chatInput} onChange={e=>setChatInput(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();void sendToCoach();}}} placeholder={canAdvance?'Écris « suivant » pour continuer…':'Écris ton message au coach IA…'} disabled={sending} rows={2}/>
            <button disabled={sending||(!chatInput.trim()&&!attachment&&!imageAttachment)} aria-label="Envoyer le message">{sending?"…":"➤"}</button>
          </form>
          <div className="chatFooter"><span>Entrée pour envoyer · Maj + Entrée pour un retour à la ligne</span><span>VibeTech AI · Apprentissage accompagné</span></div>
        </div>
      </section>
    </div>
    {showSite && <div className="siteOverlay" onClick={() => setShowSite(false)}>
      <section className="siteWindow" role="dialog" aria-modal="true" aria-label="Aperçu de mon site" onClick={event => event.stopPropagation()}>
        <div className="siteWindowBar">
          <div><strong>Mon site · Aperçu en direct</strong><span>Visualisation de la dernière version générée par ton coach IA</span></div>
          <div className="siteWindowActions">
            <button type="button" onClick={() => setSiteView("preview")}>Voir le site</button>
            <button type="button" onClick={() => setSiteView("code")}>Voir le code</button>
            <button type="button" className="closeSite" aria-label="Fermer l’aperçu" onClick={() => setShowSite(false)}>✕</button>
          </div>
        </div>
        {siteView === "preview"
          ? <iframe title="Aperçu de mon site" className="siteFrame" sandbox="allow-scripts allow-forms allow-modals" srcDoc={siteCode} />
          : <pre style={{flex:1,overflow:"auto",margin:0,padding:20,background:"#111827",color:"#e5e7eb",fontSize:12,lineHeight:1.6,whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{siteCode}</pre>}
      </section>
    </div>}
    <style jsx>{`

      .path{min-height:100vh;background:#f6f7f9;color:#20242b;padding:0 28px 28px;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
      .path,.path h1,.path h2,.path h3,.path p,.path span,.path small,.path label,.path a,.path strong{color:#20242b}.path .stepsIntro,.path .progressText,.path .stepState,.path .moduleIdentity p,.path .chatFooter,.path header a{color:#59636f}.path .bubble p{color:#26313d}.path .bubble.user p,.path .bubble.user small,.path .viewSiteButton,.path .siteWindowActions button{color:#fff}.path .chatForm textarea{color:#20242b}.path .chatForm textarea::placeholder{color:#68727e;opacity:1}.path .chatError{color:#b4232c}.path .nextHint{color:#245b38}.path .nextHint strong{color:#245b38}
      header{height:72px;max-width:1680px;margin:auto;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e5e7eb;gap:18px}
      header a{font-size:12px;color:#68717d;text-decoration:none;font-weight:600}
      .brand{font-size:13px;letter-spacing:1.8px;font-weight:900;color:#171a20}.brand>span{display:inline-grid;place-items:center;width:29px;height:29px;margin-right:8px;border-radius:9px;background:#171a20;color:#fff;font-size:16px}.brand small{display:block;margin:2px 0 0 39px;font-size:8px;letter-spacing:2px;color:#9299a3}
      .headerActions{display:flex;align-items:center;gap:14px}.headerProgress{font-size:11px;color:#7b8490;font-weight:650}
      .viewSiteButton{border:0;background:#171a20;color:#fff;padding:11px 16px;border-radius:9px;font-size:11px;font-weight:750;cursor:pointer;box-shadow:0 3px 8px #171a201c}
      .publishButton{border:0;background:#146c43;color:#fff;padding:11px 14px;border-radius:9px;font-size:11px;font-weight:750;cursor:pointer}.publishButton:disabled{opacity:.55;cursor:wait}.publishedLink{font-size:10px;color:#146c43;text-decoration:underline;font-weight:700}.attachmentChip{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 8px;padding:8px 11px;border:1px solid #dce3eb;background:#f5f8fc;border-radius:8px;font-size:11px;color:#334155}.attachmentChip button{border:0;background:transparent;color:#64748b;font-size:18px;cursor:pointer}.chatForm .attachButton{width:40px;height:40px;flex:0 0 40px;background:#eef1f4;color:#293443;font-size:17px;border-radius:9px}\n      .workspace{max-width:1680px;height:calc(100vh - 106px);min-height:620px;margin:18px auto 0;display:grid;grid-template-columns:292px minmax(0,1fr);gap:16px}
      .stepsPanel,.conversation{min-height:0;background:#fff;border:1px solid #e5e7eb;border-radius:15px;overflow:hidden;box-shadow:0 8px 28px #1b24300a}
      .stepsPanel{padding:22px 17px;display:flex;flex-direction:column}.panelEyebrow{font-size:9px;letter-spacing:1.7px;color:#8a929d;font-weight:850}.stepsPanel h1{font-size:21px;line-height:1.25;letter-spacing:-.6px;margin:10px 0 6px;color:#1c222b}.stepsIntro{font-size:11px;color:#858d98;line-height:1.6;margin:0}
      .progressTrack{height:5px;background:#eef0f2;border-radius:8px;overflow:hidden;margin-top:20px}.progressTrack span{display:block;height:100%;background:#262c35;border-radius:8px}.progressText{font-size:9px;color:#8a929d;margin:8px 0 14px;font-weight:650}
      .stepsList{display:grid;gap:4px;overflow-y:auto;padding-right:3px}.stepsList button{display:grid;grid-template-columns:30px minmax(0,1fr);gap:2px 9px;align-items:center;text-align:left;padding:9px 8px;border:1px solid transparent;border-radius:9px;background:transparent;color:#343b45;cursor:pointer;transition:background .18s,border-color .18s}.stepsList button:not(:disabled):hover{background:#f7f8fa}.stepsList button:disabled{opacity:.42;cursor:not-allowed}.stepsList button.selected{background:#f1f3f5;border-color:#e1e4e8}.stepNumber{grid-row:span 2;width:27px;height:27px;display:grid;place-items:center;border-radius:8px;background:#f0f2f4;color:#69727e;font-size:9px;font-weight:750}.completed .stepNumber{background:#e6f2ea;color:#36734b}.stepName{font-size:10px;font-weight:700;line-height:1.35}.stepState{font-size:8px;color:#929aa4}
      .conversation{display:flex;flex-direction:column}.conversationHeader{min-height:82px;padding:17px 25px;border-bottom:1px solid #eceef1;display:flex;align-items:center;justify-content:space-between;gap:15px;background:#fff}.moduleIdentity>span{font-size:9px;letter-spacing:1.4px;color:#929aa4;font-weight:850}.moduleIdentity h2{font-size:18px;letter-spacing:-.35px;margin:5px 0 3px;color:#20242b}.moduleIdentity p{font-size:10px;color:#858d98;margin:0;line-height:1.5}.coachStatus{white-space:nowrap;border:1px solid #e5e8eb;background:#fafbfc;color:#69727e;padding:8px 11px;border-radius:7px;font-size:8px;letter-spacing:.7px;font-weight:850}.coachStatus i{display:inline-block;width:6px;height:6px;background:#20a46b;border-radius:50%;margin-right:7px}
      .conversationBody{display:flex;flex:1;min-height:0;flex-direction:column;padding:20px 25px 16px;background:linear-gradient(180deg,#fff 0%,#fcfcfd 100%)}.chatMessages{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:17px;padding:10px 8px 22px}
      .welcome{max-width:620px;margin:auto;text-align:center;padding:35px 30px}.welcomeIcon{width:54px;height:54px;display:grid;place-items:center;border-radius:15px;background:#1d232c;color:#fff;font-size:22px;margin:0 auto 16px;box-shadow:0 8px 22px #1d232c24}.welcome h3{font-size:25px;letter-spacing:-.8px;margin:0 0 10px;color:#20242b}.welcome p{font-size:13px;line-height:1.85;color:#77808b}.suggestion{display:inline-block;margin-top:12px;padding:10px 14px;border:1px solid #e6e8eb;background:#f8f9fa;border-radius:8px;color:#626c78;font-size:10px}
      .bubble{max-width:min(850px,84%);padding:15px 18px;border-radius:12px;background:#f6f7f8;border:1px solid #eceef0;align-self:flex-start}.bubble.user{align-self:flex-end;background:#20252d;border-color:#20252d;border-bottom-right-radius:4px}.bubbleTop{display:flex;align-items:center;justify-content:space-between;gap:14px}.bubble small{font-size:8px;letter-spacing:1px;color:#89929d;font-weight:850}.bubble.user small{color:#b8c0ca}.deleteMessage{width:22px;height:22px;border:0;border-radius:6px;background:transparent;color:#8b929b;font-size:17px;line-height:1;cursor:pointer;opacity:.65}.deleteMessage:hover{background:#e8ebef;color:#b4232c;opacity:1}.bubble.user .deleteMessage{color:#d4d9df}.bubble.user .deleteMessage:hover{background:#414853;color:#fff}.bubble p{white-space:pre-wrap;font-size:13px;line-height:1.75;color:#343b45;margin:6px 0 0}.bubble.user p{color:#fff}.typing{display:flex;gap:4px;margin-top:9px}.typing i{width:5px;height:5px;border-radius:50%;background:#89929d;animation:pulse 1s infinite alternate}.typing i:nth-child(2){animation-delay:.2s}.typing i:nth-child(3){animation-delay:.4s}@keyframes pulse{to{opacity:.25;transform:translateY(-3px)}}
      .chatForm{display:flex;align-items:end;gap:10px;padding:10px 11px;border:1px solid #dfe3e7;background:#fff;border-radius:12px;box-shadow:0 5px 18px #20242b0a}.chatForm:focus-within{border-color:#9aa3ae;box-shadow:0 0 0 3px #aeb6c01c}.chatForm textarea{flex:1;min-width:0;max-height:170px;resize:vertical;border:0;outline:0;background:transparent;color:#20242b;font:13px/1.6 inherit;padding:8px}.chatForm textarea::placeholder{color:#a0a7b0}.chatForm button{width:42px;height:42px;flex:0 0 42px;border:0;border-radius:9px;background:#20252d;color:white;font-size:18px;cursor:pointer}.chatForm button:disabled{opacity:.35;cursor:not-allowed}.chatFooter{display:flex;justify-content:space-between;gap:10px;padding:9px 3px 0;color:#9aa1aa;font-size:8px}.chatError{color:#c33b42;font-size:10px;margin:8px}.nextHint{padding:11px 13px;border-radius:8px;background:#edf6ef;color:#39704b;font-size:11px;margin:0 0 10px}.nextHint strong{margin-right:5px}
      .siteOverlay{position:fixed;z-index:1000;inset:0;background:#11151be8;backdrop-filter:blur(10px);padding:3vh 3vw;display:grid;place-items:center}.siteWindow{width:min(1320px,100%);height:94vh;background:#f7f8f9;border:1px solid #d8dce2;border-radius:14px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 25px 100px #0006}.siteWindowBar{min-height:58px;padding:10px 15px;display:flex;align-items:center;justify-content:space-between;gap:10px;background:#fff;border-bottom:1px solid #e5e7eb}.siteWindowBar strong{display:block;font-size:12px}.siteWindowBar span{display:block;font-size:9px;color:#858d98;margin-top:3px}.siteWindowActions{display:flex;gap:8px}.siteWindowActions button{border:1px solid #e1e4e8;border-radius:8px;padding:9px 12px;background:#20252d;color:#fff;font-size:10px;cursor:pointer}.siteWindowActions .closeSite{width:34px;padding:0}.siteFrame{width:100%;flex:1;border:0;background:white}
      @media(max-width:850px){.path{padding:0 14px 18px}.workspace{height:auto;min-height:0;display:flex;flex-direction:column;gap:11px;margin-top:12px}.stepsPanel{padding:14px}.stepsPanel h1{font-size:19px}.stepsIntro{display:block}.stepsList{display:flex;gap:7px;overflow-x:auto;overflow-y:hidden;padding:2px 1px 8px;scroll-snap-type:x mandatory}.stepsList button{flex:0 0 176px;min-height:52px;padding:8px;scroll-snap-align:start;background:#fafbfc;border-color:#eceef0}.conversation{height:calc(100dvh - 260px);min-height:420px}.conversationHeader{padding:15px 17px}.conversationBody{padding:12px 15px 13px}.chatMessages{padding:8px 2px 16px;gap:12px}.welcome{padding:24px 14px}.welcome h3{font-size:21px}.welcome p{font-size:12px;line-height:1.7}.bubble{max-width:90%;padding:13px 15px}.bubble p{font-size:13px;line-height:1.65;overflow-wrap:anywhere}.chatForm{gap:8px;padding:8px}.chatForm textarea{font-size:16px;min-height:48px;padding:8px}.chatForm button{width:42px;height:42px;flex-basis:42px}.siteOverlay{padding:0}.siteWindow{width:100%;height:100dvh;border-radius:0}}
      @media(max-width:520px){.path{padding:0 8px calc(9px + env(safe-area-inset-bottom))}header{height:auto;min-height:56px;gap:7px;flex-wrap:wrap}.brand{display:none}header a{font-size:10px}.headerActions{margin-left:auto;gap:7px}.viewSiteButton{padding:8px 10px;font-size:9px}.headerProgress{font-size:9px;white-space:nowrap}.workspace{margin-top:9px;gap:9px}.stepsPanel{padding:11px}.panelEyebrow{font-size:8px}.stepsPanel h1{font-size:17px;margin:6px 0 3px}.stepsIntro{font-size:9px}.stepsList button{flex-basis:158px;min-height:48px;grid-template-columns:25px minmax(0,1fr);gap:2px 7px;padding:7px}.stepNumber{width:24px;height:24px}.stepName{font-size:9px}.stepState{font-size:7px}.conversation{height:calc(100dvh - 240px);min-height:380px}.conversationHeader{padding:11px 12px;align-items:flex-start}.moduleIdentity>span{font-size:8px}.moduleIdentity h2{font-size:15px;margin:5px 0 3px}.moduleIdentity p{font-size:9px}.coachStatus{font-size:0;padding:8px;flex:0 0 auto}.coachStatus i{margin:0;width:7px;height:7px}.conversationBody{padding:8px 9px 9px}.welcome{padding:18px 7px}.welcomeIcon{width:44px;height:44px;margin-bottom:11px}.welcome h3{font-size:18px}.welcome p{font-size:11px}.suggestion{font-size:9px;line-height:1.5}.bubble{max-width:95%;padding:10px 11px;border-radius:10px}.bubble small{font-size:7px}.bubble p{font-size:12px;line-height:1.6}.chatForm{gap:6px;padding:7px}.chatForm textarea{font-size:16px;min-height:44px;max-height:120px;padding:7px}.chatForm button{width:39px;height:39px;flex-basis:39px}.chatFooter{padding-top:6px;font-size:7px}.chatFooter span:last-child{display:none}.nextHint{font-size:10px;padding:9px}.siteWindowBar{min-height:54px}.siteWindowActions button{padding:8px 9px;font-size:9px}}
      @media(max-height:650px) and (max-width:850px){.conversation{height:calc(100dvh - 205px);min-height:330px}.stepsPanel{padding-top:9px;padding-bottom:8px}.stepsPanel h1{margin-top:4px}.stepsList button{min-height:44px}}
    

      /* Mobile-first refinements: readable, touch-friendly and keyboard-safe */
      @media(max-width:850px){
        .path{padding:0 12px calc(14px + env(safe-area-inset-bottom));}
        header{height:auto;min-height:62px;padding:9px 0;gap:10px;align-items:center;}
        header a{font-size:12px;line-height:1.35;max-width:42%;}
        .brand{font-size:11px;letter-spacing:1px;white-space:nowrap;}
        .brand>span{width:27px;height:27px;margin-right:5px;}
        .brand small{font-size:7px;letter-spacing:1.4px;margin-left:32px;}
        .headerActions{gap:9px;min-width:0;}
        .viewSiteButton{padding:10px 12px;font-size:11px;min-height:40px;white-space:nowrap;}
        .headerProgress{font-size:10px;white-space:nowrap;}
        .workspace{margin:12px auto 0;height:auto;min-height:0;display:flex;flex-direction:column;gap:12px;}
        .stepsPanel{padding:14px 14px 12px;border-radius:13px;gap:0;}
        .panelEyebrow{font-size:9px;letter-spacing:1.5px;}
        .stepsPanel h1{font-size:19px;line-height:1.25;margin:7px 0 4px;}
        .stepsIntro{font-size:11px;line-height:1.45;margin:0 0 10px;}
        .progressTrack{height:6px;}
        .progressText{font-size:10px;margin:5px 0 9px;}
        .stepsList{display:flex;gap:8px;overflow-x:auto;overflow-y:hidden;padding:3px 1px 8px;scroll-snap-type:x mandatory;scrollbar-width:thin;-webkit-overflow-scrolling:touch;}
        .stepsList button{flex:0 0 176px;min-height:58px;padding:9px 10px;scroll-snap-align:start;grid-template-columns:29px minmax(0,1fr);gap:3px 8px;border-radius:10px;}
        .stepNumber{width:28px;height:28px;font-size:10px;grid-row:1 / span 2;}
        .stepName{font-size:11px;line-height:1.25;align-self:end;}
        .stepState{font-size:9px;line-height:1.2;align-self:start;}
        .conversation{height:min(66dvh,680px);min-height:440px;display:flex;flex-direction:column;border-radius:14px;}
        .conversationHeader{padding:14px 15px;gap:10px;align-items:center;}
        .moduleIdentity{min-width:0;}
        .moduleIdentity>span{font-size:9px;letter-spacing:1.1px;}
        .moduleIdentity h2{font-size:18px;line-height:1.25;margin:5px 0 4px;}
        .moduleIdentity p{font-size:11px;line-height:1.4;margin:0;}
        .coachStatus{font-size:9px;padding:8px 9px;white-space:nowrap;flex:0 0 auto;}
        .conversationBody{flex:1;min-height:0;padding:10px 12px 9px;display:flex;flex-direction:column;}
        .chatMessages{flex:1;min-height:0;overflow-y:auto;padding:5px 2px 13px;gap:11px;-webkit-overflow-scrolling:touch;}
        .welcome{padding:22px 12px;}
        .welcomeIcon{width:48px;height:48px;margin-bottom:12px;}
        .welcome h3{font-size:20px;line-height:1.3;}
        .welcome p{font-size:13px;line-height:1.65;}
        .suggestion{font-size:11px;line-height:1.55;}
        .bubble{max-width:94%;padding:12px 13px;border-radius:12px;}
        .bubble small,.bubbleTop small{font-size:9px;}
        .bubble p{font-size:13px;line-height:1.65;overflow-wrap:anywhere;}
        .chatForm{flex:0 0 auto;gap:8px;padding:9px;border-radius:12px;align-items:flex-end;}
        .chatForm textarea{font-size:16px;line-height:1.45;min-height:48px;max-height:132px;padding:10px 9px;}
        .chatForm button{width:46px;height:46px;flex-basis:46px;border-radius:11px;font-size:17px;}
        .chatFooter{padding:7px 3px 0;font-size:9px;line-height:1.3;}
        .nextHint{font-size:11px;line-height:1.5;padding:10px 12px;}
        .siteOverlay{padding:0;place-items:stretch;}
        .siteWindow{width:100%;height:100dvh;max-height:100dvh;border:0;border-radius:0;}
        .siteWindowBar{min-height:62px;padding:9px 11px;gap:8px;}
        .siteWindowBar strong{font-size:12px;}
        .siteWindowBar span{font-size:9px;line-height:1.35;}
        .siteWindowActions{gap:6px;flex-wrap:wrap;justify-content:flex-end;}
        .siteWindowActions button{min-height:38px;padding:8px 10px;font-size:10px;}
        .siteWindowActions .closeSite{width:38px;}
      }
      @media(max-width:520px){
        .path{padding:0 9px calc(12px + env(safe-area-inset-bottom));}
        header{min-height:58px;gap:7px;flex-wrap:nowrap;}
        header a{font-size:10px;max-width:31%;line-height:1.3;}
        .brand{display:none;}
        .headerActions{margin-left:auto;gap:7px;}
        .viewSiteButton{padding:9px 10px;font-size:10px;min-height:38px;}
        .headerProgress{font-size:9px;}
        .workspace{margin-top:9px;gap:9px;}
        .stepsPanel{padding:11px 10px 9px;}
        .stepsPanel h1{font-size:17px;margin:5px 0 3px;}
        .stepsIntro{font-size:10px;margin-bottom:8px;}
        .progressText{font-size:9px;margin:4px 0 7px;}
        .stepsList{gap:7px;padding-bottom:7px;}
        .stepsList button{flex-basis:158px;min-height:54px;padding:8px;grid-template-columns:27px minmax(0,1fr);gap:3px 7px;}
        .stepNumber{width:26px;height:26px;font-size:9px;}
        .stepName{font-size:10px;}
        .stepState{font-size:8px;}
        .conversation{height:clamp(390px,calc(100dvh - 225px),650px);min-height:390px;}
        .conversationHeader{padding:11px 10px;gap:7px;}
        .moduleIdentity>span{font-size:8px;}
        .moduleIdentity h2{font-size:15px;margin:4px 0 3px;}
        .moduleIdentity p{font-size:10px;line-height:1.35;}
        .coachStatus{font-size:0;padding:9px;min-width:30px;}
        .coachStatus i{margin:0;width:8px;height:8px;}
        .conversationBody{padding:7px 8px 7px;}
        .chatMessages{gap:9px;padding:4px 1px 10px;}
        .welcome{padding:17px 6px;}
        .welcomeIcon{width:42px;height:42px;margin-bottom:10px;}
        .welcome h3{font-size:17px;}
        .welcome p{font-size:12px;line-height:1.6;}
        .suggestion{font-size:10px;}
        .bubble{max-width:97%;padding:10px 11px;border-radius:11px;}
        .bubble p{font-size:12px;line-height:1.6;}
        .bubble small,.bubbleTop small{font-size:8px;}
        .chatForm{gap:6px;padding:7px;}
        .chatForm textarea{font-size:16px;min-height:45px;max-height:112px;padding:8px;}
        .chatForm button{width:42px;height:42px;flex-basis:42px;font-size:15px;}
        .chatFooter{font-size:8px;padding-top:6px;}
        .chatFooter span:last-child{display:none;}
        .nextHint{font-size:10px;padding:9px;}
        .siteWindowBar{min-height:58px;padding:8px;align-items:center;}
        .siteWindowBar>div:first-child{min-width:0;max-width:48%;}
        .siteWindowBar strong{font-size:11px;}
        .siteWindowBar span{font-size:8px;}
        .siteWindowActions{gap:4px;}
        .siteWindowActions button{padding:7px 8px;min-height:36px;font-size:9px;}
        .siteWindowActions .closeSite{width:36px;}
      }
      @media(max-height:650px) and (max-width:850px){
        .stepsPanel{padding-top:8px;padding-bottom:7px;}
        .stepsPanel h1{margin-top:3px;}
        .stepsIntro{margin-bottom:6px;}
        .stepsList button{min-height:46px;}
        .conversation{height:calc(100dvh - 185px);min-height:330px;}
        .conversationHeader{padding:9px 12px;}
        .conversationBody{padding-top:6px;}
      }
      /* Refonte visuelle de l’espace de travail du coach IA */
      .path{background:radial-gradient(ellipse at 80% 0%,#172d55 0%,#0b1426 42%,#080f1d 100%);color:#eaf1ff;padding-left:clamp(12px,2vw,30px);padding-right:clamp(12px,2vw,30px)}
      .path,.path h1,.path h2,.path h3,.path p,.path span,.path small,.path label,.path a,.path strong{color:inherit}
      header{border-bottom:1px solid #ffffff18}
      header a{color:#b8c7df}
      .brand{color:#f4f7ff}.brand>span{background:linear-gradient(135deg,#4d8dff,#8b5cf6);box-shadow:0 5px 20px #477df855}.brand small{color:#91a6c8}
      .headerProgress{color:#a8bad5}
      .viewSiteButton{background:linear-gradient(135deg,#3979f6,#6554dc);box-shadow:0 8px 24px #3d69db45}
      .publishButton{background:linear-gradient(135deg,#0e9b70,#087b62);box-shadow:0 8px 24px #0e9b7040}
      .publishedLink{color:#79e4b8}
      .workspace{gap:14px}
      .stepsPanel{background:linear-gradient(160deg,#172b4c 0%,#101d34 70%,#101a2c 100%);border:1px solid #ffffff20;box-shadow:0 18px 50px #0004;color:#eaf1ff}
      .stepsPanel h1{color:#f4f7ff;font-size:22px;letter-spacing:-.7px}
      .panelEyebrow{color:#85a8e8;letter-spacing:2px}
      .stepsIntro,.progressText{color:#a9bbd5}
      .progressTrack{background:#ffffff18}.progressTrack span{background:linear-gradient(90deg,#4d9cff,#9b78ff);box-shadow:0 0 12px #619aff80}
      .stepsList button{color:#dbe7fa;border-color:transparent}
      .stepsList button:not(:disabled):hover{background:#ffffff0d;border-color:#ffffff18}
      .stepsList button:disabled{opacity:.35}
      .stepsList button.selected{background:linear-gradient(100deg,#315a9a70,#7155bd35);border-color:#7ba9ff70;box-shadow:inset 3px 0 #76a8ff}
      .stepNumber{background:#ffffff12;color:#c4d4ec;border:1px solid #ffffff12}
      .completed .stepNumber{background:#0d765b;color:#c5ffe8;border-color:#2acb9b55}
      .stepName{color:#edf4ff}.stepState{color:#91a7c8}
      .conversation{background:#f8faff;border:1px solid #ffffff40;box-shadow:0 22px 60px #0005}
      .conversationHeader{background:linear-gradient(110deg,#ffffff 0%,#f1f5ff 100%);border-bottom:1px solid #e0e8f5;padding-left:clamp(16px,2.2vw,32px);padding-right:clamp(16px,2.2vw,32px)}
      .moduleIdentity>span{color:#587fc0;letter-spacing:1.7px}
      .moduleIdentity h2{color:#15243b;font-size:20px}
      .moduleIdentity p{color:#687991}
      .coachStatus{background:#eaf8f2;border:1px solid #ccefe0;color:#137a57;letter-spacing:.9px}
      .conversationBody{background:linear-gradient(180deg,#f8faff 0%,#eef3fb 100%);padding-left:clamp(14px,2.2vw,32px);padding-right:clamp(14px,2.2vw,32px)}
      .chatMessages{scrollbar-width:thin;scrollbar-color:#c5d2e5 transparent}
      .welcome{max-width:680px}
      .welcomeIcon{background:linear-gradient(135deg,#397cf4,#7556db);box-shadow:0 12px 30px #4b75d94a;border-radius:18px}
      .welcome h3{color:#172844;font-size:27px}
      .welcome p{color:#60728d}
      .suggestion{background:#fff;border:1px solid #dce6f4;color:#42618b;border-radius:10px;box-shadow:0 5px 18px #2a47700b}
      .bubble{background:#fff;border:1px solid #e1e8f2;border-radius:15px;box-shadow:0 6px 20px #203b6410;padding:16px 19px}
      .bubble.assistant{border-top-left-radius:5px}
      .bubble.user{background:linear-gradient(135deg,#2857a0,#394c91);border-color:#355eaa;border-bottom-right-radius:5px;box-shadow:0 8px 22px #315ba52a}
      .bubble small{color:#6d83a2}.bubble.user small{color:#d1ddf5}
      .bubble p{color:#273b59;font-size:13px;line-height:1.8}.bubble.user p{color:#fff}
      .deleteMessage:hover{background:#eef2f8}
      .chatForm{border:1px solid #d4dfed;background:#fff;border-radius:16px;box-shadow:0 10px 30px #24436b12;padding:11px}
      .chatForm:focus-within{border-color:#7da6ed;box-shadow:0 0 0 4px #6b9af01c,0 12px 28px #24436b12}
      .chatForm textarea{color:#1c2e49;font-size:14px}
      .chatForm textarea::placeholder{color:#91a0b5}
      .chatForm button{background:linear-gradient(135deg,#397cf4,#6556d9);box-shadow:0 5px 14px #496bd64a}
      .chatForm .attachButton{background:#edf3fc;color:#42618b;box-shadow:none}
      .chatFooter{color:#7c8da6}
      .attachmentChip{background:#fff;border-color:#d5e1f0;color:#385273;border-radius:10px}
      .chatError{color:#b42336}
      .nextHint{background:#e6f7ef;border:1px solid #bdebd4;color:#176b4a}
      .nextHint strong{color:#176b4a}
      .siteWindow{box-shadow:0 30px 100px #0008}
      @media(max-width:850px){
        .path{background:linear-gradient(160deg,#0b1426 0%,#13284a 38%,#eef3fb 38%,#eef3fb 100%)}
        .stepsPanel{box-shadow:0 12px 30px #0003}
        .conversation{box-shadow:0 16px 42px #142b4d20}
        .conversationHeader{padding-left:15px;padding-right:15px}
        .conversationBody{padding-left:12px;padding-right:12px}
      }
      @media(max-width:520px){
        .path{background:linear-gradient(160deg,#0b1426 0%,#13284a 31%,#eef3fb 31%,#eef3fb 100%)}
        .stepsPanel h1{font-size:18px}
        .conversationHeader{padding:11px 10px}
        .moduleIdentity h2{font-size:16px}
        .welcome h3{font-size:19px}
        .bubble{padding:11px 12px}
        .chatForm{border-radius:13px}
      }
      @media(max-width:380px){
        header a{max-width:28%;font-size:9px;}
        .viewSiteButton{padding:8px;font-size:9px}.publishButton{padding:8px 9px;font-size:9px}.publishedLink{font-size:8px;}
        .headerProgress{font-size:8px;}
        .stepsList button{flex-basis:146px;}
        .conversation{height:clamp(370px,calc(100dvh - 210px),600px);}
        .moduleIdentity h2{font-size:14px;}
        .siteWindowBar>div:first-child{max-width:42%;}
      }
    `}</style>
  </main>;
}
