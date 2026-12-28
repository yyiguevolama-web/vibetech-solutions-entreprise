"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase =
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    ? createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
    : null;

export default function AdminMfaPage() {
  const [loading, setLoading] = useState(true);
  const [factorId, setFactorId] = useState("");
  const [qr, setQr] = useState("");
  const [secret, setSecret] = useState("");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [qrImageError, setQrImageError] = useState(false);

  const qrSource = qr.trim();
  const svgStart = qrSource.indexOf("<svg");
  const qrImage = svgStart >= 0
    ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(qrSource.slice(svgStart))
    : qrSource;

  useEffect(() => {
    void init();
  }, []);

  async function init() {
    if (!supabase) {
      setMessage("Configuration Supabase manquante.");
      setLoading(false);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      window.location.href = "/equipe";
      return;
    }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profile?.role !== "admin") {
      window.location.href = "/equipe";
      return;
    }

    const { data: factors, error: factorsError } = await supabase.auth.mfa.listFactors();
    if (factorsError) {
      setMessage("Impossible de vérifier les facteurs MFA : " + factorsError.message);
      setLoading(false);
      return;
    }

    const verified = factors?.totp.find(item => item.status === "verified");
    if (verified) {
      setFactorId(verified.id);
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal?.currentLevel === "aal2") {
        window.location.href = "/equipe";
        return;
      }
      setMessage("La double authentification est déjà activée. Le QR code ne s’affiche qu’à la première configuration : saisissez le code à six chiffres de votre application d’authentification.");
    } else {
      const pendingFactors = (factors?.totp ?? []).filter(item => item.status !== "verified");
      for (const pending of pendingFactors) {
        const { error: removeError } = await supabase.auth.mfa.unenroll({ factorId: pending.id });
        if (removeError) {
          setMessage("Une ancienne configuration MFA inachevée n'a pas pu être nettoyée : " + removeError.message);
          setLoading(false);
          return;
        }
      }

      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "VibeTech Admin"
      });

      if (error) {
        setMessage("Impossible de préparer la double authentification : " + error.message);
      } else {
        setFactorId(data.id);
        setQr(data.totp.qr_code);
        setSecret(data.totp.secret);
        setQrImageError(false);
        setMessage("Scannez le QR code avec Google Authenticator, Microsoft Authenticator ou une application TOTP, puis saisissez le code.");
      }
    }

    setLoading(false);
  }

  async function verify(event: FormEvent) {
    event.preventDefault();
    if (!supabase || !factorId) return;
    if (!/^\d{6}$/.test(code)) {
      setMessage("Le code doit contenir 6 chiffres.");
      return;
    }

    setBusy(true);
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
    if (error) {
      setMessage("Code invalide ou expiré. Réessayez.");
    } else {
      window.location.href = "/equipe";
    }
    setBusy(false);
  }

  if (loading) {
    return <main><section className="section"><div className="team-card">Préparation de la sécurité administrateur…</div></section></main>;
  }

  return (
    <main>
      <section className="pagehero">
        <span className="eyebrow">Protection administrateur</span>
        <h1>Double authentification.</h1>
        <p>Une deuxième preuve est nécessaire pour accéder aux fonctions d'administration de VibeTech.</p>
      </section>
      <section className="section">
        <div className="team-panel">
          <div className="team-card">
            <h2>Vérification de sécurité</h2>
            <p>{message}</p>
            {qr && (
              <div className="mfa-qr">
                <img
                  className="mfa-qr-image"
                  alt="QR code de configuration TOTP"
                  src={qrImage}
                  loading="eager"
                  decoding="async"
                  onError={() => setQrImageError(true)}
                />
                {qrImageError && (
                  <p role="status">
                    Le QR code ne peut pas être affiché sur cet appareil. Utilisez la clé de configuration ci-dessous dans votre application d’authentification.
                  </p>
                )}
                <p>Clé de configuration : <strong>{secret}</strong></p>
                <small>Conservez cette clé dans un endroit sûr. Ne la partagez jamais.</small>
              </div>
            )}
            <form className="team-form" onSubmit={verify}>
              <label htmlFor="mfa-code">Code d'authentification</label>
              <input
                id="mfa-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                pattern="[0-9]{6}"
                required
                value={code}
                onChange={event => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
              />
              <button className="button" disabled={busy || !factorId}>
                {busy ? "Vérification…" : "Valider et continuer"}
              </button>
            </form>
            <p><Link className="secondary" href="/equipe">Retour à la connexion</Link></p>
          </div>
        </div>
      </section>
    </main>
  );
}
