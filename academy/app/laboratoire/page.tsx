"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Track = { id: string; title: string; category: string; description: string; tools: string[]; color: string; kind: string };
const tracks: Track[] = [
 {id:"web",title:"Développement web",category:"Programmation",description:"Construis des pages web interactives et responsive.",tools:["HTML","CSS","JavaScript"],color:"#3978f6",kind:"code"},
 {id:"python",title:"Programmation Python",category:"Programmation",description:"Variables, conditions, boucles, fonctions et projets Python.",tools:["Python 3","Console","Exercices"],color:"#e4b64f",kind:"python"},
 {id:"fullstack",title:"Développement Full Stack",category:"Programmation",description:"Travaille le front-end, les API, les données et l'architecture.",tools:["JavaScript","API","Architecture"],color:"#5b8cff",kind:"code"},
 {id:"java",title:"Java",category:"Programmation",description:"Entraîne-toi à structurer des programmes orientés objet.",tools:["Java","POO","Algorithmes"],color:"#e78b58",kind:"code"},
 {id:"cpp",title:"C et C++",category:"Programmation",description:"Pratique les bases, les pointeurs, les fonctions et les structures.",tools:["C","C++","Algorithmes"],color:"#7a9be8",kind:"code"},
 {id:"sql",title:"Bases de données et SQL",category:"Données",description:"Crée des tables, insère des données et interroge une base.",tools:["SQL","SELECT","JOIN"],color:"#59b6a3",kind:"sql"},
 {id:"cyber",title:"Cybersécurité",category:"Sécurité",description:"Apprends à protéger les comptes et à analyser les risques.",tools:["Hygiène numérique","Mots de passe","Diagnostic"],color:"#db7181",kind:"cyber"},
 {id:"office",title:"Bureautique",category:"Productivité",description:"Entraîne-toi aux formules de tableur et aux calculs professionnels.",tools:["Excel","Formules","Données"],color:"#5baf7d",kind:"office"},
 {id:"design",title:"Design UI/UX",category:"Création",description:"Teste une palette, une hiérarchie visuelle et un mini design system.",tools:["Couleurs","Interface","Accessibilité"],color:"#a18ae8",kind:"design"},
 {id:"marketing",title:"Marketing digital",category:"Business",description:"Calcule les indicateurs d'une campagne et interprète les résultats.",tools:["Acquisition","Conversion","ROI"],color:"#d59a52",kind:"marketing"},
 {id:"agile",title:"Gestion de projet agile",category:"Business",description:"Organise un sprint et répartis les tâches d'une équipe.",tools:["Kanban","Sprint","Priorités"],color:"#55a6bf",kind:"agile"},
 {id:"qa",title:"Tests logiciels et qualité",category:"Qualité",description:"Prépare des cas de test et vérifie les critères d'acceptation.",tools:["Scénarios","Résultats","Bugs"],color:"#8eaa68",kind:"qa"}
];

const samples: Record<string,string> = {
 html: '<!doctype html>\n<html lang="fr">\n<head><meta charset="utf-8"><title>Mon projet</title></head>\n<body>\n  <main class="carte">\n    <h1>Bonjour VibeTech !</h1>\n    <p>Mon premier projet interactif.</p>\n    <button id="action">Tester</button>\n    <p id="resultat"></p>\n  </main>\n  <script src="script.js"><\/script>\n</body>\n</html>',
 css: 'body { font-family: Arial, sans-serif; background: #edf3ff; padding: 40px; }\n.carte { max-width: 520px; margin: auto; padding: 32px; border-radius: 20px; background: white; text-align: center; box-shadow: 0 15px 45px #19345b22; }\nbutton { border: 0; border-radius: 9px; padding: 12px 18px; background: #315be8; color: white; cursor: pointer; }',
 js: 'const bouton = document.querySelector("#action");\nconst resultat = document.querySelector("#resultat");\nbouton?.addEventListener("click", () => {\n  resultat.textContent = "Bravo, ton JavaScript fonctionne !";\n});',
 python: 'nom = "Développeur"\nfor numero in range(1, 4):\n    print(f"Bonjour {nom} — exercice {numero}")\n\n# Modifie le code puis exécute-le.',
 java: 'public class Main {\n    public static void main(String[] args) {\n        String nom = "VibeTech";\n        System.out.println("Bonjour " + nom + " !");\n    }\n}',
 c: '#include <stdio.h>\n\nint main(void) {\n    printf("Bonjour VibeTech !\\n");\n    return 0;\n}',
 cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Bonjour VibeTech !" << endl;\n    return 0;\n}',
 sql: 'CREATE TABLE etudiants (id INTEGER, nom TEXT, note INTEGER);\nINSERT INTO etudiants VALUES (1, \'Awa\', 16), (2, \'Moussa\', 12), (3, \'Yao\', 18);\nSELECT nom, note FROM etudiants WHERE note >= 15 ORDER BY note DESC;'
};

const initialSql = samples.sql;
type LabProject = { id: string; name: string; language: string; code: string; updatedAt: number };
export default function LaboratoirePage() {
 const [selected,setSelected] = useState("web");
 const [language,setLanguage] = useState("html");
 const [code,setCode] = useState(samples.html);
 const [output,setOutput] = useState("Choisis un atelier puis lance ton premier exercice.");
 const [preview,setPreview] = useState("");
 const [busy,setBusy] = useState(false);
 const [filter,setFilter] = useState("Tous");
 const [password,setPassword] = useState("");
 const [formula,setFormula] = useState("=SOMME(12;18;25)");
 const [formulaResult,setFormulaResult] = useState("55");
 const [brandColor,setBrandColor] = useState("#3978f6");
 const [campaign,setCampaign] = useState({spend:"50000",clicks:"1200",leads:"96",sales:"24",revenue:"180000"});
 const [tasks,setTasks] = useState([{id:1,text:"Définir les objectifs du sprint",done:true},{id:2,text:"Créer la maquette de l'écran d'accueil",done:false},{id:3,text:"Tester le formulaire d'inscription",done:false}]);
 const [newTask,setNewTask] = useState("");
 const [saveState,setSaveState] = useState("Sauvegarde locale activée");
 const [showHelp,setShowHelp] = useState(false);
 const [tests,setTests] = useState([{name:"L'inscription accepte un e-mail valide",done:false},{name:"Un mot de passe trop court est refusé",done:false},{name:"Un utilisateur déconnecté est redirigé",done:false}]);
 const [projects,setProjects] = useState<LabProject[]>([]);
 const [activeProjectId,setActiveProjectId] = useState("");
 const [projectName,setProjectName] = useState("Mon premier projet");
 const [projectMessage,setProjectMessage] = useState("Crée un projet pour commencer à organiser tes travaux.");
 useEffect(()=>{try{const raw=localStorage.getItem("vibetech-lab-projects-v1");if(raw){const saved=JSON.parse(raw);if(Array.isArray(saved))setProjects(saved.filter((p:any)=>p&&typeof p.id==="string"&&typeof p.name==="string"&&typeof p.language==="string"&&typeof p.code==="string"));}}catch{}},[]);
 useEffect(()=>{try{const raw=localStorage.getItem("vibetech-lab-workspace-v1");if(raw){const saved=JSON.parse(raw);if(saved&&typeof saved==="object"){if(typeof saved.language==="string"&&samples[saved.language])setLanguage(saved.language);if(typeof saved.code==="string")setCode(saved.code);if(typeof saved.selected==="string"&&tracks.some(t=>t.id===saved.selected))setSelected(saved.selected);}}}catch{}},[]);
 useEffect(()=>{try{localStorage.setItem("vibetech-lab-workspace-v1",JSON.stringify({language,code,selected}));setSaveState("Code sauvegardé automatiquement");}catch{setSaveState("Sauvegarde indisponible sur ce navigateur");}},[language,code,selected]);
 const track = tracks.find(t=>t.id===selected) || tracks[0];
 const categories = ["Tous","Programmation","Données","Sécurité","Productivité","Création","Business","Qualité"];
 const visibleTracks = tracks.filter(t=>filter==="Tous"||t.category===filter);
 const passwordScore = useMemo(()=>{let n=0;if(password.length>=12)n++;if(/[A-Z]/.test(password))n++;if(/[a-z]/.test(password))n++;if(/[0-9]/.test(password))n++;if(/[^A-Za-z0-9]/.test(password))n++;return n;},[password]);
 const campaignMetrics = useMemo(()=>{const s=Number(campaign.spend)||0,c=Number(campaign.clicks)||0,l=Number(campaign.leads)||0,v=Number(campaign.sales)||0,r=Number(campaign.revenue)||0;return {cpc:c?s/c:0,lead:c?l/c*100:0,conv:l?v/l*100:0,roi:s?(r-s)/s*100:0};},[campaign]);

 function persistProjects(next:LabProject[]){setProjects(next);try{localStorage.setItem("vibetech-lab-projects-v1",JSON.stringify(next));}catch{setProjectMessage("Sauvegarde locale indisponible sur ce navigateur.");}}
 function createProject(){const name=projectName.trim()||"Projet sans titre";const p:LabProject={id:Date.now().toString(36)+Math.random().toString(36).slice(2,8),name,language,code,updatedAt:Date.now()};persistProjects([p,...projects]);setActiveProjectId(p.id);setProjectName(name);setProjectMessage("Projet créé et enregistré sur cet appareil.");}
 function saveProject(){if(!activeProjectId){createProject();return;}persistProjects(projects.map(p=>p.id===activeProjectId?{...p,name:projectName.trim()||p.name,language,code,updatedAt:Date.now()}:p));setProjectMessage("Projet enregistré sur cet appareil.");}
 function openProject(p:LabProject){setActiveProjectId(p.id);setProjectName(p.name);setLanguage(p.language);setCode(p.code);setSelected(p.language==="python"?"python":p.language==="sql"?"sql":p.language==="java"?"java":p.language==="c"||p.language==="cpp"?"cpp":"web");setPreview("");setOutput("Projet « "+p.name+" » ouvert.");setProjectMessage("Projet ouvert : "+p.name);}
 function renameProject(){if(!activeProjectId)return;persistProjects(projects.map(p=>p.id===activeProjectId?{...p,name:projectName.trim()||p.name,updatedAt:Date.now()}:p));setProjectMessage("Nom du projet mis à jour.");}
 function deleteProject(id:string){const p=projects.find(x=>x.id===id);if(!p||!window.confirm("Supprimer le projet « "+p.name+" » ?"))return;persistProjects(projects.filter(x=>x.id!==id));if(activeProjectId===id){setActiveProjectId("");setProjectName("Mon premier projet");setCode(samples[language]||"");}setProjectMessage("Projet supprimé.");}
 function chooseTrack(id:string){setSelected(id);const t=tracks.find(x=>x.id===id)||tracks[0];if(t.kind==="python"){setLanguage("python");setCode(samples.python);}else if(t.kind==="sql"){setLanguage("sql");setCode(initialSql);}else if(t.id==="java"){setLanguage("java");setCode(samples.java);}else if(t.id==="cpp"){setLanguage("cpp");setCode(samples.cpp);}else{setLanguage("html");setCode(samples.html);}setOutput("Atelier "+t.title+" prêt. Lis le défi et commence à pratiquer.");setPreview("");}
 function chooseLanguage(v:string){setLanguage(v);setCode(samples[v]||"");setOutput("Modèle "+v.toUpperCase()+" chargé.");setPreview("");}
 async function runCode(){
  setBusy(true);setPreview("");
  try {
   if(language==="html"||language==="css"||language==="js"){
    const html=language==="html"?code:samples.html;
    const css=language==="css"?code:samples.css;
    const js=language==="js"?code:samples.js;
    const combined=html.replace("</head>","<style>"+css.replace(/<\/style/gi,"")+"</style></head>").replace(/<script src="script.js"><\/script>/i,"<script>"+js.replace(/<\/script/gi,"")+"</script>");
    setPreview(combined);setOutput("Projet web exécuté dans un aperçu isolé. Tu peux modifier le code et relancer.");
   } else if(language==="python"){
    const w=window as any;
    if(!w.loadPyodide){await new Promise<void>((resolve,reject)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/pyodide/v0.27.2/full/pyodide.js";s.onload=()=>resolve();s.onerror=()=>reject(new Error("Chargement de Pyodide impossible. Vérifie ta connexion internet."));document.head.appendChild(s);});}
    if(!w.vibePyodide)w.vibePyodide=await w.loadPyodide();
    await w.vibePyodide.runPythonAsync("import sys\nfrom io import StringIO\n_vibe_out = StringIO()\n_old_stdout = sys.stdout\nsys.stdout = _vibe_out\ntry:\n"+code.split("\n").map((line:string)=>"    "+line).join("\n")+"\nfinally:\n    sys.stdout = _old_stdout\n_vibe_result = _vibe_out.getvalue()");
    const result=w.vibePyodide.globals.get("_vibe_result");setOutput(result||"Programme exécuté sans sortie. Vérifie les variables ou ajoute print().");
   } else if(language==="sql"){
    const w=window as any;
    if(!w.initSqlJs){await new Promise<void>((resolve,reject)=>{const s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/sql-wasm.js";s.onload=()=>resolve();s.onerror=()=>reject(new Error("Chargement du moteur SQL impossible."));document.head.appendChild(s);});}
    const SQL=await w.initSqlJs({locateFile:(file:string)=>"https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/"+file});const db=new SQL.Database();const rows:any[]=[];code.split(";").filter((x:string)=>x.trim()).forEach((statement:string)=>{const result=db.exec(statement);result.forEach((table:any)=>rows.push({columns:table.columns,values:table.values}));});setOutput(rows.length?rows.map(r=>r.columns.join(" | ")+"\n"+r.values.map((v:any[])=>v.join(" | ")).join("\n")).join("\n\n"):"Requêtes exécutées. Aucune table de résultats à afficher.");db.close();
   } else {setOutput("Ton code "+language.toUpperCase()+" est prêt dans l'éditeur. L'exécution native de ce langage nécessite un compilateur serveur sécurisé, qui sera ajouté dans une prochaine étape. Tu peux déjà écrire, copier et travailler les exercices.");}
  } catch(e:any){setOutput("Erreur : "+(e?.message||"exécution impossible"));}
  finally{setBusy(false);}
 }
 function downloadCode(){const ext:Record<string,string>={html:"html",css:"css",js:"js",python:"py",java:"java",c:"c",cpp:"cpp",sql:"sql"};const blob=new Blob([code],{type:"text/plain;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="vibetech-projet."+ (ext[language]||"txt");a.click();URL.revokeObjectURL(url);setOutput("Fichier téléchargé : vibetech-projet."+(ext[language]||"txt"));}
 function handleEditorKeyDown(e:React.KeyboardEvent<HTMLTextAreaElement>){if(e.key==="Tab"){e.preventDefault();const el=e.currentTarget;const start=el.selectionStart;const end=el.selectionEnd;const next=code.slice(0,start)+"  "+code.slice(end);setCode(next);requestAnimationFrame(()=>{el.selectionStart=el.selectionEnd=start+2;});}if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();void runCode();}}
 function runFormula(){const nums=(formula.match(/-?\d+(?:[.,]\d+)?/g)||[]).map((x:string)=>Number(x.replace(",",".")));if(formula.toUpperCase().startsWith("=SOMME"))setFormulaResult(String(nums.reduce((a:number,b:number)=>a+b,0)));else if(formula.toUpperCase().startsWith("=MOYENNE"))setFormulaResult(String(nums.length?nums.reduce((a:number,b:number)=>a+b,0)/nums.length:0));else if(formula.toUpperCase().startsWith("=MAX"))setFormulaResult(String(Math.max(...nums)));else if(formula.toUpperCase().startsWith("=MIN"))setFormulaResult(String(Math.min(...nums)));else setFormulaResult("Formule non prise en charge dans cette démonstration.");}
 function addTask(){if(!newTask.trim())return;setTasks(old=>[...old,{id:Date.now(),text:newTask.trim(),done:false}]);setNewTask("");}
 return <main className="lab-shell">
  <header className="lab-nav"><Link href="/" className="brand"><b>V</b> VIBETECH ACADEMY</Link><div className="nav-right"><span className="live"><i/> LABORATOIRE MULTIDISCIPLINAIRE</span><Link href="/">← Retour à la plateforme</Link></div></header>
  <section className="hero"><div><span className="eyebrow">VIBETECH PRACTICE HUB · APPRENDRE EN FAISANT</span><h1>Le grand laboratoire <em>des compétences.</em></h1><p>Un espace pratique pour expérimenter, créer, tester et progresser dans toutes les familles de formation.</p><div className="hero-stats"><span><strong>12</strong> espaces pratiques</span><span><strong>6+</strong> langages et outils</span><span><strong>100%</strong> depuis ton navigateur</span></div></div><div className="hero-symbol">{ "{ }" }</div></section>
  <section className="tracks-section"><div className="section-title"><div><span className="eyebrow">CHOISIS TON UNIVERS</span><h2>Ateliers de formation</h2></div><span className="count">{tracks.length} domaines disponibles</span></div><div className="filters">{categories.map(c=><button key={c} className={filter===c?"selected":""} onClick={()=>setFilter(c)}>{c}</button>)}</div><div className="track-grid">{visibleTracks.map(t=><button key={t.id} className={"track-card "+(selected===t.id?"chosen":"")} onClick={()=>chooseTrack(t.id)} style={{"--track":t.color} as React.CSSProperties}><span className="track-category">{t.category}</span><strong>{t.title}</strong><p>{t.description}</p><span className="track-tools">{t.tools.join(" · ")}</span><span className="track-open">Ouvrir l'atelier →</span></button>)}</div></section>
  <section className="workbench"><div className="workbench-head"><div><span className="eyebrow">ESPACE DE TRAVAIL ACTIF</span><h2>{track.title}</h2><p>{track.description}</p></div><span className="active-pill">● Atelier sélectionné</span></div>

  <section className="projects-panel"><div className="projects-heading"><div><span className="eyebrow">TON ESPACE PERSONNEL</span><h3>Mes projets</h3><p>Crée, enregistre et retrouve tes travaux dans ce navigateur.</p></div><span className="project-count">{projects.length} projet(s)</span></div>
   <div className="project-create"><input aria-label="Nom du projet" value={projectName} onChange={e=>setProjectName(e.target.value)} placeholder="Nom de ton projet"/><button className="primary" onClick={createProject}>＋ Créer un projet</button><button onClick={saveProject}>Enregistrer le projet</button>{activeProjectId&&<button onClick={renameProject}>Renommer</button>}</div>
   <p className="project-message">{projectMessage}</p>
   {projects.length>0?<div className="project-list">{projects.map(p=><article className={"project-item "+(p.id===activeProjectId?"current":"")} key={p.id}><button className="project-open" onClick={()=>openProject(p)}><strong>{p.name}</strong><span>{p.language.toUpperCase()} · Modifié le {new Date(p.updatedAt).toLocaleDateString("fr-FR")}</span></button><button className="project-delete" aria-label={"Supprimer "+p.name} onClick={()=>deleteProject(p.id)}>Supprimer</button></article>)}</div>:<div className="project-empty">Aucun projet enregistré pour le moment. Crée ton premier projet pour le retrouver ici.</div>}
   <small className="project-storage">Les projets sont enregistrés localement sur l'appareil utilisé. Une sauvegarde en ligne liée au compte permettra ensuite de les retrouver sur plusieurs appareils.</small></section>
  {(track.kind==="code"||track.kind==="python"||track.kind==="sql")&&<div className="editor-layout"><div className="editor-box"><div className="editor-top"><span>ÉDITEUR DE CODE · {language.toUpperCase()}</span><select aria-label="Langage de programmation" value={language} onChange={e=>chooseLanguage(e.target.value)}>{["html","css","js","python","java","c","cpp","sql"].map(x=><option key={x} value={x}>{x.toUpperCase()}</option>)}</select></div><div className="editor-filebar"><span>●</span><strong>vibetech-projet.{({html:"html",css:"css",js:"js",python:"py",java:"java",c:"c",cpp:"cpp",sql:"sql"} as Record<string,string>)[language]}</strong><small>{code.split("\n").length} lignes · {code.length} caractères</small></div><textarea aria-label="Éditeur de code" spellCheck={false} autoCapitalize="off" autoCorrect="off" value={code} onChange={e=>setCode(e.target.value)} onKeyDown={handleEditorKeyDown}/><div className="editor-actions"><button className="primary" disabled={busy} onClick={runCode}>{busy?"Exécution…":"▶ Exécuter"}</button><button onClick={()=>{navigator.clipboard?.writeText(code);setOutput("Code copié dans le presse-papiers.");}}>Copier</button><button onClick={downloadCode}>↓ Télécharger</button><button onClick={()=>setCode(samples[language]||"")}>Réinitialiser</button><button onClick={()=>setShowHelp(v=>!v)}>Raccourcis</button></div>{showHelp&&<div className="editor-help">Tab : indentation de deux espaces · Ctrl + Entrée : exécuter le code · Copier : envoyer le code dans le presse-papiers.</div>}<div className="editor-status"><span>{saveState}</span><span>{language.toUpperCase()} · UTF-8</span></div></div><div className="output-box"><div className="output-head"><span>RÉSULTAT / CONSOLE</span><div className="console-actions"><span className="console-dot"/><button onClick={()=>{setOutput("Console effacée.");setPreview("");}}>Effacer</button></div></div>{preview?<iframe title="Aperçu web" sandbox="allow-scripts" srcDoc={preview}/>:<pre>{output}</pre>}</div></div>}
  {track.kind==="cyber"&&<div className="tool-panel"><div className="tool-card"><h3>🔐 Vérificateur de robustesse</h3><p>Teste un mot de passe fictif. Ne saisis jamais ton vrai mot de passe.</p><input type="text" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Exemple : VibeTech!2026" /><div className="strength"><span style={{width:(passwordScore*20)+"%"}}/><b>{["Très faible","Faible","Moyen","Correct","Fort","Excellent"][passwordScore]}</b></div><small>{passwordScore}/5 critères : longueur, majuscule, minuscule, chiffre et caractère spécial.</small></div><div className="tool-card"><h3>Checklist de sécurisation</h3>{["Activer l'authentification à deux facteurs","Mettre à jour le système et les applications","Utiliser un mot de passe unique","Vérifier les liens avant de cliquer","Effectuer des sauvegardes régulières"].map(x=><label className="check-row" key={x}><input type="checkbox"/>{x}</label>)}</div></div>}
  {track.kind==="office"&&<div className="tool-panel"><div className="tool-card"><h3>📊 Mini-laboratoire de formules</h3><p>Essaie les fonctions de base d'un tableur avec des valeurs d'exemple.</p><select value={formula} onChange={e=>setFormula(e.target.value)}><option>=SOMME(12;18;25)</option><option>=MOYENNE(12;18;25)</option><option>=MAX(12;18;25)</option><option>=MIN(12;18;25)</option></select><button className="primary" onClick={runFormula}>Calculer la formule</button><div className="formula-result"><span>RÉSULTAT</span><strong>{formulaResult}</strong></div><small>Fonctions prises en charge : SOMME, MOYENNE, MAX et MIN.</small></div><div className="tool-card"><h3>Défi bureautique</h3><p>À partir des notes 12, 18 et 25, calcule la moyenne, puis identifie la valeur maximale et minimale.</p><p className="hint">Astuce : dans Excel, utilise =MOYENNE(B2:B4).</p></div></div>}
  {track.kind==="design"&&<div className="tool-panel"><div className="tool-card"><h3>🎨 Atelier de couleurs</h3><p>Choisis une couleur principale et observe un aperçu de carte d'interface.</p><input type="color" value={brandColor} onChange={e=>setBrandColor(e.target.value)}/><div className="design-preview"><div style={{background:brandColor}}/><h3>Bienvenue dans ton espace</h3><p>Une interface claire, cohérente et accessible.</p><button style={{background:brandColor}}>Action principale</button></div><small>Défi : vérifie que le texte reste lisible et que les boutons sont faciles à repérer.</small></div></div>}
  {track.kind==="marketing"&&<div className="tool-panel"><div className="tool-card"><h3>📈 Simulateur de campagne</h3><p>Modifie les données pour analyser une campagne fictive.</p><div className="metric-inputs">{Object.entries({spend:"Budget dépensé (FCFA)",clicks:"Clics",leads:"Prospects",sales:"Ventes",revenue:"Chiffre d'affaires (FCFA)"}).map(([k,label])=><label key={k}>{label}<input type="number" min="0" value={(campaign as any)[k]} onChange={e=>setCampaign(old=>({...old,[k]:e.target.value}))}/></label>)}</div><div className="metric-grid"><div><span>Coût par clic</span><b>{campaignMetrics.cpc.toFixed(1)} FCFA</b></div><div><span>Taux de clic vers prospect</span><b>{campaignMetrics.lead.toFixed(1)} %</b></div><div><span>Conversion prospect / vente</span><b>{campaignMetrics.conv.toFixed(1)} %</b></div><div><span>ROI estimé</span><b>{campaignMetrics.roi.toFixed(1)} %</b></div></div></div></div>}
  {track.kind==="agile"&&<div className="tool-panel"><div className="tool-card"><h3>🗂️ Tableau Kanban de ton sprint</h3><p>Ajoute des tâches et coche-les lorsqu'elles sont terminées.</p><div className="task-add"><input value={newTask} onChange={e=>setNewTask(e.target.value)} placeholder="Nouvelle tâche du sprint"/><button className="primary" onClick={addTask}>Ajouter</button></div><div className="task-list">{tasks.map(t=><label className="check-row" key={t.id}><input type="checkbox" checked={t.done} onChange={e=>setTasks(old=>old.map(x=>x.id===t.id?{...x,done:e.target.checked}:x))}/><span style={{textDecoration:t.done?"line-through":"none"}}>{t.text}</span><small>{t.done?"Terminé":"À faire"}</small></label>)}</div><div className="progress-line"><span style={{width:(tasks.length?tasks.filter(t=>t.done).length/tasks.length*100:0)+"%"}}/></div></div></div>}
  {track.kind==="qa"&&<div className="tool-panel"><div className="tool-card"><h3>🧪 Atelier de cas de test</h3><p>Exécute mentalement ces scénarios sur une application de démonstration et coche les vérifications réalisées.</p>{tests.map((t,i)=><label className="check-row" key={t.name}><input type="checkbox" checked={t.done} onChange={e=>setTests(old=>old.map((x,j)=>j===i?{...x,done:e.target.checked}:x))}/>{t.name}<small>{t.done?"Vérifié":"À tester"}</small></label>)}<div className="progress-line"><span style={{width:(tests.filter(t=>t.done).length/tests.length*100)+"%"}}/></div><p className="hint">{tests.filter(t=>t.done).length} scénario(s) vérifié(s) sur {tests.length}.</p></div></div>}
  <div className="challenge"><span>🎯 DÉFI CONSEILLÉ</span><h3>{track.id==="python"?"Crée une fonction qui calcule la moyenne de trois notes.":track.id==="sql"?"Affiche les étudiants ayant une note supérieure ou égale à 15.":track.id==="cyber"?"Établis une checklist de protection pour un compte étudiant.":track.id==="office"?"Calcule la moyenne d'une classe et identifie la meilleure note.":track.id==="design"?"Crée une carte avec une couleur principale et un bouton contrasté.":track.id==="marketing"?"Améliore le ROI en réduisant le coût ou en augmentant les ventes.":track.id==="agile"?"Organise trois tâches en priorisant la plus importante.":track.id==="qa"?"Ajoute un scénario de test pour la réinitialisation du mot de passe.":"Crée une mini-page qui présente une formation et un bouton d'action."}</h3><p>Travaille dans l'atelier, puis compare ton résultat avec les objectifs du cours correspondant.</p></div>
  </section>
  <section className="lab-note"><strong>À propos des environnements d'exécution</strong><p>HTML, CSS et JavaScript s'exécutent dans un aperçu isolé. Python utilise Pyodide dans le navigateur et SQL un moteur SQLite côté navigateur. Les éditeurs Java, C et C++ permettent déjà de rédiger et copier du code ; leur compilation en ligne nécessitera un service serveur sécurisé dédié. Les ateliers de cybersécurité sont défensifs et pédagogiques.</p></section>
  <footer>VibeTech Academy · Laboratoire multidisciplinaire · Pratique, expérimentation et progression</footer>
  <style jsx>{`
  .lab-shell{min-height:100vh;background:radial-gradient(ellipse at 10% 0%,#28508a44,transparent 35%),#081426;color:#eef4ff;padding:0 4vw 35px}.lab-nav{height:72px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #ffffff1b}.brand{display:flex;gap:10px;align-items:center;color:white;text-decoration:none;font-size:12px;font-weight:900;letter-spacing:1px}.brand b{display:grid;place-items:center;width:34px;height:34px;border-radius:11px;background:linear-gradient(135deg,#367bff,#765bff);font-size:19px}.nav-right{display:flex;align-items:center;gap:22px}.nav-right a{color:#b8c8de;text-decoration:none;font-size:11px}.live{font-size:9px;letter-spacing:1px;color:#9fb4d0;font-weight:800}.live i{display:inline-block;width:7px;height:7px;background:#4bd7a0;border-radius:50%;margin-right:7px}.hero{max-width:1450px;margin:42px auto 34px;display:flex;align-items:center;justify-content:space-between}.eyebrow{font-size:9px;letter-spacing:1.8px;color:#7eabff;font-weight:900}.hero h1{font-size:clamp(34px,4.5vw,55px);letter-spacing:-2px;margin:10px 0}.hero h1 em{font-style:normal;color:#6be1c6}.hero p{color:#a9bad1;max-width:700px;line-height:1.7;font-size:14px}.hero-stats{display:flex;gap:28px;margin-top:23px;color:#93a8c5;font-size:10px}.hero-stats strong{display:block;color:white;font-size:19px;margin-bottom:3px}.hero-symbol{font-size:110px;font-weight:900;color:#6da0ff22;margin-right:6vw}.tracks-section,.workbench,.lab-note{max-width:1450px;margin:0 auto}.section-title,.workbench-head{display:flex;align-items:end;justify-content:space-between;margin-bottom:15px}.section-title h2,.workbench h2{font-size:23px;margin:5px 0}.count,.active-pill{font-size:10px;color:#9db1cc}.filters{display:flex;gap:7px;flex-wrap:wrap;margin:15px 0}.filters button{background:#14263e;border:1px solid #ffffff17;color:#aebfd5;border-radius:20px;padding:8px 12px;font-size:10px;cursor:pointer}.filters button.selected{background:#315fe8;border-color:#477bff;color:white}.track-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.track-card{--track:#3978f6;text-align:left;display:flex;flex-direction:column;align-items:flex-start;min-height:176px;padding:17px;border-radius:14px;border:1px solid #ffffff18;background:linear-gradient(145deg,color-mix(in srgb,var(--track) 15%,#14243a),#101e32 70%);color:#eff5ff;cursor:pointer;transition:.2s}.track-card:hover,.track-card.chosen{border-color:var(--track);transform:translateY(-2px);box-shadow:0 12px 32px #0003}.track-category{color:var(--track);font-size:9px;text-transform:uppercase;letter-spacing:1px;font-weight:900}.track-card strong{font-size:14px;margin:9px 0 5px}.track-card p{color:#a9bad0;font-size:10px;line-height:1.55;margin:0 0 12px}.track-tools{color:#7e95b3;font-size:9px;margin-top:auto}.track-open{color:#a8c4ff;font-size:10px;margin-top:12px;font-weight:800}.workbench{margin-top:35px;padding:23px;border:1px solid #ffffff20;border-radius:18px;background:#102139;box-shadow:0 18px 55px #0003}.workbench-head{align-items:center}.workbench-head p{font-size:11px;color:#a9bad0;margin:5px 0}.active-pill{padding:8px 11px;border-radius:20px;background:#1b3b3a;color:#7de0bb}.editor-layout{display:grid;grid-template-columns:1fr 1fr;gap:13px}.editor-box,.output-box,.tool-card{min-width:0;border:1px solid #ffffff19;border-radius:12px;overflow:hidden;background:#0b192b}.editor-top,.output-head{height:48px;padding:0 14px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #ffffff15;color:#9fb5d1;font-size:9px;letter-spacing:1px;font-weight:900}.editor-top select,.tool-card select{background:#1b2e49;color:white;border:1px solid #ffffff22;border-radius:7px;padding:7px}.editor-box textarea{width:100%;height:340px;display:block;resize:vertical;border:0;outline:0;background:#0a1524;color:#d9e8ff;padding:16px;font:12px/1.7 ui-monospace,Consolas,monospace;tab-size:2}.editor-actions{display:flex;gap:7px;flex-wrap:wrap;padding:11px}.editor-actions button,.output-head button{border:1px solid #ffffff22;background:#1a2d48;color:#c5d6ed;border-radius:7px;padding:9px 11px;font-size:10px;cursor:pointer}.editor-actions .primary,.primary{background:#326df5;border-color:#326df5;color:white}.output-box{display:flex;flex-direction:column}.output-head button{padding:6px 9px}.output-box iframe{width:100%;height:390px;border:0;background:white}.output-box pre{white-space:pre-wrap;overflow:auto;flex:1;min-height:340px;margin:0;padding:17px;color:#aee7c8;font:12px/1.7 ui-monospace,Consolas,monospace}.tool-panel{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}.tool-card{padding:20px}.tool-card h3{font-size:15px;margin:0 0 8px}.tool-card p,.tool-card small{color:#a9bad0;font-size:11px;line-height:1.65}.tool-card input:not([type=checkbox]):not([type=color]),.tool-card>input,.metric-inputs input,.task-add input{display:block;width:100%;background:#132741;border:1px solid #ffffff24;color:white;padding:11px;border-radius:8px;margin:12px 0;font-size:12px}.strength{height:8px;background:#263a53;border-radius:10px;margin:15px 0;position:relative}.strength span{display:block;height:100%;border-radius:10px;background:linear-gradient(90deg,#dc687b,#e5c15b,#4bc99b)}.strength b{position:absolute;top:13px;right:0;font-size:10px;color:#d8e5f7}.check-row{display:flex;align-items:center;gap:10px;padding:11px 0;border-bottom:1px solid #ffffff12;color:#d5e1f1;font-size:11px}.check-row input{accent-color:#4f8bff}.check-row small{margin-left:auto;color:#7f9ab9}.formula-result{display:flex;justify-content:space-between;align-items:center;background:#142944;border-radius:9px;padding:15px;margin:15px 0}.formula-result span{font-size:9px;color:#91a9c7;letter-spacing:1px}.formula-result strong{font-size:23px;color:#6be1c6}.design-preview{background:#f3f6fb;color:#24334a;border-radius:12px;padding:22px;margin:15px 0}.design-preview>div{height:7px;border-radius:5px}.design-preview h3{color:#24334a;margin-top:18px}.design-preview p{color:#68758a}.design-preview button{border:0;border-radius:7px;color:white;padding:10px 15px}.metric-inputs{display:grid;grid-template-columns:repeat(2,1fr);gap:9px}.metric-inputs label{font-size:10px;color:#9fb4cf}.metric-inputs input{margin:6px 0}.metric-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:9px;margin-top:15px}.metric-grid div{background:#142944;border-radius:9px;padding:13px}.metric-grid span{display:block;color:#9fb4cf;font-size:9px}.metric-grid b{display:block;margin-top:7px;font-size:15px;color:#78e1c0}.task-add{display:flex;gap:8px}.task-add input{flex:1}.task-add button{border:0;border-radius:8px;padding:0 15px}.task-list{margin-top:10px}.progress-line{height:6px;background:#243852;border-radius:10px;margin-top:17px;overflow:hidden}.progress-line span{display:block;height:100%;background:#56d6b0}.hint{color:#8fb5ff!important}.challenge{margin-top:15px;border-radius:12px;padding:18px;background:linear-gradient(110deg,#1b3659,#172b43);border:1px solid #ffffff16}.challenge>span{font-size:9px;letter-spacing:1px;color:#79a9ff;font-weight:900}.challenge h3{font-size:14px;margin:8px 0}.challenge p{font-size:10px;color:#a9bad0;margin:0}.lab-note{margin-top:18px;border:1px solid #ffffff17;border-radius:12px;padding:17px;background:#0d1c30}.lab-note strong{font-size:11px}.lab-note p{font-size:10px;line-height:1.7;color:#98abc5;margin-bottom:0}.lab-shell footer{max-width:1450px;margin:20px auto 0;color:#748aa8;font-size:10px}
  @media(max-width:1050px){.track-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.hero-symbol{font-size:80px}.editor-layout{grid-template-columns:1fr}}
  @media(max-width:700px){.lab-shell{padding:0 13px 25px}.lab-nav{height:62px}.brand{font-size:9px}.brand b{width:30px;height:30px}.nav-right{gap:8px}.nav-right a{font-size:9px}.live{display:none}.hero{margin:28px auto}.hero h1{font-size:35px}.hero p{font-size:12px}.hero-symbol{display:none}.hero-stats{gap:14px}.hero-stats strong{font-size:16px}.hero-stats span{font-size:9px}.track-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.track-card{padding:13px;min-height:180px}.track-card strong{font-size:12px}.track-card p{font-size:9px}.section-title h2,.workbench h2{font-size:19px}.count{font-size:9px}.workbench{padding:13px;margin-top:24px}.workbench-head{align-items:flex-start;gap:8px}.active-pill{font-size:8px;white-space:nowrap}.editor-box textarea{height:300px;font-size:11px}.output-box iframe{height:300px}.tool-panel{grid-template-columns:1fr}.metric-inputs{grid-template-columns:1fr}.filters{gap:5px}.filters button{font-size:9px;padding:7px 9px}}

  /* Expérience mobile renforcée */
  @media(max-width:700px){
    .lab-shell{padding-left:12px;padding-right:12px;padding-bottom:calc(28px + env(safe-area-inset-bottom))}
    .lab-nav{height:auto;min-height:60px;padding:9px 0;gap:10px;align-items:center}
    .brand{font-size:9px;letter-spacing:.55px;max-width:58%;line-height:1.25}
    .brand b{flex:0 0 31px}
    .nav-right{gap:9px}
    .nav-right a{display:inline-flex;align-items:center;min-height:40px;padding:0 10px;border:1px solid #ffffff24;border-radius:10px;background:#ffffff0a;font-size:10px;white-space:nowrap}
    .hero{margin:24px auto 27px;display:block}
    .hero h1{max-width:13ch;font-size:clamp(31px,8vw,39px);line-height:1.04;letter-spacing:-1.3px}
    .hero p{max-width:42ch;font-size:13px;line-height:1.65}
    .hero-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:19px}
    .hero-stats span{line-height:1.35;min-width:0}
    .hero-stats strong{font-size:18px}
    .section-title{align-items:flex-start;gap:8px}
    .count{max-width:105px;text-align:right;line-height:1.4}
    .filters{display:flex;flex-wrap:nowrap;overflow-x:auto;padding:2px 0 8px;margin:12px -2px 13px;scrollbar-width:thin;-webkit-overflow-scrolling:touch}
    .filters button{flex:0 0 auto;min-height:39px;font-size:11px;padding:8px 12px}
    .track-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
    .track-card{min-height:190px;padding:13px;border-radius:13px}
    .track-card strong{font-size:13px;line-height:1.3}
    .track-card p{font-size:10px;line-height:1.5}
    .track-tools{font-size:9px;line-height:1.45}
    .track-open{font-size:10px}
    .workbench{padding:12px;border-radius:15px}
    .workbench-head{display:block}
    .workbench-head h2{font-size:21px;line-height:1.2}
    .workbench-head p{font-size:12px;line-height:1.55}
    .active-pill{display:inline-flex;margin-top:9px;white-space:normal}
    .editor-layout{grid-template-columns:minmax(0,1fr);gap:10px}
    .editor-box,.output-box{min-width:0}
    .editor-top,.output-head{height:46px;padding:0 11px}
    .editor-top select{font-size:14px;min-height:36px}
    .editor-box textarea{height:280px;min-height:220px;padding:13px;font-size:13px;line-height:1.6;tab-size:2;overflow:auto;white-space:pre}
    .editor-actions{display:grid;grid-template-columns:1fr 1fr;gap:7px;padding:9px}
    .editor-actions button{min-height:43px;padding:10px 7px;font-size:11px}
    .editor-actions .primary{grid-column:1/-1}
    .output-box iframe{height:270px}
    .output-box pre{min-height:170px;font-size:12px;overflow-wrap:anywhere}
    .tool-panel{grid-template-columns:minmax(0,1fr);gap:10px}
    .tool-card{padding:15px;min-width:0}
    .tool-card h3{font-size:15px;line-height:1.3}
    .tool-card p,.tool-card small{font-size:12px}
    .tool-card input:not([type=checkbox]):not([type=color]),.tool-card>input,.metric-inputs input,.task-add input{font-size:16px;min-height:44px}
    .tool-card select{font-size:14px;min-height:42px;max-width:100%}
    .check-row{align-items:flex-start;min-height:45px;font-size:12px;line-height:1.45}
    .check-row input{width:18px;height:18px;flex:0 0 18px;margin-top:1px}
    .check-row small{font-size:10px}
    .metric-inputs{grid-template-columns:1fr}
    .metric-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
    .metric-grid div{padding:11px;min-width:0}
    .metric-grid b{font-size:13px;overflow-wrap:anywhere}
    .task-add{align-items:stretch}
    .task-add input{min-width:0}
    .task-add button{min-height:44px;padding:0 12px}
    .challenge{padding:15px}
    .challenge h3{font-size:13px;line-height:1.5}
    .lab-note{padding:14px}
    .lab-note p{font-size:11px}
    .lab-shell footer{line-height:1.6;padding-bottom:8px}
  }
  @media(max-width:390px){
    .track-grid{grid-template-columns:1fr}
    .track-card{min-height:0}
    .hero-stats{gap:5px}
    .hero-stats span{font-size:8px}
    .editor-actions{grid-template-columns:1fr}
    .editor-actions .primary{grid-column:auto}
    .metric-grid{grid-template-columns:1fr 1fr}
  }



  .projects-panel{max-width:1450px;margin:0 auto 18px;padding:19px;border:1px solid #ffffff20;border-radius:15px;background:linear-gradient(135deg,#142b49,#0d1d32)}
  .projects-heading{display:flex;align-items:center;justify-content:space-between;gap:12px}.projects-heading h3{font-size:18px;margin:5px 0}.projects-heading p{font-size:11px;color:#a9bad0;margin:0}.project-count{font-size:10px;color:#8fe1c4;background:#173b3a;padding:8px 11px;border-radius:20px}
  .project-create{display:flex;gap:8px;flex-wrap:wrap;margin-top:15px}.project-create input{flex:1;min-width:180px;background:#0b192b;border:1px solid #ffffff25;color:white;border-radius:8px;padding:11px;font-size:11px}.project-create button,.project-delete{background:#1b304c;border:1px solid #ffffff20;color:#d6e5f7;border-radius:8px;padding:10px 13px;font-size:10px;cursor:pointer}.project-create button.primary{background:#326df5;border-color:#326df5;color:white}.project-message{font-size:10px;color:#8fe1c4;margin:10px 0}.project-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.project-item{display:flex;align-items:center;gap:6px;padding:9px;background:#0b1a2d;border:1px solid #ffffff16;border-radius:9px;min-width:0}.project-item.current{border-color:#5b91ff}.project-open{flex:1;min-width:0;text-align:left;background:none;border:0;color:#e8f1ff;cursor:pointer}.project-open strong,.project-open span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.project-open strong{font-size:11px}.project-open span{font-size:9px;color:#8ea5c3;margin-top:5px}.project-delete{padding:7px 8px;color:#f0a3a9}.project-empty{padding:14px;background:#0b1a2d;border:1px dashed #ffffff25;border-radius:9px;color:#9eb2ce;font-size:10px}.project-storage{display:block;color:#7e95b3;font-size:9px;line-height:1.5;margin-top:10px}
  .editor-filebar{height:35px;display:flex;align-items:center;gap:8px;padding:0 13px;background:#101f33;border-bottom:1px solid #ffffff12;color:#8da6c5;font-size:10px}
  .editor-filebar>span{color:#56d6b0}.editor-filebar strong{color:#dce8f8;font-weight:700}.editor-filebar small{margin-left:auto;color:#7990ae;font-size:9px}
  .editor-status{display:flex;justify-content:space-between;gap:10px;padding:8px 12px;border-top:1px solid #ffffff12;background:#0e1d30;color:#7e9abb;font-size:9px}
  .editor-help{padding:10px 13px;background:#172b46;color:#bcd0eb;font-size:10px;line-height:1.6}
  .console-actions{display:flex;align-items:center;gap:9px}.console-dot{width:7px;height:7px;border-radius:50%;background:#50d5a0;box-shadow:0 0 9px #50d5a077}
  .track-card{position:relative}.track-card:focus-visible,.filters button:focus-visible,.editor-actions button:focus-visible{outline:2px solid #8db7ff;outline-offset:3px}
  .track-card.chosen{background:linear-gradient(145deg,color-mix(in srgb,var(--track) 24%,#14243a),#101e32 70%)}
  .editor-actions button{min-height:37px}.editor-actions button:hover,.output-head button:hover{filter:brightness(1.18)}
  .editor-box textarea{white-space:pre;overflow:auto;overscroll-behavior:contain}
  @media(max-width:700px){.projects-panel{padding:13px}.project-create{display:grid;grid-template-columns:1fr 1fr}.project-create input{grid-column:1/-1;min-height:42px;font-size:14px}.project-create button{min-height:40px}.project-list{grid-template-columns:1fr}.editor-filebar{font-size:9px}.editor-filebar small{font-size:8px}.editor-status{font-size:8px}.editor-actions button{min-height:42px}.editor-help{font-size:11px}}

  `}</style>
 </main>;
}
