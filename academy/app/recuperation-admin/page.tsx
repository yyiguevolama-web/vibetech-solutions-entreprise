"use client";

import { useState } from "react";

export default function AdminRecoveryPage() {
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function recover(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPassword("");
    setLoading(true);
    try {
      const response = await fetch("/api/auth/admin-recovery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ token }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "La récupération a échoué.");
      setUsername(result.username || "yyiguevolama");
      setPassword(result.password);
      setToken("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 px-5 py-12 text-white flex items-center justify-center">
      <section className="w-full max-w-lg rounded-3xl border border-cyan-400/20 bg-slate-900 p-7 shadow-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-300">VibeTech Academy</p>
        <h1 className="mt-3 text-2xl font-bold">Récupération administrateur</h1>
        <p className="mt-2 text-sm leading-6 text-slate-300">
          Cette procédure sécurisée vérifie le compte administrateur avant de remplacer son mot de passe.
        </p>

        {password ? (
          <div className="mt-7 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-5">
            <p className="text-sm font-semibold text-emerald-300">Nouveau mot de passe créé</p>
            <p className="mt-2 text-sm text-slate-200">Identifiant : <strong>{username}</strong></p>
            <code className="mt-3 block break-all rounded-xl bg-slate-950 p-4 text-base text-white">{password}</code>
            <button type="button" onClick={() => navigator.clipboard?.writeText(password)} className="mt-4 rounded-xl bg-emerald-400 px-4 py-2 text-sm font-bold text-slate-950">
              Copier le mot de passe
            </button>
            <p className="mt-3 text-xs leading-5 text-slate-300">Copie-le et conserve-le dans un endroit sûr. Il ne sera affiché qu'une seule fois sur cette page.</p>
          </div>
        ) : (
          <form onSubmit={recover} className="mt-7 space-y-4">
            <label className="block text-sm font-medium text-slate-200" htmlFor="recovery-token">Code de récupération</label>
            <input id="recovery-token" type="password" autoComplete="off" value={token} onChange={(event) => setToken(event.target.value)} required className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-400" placeholder="Saisis ton code sécurisé" />
            {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
            <button disabled={loading} className="w-full rounded-xl bg-cyan-400 px-4 py-3 font-bold text-slate-950 disabled:opacity-60">
              {loading ? "Vérification en cours…" : "Créer mon nouveau mot de passe"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
