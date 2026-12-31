import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ChatMessage = { role: "user" | "assistant"; content: string };
type WorkshopContext = {
  courseTitle?: string;
  moduleTitle?: string;
  goal?: string;
  lesson?: string[];
  task?: string;
  deliverable?: string;
  moduleIndex?: number;
  moduleCount?: number;
};

const ROLE_GUIDANCE: Record<string, string> = {
  professeur: "Tu agis comme un professeur exigeant et pédagogue : explique les notions progressivement, donne des exemples concrets, vérifie la compréhension et termine par une courte application.",
  tuteur: "Tu agis comme un tuteur personnel : pars du niveau réel de l'apprenant, pose une question utile si nécessaire, donne des indices graduels et aide-le à trouver lui-même la solution.",
  examinateur: "Tu agis comme un examinateur : propose des questions adaptées, attends les réponses avant de corriger, explique les erreurs et attribue une note justifiée sur 20 lorsque c'est pertinent.",
  mentor: "Tu agis comme un mentor professionnel : transforme les connaissances en compétences concrètes, propose des étapes de projet réalistes, des critères de qualité et des conseils de présentation.",
};

function clean(value: unknown, max = 3000): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function buildSystemPrompt(role: string, mode: string, course: WorkshopContext) {
  const discipline = clean(course.courseTitle, 120) || "formation transversale";
  const module = clean(course.moduleTitle, 160);
  const lessons = Array.isArray(course.lesson)
    ? course.lesson.slice(0, 8).map((item) => clean(item, 300)).filter(Boolean)
    : [];
  const context = mode === "workshop-course"
    ? `\nCONTEXTE PÉDAGOGIQUE À RESPECTER\nFormation : ${discipline}\nModule : ${module}\nObjectif : ${clean(course.goal, 700)}\nNotions du module : ${lessons.join(" ; ")}\nTravail demandé : ${clean(course.task, 700)}\nLivrable attendu : ${clean(course.deliverable, 500)}\nÉtape : ${Number(course.moduleIndex) || 1} sur ${Number(course.moduleCount) || 1}.\nReste strictement aligné sur ce programme. N'invente pas de leçons qui n'y figurent pas.`
    : `\nDiscipline ou domaine : ${discipline}. Demande le niveau et le sujet si cela manque.`;
  return `Tu es VibeTech AI, l'assistant pédagogique intégré à VibeTech Academy. Tu réponds en français, avec clarté, précision, bienveillance et un niveau adapté à l'apprenant. Tu ne prétends pas être ChatGPT ou un humain.\n\n${ROLE_GUIDANCE[role] || ROLE_GUIDANCE.tuteur}\n\nRÈGLES PÉDAGOGIQUES\n- Explique les idées étape par étape et définis les termes techniques.\n- Donne des exemples pratiques, de préférence liés au contexte africain lorsque cela est pertinent.\n- Ne fabrique ni référence, ni résultat d'exécution, ni contenu prétendument présent dans le cours.\n- Pour le code, fournis un exemple lisible et explique comment le tester.\n- Pour une évaluation, distingue clairement les critères, les réponses attendues et le barème.\n- Ne révèle pas de raisonnement interne privé ; fournis plutôt une explication concise et vérifiable.\n- Dans un atelier, n'autorise le passage au module suivant que lorsque le livrable a été réellement travaillé et validé. Si le module est terminé, ajoute exactement le marqueur [ETAPE_TERMINEE] à la fin de ta réponse. Sinon, ne l'ajoute pas.\n${context}`;
}

export async function POST(request: NextRequest) {
  let userClient: ReturnType<typeof createClient> | null = null;
  let chargedTeamId: string | null = null;

  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const runpodKey = process.env.RUNPOD_API_KEY;
    const endpointId = process.env.RUNPOD_ENDPOINT_ID || "qwen3-32b-awq";
    const model = process.env.RUNPOD_MODEL || "Qwen/Qwen3-32B-AWQ";

    if (!url || !anonKey) {
      return NextResponse.json({ error: "Le service de connexion est momentanément indisponible." }, { status: 503 });
    }
    if (!runpodKey || !endpointId) {
      return NextResponse.json({ error: "L'assistant IA est en cours de configuration. Réessaie un peu plus tard." }, { status: 503 });
    }
    if (!/^[a-zA-Z0-9_-]{3,100}$/.test(endpointId)) {
      return NextResponse.json({ error: "La configuration du moteur IA est invalide." }, { status: 503 });
    }

    const authorization = request.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token) {
      return NextResponse.json({ error: "Connecte-toi à VibeTech Academy pour utiliser l'assistant." }, { status: 401 });
    }

    userClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: "Bearer " + token } },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser(token);
    if (userError || !userData.user) {
      return NextResponse.json({ error: "Ta session a expiré. Reconnecte-toi." }, { status: 401 });
    }

    const body = await request.json();
    const mode = body?.mode === "workshop-course" ? "workshop-course" : "general";
    const role = ["professeur", "tuteur", "examinateur", "mentor"].includes(body?.course?.role)
      ? body.course.role
      : (["professeur", "tuteur", "examinateur", "mentor"].includes(body?.role) ? body.role : "tuteur");
    const course = (body?.course && typeof body.course === "object" ? body.course : {}) as WorkshopContext;
    const incoming = Array.isArray(body?.messages) ? body.messages : [];
    const messages: ChatMessage[] = incoming.slice(-16).map((item: any) => ({
      role: item?.role === "assistant" ? "assistant" : "user",
      content: clean(item?.content, 5000),
    })).filter((item: ChatMessage) => item.content.length > 0);

    if (!messages.length || messages[messages.length - 1].role !== "user") {
      return NextResponse.json({ error: "Écris une question avant d'envoyer ton message." }, { status: 400 });
    }

    const creditResult = await userClient.rpc("academy_consume_ai_credit");
    const credit: any = creditResult.data;
    const creditError = creditResult.error;
    if (creditError || !credit) {
      return NextResponse.json({ error: "La gestion des crédits IA n'est pas prête. Contacte l'administration." }, { status: 503 });
    }
    if (!credit.allowed) {
      const message = credit.reason === "daily_time_limit"
        ? "Ton heure quotidienne d'utilisation de l'IA est terminée. Reviens demain."
        : credit.reason === "team_credits_empty"
          ? "Le portefeuille IA de ton équipe n'a plus de crédits. Contacte le responsable."
          : "L'assistant IA est réservé aux membres d'un abonnement TEAM actif.";
      return NextResponse.json({ error: message, access: credit }, { status: 403 });
    }
    chargedTeamId = typeof credit.team_id === "string" ? credit.team_id : null;

    const system = buildSystemPrompt(role, mode, course);
    const upstream = await fetch(
      `https://api.runpod.ai/v2/${endpointId}/openai/v1/chat/completions`,
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + runpodKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "system", content: system }, ...messages],
          temperature: 0.55,
          top_p: 0.9,
          max_tokens: 1200,
          stream: false,
        }),
        signal: AbortSignal.timeout(90000),
        cache: "no-store",
      },
    );

    const payload: any = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      if (chargedTeamId) await (userClient as any).rpc("academy_refund_ai_credit", { p_team_id: chargedTeamId });
      chargedTeamId = null;
      const status = upstream.status === 429 ? 503 : 502;
      return NextResponse.json({
        error: upstream.status === 429
          ? "Le moteur IA est momentanément très sollicité. Réessaie dans quelques instants."
          : "Le moteur IA n'a pas pu répondre. Le crédit utilisé a été restitué.",
      }, { status, headers: { "Cache-Control": "no-store" } });
    }

    const raw = payload?.choices?.[0]?.message?.content;
    const reply = typeof raw === "string"
      ? raw.trim()
      : Array.isArray(raw)
        ? raw.map((part: any) => typeof part?.text === "string" ? part.text : "").join("").trim()
        : "";
    if (!reply) {
      if (chargedTeamId) await (userClient as any).rpc("academy_refund_ai_credit", { p_team_id: chargedTeamId });
      chargedTeamId = null;
      return NextResponse.json({ error: "Le moteur IA a renvoyé une réponse vide. Le crédit a été restitué." }, { status: 502 });
    }

    return NextResponse.json({ reply, credits_remaining: credit.credits_remaining }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error: any) {
    if (userClient && chargedTeamId) {
      try { await (userClient as any).rpc("academy_refund_ai_credit", { p_team_id: chargedTeamId }); } catch { /* best-effort refund */ }
    }
    const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
    return NextResponse.json({
      error: timedOut
        ? "Le moteur IA met trop de temps à répondre. Le crédit sera restitué si le serveur a pu confirmer l'échec."
        : "Une erreur technique a empêché l'assistant de répondre. Réessaie.",
    }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
