"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

const methods = [
  { id: "orange", name: "Orange Money", detail: "Paiement mobile", mark: "OM", color: "#f97316" },
  { id: "mtn", name: "MTN MoMo", detail: "Mobile Money", mark: "MTN", color: "#eab308" },
  { id: "moov", name: "Moov Money", detail: "Paiement mobile", mark: "M", color: "#2563eb" },
  { id: "wave", name: "Wave", detail: "Paiement mobile", mark: "W", color: "#0ea5e9" },
];

export default function PaymentPage() {
  const params = useParams();
  const courseId = String(params.courseId || "");
  const [method, setMethod] = useState("orange");
  const selected = useMemo(() => methods.find((item) => item.id === method), [method]);

  return (
    <main className="pay-page">
      <div className="pay-glow pay-glow-one" />
      <div className="pay-glow pay-glow-two" />
      <header className="pay-header">
        <Link href="/" className="pay-brand"><span className="brand-symbol">V</span><span>VIBETECH <b>ACADEMY</b></span></Link>
        <span className="secure-label"><span className="secure-dot" /> ESPACE DE PAIEMENT SÉCURISÉ</span>
      </header>

      <div className="pay-layout">
        <section className="pay-main">
          <Link href="/" className="back-link">← Retour à la plateforme</Link>
          <div className="eyebrow">FINALISER TON INSCRIPTION À L’EXAMEN</div>
          <h1>Prêt à obtenir<br /><span>ta certification ?</span></h1>
          <p className="intro-copy">Effectue le règlement de ton examen final. Une fois le paiement confirmé, ton accès à l’évaluation sera automatiquement débloqué.</p>

          <div className="steps">
            <div className="step active"><span>1</span><div><b>Paiement</b><small>Choisis ton moyen de paiement</small></div></div>
            <div className="step"><span>2</span><div><b>Confirmation</b><small>Validation sécurisée de la transaction</small></div></div>
            <div className="step"><span>3</span><div><b>Examen final</b><small>Accède à tes 20 questions</small></div></div>
          </div>

          <div className="method-panel">
            <div className="panel-heading"><div><span className="eyebrow">ÉTAPE 1</span><h2>Choisis ton moyen de paiement</h2></div><span className="accepted">Côte d’Ivoire</span></div>
            <div className="method-grid">
              {methods.map((item) => (
                <button type="button" key={item.id} className={method === item.id ? "method-card selected" : "method-card"} onClick={() => setMethod(item.id)} aria-pressed={method === item.id}>
                  <span className="method-logo" style={{ background: item.color }}>{item.mark}</span>
                  <span className="method-copy"><b>{item.name}</b><small>{item.detail}</small></span>
                  <span className="radio-mark">{method === item.id ? "✓" : ""}</span>
                </button>
              ))}
            </div>
            <div className="notice"><span className="notice-icon">i</span><p>Le paiement en ligne est en cours d’activation auprès de notre partenaire. Aucun débit ne sera effectué depuis cette page pour le moment.</p></div>
            <button className="pay-button" type="button" disabled>Continuer avec {selected?.name || "le paiement"} <span>→</span></button>
            <p className="activation-note">Le bouton sera activé dès la validation du compte marchand CinetPay.</p>
          </div>
        </section>

        <aside className="order-card">
          <div className="order-top"><span className="eyebrow">RÉCAPITULATIF</span><span className="order-icon">✦</span></div>
          <h2>Examen final</h2>
          <p className="order-desc">VibeTech Academy · Évaluation de certification</p>
          <div className="order-line"><span>Accès à l’examen</span><b>2 000 FCFA</b></div>
          <div className="order-line muted"><span>Frais de plateforme</span><b>0 FCFA</b></div>
          <div className="order-total"><span>Total à payer</span><strong>2 000 <small>FCFA</small></strong></div>
          <div className="included">
            <b>Ton examen comprend</b>
            <p><span>✓</span> 20 questions d’évaluation</p>
            <p><span>✓</span> Correction automatique</p>
            <p><span>✓</span> Seuil de réussite de 80 %</p>
            <p><span>✓</span> Certificat numérique en cas de réussite</p>
          </div>
          <div className="trust"><span>⌑</span><div><b>Transaction protégée</b><small>Confirmation du paiement côté serveur avant l’ouverture de l’examen.</small></div></div>
          <small className="reference">Référence formation : {courseId.slice(0, 8) || "—"}</small>
        </aside>
      </div>
      <footer className="pay-footer">© {new Date().getFullYear()} VibeTech Academy · Apprendre, progresser, certifier.</footer>

      <style jsx>{`
        .pay-page{min-height:100vh;position:relative;overflow:hidden;background:#071426;color:#f4f7ff;padding:0 5vw 28px;font-family:inherit}
        .pay-glow{position:absolute;border-radius:50%;filter:blur(90px);pointer-events:none;opacity:.2}.pay-glow-one{width:420px;height:420px;background:#2459ed;top:80px;left:-180px}.pay-glow-two{width:360px;height:360px;background:#06b6d4;right:-150px;bottom:40px}
        .pay-header{height:82px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #ffffff17;position:relative;z-index:1}.pay-brand{display:flex;align-items:center;gap:12px;color:#fff;text-decoration:none;font-size:14px;letter-spacing:1.5px;font-weight:800}.pay-brand b{color:#77a5ff}.brand-symbol{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;background:linear-gradient(135deg,#3478ff,#6b5cff);font-size:21px;box-shadow:0 8px 24px #2861ec55}.secure-label{font-size:10px;letter-spacing:1.4px;color:#a8bad3;font-weight:800}.secure-dot{display:inline-block;width:7px;height:7px;background:#38d99a;border-radius:50%;margin-right:8px;box-shadow:0 0 12px #38d99a}
        .pay-layout{max-width:1120px;margin:42px auto 55px;display:grid;grid-template-columns:minmax(0,1.45fr) minmax(300px,.8fr);gap:56px;position:relative;z-index:1}.back-link{color:#a9bddb;text-decoration:none;font-size:13px}.eyebrow{display:block;color:#79a6ff;font-size:10px;font-weight:900;letter-spacing:1.8px;margin-top:28px}.pay-main h1{font-size:clamp(36px,5vw,58px);line-height:1.05;letter-spacing:-2px;margin:13px 0 16px}.pay-main h1 span{background:linear-gradient(90deg,#77a8ff,#65e0dc);-webkit-background-clip:text;background-clip:text;color:transparent}.intro-copy{max-width:590px;color:#a9b8ce;line-height:1.75;font-size:14px}.steps{display:flex;gap:0;margin:30px 0 28px}.step{display:flex;align-items:center;gap:10px;flex:1;position:relative}.step:not(:last-child):after{content:"";height:1px;background:#ffffff20;flex:1;margin:0 12px}.step>span{display:grid;place-items:center;flex:none;width:30px;height:30px;border-radius:50%;border:1px solid #45566f;color:#a9bad0;font-size:12px;font-weight:800}.step.active>span{background:#326bfa;border-color:#326bfa;color:white;box-shadow:0 0 20px #326bfa55}.step b,.step small{display:block;white-space:nowrap}.step b{font-size:11px}.step small{font-size:9px;color:#8395ad;margin-top:4px}.method-panel{background:#101f34;border:1px solid #ffffff18;border-radius:20px;padding:25px;box-shadow:0 22px 60px #0003}.panel-heading{display:flex;justify-content:space-between;align-items:end;gap:12px}.panel-heading .eyebrow{margin:0}.panel-heading h2{font-size:19px;margin:7px 0 0}.accepted{font-size:10px;color:#a9bdd8;border:1px solid #ffffff20;padding:7px 10px;border-radius:20px}.method-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:23px 0}.method-card{display:flex;align-items:center;gap:11px;text-align:left;padding:13px;background:#0b192b;border:1px solid #263951;border-radius:13px;color:white;cursor:pointer;transition:.2s}.method-card:hover{border-color:#5d8fff}.method-card.selected{border-color:#6094ff;background:#172b4b;box-shadow:inset 0 0 0 1px #6094ff33}.method-logo{width:39px;height:39px;border-radius:10px;display:grid;place-items:center;color:white;font-size:11px;font-weight:900;flex:none}.method-copy{flex:1}.method-copy b,.method-copy small{display:block}.method-copy b{font-size:12px}.method-copy small{font-size:10px;color:#91a4bd;margin-top:4px}.radio-mark{width:18px;height:18px;border:1px solid #60728b;border-radius:50%;display:grid;place-items:center;font-size:11px;color:white}.selected .radio-mark{background:#3979ff;border-color:#3979ff}.notice{display:flex;gap:11px;align-items:flex-start;padding:12px;background:#302a1d;border:1px solid #6d572d;border-radius:11px;color:#e8d4a6}.notice-icon{width:18px;height:18px;border:1px solid #d5b46b;border-radius:50%;display:grid;place-items:center;font-size:11px;flex:none}.notice p{font-size:11px;line-height:1.6;margin:0}.pay-button{width:100%;display:flex;justify-content:space-between;align-items:center;padding:16px 18px;border:0;border-radius:12px;background:linear-gradient(100deg,#326df5,#4c69f5);color:white;font-size:13px;font-weight:900;margin-top:18px;opacity:.5;cursor:not-allowed}.activation-note{text-align:center;color:#879ab5;font-size:10px;margin:10px 0 0}
        .order-card{align-self:start;margin-top:55px;padding:25px;background:linear-gradient(155deg,#13243b,#0c1a2c);border:1px solid #ffffff20;border-radius:20px;box-shadow:0 25px 70px #0004}.order-top{display:flex;justify-content:space-between;align-items:center}.order-top .eyebrow{margin:0}.order-icon{width:34px;height:34px;border-radius:10px;background:#233e68;color:#8db5ff;display:grid;place-items:center}.order-card h2{font-size:23px;margin:22px 0 5px}.order-desc{font-size:11px;color:#9aabc2;margin:0 0 25px}.order-line,.order-total{display:flex;justify-content:space-between;gap:10px;padding:13px 0;border-bottom:1px solid #ffffff17;font-size:12px}.order-line span{color:#a7b5c9}.order-line b{font-size:12px}.order-line.muted{font-size:11px}.order-line.muted b{color:#9de3c6}.order-total{align-items:center;border:0;padding:20px 0 18px}.order-total span{font-size:12px;color:#bdcbe0}.order-total strong{font-size:25px;color:#fff}.order-total small{font-size:11px;color:#9fb2cc}.included{border-top:1px solid #ffffff17;padding-top:20px}.included>b{font-size:12px}.included p{font-size:11px;color:#a9bad0;margin:13px 0}.included p span{color:#56dfad;margin-right:8px;font-weight:900}.trust{display:flex;gap:11px;background:#0a1728;border:1px solid #ffffff12;border-radius:12px;padding:13px;margin-top:22px}.trust>span{font-size:23px;color:#66d9b2}.trust b,.trust small{display:block}.trust b{font-size:11px}.trust small{font-size:9px;color:#91a4bd;line-height:1.5;margin-top:4px}.reference{display:block;color:#61758f;font-size:9px;margin-top:17px}
        .pay-footer{max-width:1120px;margin:auto;border-top:1px solid #ffffff17;padding-top:20px;color:#6f829d;font-size:10px;position:relative;z-index:1}
        @media(max-width:850px){.pay-layout{grid-template-columns:1fr;gap:20px;margin-top:28px}.order-card{margin-top:0;grid-row:2}.pay-main h1{font-size:43px}.pay-header{height:70px}.pay-page{padding:0 18px 24px}.step:not(:last-child):after{margin:0 6px}.step small{white-space:normal}}
        @media(max-width:480px){.secure-label{font-size:8px;letter-spacing:.6px}.pay-brand{font-size:11px}.brand-symbol{width:33px;height:33px}.pay-main h1{font-size:38px}.steps{gap:5px}.step{gap:6px}.step>span{width:25px;height:25px}.step b{font-size:9px}.step small{font-size:8px}.step:not(:last-child):after{display:none}.method-panel{padding:17px}.panel-heading h2{font-size:16px}.method-grid{gap:8px}.method-card{padding:10px 8px;gap:7px}.method-logo{width:32px;height:32px}.method-copy b{font-size:10px}.method-copy small{font-size:9px}.radio-mark{width:15px;height:15px}}
      `}</style>
    </main>
  );
}
