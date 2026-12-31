"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import TeamUsageHeartbeat from "../../components/TeamUsageHeartbeat";

type Message = { role: "user" | "assistant"; content: string };
type Role = "professeur" | "tuteur" | "examinateur" | "mentor";

const roles: { id: Role; title: string; detail: string; icon: string }[] = [
  { id: "professeur", title: "Professeur", detail: "Enseigne et explique", icon: "🎓" },
  { id: "tuteur", title: "Tuteur", detail: "Accompagne pas à pas", icon: "🤝" },
  { id: "examinateur", title: "Examinateur", detail: "Évalue et corrige", icon: "📝" },
  { id: "mentor", title: "Mentor", detail: "Guide tes projets", icon: "🚀" },
];

export default function AssistantPage() {
  const [ready, setReady] = useState(false);
  const [connected, setConnected] = useState(false);
  const [token, setToken] = useState("");
  const [role, setRole] = useState<Role>("tuteur");
  const [discipline, setDiscipline] = useState("");
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "Bonjour ! Je suis VibeTech AI, ton assistant pédagogique. Indique-moi ta discipline, ton niveau et ce que tu souhaites apprendre. Je peux enseigner, t'accompagner, t'évaluer ou te guider dans un projet." },
  ]);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setConnected(Boolean(data.session?.user));
      setToken(data.session?.access_token || "");
      setReady(true);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setConnected(Boolean(session?.user));
      setToken(session?.access_token || "");
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  async function send(event: FormEvent) {
    event.preventDefault();
    const value = input.trim();
    if (!value || sending || !token) return;
    const next = [...messages, { role: "user" as const, content: value }];
    setMessages(next);
    setInput("");
    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({
          mode: "general",
          role,
          course: { courseTitle: discipline.trim() || "Formation transversale" },
          messages: next,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "L'assistant n'a pas pu répondre.");
      setMessages(old => [...old, { role: "assistant", content: String(data.reply || "Je n'ai pas reçu de réponse exploitable.") }]);
    } catch (failure: any) {
      setError(failure?.message || "Une erreur est survenue.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="assistantPage">
      <style jsx>{`
        .assistantPage{min-height:100vh;background:radial-gradient(circle at 85% 0%,#e7efff 0,transparent 32%),#f4f7fc;color:#17263f;padding:24px 16px 48px;font-family:Arial,sans-serif}
        .wrap{max-width:1050px;margin:auto}.top{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:22px}.back{color:#355a9c;text-decoration:none;font-weight:700;font-size:14px}
        .hero{background:linear-gradient(120deg,#101e37,#1c3d68 65%,#315a91);color:white;border-radius:24px;padding:30px;position:relative;overflow:hidden;box-shadow:0 20px 50px #1a315020}
        .hero:after{content:"";position:absolute;width:250px;height:250px;border:1px solid #ffffff22;border-radius:50%;right:7%;top:-90px;box-shadow:0 0 0 28px #ffffff08,0 0 0 60px #ffffff05}
        .kicker{font-size:11px;letter-spacing:2px;color:#b9d4ff;font-weight:800}.hero h1{font-size:clamp(30px,5vw,46px);margin:12px 0 8px;letter-spacing:-1.5px}.hero p{max-width:650px;color:#d5e3f8;line-height:1.6;margin:0}
        .workspace{display:grid;grid-template-columns:280px 1fr;gap:16px;margin-top:18px;align-items:start}.panel{background:#fff;border:1px solid #e0e7f1;border-radius:18px;padding:18px;box-shadow:0 8px 25px #1b315008}
        .panel h2{font-size:16px;margin:0 0 12px}.role{width:100%;display:flex;gap:10px;align-items:center;text-align:left;border:1px solid #e1e8f2;background:#fff;border-radius:12px;padding:12px;margin:8px 0;color:#263c5c;cursor:pointer}.role.active{border-color:#6b91e8;background:#f0f5ff;box-shadow:0 0 0 2px #6b91e81a}.roleIcon{font-size:22px}.role b{display:block;font-size:13px}.role small{display:block;color:#718198;margin-top:3px}.field{width:100%;box-sizing:border-box;border:1px solid #d8e1ed;border-radius:10px;padding:12px;margin-top:8px;font:inherit;font-size:14px;color:#17263f;background:#fff}
        .chat{display:flex;flex-direction:column;min-height:570px}.chatHead{display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:1px solid #e9eef5;padding-bottom:13px}.chatHead strong{font-size:15px}.online{font-size:11px;color:#16815b;font-weight:800}.messages{display:flex;flex-direction:column;gap:12px;flex:1;max-height:510px;overflow:auto;padding:18px 2px}.bubble{max-width:88%;padding:13px 15px;border-radius:15px;white-space:pre-wrap;line-height:1.6;font-size:14px}.assistant{align-self:flex-start;background:#f0f4fb;color:#203550;border-bottom-left-radius:5px}.user{align-self:flex-end;background:#315fc3;color:#fff;border-bottom-right-radius:5px}.compose{display:flex;gap:9px;border-top:1px solid #e9eef5;padding-top:14px}.compose input{flex:1;min-width:0;border:1px solid #d8e1ed;border-radius:12px;padding:13px;font:inherit;font-size:14px}.send{border:0;border-radius:12px;background:linear-gradient(135deg,#3269e8,#705ee7);color:#fff;padding:0 18px;font-weight:800;cursor:pointer}.send:disabled{opacity:.5;cursor:not-allowed}.error{margin-top:10px;color:#a63d34;font-size:13px;background:#fff1ef;padding:11px;border-radius:10px}.note{font-size:12px;color:#74839a;line-height:1.5;margin:14px 0 0}.login{margin:20px auto;max-width:500px;text-align:center;background:#fff;border-radius:18px;padding:30px}.login a{color:#315fc3;font-weight:800}
        @media(max-width:760px){.workspace{grid-template-columns:1fr}.roles{display:grid;grid-template-columns:1fr 1fr;gap:5px}.role{margin:0;padding:10px}.chat{min-height:500px}.messages{max-height:440px}.hero{padding:23px}.hero:after{right:-120px}.compose{position:sticky;bottom:0;background:#fff}.top{align-items:flex-start}}
        @media(max-width:420px){.roles{grid-template-columns:1fr 1fr}.role{gap:6px}.roleIcon{font-size:18px}.role small{font-size:10px}.panel{padding:14px}.bubble{max-width:94%}.send{padding:0 13px}}
      `}</style>
      <div className="wrap">
        <div className="top"><Link className="back" href="/">← Retour à VibeTech Academy</Link><span className="back">VIBETECH AI</span></div>
        <section className="hero"><div className="kicker">TON ASSISTANT PÉDAGOGIQUE</div><h1>Apprends avec une IA qui t'accompagne.</h1><p>Un espace de dialogue intégré à VibeTech Academy, avec quatre postures pédagogiques et des réponses adaptées à ta discipline.</p></section>
        {!ready ? <div className="login">Vérification de ta connexion…</div> : !connected ? <div className="login"><h2>Connecte-toi pour continuer</h2><p>L'assistant est accessible depuis ton compte VibeTech Academy.</p><Link href="/">Ouvrir la connexion</Link></div> : <div className="workspace">
          <aside className="panel">
            <h2>Choisis ton accompagnement</h2>
            <div className="roles">{roles.map(item => <button key={item.id} type="button" className={"role " + (role === item.id ? "active" : "")} onClick={() => setRole(item.id)}><span className="roleIcon">{item.icon}</span><span><b>{item.title}</b><small>{item.detail}</small></span></button>)}</div>
            <label style={{display:"block",fontSize:13,fontWeight:700,marginTop:18}}>Discipline / atelier</label>
            <input className="field" value={discipline} onChange={event => setDiscipline(event.target.value)} placeholder="Ex. Python, cybersécurité, design…" />
            <p className="note">Les ateliers spécialisés conservent leur propre programme et leur progression. Cet espace sert aux questions générales et à l'accompagnement transversal.</p>
          </aside>
          <section className="panel chat">
            <div className="chatHead"><strong>Conversation pédagogique</strong><span className="online">● Connecté</span></div>
            <TeamUsageHeartbeat />
            <div className="messages">{messages.map((message,index) => <div key={index} className={"bubble " + message.role}>{message.content}</div>)}{sending&&<div className="bubble assistant">VibeTech AI prépare une réponse…</div>}</div>
            <form className="compose" onSubmit={send}><input value={input} onChange={event=>setInput(event.target.value)} placeholder="Pose ta question…" disabled={sending}/><button className="send" type="submit" disabled={sending||!input.trim()}>{sending?"…":"Envoyer"}</button></form>
            {error&&<div className="error" role="alert">{error}</div>}
          </section>
        </div>}
      </div>
    </main>
  );
}
