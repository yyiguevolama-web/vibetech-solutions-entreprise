"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type FileKey = "html" | "css" | "js";
const initial: Record<FileKey,string> = {
 html: `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Mon premier projet</title>
</head>
<body>
  <main class="carte">
    <p class="badge">MON LABORATOIRE</p>
    <h1>Bonjour, développeur ! 👋</h1>
    <p>Modifie ce code et observe ton résultat.</p>
    <button id="action">Clique ici</button>
    <p id="message"></p>
  </main>
  <script src="script.js"><\/script>
</body>
</html>`,
 css: `* { box-sizing: border-box; }
body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  font-family: Arial, sans-serif;
  color: #17243b;
  background: linear-gradient(135deg, #dceafe, #e4fff6);
}
.carte {
  width: min(90%, 520px);
  padding: 40px;
  border-radius: 24px;
  background: white;
  text-align: center;
  box-shadow: 0 20px 60px #1e3a5f22;
}
.badge { color: #315be8; font-weight: bold; letter-spacing: 2px; }
button {
  border: 0; border-radius: 10px; padding: 13px 20px;
  background: #315be8; color: white; font-weight: bold; cursor: pointer;
}`,
 js: `const bouton = document.querySelector("#action");
const message = document.querySelector("#message");

bouton.addEventListener("click", () => {
  message.textContent = "Bravo ! Ton JavaScript fonctionne 🎉";
});`
};

export default function LaboratoirePage() {
 const [active,setActive] = useState<FileKey>("html");
 const [files,setFiles] = useState<Record<FileKey,string>>(initial);
 const [srcDoc,setSrcDoc] = useState("");
 const [saved,setSaved] = useState(false);
 const [showGuide,setShowGuide] = useState(true);
 const [consoleText,setConsoleText] = useState("Prêt à exécuter ton projet.");
 const [runCount,setRunCount] = useState(0);
 const title = useMemo(()=>({html:"index.html",css:"style.css",js:"script.js"}[active]),[active]);
 useEffect(()=> {
   try {
    const raw=window.localStorage.getItem("vibetech-lab-project");
    if(raw){const parsed=JSON.parse(raw);if(parsed.html&&parsed.css&&parsed.js)setFiles(parsed);}
   } catch {}
 },[]);
 function update(value:string){setFiles(old=>({...old,[active]:value}));setSaved(false);}
 function run(){
   const safeJs=files.js.replace(/<\/script/gi,"<\\/script");
   const html=files.html.replace(/<link[^>]*href=["']style\.css["'][^>]*>/i,"");
   const withCss=html.includes("</head>")?html.replace("</head>",`<style>${files.css.replace(/<\/style/gi,"<\\/style")}</style></head>`):`<style>${files.css}</style>${html}`;
   const withJs=withCss.replace(/<script[^>]*src=["']script\.js["'][^>]*><\/script>/i,"");
   const finalDoc=withJs.includes("</body>")?withJs.replace("</body>",`<script>try{\\n${safeJs}\\n}catch(e){document.body.innerHTML += '<pre style="color:red">'+e.message+'</pre>'}</script></body>`):withJs+`<script>${safeJs}</script>`;
   setSrcDoc(finalDoc);setConsoleText("Projet exécuté dans un aperçu isolé.");setRunCount(n=>n+1);
 }
 function save(){try{window.localStorage.setItem("vibetech-lab-project",JSON.stringify(files));setSaved(true);setConsoleText("Projet enregistré sur cet appareil.");}catch{setConsoleText("Enregistrement local indisponible.");}}
 function reset(){setFiles(initial);setSrcDoc("");setSaved(false);setConsoleText("Exemple de départ restauré.");}
 async function copy(){try{await navigator.clipboard.writeText(files[active]);setConsoleText(title+" copié.");}catch{setConsoleText("Copie impossible : sélectionne le code manuellement.");}}
 return <main className="lab">
  <header className="top"><Link href="/" className="brand"><span>V</span> VIBETECH ACADEMY</Link><div className="top-right"><span className="online"><i/> LABORATOIRE EN LIGNE</span><Link href="/" className="back">← Retour à la plateforme</Link></div></header>
  <section className="intro"><div><p className="eyebrow">ESPACE DE PRATIQUE</p><h1>Ton laboratoire de <em>code.</em></h1><p>Écris, teste et améliore tes projets directement dans VibeTech Academy. Aucun logiciel à installer.</p></div><div className="intro-mark">{"</>"}</div></section>
  <div className="workspace">
   <section className="editor-panel">
    <div className="panel-top"><div className="window-dots"><i/><i/><i/></div><strong>ÉDITEUR DE CODE</strong><span className="file-count">3 fichiers</span></div>
    <div className="file-tabs">{(["html","css","js"] as FileKey[]).map(k=><button key={k} className={active===k?"active":""} onClick={()=>setActive(k)}><span className={"file-icon "+k}>{k==="html"?"〈〉":k==="css"?"#":"JS"}</span>{k==="html"?"index.html":k==="css"?"style.css":"script.js"}</button>)}</div>
    <div className="editor-meta"><span>{title}</span><span>UTF-8 · {active.toUpperCase()}</span></div>
    <textarea aria-label={"Code source "+title} spellCheck={false} autoCapitalize="off" autoCorrect="off" value={files[active]} onChange={e=>update(e.target.value)} />
    <div className="editor-actions"><button className="run" onClick={run}>▶ Exécuter le projet</button><button onClick={save}>▣ {saved?"Enregistré":"Enregistrer"}</button><button onClick={copy}>Copier</button><button onClick={reset}>Réinitialiser</button></div>
   </section>
   <section className="preview-panel"><div className="preview-head"><div><span className="preview-dot"/> APERÇU DU RÉSULTAT</div><button onClick={run}>↻ Actualiser</button></div><div className="preview-body">{srcDoc?<iframe title="Aperçu sécurisé du projet" sandbox="allow-scripts" srcDoc={srcDoc}/>:<div className="empty"><div>◫</div><h3>Ton aperçu apparaîtra ici</h3><p>Modifie le code puis clique sur « Exécuter le projet ».</p><button onClick={run}>Lancer l'exemple</button></div>}</div><div className="console"><span>● CONSOLE</span><p>{consoleText}</p><small>{runCount} exécution(s)</small></div></section>
  </div>
  <section className="guide"><button className="guide-toggle" onClick={()=>setShowGuide(v=>!v)}><span>💡 Comment utiliser le laboratoire ?</span><b>{showGuide?"−":"+"}</b></button>{showGuide&&<div className="guide-grid"><article><b>1. Écris ton code</b><p>Choisis index.html, style.css ou script.js et modifie le contenu dans l’éditeur.</p></article><article><b>2. Lance ton projet</b><p>Clique sur « Exécuter le projet » pour afficher le résultat dans l’aperçu sécurisé.</p></article><article><b>3. Garde ton travail</b><p>Le bouton Enregistrer conserve ton projet dans le navigateur de cet appareil.</p></article></div>}</section>
  <footer>VibeTech Academy · Apprendre en pratiquant · <span>HTML · CSS · JavaScript</span></footer>
  <style jsx>{`
  .lab{min-height:100vh;background:radial-gradient(ellipse at 12% 0%,#244c8733,transparent 38%),#081426;color:#edf4ff;padding:0 4vw 30px;font-family:inherit}
  .top{height:76px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #ffffff18}.brand{display:flex;align-items:center;gap:11px;text-decoration:none;color:white;font-weight:900;letter-spacing:1px;font-size:13px}.brand span{display:grid;place-items:center;width:35px;height:35px;border-radius:11px;background:linear-gradient(135deg,#3478ff,#6b5cff);font-size:20px}.top-right{display:flex;align-items:center;gap:24px}.online{font-size:9px;letter-spacing:1.3px;color:#9cb0cc;font-weight:800}.online i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#3ed6a0;margin-right:8px}.back{font-size:12px;color:#afc1da;text-decoration:none}
  .intro{max-width:1400px;margin:38px auto 27px;display:flex;justify-content:space-between;align-items:center}.eyebrow{color:#79a6ff;font-size:10px;font-weight:900;letter-spacing:2px}.intro h1{font-size:clamp(32px,4vw,48px);letter-spacing:-1.5px;margin:8px 0}.intro h1 em{font-style:normal;color:#6be1c6}.intro p:not(.eyebrow){max-width:650px;color:#aabbd2;font-size:14px;line-height:1.7}.intro-mark{font-size:72px;font-weight:900;color:#72a4ff22;margin-right:4vw}
  .workspace{max-width:1400px;margin:auto;display:grid;grid-template-columns:1fr 1fr;gap:17px;align-items:stretch}.editor-panel,.preview-panel{min-width:0;border:1px solid #ffffff1c;border-radius:17px;overflow:hidden;background:#101f34;box-shadow:0 20px 55px #0003}.panel-top,.preview-head{height:52px;display:flex;align-items:center;gap:13px;padding:0 17px;border-bottom:1px solid #ffffff12}.panel-top strong,.preview-head>div{font-size:10px;letter-spacing:1.2px}.window-dots{display:flex;gap:5px}.window-dots i{width:8px;height:8px;border-radius:50%;background:#f17b75}.window-dots i:nth-child(2){background:#e9bf5f}.window-dots i:nth-child(3){background:#5acb91}.file-count{margin-left:auto;color:#8399b6;font-size:10px}.file-tabs{display:flex;gap:3px;padding:9px 12px 0;background:#0c192a}.file-tabs button{border:0;background:transparent;color:#9caec7;padding:10px 12px;border-radius:8px 8px 0 0;font-size:11px;cursor:pointer}.file-tabs button.active{background:#14243a;color:white;border-top:2px solid #6192ff}.file-icon{font-weight:900;margin-right:7px;color:#f5a65c}.file-icon.css{color:#68aaff}.file-icon.js{color:#f2d66d}.editor-meta{display:flex;justify-content:space-between;padding:10px 16px;background:#14243a;color:#8da4c1;font-size:10px}
  textarea{display:block;width:100%;height:430px;resize:vertical;border:0;outline:0;background:#0b1728;color:#d5e5fa;padding:19px 20px;font:13px/1.7 ui-monospace,SFMono-Regular,Consolas,monospace;tab-size:2;white-space:pre;overflow:auto}.editor-actions{display:flex;gap:8px;flex-wrap:wrap;padding:13px;background:#101f34;border-top:1px solid #ffffff12}.editor-actions button,.preview-head button{border:1px solid #ffffff20;background:#1a2c45;color:#c8d7eb;padding:10px 12px;border-radius:8px;font-size:10px;font-weight:700;cursor:pointer}.editor-actions .run{background:#326df5;border-color:#326df5;color:white}
  .preview-head{justify-content:space-between}.preview-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#4ed9a6;margin-right:8px}.preview-body{height:482px;background:#f3f6fb;overflow:hidden}.preview-body iframe{width:100%;height:100%;border:0;background:white}.empty{height:100%;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:25px;color:#42516a}.empty>div{font-size:45px;color:#7894c0}.empty h3{font-size:18px;margin:13px 0 5px}.empty p{font-size:12px;line-height:1.6;color:#7b899c;max-width:270px}.empty button{margin-top:10px;background:#315be8;color:white;border:0;border-radius:9px;padding:11px 17px;font-weight:800;cursor:pointer}.console{min-height:67px;padding:12px 16px;background:#0c192a;color:#91a5c0}.console>span{font-size:9px;letter-spacing:1.3px;font-weight:900}.console p{font:11px ui-monospace,monospace;color:#bcd0e8;margin:8px 0}.console small{font-size:9px;color:#7389a6}
  .guide{max-width:1400px;margin:18px auto 0;background:#102139;border:1px solid #ffffff19;border-radius:14px;padding:16px 19px}.guide-toggle{display:flex;justify-content:space-between;width:100%;border:0;background:none;color:#e5efff;font-weight:800;font-size:12px;text-align:left;cursor:pointer}.guide-toggle b{font-size:19px;color:#80aaff}.guide-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;margin-top:15px}.guide-grid article{border-top:1px solid #ffffff18;padding-top:13px}.guide-grid b{font-size:11px;color:#8db4ff}.guide-grid p{font-size:11px;line-height:1.6;color:#a6b8d0;margin-bottom:0}
  footer{max-width:1400px;margin:22px auto 0;color:#7288a5;font-size:10px}footer span{color:#9bb6dc}
  @media(max-width:900px){.workspace{grid-template-columns:1fr}.intro-mark{font-size:50px}.preview-body{height:390px}.guide-grid{grid-template-columns:1fr;gap:12px}.guide-grid article{padding-top:10px}}
  @media(max-width:520px){.lab{padding:0 12px 24px}.top{height:65px}.brand{font-size:10px}.brand span{width:31px;height:31px}.top-right{gap:10px}.online{display:none}.back{font-size:10px}.intro{margin:27px auto 20px}.intro-mark{display:none}.intro h1{font-size:34px}.intro p:not(.eyebrow){font-size:12px}.panel-top{height:45px}.file-tabs{padding-left:5px}.file-tabs button{padding:10px 8px;font-size:10px}textarea{height:350px;padding:14px;font-size:12px}.editor-actions{gap:6px}.editor-actions button{padding:10px;font-size:9px}.preview-body{height:350px}.guide{padding:14px}.guide-grid{gap:8px}}
  `}</style>
 </main>;
}
