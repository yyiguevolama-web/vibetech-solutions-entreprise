"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

type Badge = { badge_code: string; badge_title: string; badge_description: string; earned: boolean; progress: number; target: number };
type MonthlyRow = { rank: number; learner_name: string; monthly_xp: number; lessons_completed: number };

export default function RecompensesPage() {
  const router = useRouter();
  const [badges, setBadges] = useState<Badge[]>([]);
  const [ranking, setRanking] = useState<MonthlyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const month = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(new Date());

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: auth } = await supabase.auth.getSession();
      if (!auth.session?.user) { router.replace("/"); return; }
      const [b, r] = await Promise.all([
        supabase.rpc("academy_get_badges"),
        supabase.rpc("academy_get_monthly_leaderboard")
      ]);
      if (!active) return;
      if (b.error || r.error) setError("Les récompenses ne sont pas encore activées. L’administrateur doit appliquer le script SQL « rewards-and-job-proposals.sql » dans Supabase.");
      else { setBadges((b.data || []) as Badge[]); setRanking((r.data || []) as MonthlyRow[]); }
      setLoading(false);
    })();
    return () => { active = false; };
  }, [router]);

  const icons: Record<string,string> = { first_lesson:"🚀", xp_100:"⚡", xp_500:"🧭", streak_7:"🔥", month_100:"🥇", month_300:"👑" };

  return <main className="rewards"><style jsx>{`
    .rewards{min-height:100vh;background:radial-gradient(ellipse at 10% 0%,#193f58,#0a1729 58%,#07111d);color:#eff7ff;padding:30px clamp(16px,4vw,58px);font-family:Arial,sans-serif}
    .wrap{max-width:1100px;margin:auto}.top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
    button{cursor:pointer;border:1px solid #3b5b76;background:#142b42;color:#edf7ff;border-radius:12px;padding:11px 16px;font-weight:700}
    .kicker{margin-top:38px;text-align:center;color:#66d8ce;font-size:12px;font-weight:800;letter-spacing:2px}
    h1{text-align:center;font-size:clamp(32px,5vw,50px);margin:10px 0}.intro{text-align:center;color:#a9bdd0;max-width:650px;line-height:1.6;margin:0 auto 34px}
    h2{font-size:22px;margin:0 0 16px}.section{margin:28px 0}.badges{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px}
    .badge-card{background:linear-gradient(145deg,#17334d,#102338);border:1px solid #34516c;border-radius:18px;padding:20px;min-height:174px}
    .badge-card.earned{border-color:#d8b75e;box-shadow:0 10px 35px #d8b75e18}.icon{font-size:32px}.badge-title{font-weight:900;margin:12px 0 6px}.desc{font-size:13px;color:#a9bdd0;line-height:1.5;min-height:38px}
    .track{height:7px;border-radius:9px;background:#263e56;margin-top:15px;overflow:hidden}.track i{display:block;height:100%;background:#66d8ce}.progress{font-size:11px;color:#a9bdd0;margin-top:7px}
    .table{border:1px solid #29445f;border-radius:18px;overflow:hidden;background:#0d1d30}.head,.row{display:grid;grid-template-columns:70px minmax(0,1fr) 110px 110px;gap:12px;padding:15px 18px;align-items:center}.head{background:#142a42;color:#91a9c1;font-size:11px;font-weight:800;letter-spacing:1px}.row{border-top:1px solid #20364d}.rank{color:#ffd66b;font-weight:900}.points{text-align:right;font-weight:900;color:#ffd66b}.muted{color:#a9bdd0;font-size:13px}.state{text-align:center;padding:28px;color:#a9bdd0;line-height:1.6}.error{color:#ffd0a0}
    @media(max-width:600px){.head,.row{grid-template-columns:38px minmax(0,1fr) 72px;gap:7px;padding:13px 10px}.head span:last-child,.row span:last-child{display:none}.points{font-size:13px}}
  `}</style>
  <div className="wrap">
    <div className="top"><button onClick={()=>router.push("/")}>← Retour à l’académie</button><button onClick={()=>router.refresh()}>Actualiser</button></div>
    <div className="kicker">VIBETECH ACADEMY · RÉCOMPENSES</div><h1>Mes badges & défis 🏅</h1>
    <p className="intro">Chaque leçon validée te rapporte des XP. Débloque des badges, garde ta série et tente de devenir le champion du mois.</p>
    {loading ? <div className="table"><div className="state">Chargement des récompenses…</div></div> : error ? <div className="table"><div className="state error">{error}</div></div> : <>
      <section className="section"><h2>Mes distinctions</h2><div className="badges">{badges.map(b=><article className={"badge-card "+(b.earned?"earned":"")} key={b.badge_code}>
        <div className="icon">{icons[b.badge_code]||"🏅"}</div><div className="badge-title">{b.badge_title} {b.earned?"✓":""}</div><div className="desc">{b.badge_description}</div>
        <div className="track"><i style={{width:Math.min(100,Math.round((b.progress/Math.max(1,b.target))*100))+"%"}}/></div>
        <div className="progress">{b.progress.toLocaleString("fr-FR")} / {b.target.toLocaleString("fr-FR")} {b.badge_code.startsWith("month_")?"XP":"objectif"}</div>
      </article>)}</div></section>
      <section className="section"><h2>Classement de {month}</h2><div className="table">
        <div className="head"><span>RANG</span><span>APPRENANT</span><span style={{textAlign:"right"}}>XP DU MOIS</span><span style={{textAlign:"right"}}>LEÇONS</span></div>
        {ranking.length===0?<div className="state">Le défi mensuel commence dès que les premières leçons sont validées ce mois-ci.</div>:ranking.map(r=><div className="row" key={r.rank}><span className="rank">#{r.rank}</span><strong>{r.learner_name}</strong><span className="points">{r.monthly_xp}</span><span className="muted" style={{textAlign:"right"}}>{r.lessons_completed}</span></div>)}
      </div></section>
    </>}
  </div></main>;
}
