import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function hasVerifiedMfaLevel(token: string) {
  try {
    // The JWT is first validated with Supabase auth.getUser(token).
    // Its signed AAL claim is therefore safe to use for this authorization check.
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
    return payload.aal === "aal2";
  } catch {
    return false;
  }
}

function jsonError(error: string, status: number) {
  return NextResponse.json({ error }, {
    status,
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }
  });
}

export async function POST(request: NextRequest) {
  try {
    const origin = request.headers.get("origin");
    if (origin) {
      try {
        if (new URL(origin).origin !== request.nextUrl.origin) return jsonError("Origine non autorisée.", 403);
      } catch {
        return jsonError("Origine invalide.", 403);
      }
    }
    if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
      return jsonError("Format de requête invalide.", 415);
    }
    const authorization = request.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token || token.length > 8192) return jsonError("Connexion requise.", 401);

    const rawBody = await request.text();
    if (rawBody.length > 1024) return jsonError("Requête trop volumineuse.", 413);
    let body: unknown;
    try { body = JSON.parse(rawBody); } catch { return jsonError("Corps invalide.", 400); }
    const memberId = (body as { member_id?: unknown } | null)?.member_id;
    if (typeof memberId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(memberId)) {
      return jsonError("Identifiant de membre invalide.", 400);
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !publicKey || !serviceKey) return jsonError("Configuration serveur incomplète.", 503);

    const authClient = createClient(url, publicKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: { user }, error: authError } = await authClient.auth.getUser(token);
    if (authError || !user) return jsonError("Session invalide. Reconnectez-vous.", 401);
    if (!hasVerifiedMfaLevel(token)) return jsonError("Validation MFA administrateur requise.", 403);

    const userClient = createClient(url, publicKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } }
    });
    const { data: actor, error: actorError } = await userClient
      .from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (actorError) {
      console.error("Team revoke: admin lookup failed", actorError.code);
      return jsonError("Impossible de vérifier les permissions du compte.", 500);
    }
    if (actor?.role !== "admin") return jsonError("Seul l'administrateur peut révoquer un accès.", 403);
    if (memberId === user.id) return jsonError("Vous ne pouvez pas révoquer votre propre accès.", 400);

    const adminClient = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: target, error: targetError } = await adminClient
      .from("profiles").select("id,role,invited").eq("id", memberId).maybeSingle();
    if (targetError) {
      console.error("Team revoke: target lookup failed", targetError.code);
      return jsonError("Impossible de vérifier ce membre.", 500);
    }
    if (!target || target.role !== "member" || target.invited !== true) {
      return jsonError("Ce compte n’est pas un collaborateur actif révocable.", 404);
    }

    // Désactive aussi l'authentification du compte : l'accès reste bloqué
    // même si le collaborateur conserve un ancien navigateur ouvert.
    const { error: banError } = await adminClient.auth.admin.updateUserById(memberId, {
      ban_duration: "876000h"
    });
    if (banError) {
      console.error("Team revoke: auth ban failed", banError.code);
      return jsonError("Impossible d'invalider la connexion du collaborateur. Aucun changement de profil n'a été effectué.", 500);
    }

    const { error: updateError } = await adminClient.from("profiles")
      .update({ invited: false }).eq("id", memberId).eq("role", "member");
    if (updateError) {
      // Rollback du blocage Auth si la désactivation du profil échoue.
      await adminClient.auth.admin.updateUserById(memberId, { ban_duration: "none" });
      console.error("Team revoke: profile update failed", updateError.code);
      return jsonError("La révocation du profil a échoué. Le blocage temporaire a été annulé.", 500);
    }
    return NextResponse.json({ ok: true, accessRevoked: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Team revoke: unexpected error", error);
    return jsonError("Une erreur inattendue est survenue.", 500);
  }
}
