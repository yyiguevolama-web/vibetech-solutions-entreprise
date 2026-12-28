"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

export default function PaymentPage() {
  const params = useParams();
  const courseId = String(params.courseId || "");

  return (
    <main className="free-page">
      <section className="free-card">
        <div className="brand"><span>V</span> VIBETECH ACADEMY</div>
        <div className="free-icon">🎓</div>
        <p className="eyebrow">CERTIFICATION VIBETECH</p>
        <h1>Ta certification est <em>gratuite !</em></h1>
        <p className="intro">L’accès à l’examen final et au certificat de réussite est offert. Tu peux continuer sans effectuer de paiement.</p>
        <div className="features">
          <p>✓ Accès gratuit à l’examen final</p>
          <p>✓ Correction automatique</p>
          <p>✓ Réussite à partir de 80 %</p>
          <p>✓ Certificat numérique gratuit</p>
        </div>
        <Link className="primary" href={`/examen/${encodeURIComponent(courseId)}`}>Commencer mon examen <span>→</span></Link>
        <Link className="back" href="/">Retour à mes formations</Link>
        <small>Aucun paiement ni moyen de paiement ne sera demandé.</small>
      </section>
      <style jsx>{`
        .free-page{min-height:100vh;display:grid;place-items:center;padding:28px 16px;background:radial-gradient(ellipse at 15% 15%,#244b8c 0,transparent 38%),radial-gradient(ellipse at 90% 85%,#075e68 0,transparent 34%),#071426;color:#f5f8ff}
        .free-card{width:min(100%,560px);padding:clamp(25px,5vw,48px);border:1px solid #ffffff25;border-radius:25px;background:rgba(17,34,57,.88);box-shadow:0 25px 80px #0005;text-align:center}
        .brand{display:flex;align-items:center;justify-content:center;gap:10px;font-size:12px;font-weight:900;letter-spacing:1.5px;color:#dbe8ff}
        .brand span{display:grid;place-items:center;width:34px;height:34px;border-radius:11px;background:linear-gradient(135deg,#3478ff,#6b5cff);font-size:19px}
        .free-icon{font-size:48px;margin:35px 0 12px}.eyebrow{font-size:10px;letter-spacing:2px;font-weight:900;color:#83adff}
        h1{font-size:clamp(30px,6vw,43px);line-height:1.12;margin:12px 0}h1 em{font-style:normal;color:#65e0c4}
        .intro{color:#b8c8dd;font-size:14px;line-height:1.75;max-width:420px;margin:0 auto}
        .features{text-align:left;display:grid;gap:12px;margin:28px auto;padding:20px;background:#ffffff0b;border:1px solid #ffffff16;border-radius:15px;max-width:390px}
        .features p{margin:0;font-size:13px;color:#dce8f7}.features p::first-letter{color:#65e0c4}
        .primary{display:flex;justify-content:space-between;align-items:center;gap:15px;padding:16px 19px;border-radius:12px;background:linear-gradient(100deg,#326df5,#4c69f5);color:white;text-decoration:none;font-size:13px;font-weight:900}
        .primary span{font-size:20px}.back{display:block;margin:18px 0;color:#a9bddb;text-decoration:none;font-size:12px}
        small{display:block;color:#8297b3;font-size:10px;line-height:1.5}
      `}</style>
    </main>
  );
}
