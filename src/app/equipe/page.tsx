"use client";

import { FormEvent, useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
const OWNER_EMAIL = "yyiguevolama@gmail.com";
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

type AuthMode = "login" | "forgot" | "reset";

export default function TeamPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [mode, setMode] = useState<AuthMode>("login");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(async ({ data }) => {
      const currentEmail = data.user?.email?.toLowerCase() ?? null;
      if (currentEmail && currentEmail !== OWNER_EMAIL) {
        await supabase.auth.signOut();
        setUserEmail(null);
        setIsOwner(false);
        setMessage("Accès refusé : cet espace est strictement personnel.");
      } else {
        setUserEmail(currentEmail);
        setIsOwner(currentEmail === OWNER_EMAIL);
      }
      setCheckingSession(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      const currentEmail = session?.user?.email?.toLowerCase() ?? null;
      setUserEmail(currentEmail);
      setIsOwner(currentEmail === OWNER_EMAIL);
      if (event === "PASSWORD_RECOVERY") {
        setMode("reset");
        setMessage("Choisissez maintenant votre nouveau mot de passe.");
      }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function signIn(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage("");
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (!error && data.user?.email?.toLowerCase() !== OWNER_EMAIL) {
      await supabase.auth.signOut();
      setUserEmail(null); setIsOwner(false);
      setMessage("Accès refusé : seul le propriétaire de VibeTech peut ouvrir cet espace.");
    } else {
      setMessage(error ? "Identifiants incorrects ou connexion impossible." : "Connexion réussie.");
    }
    setBusy(false);
  }

  async function requestPasswordReset(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage("");
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/equipe`
    });
    setMessage(error
      ? error.message
      : "Si cette adresse correspond à un compte, un e-mail de réinitialisation vient d'être envoyé. Vérifiez aussi vos courriers indésirables.");
    setBusy(false);
  }

  async function updatePassword(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    if (newPassword.length < 8) {
      setMessage("Le nouveau mot de passe doit contenir au moins 8 caractères.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setMessage("Les deux mots de passe ne correspondent pas.");
      return;
    }
    setBusy(true); setMessage("");
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setMessage(error ? error.message : "Votre mot de passe a été modifié. Vous pouvez maintenant accéder à votre espace.");
    if (!error) {
      setPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMode("login");
    }
    setBusy(false);
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUserEmail(null); setIsOwner(false);
    setMessage("Vous êtes déconnecté.");
    setMode("login");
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
        checkingSession ? <div className="team-card"><h2>Vérification de l’accès…</h2><p>Veuillez patienter.</p></div> :
        userEmail && !isOwner ? <div className="team-card"><span className="eyebrow">Accès refusé</span><h2>Cet espace est personnel.</h2><p>Seul le propriétaire autorisé peut accéder à l’espace équipe.</p><button className="secondary team-logout" onClick={signOut}>Se déconnecter</button></div> :
        userEmail && isOwner && mode !== "reset" ? <div className="team-card">
          <span className="eyebrow">Session active</span><h2>Bienvenue dans l'équipe.</h2>
          <p>Connecté en tant que <strong>{userEmail}</strong></p>
          <p className="team-note">Votre compte est le seul autorisé à accéder à cet espace. Les invitations de nouveaux membres sont désactivées.</p>
          <button className="secondary team-logout" onClick={signOut}>Se déconnecter</button>
        </div> :
        <div className="team-card">
          <span className="eyebrow">Accès collaborateurs</span>
          {mode === "login" ? <>
            <h2>Connectez-vous.</h2>
            <p>Utilisez les identifiants reçus après votre invitation. L'inscription publique est désactivée dans cette interface.</p>
            <form className="contact team-form" onSubmit={signIn}>
              <label htmlFor="team-email">Adresse e-mail</label>
              <input id="team-email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="vous@vibetech.com"/>
              <label htmlFor="team-password">Mot de passe</label>
              <input id="team-password" type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Votre mot de passe"/>
              <button className="button" disabled={busy}>{busy ? "Connexion..." : "Se connecter"}</button>
            </form>
            <button type="button" className="secondary team-logout" onClick={()=>{setMode("forgot");setMessage("");}}>Mot de passe oublié ?</button>
          </> : mode === "forgot" ? <>
            <h2>Réinitialiser le mot de passe.</h2>
            <p>Saisissez l'adresse e-mail associée à votre compte. Nous vous enverrons un lien de réinitialisation.</p>
            <form className="contact team-form" onSubmit={requestPasswordReset}>
              <label htmlFor="reset-email">Adresse e-mail</label>
              <input id="reset-email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="vous@vibetech.com"/>
              <button className="button" disabled={busy}>{busy ? "Envoi..." : "Envoyer le lien"}</button>
            </form>
            <button type="button" className="secondary team-logout" onClick={()=>{setMode("login");setMessage("");}}>Retour à la connexion</button>
          </> : <>
            <h2>Choisissez un nouveau mot de passe.</h2>
            <form className="contact team-form" onSubmit={updatePassword}>
              <label htmlFor="new-password">Nouveau mot de passe</label>
              <input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="8 caractères minimum"/>
              <label htmlFor="confirm-password">Confirmer le mot de passe</label>
              <input id="confirm-password" type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Répétez le mot de passe"/>
              <button className="button" disabled={busy}>{busy ? "Enregistrement..." : "Enregistrer le nouveau mot de passe"}</button>
            </form>
          </>}
        </div>}
        {message && <p className="team-message" role="status">{message}</p>}
      </div>
    </section>
  </main>;
}
