"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

type AuthMode = "login" | "forgot" | "reset";

export default function TeamPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteTitle, setInviteTitle] = useState("Développeur web et mobile");
  const [teamMembers, setTeamMembers] = useState<Array<{id:string;email:string|null;full_name:string|null;job_title:string|null}>>([]);
  const [revokingMemberId, setRevokingMemberId] = useState<string | null>(null);
  const [memberNames, setMemberNames] = useState<Record<string,string>>({});
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [accessGranted, setAccessGranted] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [mode, setMode] = useState<AuthMode>("login");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function verifyAccess(user: { id: string; email?: string }) {
    if (!supabase) return false;
    const { data: profile, error } = await supabase.from("profiles")
      .select("role, invited, job_title").eq("id", user.id).maybeSingle();
    const allowed = !error && (profile?.role === "admin" || (profile?.role === "member" && profile?.invited === true));
    setUserEmail(user.email ?? null);
    setRole(profile?.role ?? null);
    setAccessGranted(allowed);
    if (allowed && profile?.role === "admin") {
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const verifiedTotp = factors?.totp.some(factor => factor.status === "verified") ?? false;
      const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (!verifiedTotp || assurance?.currentLevel !== "aal2") {
        setCheckingSession(false);
        window.location.href = "/equipe/mfa";
        return true;
      }
      const { data: members } = await supabase.from("profiles").select("id,email,full_name,job_title").eq("invited", true).eq("role", "member").order("email");
      setTeamMembers(members || []);
      setMemberNames(Object.fromEntries((members || []).map(member => [member.id, member.full_name || ""])));
    }
    setCheckingSession(false);
    if (!allowed) {
      await supabase.auth.signOut();
      setUserEmail(null);
      setMessage("Accès refusé : ce compte n'a pas été invité par l'administrateur.");
    }
    return allowed;
  }

  useEffect(() => {
    if (!supabase) { setCheckingSession(false); return; }
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) void verifyAccess(data.user);
      else setCheckingSession(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        setMode("reset");
        setMessage("Choisissez maintenant votre nouveau mot de passe.");
      }
      if (session?.user) setTimeout(() => { void verifyAccess(session.user); }, 0);
      else { setUserEmail(null); setRole(null); setAccessGranted(false); }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function signIn(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage("");
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setMessage("Identifiants incorrects ou connexion impossible.");
    else if (data.user) await verifyAccess(data.user);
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

  async function sendInvitation(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage("");
    const { data: { session } } = await supabase.auth.getSession();
    const response = await fetch("/api/equipe/inviter", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token || ""}` },
      body: JSON.stringify({ email: inviteEmail, job_title: inviteTitle })
    });
    const result = await response.json();
    setMessage(response.ok ? "Invitation envoyée. Le membre recevra un e-mail pour activer son compte." : (result.error || "Impossible d'envoyer l'invitation."));
    if (response.ok) { setInviteEmail(""); setInviteTitle("Développeur web et mobile"); }
    setBusy(false);
  }

  async function revokeMember(memberId: string) {
    if (!supabase || role !== "admin") return;
    const member = teamMembers.find(item => item.id === memberId);
    if (!member) return;
    const label = member.full_name || member.email || "ce collaborateur";
    if (!window.confirm(`Confirmer la révocation de l’accès de ${label} ? Cette personne ne pourra plus accéder à l’espace équipe ni aux projets.`)) return;
    setRevokingMemberId(memberId);
    setMessage("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const response = await fetch("/api/equipe/revoquer", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token || ""}` },
        body: JSON.stringify({ member_id: memberId })
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "Impossible de révoquer cet accès.");
      } else {
        setTeamMembers(current => current.filter(item => item.id !== memberId));
        setMessage("Accès révoqué. Le compte ne peut plus accéder à l’espace équipe.");
      }
    } catch {
      setMessage("Une erreur réseau empêche la révocation. Réessayez.");
    } finally {
      setRevokingMemberId(null);
    }
  }

  async function changeMemberDetails(memberId: string, jobTitle: string) {
    if (!supabase || role !== "admin") return;
    const member = teamMembers.find(item => item.id === memberId);
    if (!member) return;
    setBusy(true);
    const { data: { session } } = await supabase.auth.getSession();
    const response = await fetch("/api/equipe/modifier-membre", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token || ""}` },
      body: JSON.stringify({ member_id: memberId, full_name: memberNames[memberId] || "", job_title: jobTitle })
    });
    const result = await response.json();
    setMessage(response.ok ? "Informations du collaborateur mises à jour." : (result.error || "Modification impossible."));
    if (response.ok) setTeamMembers(current => current.map(item => item.id === memberId ? { ...item, full_name: memberNames[memberId] || null, job_title: jobTitle } : item));
    setBusy(false);
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setMessage("Vous êtes déconnecté.");
    setMode("login");
  }

  return <main>
    <section className="pagehero hero-equipe">
      <span className="eyebrow">Espace privé · VibeTech</span>
      <h1>L'espace de votre équipe.</h1>
      <p>Un environnement réservé aux collaborateurs. Les comptes sont créés par invitation d'un administrateur.</p>
    </section>
    <section className="section">
      <div className="team-panel">
        {!supabase ? <div className="team-card"><h2>Configuration en cours</h2><p>Les paramètres Supabase ne sont pas encore disponibles. Réessayez après le prochain déploiement.</p></div> :
        checkingSession ? <div className="team-card"><h2>Vérification de l’accès…</h2><p>Veuillez patienter.</p></div> :
        userEmail && !accessGranted ? <div className="team-card"><span className="eyebrow">Accès refusé</span><h2>Invitation requise.</h2><p>Ce compte n’a pas reçu d’invitation valide.</p><button className="secondary team-logout" onClick={signOut}>Retour</button></div> :
        userEmail && accessGranted && mode !== "reset" ? <div className="team-card">
          <span className="eyebrow">Session active</span><h2>Bienvenue dans l'équipe.</h2>
          <p>Connecté en tant que <strong>{userEmail}</strong></p>
          <Link className="button team-project-link" href="/equipe/mon-espace">Ouvrir mon espace professionnel →</Link>
          <Link className="secondary team-project-link" href="/equipe/projets">Voir les projets de toute l’équipe →</Link>
          <Link className="secondary team-project-link" href="/equipe/collaboration">Messagerie & activité →</Link>
          <Link className="secondary team-project-link" href="/equipe/analytique">Tableau de bord intelligent →</Link>
          <Link className="secondary team-project-link" href="/equipe/clients">Portefeuille clients (CRM) →</Link>
          <Link className="secondary team-project-link" href="/equipe/performance">Performances de l’équipe →</Link>
          {role === "admin" ? <><p className="team-note">Vous êtes administrateur : vous pouvez inviter de nouveaux collaborateurs.</p>
          <form className="contact team-form" onSubmit={sendInvitation}>
            <label htmlFor="invite-email">Adresse e-mail du nouveau membre</label>
            <input id="invite-email" type="email" required value={inviteEmail} onChange={e=>setInviteEmail(e.target.value)} placeholder="collegue@exemple.com"/>
            <label htmlFor="invite-title">Poste dans l’entreprise</label>
            <select id="invite-title" required value={inviteTitle} onChange={e=>setInviteTitle(e.target.value)}>
              {["Directeur technique","Chef de projet","Développeur web et mobile","Designer UI/UX","Responsable commercial","Responsable marketing et communication","Responsable administratif et financier","Testeur qualité (QA)","Collaborateur"].map(title=><option key={title} value={title}>{title}</option>)}
            </select>
            <button className="button" disabled={busy}>{busy ? "Envoi..." : "Envoyer une invitation"}</button>
          </form>
          <div className="team-form">
            <h3>Gérer les postes de l’équipe</h3>
            <p className="team-note">Attribuez à chaque membre le poste qui déterminera son espace professionnel.</p>
            {teamMembers.length === 0 ? <p>Aucun collaborateur invité pour le moment.</p> : teamMembers.map(member => <div key={member.id} style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) minmax(180px,1fr)",gap:12,alignItems:"center",margin:"12px 0"}}>
              <div><input aria-label={"Nom de "+(member.email||"ce membre")} value={memberNames[member.id] ?? ""} onChange={e=>setMemberNames(current=>({...current,[member.id]:e.target.value}))} placeholder="Nom complet"/><small style={{display:"block",color:"#74809a"}}>{member.email}</small></div>
              <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                <select aria-label={"Poste de "+(member.email||"ce membre")} value={member.job_title || "Collaborateur"} onChange={e=>void changeMemberDetails(member.id,e.target.value)}>
                  {["Directeur technique","Chef de projet","Développeur web et mobile","Designer UI/UX","Responsable commercial","Responsable marketing et communication","Responsable administratif et financier","Testeur qualité (QA)","Collaborateur"].map(title=><option key={title} value={title}>{title}</option>)}
                </select>
                <button type="button" className="secondary" disabled={busy} onClick={()=>void changeMemberDetails(member.id,member.job_title||"Collaborateur")}>Enregistrer</button>
                <button type="button" className="secondary" disabled={revokingMemberId === member.id || busy} onClick={()=>void revokeMember(member.id)}>{revokingMemberId === member.id ? "Révocation..." : "Révoquer l’accès"}</button>
              </div>
            </div>)}
          </div>
          </> : <p className="team-note">Votre accès a été autorisé par invitation. Contactez l’administrateur pour toute demande.</p>}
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
