"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import MonacoCodeEditor from "../../../components/MonacoCodeEditor";

const starter = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Mon projet Vibe Coding</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; font-family: Inter, Arial, sans-serif; background: #eef3ff; color: #17233d; display: grid; place-items: center; padding: 24px; }
    .card { width: min(560px, 100%); padding: 36px; border-radius: 24px; background: white; box-shadow: 0 24px 70px #243d7020; }
    .tag { color: #3868e8; font-weight: 800; letter-spacing: .12em; font-size: 11px; }
    h1 { font-size: clamp(30px, 6vw, 48px); margin: 14px 0; }
    p { color: #62708a; line-height: 1.7; }
    button { border: 0; border-radius: 12px; background: #3868e8; color: white; padding: 13px 18px; font-weight: 700; cursor: pointer; }
  </style>
</head>
<body>
  <main class="card">
    <span class="tag">VIBETECH · VIBE CODING</span>
    <h1>Ton idée devient un projet.</h1>
    <p>Modifie ce modèle, teste ton interface et construis progressivement ton application.</p>
    <button id="action">Tester mon bouton</button>
    <p id="message" aria-live="polite"></p>
  </main>
  <script>
    document.querySelector("#action").addEventListener("click", () => {
      document.querySelector("#message").textContent = "Bravo ! Ton premier test fonctionne.";
    });
  </script>
</body>
</html>`;

const examples = [
  { name: "Site vitrine", prompt: "Crée un site vitrine professionnel pour une petite entreprise locale. Prévois une page d'accueil, une présentation des services, des témoignages et un formulaire de contact. Le design doit être moderne, responsive et accessible." },
  { name: "Application de gestion", prompt: "Conçois une application de gestion simple pour suivre des clients, des tâches et des paiements. Prévois un tableau de bord, des formulaires de création et une recherche. Explique les données nécessaires et les règles de validation." },
  { name: "Plateforme éducative", prompt: "Crée une plateforme éducative pour étudiants avec un catalogue de formations, des pages de cours, une progression et des exercices. L'interface doit être claire, mobile-first et facile à utiliser." }
];

export default function VibeCodingLabPage() {
  const [idea, setIdea] = useState("");
  const [audience, setAudience] = useState("Étudiants et jeunes professionnels");
  const [goal, setGoal] = useState("Créer une application web responsive");
  const [features, setFeatures] = useState("Accueil, tableau de bord, formulaires, recherche");
  const [prompt, setPrompt] = useState("");
  const [code, setCode] = useState(starter);
  const [tab, setTab] = useState<"editor" | "preview">("editor");
  const [notice, setNotice] = useState("Espace prêt · Les modifications sont conservées dans cette session.");
  const [projectName, setProjectName] = useState("Mon premier projet");
  const [showGuide, setShowGuide] = useState(false);

  const previewDocument = useMemo(() => code, [code]);

  function buildPrompt() {
    const result = [
      "Tu es un développeur full-stack senior et un pédagogue.",
      "PROJET : " + (idea.trim() || "Application web à définir"),
      "PUBLIC CIBLE : " + audience,
      "OBJECTIF : " + goal,
      "FONCTIONNALITÉS : " + features,
      "CONSIGNES : commence par clarifier les besoins et proposer une architecture simple. Construis une interface responsive et accessible. Explique chaque fichier créé, évite les données fictives présentées comme réelles, valide les formulaires, gère les erreurs et indique comment tester le résultat.",
      "MÉTHODE : avance étape par étape, attends ma validation avant les changements importants et signale les limites ou dépendances nécessaires."
    ].join("\n\n");
    setPrompt(result);
    setNotice("Prompt structuré. Tu peux le copier dans ton assistant IA.");
  }

  function loadExample(value: string) {
    setIdea(value);
    setNotice("Exemple chargé. Personnalise-le puis structure ton prompt.");
  }

  function saveLocal() {
    try {
      localStorage.setItem("vibetech-vibe-coding-project-v1", JSON.stringify({ projectName, idea, prompt, code, savedAt: new Date().toISOString() }));
      setNotice("Projet sauvegardé sur cet appareil.");
    } catch {
      setNotice("La sauvegarde locale n'est pas disponible dans ce navigateur.");
    }
  }

  async function copyPrompt() {
    if (!prompt) buildPrompt();
    try {
      await navigator.clipboard.writeText(prompt || [
        "Tu es un développeur full-stack senior et un pédagogue.",
        "PROJET : " + (idea.trim() || "Application web à définir"),
        "PUBLIC CIBLE : " + audience,
        "OBJECTIF : " + goal,
        "FONCTIONNALITÉS : " + features,
        "Construis étape par étape, explique les choix, teste et signale les limites."
      ].join("\n\n"));
      setNotice("Prompt copié dans le presse-papiers.");
    } catch {
      setNotice("Copie non autorisée par le navigateur. Sélectionne le prompt et copie-le manuellement.");
    }
  }

  return (
    <main className="vibeLab">
      <header className="topbar">
        <Link href="/laboratoire" className="back">← Laboratoire général</Link>
        <Link href="/" className="brand"><span>V</span> VIBETECH ACADEMY</Link>
        <button className="save" onClick={saveLocal}>↧ Sauvegarder</button>
      </header>

      <section className="hero">
        <div className="heroText">
          <div className="eyebrow">LABORATOIRE SPÉCIALISÉ · FORMATION VIBE CODING</div>
          <h1>Construis.<br /><em>Teste. Publie.</em></h1>
          <p>Un véritable atelier de création : ton coach IA t’accompagne, ton éditeur te permet de construire et ton aperçu te montre le résultat.</p>
          <div className="heroBadges"><span>01 · Prompt</span><span>02 · Construction</span><span>03 · Tests</span><span>04 · Livraison</span></div>
        </div>
        <div className="heroVisual"><div className="orb">✦</div><div className="floating f1">⌘ Prompt engineering</div><div className="floating f2">▣ Interface web</div><div className="floating f3">✓ Tests & qualité</div><div className="visualCore"><span>VIBE</span><strong>BUILD</strong><small>CREATE WITH INTENTION</small></div></div>
      </section>

      <section className="courseLaunch"><div><span>PARCOURS PROFESSIONNEL · 12 MODULES</span><h2>Passe de l’idée à un vrai projet avec ton coach IA.</h2><p>Leçons, ateliers pratiques, livrables et progression guidée, du cadrage jusqu’à la présentation finale.</p></div><Link href="/laboratoire/vibe-coding/parcours">Démarrer avec le coach IA →</Link></section>

      <section className="workspace">
        <div className="sectionHead"><div><div className="eyebrow">ESPACE DE TRAVAIL</div><h2>Atelier de création</h2><p>Prépare ton projet, formule les instructions puis expérimente dans l'éditeur.</p></div><div className="status"><i /> Environnement local</div></div>
        <div className="grid">
          <aside className="brief panel">
            <div className="panelTitle"><span>01</span><div><b>Brief du projet</b><small>Définis ce que tu veux construire</small></div></div>
            <label>Nom du projet<input value={projectName} onChange={e => setProjectName(e.target.value)} placeholder="Ex. Campus Connect" /></label>
            <label>Ton idée<textarea value={idea} onChange={e => setIdea(e.target.value)} placeholder="Décris le problème à résoudre et l'application que tu imagines..." rows={5} /></label>
            <label>Public cible<input value={audience} onChange={e => setAudience(e.target.value)} /></label>
            <label>Objectif principal<input value={goal} onChange={e => setGoal(e.target.value)} /></label>
            <label>Fonctionnalités souhaitées<textarea value={features} onChange={e => setFeatures(e.target.value)} rows={3} /></label>
            <button className="primary full" onClick={buildPrompt}>✦ Structurer mon prompt</button>
            <div className="examples"><b>Besoin d'inspiration ?</b>{examples.map(x => <button key={x.name} onClick={() => loadExample(x.prompt)}>{x.name} ↗</button>)}</div>
          </aside>

          <section className="workArea">
            <div className="promptPanel panel">
              <div className="panelTitle"><span>02</span><div><b>Prompt de développement</b><small>Un brief clair donne de meilleures instructions à l'IA</small></div><button className="subtle" onClick={copyPrompt}>Copier le prompt</button></div>
              <textarea className="promptBox" value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Ton prompt structuré apparaîtra ici. Tu peux aussi le rédiger librement..." rows={7} />
              <p className="hint">Besoin d’un accompagnement IA ? Ouvre le parcours guidé : ton coach spécialisé t’aide à construire ton projet étape par étape.</p>
            </div>

            <div className="editorPanel panel">
              <div className="editorHead"><div className="panelTitle"><span>03</span><div><b>Zone de construction</b><small>Éditeur Monaco · HTML autonome</small></div></div><div className="tabs"><button className={tab === "editor" ? "active" : ""} onClick={() => setTab("editor")}>Code</button><button className={tab === "preview" ? "active" : ""} onClick={() => setTab("preview")}>Aperçu</button></div></div>
              {tab === "editor" ? <div className="editorWrap"><MonacoCodeEditor value={code} language="html" onChange={setCode} fill /></div> : <iframe title="Aperçu du projet Vibe Coding" sandbox="allow-scripts" srcDoc={previewDocument} className="preview" />}
              <div className="editorFoot"><span>HTML · CSS · JavaScript intégré</span><button className="primary" onClick={() => { setTab("preview"); setNotice("Aperçu actualisé à partir du code actuel."); }}>▶ Exécuter et prévisualiser</button></div>
            </div>
          </section>
        </div>
      </section>

      <section className="method panel">
        <div className="eyebrow">04 · MÉTHODE PROFESSIONNELLE</div><h2>Le cycle complet du Vibe Coding</h2>
        <div className="steps">
          {[["01","Cadrer","Définir le besoin, les utilisateurs et les critères de réussite."],["02","Spécifier","Rédiger le cahier des charges et les règles de l'IA."],["03","Concevoir","Dessiner les écrans et choisir une architecture adaptée."],["04","Construire","Avancer par petites fonctionnalités et contrôler chaque résultat."],["05","Tester","Déboguer, vérifier les cas limites et sécuriser les données."],["06","Livrer","Faire valider, documenter, publier et assurer le suivi."]].map(x => <article key={x[0]}><b>{x[0]}</b><strong>{x[1]}</strong><p>{x[2]}</p></article>)}
        </div>
        <button className="guideToggle" onClick={() => setShowGuide(!showGuide)}>{showGuide ? "Masquer" : "Afficher"} la checklist avant livraison {showGuide ? "−" : "+"}</button>
        {showGuide && <div className="checklist"><p>☐ Le besoin et les utilisateurs sont clairement définis.</p><p>☐ Les fonctionnalités principales sont testées.</p><p>☐ Les formulaires et messages d'erreur sont vérifiés.</p><p>☐ Aucune clé secrète n'est exposée dans le navigateur.</p><p>☐ Le projet est documenté et prêt à être présenté.</p></div>}
      </section>
      <footer><span>VibeTech Academy</span><span>{notice}</span><Link href="/laboratoire">Retour aux autres ateliers →</Link></footer>

      <style jsx>{`
        .vibeLab{min-height:100vh;background:linear-gradient(135deg,#08172b 0%,#102746 52%,#171a3a 100%);color:#eef4ff;padding:0 4vw 32px;font-family:Inter,Arial,sans-serif}
        .topbar{height:70px;border-bottom:1px solid #ffffff20;display:flex;align-items:center;justify-content:space-between;gap:15px}.topbar a{text-decoration:none;color:#b8c9e3;font-size:11px}.topbar .back{display:inline-flex;align-items:center;gap:8px;padding:10px 14px;border:1px solid #79aaff70;border-radius:10px;background:linear-gradient(135deg,#244a78,#182e50);color:#ffffff;font-size:12px;font-weight:800;box-shadow:0 4px 16px #0003;transition:background .2s,border-color .2s}.topbar .back:hover{background:linear-gradient(135deg,#32639d,#243d68);border-color:#9bc2ff}.brand{display:flex;align-items:center;gap:10px;font-weight:900;letter-spacing:1px;color:white!important}.brand span{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,#347bff,#895bff);font-size:18px}.save,.subtle{border:1px solid #ffffff25;background:#142943;color:#dce8ff;padding:10px 13px;border-radius:9px;cursor:pointer;font-size:10px;font-weight:700}
        .hero{max-width:1300px;margin:42px auto 55px;display:grid;grid-template-columns:1fr 440px;align-items:center;gap:35px}.eyebrow{font-size:9px;letter-spacing:1.6px;color:#82aaff;font-weight:900}.hero h1{font-size:clamp(44px,6vw,76px);letter-spacing:-4px;line-height:.98;margin:18px 0}.hero h1 em{font-style:normal;background:linear-gradient(90deg,#70b5ff,#b18bff);color:transparent;background-clip:text}.heroText>p{max-width:650px;color:#a9bad1;line-height:1.8;font-size:14px}.heroBadges{display:flex;gap:8px;flex-wrap:wrap;margin-top:25px}.heroBadges span{padding:9px 11px;border:1px solid #ffffff20;border-radius:30px;color:#bcd0ed;font-size:9px;background:#11243b}
        .heroVisual{height:310px;position:relative;display:grid;place-items:center;border:1px solid #ffffff1b;border-radius:28px;background:linear-gradient(145deg,#162e50,#0b1930);overflow:hidden}.heroVisual:before,.heroVisual:after{content:"";position:absolute;width:240px;height:240px;border-radius:50%;filter:blur(45px);background:#366dff55;left:15%;top:10%}.heroVisual:after{background:#9b5cff44;left:auto;right:5%;top:auto;bottom:0}.orb{position:absolute;top:28px;right:34px;color:#8fbaff;font-size:30px}.visualCore{position:relative;z-index:1;width:180px;height:180px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;border:1px solid #8db5ff66;background:radial-gradient(circle,#254b7a,#101d35 70%);box-shadow:0 0 65px #3979ff55}.visualCore span{font-size:12px;letter-spacing:5px;color:#8cbaff}.visualCore strong{font-size:35px;letter-spacing:2px}.visualCore small{font-size:7px;letter-spacing:2px;color:#94a9c9;margin-top:7px}.floating{position:absolute;z-index:2;padding:11px 14px;border:1px solid #ffffff28;border-radius:10px;background:#132945dd;color:#dce9ff;font-size:10px;box-shadow:0 10px 35px #0005}.f1{top:54px;left:22px}.f2{right:18px;top:135px}.f3{bottom:35px;left:42px}
        .courseLaunch{max-width:1300px;margin:-20px auto 45px;padding:22px 25px;border:1px solid #648fe855;border-radius:16px;background:linear-gradient(110deg,#17365a,#211d49);display:flex;align-items:center;justify-content:space-between;gap:20px}.courseLaunch span{font-size:9px;letter-spacing:1.5px;color:#9dbdff;font-weight:900}.courseLaunch h2{font-size:20px;margin:8px 0}.courseLaunch p{font-size:11px;color:#a9bdd5;margin:0;line-height:1.6}.courseLaunch a{flex-shrink:0;padding:13px 16px;border-radius:9px;background:linear-gradient(100deg,#3678f6,#7759e9);color:white;text-decoration:none;font-size:10px;font-weight:800}@media(max-width:720px){.courseLaunch{margin:-10px auto 30px;flex-direction:column;align-items:stretch}.courseLaunch a{text-align:center}}\n                .workspace,.method{max-width:1300px;margin:0 auto}.sectionHead{display:flex;justify-content:space-between;align-items:end;margin-bottom:20px;gap:15px}.sectionHead h2,.method h2{font-size:29px;margin:8px 0}.sectionHead p{font-size:12px;color:#9fb2ce}.status{font-size:10px;color:#9db5d5}.status i{display:inline-block;width:7px;height:7px;background:#53d7a7;border-radius:50%;margin-right:7px;box-shadow:0 0 12px #53d7a7}.grid{display:grid;grid-template-columns:330px minmax(0,1fr);gap:17px;align-items:start}.panel{border:1px solid #ffffff20;border-radius:16px;background:#0e2037eF;box-shadow:0 18px 50px #0002}.brief{padding:19px}.panelTitle{display:flex;align-items:center;gap:11px;margin-bottom:17px}.panelTitle>span{width:32px;height:32px;display:grid;place-items:center;background:#234475;border-radius:9px;color:#a9caff;font-size:11px;font-weight:900}.panelTitle>div{flex:1}.panelTitle b,.panelTitle small{display:block}.panelTitle b{font-size:12px}.panelTitle small{font-size:9px;color:#8ea5c4;margin-top:4px}.brief label{display:block;margin:14px 0;color:#bdcce1;font-size:10px;font-weight:700}.brief input,.brief textarea,.promptBox{display:block;width:100%;margin-top:7px;border:1px solid #ffffff20;border-radius:9px;background:#08172a;color:#edf4ff;padding:11px;font:11px/1.6 Inter,Arial,sans-serif;outline:none;resize:vertical}.brief input:focus,.brief textarea:focus,.promptBox:focus{border-color:#548dff}.primary{border:0;border-radius:9px;background:linear-gradient(100deg,#3678f6,#7759e9);color:white;padding:11px 14px;font-size:10px;font-weight:800;cursor:pointer}.full{width:100%;margin-top:6px}.examples{margin-top:20px;padding-top:15px;border-top:1px solid #ffffff18}.examples>b{display:block;font-size:10px;color:#b8c9e1;margin-bottom:9px}.examples button{display:block;width:100%;text-align:left;background:transparent;border:0;color:#8fb5ff;padding:8px 0;font-size:10px;cursor:pointer}
        .workArea{display:grid;gap:16px}.promptPanel{padding:18px}.promptPanel .panelTitle{margin-bottom:12px}.promptBox{min-height:145px}.hint{font-size:9px;line-height:1.6;color:#8198b7;margin:9px 0 0}.editorPanel{overflow:hidden}.editorHead{padding:16px 18px 0;display:flex;align-items:center;justify-content:space-between;gap:12px}.editorHead .panelTitle{margin:0 0 13px}.tabs{display:flex;gap:4px;padding:4px;background:#09182a;border-radius:9px}.tabs button{border:0;border-radius:7px;background:transparent;color:#8fa5c3;padding:8px 13px;font-size:10px;cursor:pointer}.tabs button.active{background:#2c4f80;color:white}.editorWrap{height:440px;min-height:340px;padding:0 1px}.preview{display:block;width:100%;height:440px;border:0;background:white}.editorFoot{display:flex;align-items:center;justify-content:space-between;padding:12px 17px;border-top:1px solid #ffffff18;color:#8298b7;font-size:9px;gap:12px}
        .method{margin-top:40px;padding:24px}.method h2{margin-bottom:20px}.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.steps article{padding:17px;border-radius:11px;background:#142943;border:1px solid #ffffff16}.steps article>b{display:block;color:#7daaff;font-size:10px;margin-bottom:12px}.steps article strong{font-size:13px}.steps article p{font-size:10px;line-height:1.7;color:#9fb2ca}.guideToggle{margin-top:18px;background:#1c3960;color:#cfe0ff;border:1px solid #ffffff20;border-radius:8px;padding:10px 13px;font-size:10px;cursor:pointer}.checklist{margin-top:12px;padding:12px 16px;background:#0a192c;border-radius:10px;color:#b9cbe3;font-size:11px}.checklist p{margin:8px 0}.vibeLab footer{max-width:1300px;margin:25px auto 0;padding-top:17px;border-top:1px solid #ffffff1a;display:flex;justify-content:space-between;gap:15px;color:#8096b5;font-size:9px}.vibeLab footer a{color:#9bbcff;text-decoration:none}
        @media(max-width:950px){.hero{grid-template-columns:1fr 340px}.grid{grid-template-columns:290px minmax(0,1fr)}.steps{grid-template-columns:repeat(2,1fr)}}
        @media(max-width:720px){.vibeLab{padding:0 13px 25px}.topbar{height:60px}.topbar .back{font-size:9px}.brand{font-size:9px}.brand span{width:29px;height:29px}.save{padding:8px;font-size:9px}.hero{grid-template-columns:1fr;margin:30px auto 36px;gap:20px}.hero h1{font-size:49px}.heroText>p{font-size:12px}.heroVisual{height:240px}.sectionHead{align-items:start;flex-direction:column}.sectionHead h2,.method h2{font-size:23px}.grid{grid-template-columns:1fr}.editorHead{align-items:flex-start;flex-direction:column}.tabs{margin-bottom:10px}.editorWrap,.preview{height:390px}.steps{grid-template-columns:1fr}.method{padding:17px}.vibeLab footer{flex-direction:column}}
        /* Mise en page compacte : retrouver un laboratoire moins encombrant */
        .hero{max-width:1120px;margin:24px auto 30px;grid-template-columns:minmax(0,1fr) 340px;gap:24px}
        .hero h1{font-size:clamp(38px,4.8vw,60px);margin:12px 0}
        .heroText>p{font-size:12px;line-height:1.65}
        .heroBadges{margin-top:16px}
        .heroVisual{height:235px}
        .visualCore{width:145px;height:145px}
        .visualCore strong{font-size:29px}
        .courseLaunch{max-width:1120px;margin:-8px auto 28px;padding:17px 20px}
        .courseLaunch h2{font-size:17px}
        .workspace,.method,.vibeLab footer{max-width:1120px}
        .sectionHead{margin-bottom:13px}
        .sectionHead h2,.method h2{font-size:24px}
        .grid{grid-template-columns:290px minmax(0,1fr);gap:13px}
        .brief{padding:15px}
        .brief label{margin:10px 0}
        .examples{margin-top:13px;padding-top:11px}
        .promptPanel{padding:14px}
        .promptBox{min-height:105px}
        .editorWrap,.preview{height:340px;min-height:280px}
        .editorHead{padding:12px 14px 0}
        .method{margin-top:25px;padding:18px}
        .steps article{padding:13px}
        .vibeLab footer{margin-top:18px}
        @media(max-width:950px){
          .hero{grid-template-columns:minmax(0,1fr) 290px}
          .grid{grid-template-columns:260px minmax(0,1fr)}
        }
        @media(max-width:720px){
          .hero{grid-template-columns:1fr;margin:20px auto 24px;gap:14px}
          .hero h1{font-size:40px}
          .heroVisual{height:200px}
          .courseLaunch{margin:0 auto 22px;padding:15px}
          .grid{grid-template-columns:1fr}
          .editorWrap,.preview{height:320px;min-height:260px}
          .method{margin-top:20px}
        }
        /* Refonte visuelle : atelier premium, lisible et compact */
        .vibeLab{background:radial-gradient(ellipse at 78% 5%,#243d70 0%,transparent 32%),radial-gradient(ellipse at 4% 42%,#102d4b 0%,transparent 35%),#071426}
        .topbar{max-width:1320px;margin:0 auto;height:64px;position:relative}
        .hero{max-width:1180px;grid-template-columns:minmax(0,1.2fr) minmax(280px,.8fr);margin:25px auto 22px;gap:28px}
        .hero h1{font-size:clamp(40px,5vw,64px);letter-spacing:-2.8px;line-height:1.02}
        .heroText>p{max-width:570px;font-size:13px;color:#bdcce1}
        .heroVisual{height:225px;border-radius:22px;border-color:#7caaff35;box-shadow:0 22px 65px #02081780}
        .floating{border-color:#82b4ff40;background:#102944ee;backdrop-filter:blur(12px)}
        .courseLaunch{max-width:1180px;margin:0 auto 30px;padding:19px 22px;border-color:#719eff65;box-shadow:0 16px 45px #02081766}
        .courseLaunch a{padding:14px 18px;font-size:11px;box-shadow:0 8px 24px #426eff40;transition:transform .2s,filter .2s}
        .courseLaunch a:hover,.primary:hover{filter:brightness(1.12);transform:translateY(-1px)}
        .workspace,.method,.vibeLab footer{max-width:1180px}
        .sectionHead{align-items:center}
        .panel{background:linear-gradient(150deg,#10243eee,#0b1a2eee);border-color:#7899c42b;box-shadow:0 16px 45px #02081755}
        .panelTitle>span{background:linear-gradient(135deg,#275c9b,#543d91);color:#d7e7ff}
        .brief input,.brief textarea,.promptBox{background:#071629;border-color:#7189ad40;padding:12px;font-size:12px}
        .brief input:focus,.brief textarea:focus,.promptBox:focus{border-color:#73aaff;box-shadow:0 0 0 3px #4285ff18}
        .primary{background:linear-gradient(100deg,#347cf6,#8259ef);box-shadow:0 7px 20px #3269ed35;transition:transform .2s,filter .2s}
        .editorPanel{border-color:#83a9e044}
        .editorHead{background:#122944}
        .tabs button.active{background:#3567aa}
        .editorFoot{background:#0b1a2d}
        .method{background:linear-gradient(145deg,#10243d,#0b192d);border-color:#ffffff22}
        .steps article{background:linear-gradient(145deg,#183354,#12243b);border-color:#ffffff20;transition:transform .2s,border-color .2s}
        .steps article:hover{transform:translateY(-2px);border-color:#78aaff75}
        .status{padding:9px 12px;border:1px solid #ffffff1e;border-radius:30px;background:#102640}
        @media(max-width:950px){.hero{grid-template-columns:minmax(0,1fr) 290px}}
        @media(max-width:720px){.topbar{height:58px}.hero{margin:20px auto;grid-template-columns:1fr}.hero h1{font-size:43px}.heroVisual{height:190px}.courseLaunch{margin:0 auto 24px}.courseLaunch h2{font-size:18px;line-height:1.35}.sectionHead h2,.method h2{font-size:22px}.brief,.promptPanel{padding:14px}.editorHead{background:transparent}.editorFoot{align-items:stretch;flex-direction:column}.editorFoot .primary{width:100%}}
      `}
      </style>
    </main>
  );
}
