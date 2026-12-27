"use client";

import { FormEvent, useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

export default function TeamPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => setUserEmail(data.user?.email ?? null));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? null);
      setIsAdmin(false);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function signIn(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setMessage(error ? error.message : "Connexion réussie.");
    setBusy(false);
  }

  async function sendInvitation(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage("");
    const { data: { session } } = await supabase.auth.getSession();
    const response = await fetch("/api/equipe/inviter", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token || ""}` },
      body: JSON.stringify({ email: inviteEmail })
    });
    const result = await response.json();
    setMessage(response.ok ? "Invitation envoyée. Le membre recevra un e-mail pour activer son compte." : (result.error || "Impossible d'envoyer l'invitation."));
    if (response.ok) setInviteEmail("");
    setBusy(false);
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setMessage("Vous êtes déconnecté.");
  }

  return <main>
    <section className="pagehero">
      <span className="eyebrow">Espace privé · VibeTech</span>
      <h1>L'espace de votre équipe.</h1>
      <p>Un environnement réservé aux collaborateurs. Les comptes sont créés par invitation d'un administrateur.</p>
    </section>
    <section className="section">
      <div className="team-panel">
        {!supabase ? <div className="team-card"><h2>Configuration en cours</h2><p>Les paramètres Supabase ne sont pas encore disponibles. Réessayez après le prochain déploiement.</p></div> :
        userEmail ? <div className="team-card">
          <span className="eyebrow">Session active</span><h2>Bienvenue dans l'équipe.</h2>
          <p>Connecté en tant que <strong>{userEmail}</strong></p>
          <p className="team-note">Pour gérer les invitations, connectez-vous avec l'adresse administrateur autorisée par le responsable du site.</p>
          <form className="contact team-form" onSubmit={sendInvitation}>
            <label htmlFor="invite-email">Adresse e-mail du nouveau membre</label>
            <input id="invite-email" type="email" required value={inviteEmail} onChange={e=>setInviteEmail(e.target.value)} placeholder="collegue@exemple.com"/>
            <button className="button" disabled={busy}>{busy ? "Envoi..." : "Envoyer une invitation"}</button>
          </form>
          <button className="secondary team-logout" onClick={signOut}>Se déconnecter</button>
        </div> :
        <div className="team-card">
          <span className="eyebrow">Accès collaborateurs</span><h2>Connectez-vous.</h2>
          <p>Utilisez les identifiants reçus après votre invitation. L'inscription publique est désactivée dans cette interface.</p>
          <form className="contact team-form" onSubmit={signIn}>
            <label htmlFor="team-email">Adresse e-mail</label>
            <input id="team-email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="vous@vibetech.com"/>
            <label htmlFor="team-password">Mot de passe</label>
            <input id="team-password" type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Votre mot de passe"/>
            <button className="button" disabled={busy}>{busy ? "Connexion..." : "Se connecter"}</button>
          </form>
        </div>}
        {message && <p className="team-message" role="status">{message}</p>}
      </div>
    </section>
  </main>;
}
