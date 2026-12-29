"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

type RankingRow = {
  rank: number;
  learner_name: string;
  xp: number;
  streak_days: number;
  lessons_completed: number;
};

export default function ClassementPage() {
  const router = useRouter();
  const [rows, setRows] = useState<RankingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(false);
  const [updatedAt, setUpdatedAt] = useState("");

  const loadRanking = useCallback(async () => {
    setLoading(true);
    setError("");
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session?.user) {
      setConnected(false);
      setRows([]);
      setLoading(false);
      return;
    }
    setConnected(true);
    const { data, error: rpcError } = await supabase.rpc("academy_get_leaderboard");
    if (rpcError) {
      setError("Le classement n’est pas encore activé dans la base de données. L’administrateur doit appliquer le script SQL de classement.");
      setRows([]);
    } else {
      setRows((data || []) as RankingRow[]);
      setUpdatedAt(new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadRanking();
    const { data: auth } = supabase.auth.onAuthStateChange(() => loadRanking());
    return () => auth.subscription.unsubscribe();
  }, [loadRanking]);

  const medals = ["🥇", "🥈", "🥉"];
  const podium = [1, 0, 2].map((index) => rows[index]).filter(Boolean);

  return (
    <main className="ranking-page">
      <style jsx>{`
        .ranking-page{min-height:100vh;padding:36px clamp(18px,4vw,64px);color:#edf4ff;background:radial-gradient(ellipse at 50% 0%,#183e63 0%,#0b1729 48%,#07111f 100%);font-family:Arial,sans-serif}
        .wrap{max-width:1100px;margin:0 auto}.top{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}
        .back,.refresh{border:1px solid #36516f;background:#14283e;color:#e8f2ff;padding:11px 16px;border-radius:12px;cursor:pointer;font-weight:700}
        .eyebrow{color:#61d7ce;font-size:12px;letter-spacing:2px;font-weight:800;margin-top:32px}.heading{text-align:center;margin:10px auto 8px;font-size:clamp(32px,5vw,52px);letter-spacing:-1.5px}
        .intro{text-align:center;color:#a9bbd0;max-width:620px;margin:0 auto 34px;line-height:1.6}
        .podium{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;align-items:end;max-width:780px;margin:0 auto 34px}
        .podium-card{background:linear-gradient(160deg,#1a3552,#102238);border:1px solid #35516e;border-radius:20px;padding:22px 12px;text-align:center;min-width:0}
        .podium-card.first{padding-top:34px;padding-bottom:34px;border-color:#d8b65c;box-shadow:0 12px 42px #d8b65c20}
        .medal{font-size:34px}.name{font-weight:800;margin:12px 0 7px;overflow-wrap:anywhere}.points{font-size:24px;font-weight:900;color:#ffd66b}.unit{font-size:11px;color:#a9bbd0}
        .list{border:1px solid #29435e;background:#0d1d30;border-radius:18px;overflow:hidden}
        .list-head,.row{display:grid;grid-template-columns:70px minmax(0,1fr) 100px 110px 110px;gap:12px;align-items:center;padding:15px 20px}
        .list-head{color:#91a8c2;font-size:11px;letter-spacing:1px;font-weight:800;background:#132943}
        .row{border-top:1px solid #20364e}.row.me{background:#123b47}.rank{font-weight:900;color:#ffd66b}.learner{font-weight:700;overflow-wrap:anywhere}.muted{color:#9db1c8;font-size:13px}.value{font-weight:800;text-align:right}
        .state{padding:28px;text-align:center;color:#b4c5d8;line-height:1.6}.error{color:#ffcf9f}.hint{font-size:12px;color:#8ea6c1;margin-top:18px;text-align:center}
        @media(max-width:650px){.ranking-page{padding:22px 14px}.podium{gap:7px}.podium-card{padding:16px 7px}.podium-card.first{padding-top:25px;padding-bottom:25px}.name{font-size:13px}.points{font-size:19px}.list-head,.row{grid-template-columns:38px minmax(0,1fr) 68px;gap:7px;padding:13px 10px}.list-head span:nth-child(4),.list-head span:nth-child(5),.row .streak,.row .lessons{display:none}.value{font-size:13px}}
      `}</style>
      <div className="wrap">
        <div className="top">
          <button className="back" onClick={() => router.push("/")}>← Retour à l’académie</button>
          <button className="refresh" onClick={loadRanking} disabled={loading}>{loading ? "Actualisation…" : "↻ Actualiser"}</button>
        </div>
        <div className="eyebrow" style={{textAlign:"center"}}>VIBETECH ACADEMY · DÉFI APPRENANTS</div>
        <h1 className="heading">Le classement 🏆</h1>
        <p className="intro">Apprends, valide tes leçons et gagne des XP. Chaque effort te rapproche du sommet. Le classement est calculé à partir de la progression réelle des apprenants.</p>

        {!connected ? <div className="list"><div className="state">Connecte-toi à ton compte pour consulter le classement des apprenants.<br/><button className="refresh" style={{marginTop:16}} onClick={() => router.push("/")}>Se connecter / créer un compte</button></div></div> :
          loading ? <div className="list"><div className="state">Chargement des scores…</div></div> :
          error ? <div className="list"><div className="state error">{error}</div></div> :
          rows.length === 0 ? <div className="list"><div className="state">Le classement apparaîtra dès que les apprenants auront commencé à valider leurs leçons.</div></div> :
          <>
            {podium.length > 0 && <section className="podium" aria-label="Podium des trois premiers">
              {podium.map((person) => <article className={"podium-card " + (person.rank === 1 ? "first" : "")} key={person.rank}>
                <div className="medal">{medals[person.rank - 1] || "🏅"}</div>
                <div className="name">{person.learner_name}</div>
                <div className="points">{person.xp.toLocaleString("fr-FR")}</div>
                <div className="unit">XP</div>
              </article>)}
            </section>}
            <section className="list">
              <div className="list-head"><span>RANG</span><span>APPRENANT</span><span style={{textAlign:"right"}}>XP</span><span style={{textAlign:"right"}}>SÉRIE</span><span style={{textAlign:"right"}}>LEÇONS</span></div>
              {rows.map((person) => <div className="row" key={person.rank}>
                <span className="rank">#{person.rank}</span>
                <span className="learner">{person.learner_name}</span>
                <span className="value">{person.xp.toLocaleString("fr-FR")}</span>
                <span className="value streak">{person.streak_days} j</span>
                <span className="value lessons">{person.lessons_completed}</span>
              </div>)}
            </section>
            <p className="hint">Classement des 50 meilleurs apprenants · {updatedAt ? "Mis à jour à " + updatedAt : ""}. Les scores évoluent lorsque les leçons sont validées.</p>
          </>
        }
      </div>
    </main>
  );
}
