import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function jsonError(error: string, status: number) {
  return NextResponse.json({ error }, {
    status,
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }
  });
}

export async function POST(request: NextRequest) {
  try {
    // Refuser les requêtes cross-origin lorsqu'un navigateur fournit Origin.
    const origin = request.headers.get("origin");
    if (origin) {
      try {
        if (new URL(origin).origin !== request.nextUrl.origin) {
          return jsonError("Origine de requête non autorisée.", 403);
        }
      } catch {
        return jsonError("Origine de requête invalide.", 403);
      }
    }

    if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
      return jsonError("Format de requête invalide.", 415);
    }

    const authorization = request.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token || token.length > 8192) return jsonError("Connexion requise.", 401);

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !publicKey || !serviceKey) {
      return jsonError("Configuration serveur incomplète. Contactez l'administrateur.", 503);
    }

    const authClient = createClient(url, publicKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: { user }, error: authError } = await authClient.auth.getUser(token);
    if (authError || !user?.email) return jsonError("Session invalide. Reconnectez-vous.", 401);

    const userClient = createClient(url, publicKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } }
    });
    const { data: profile, error: profileError } = await userClient
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Team invite: profile permission lookup failed", profileError.code);
      return jsonError("Impossible de vérifier les permissions du compte.", 500);
    }
    if (profile?.role !== "admin") return jsonError("Seul un administrateur peut inviter des membres.", 403);

    const rawBody = await request.text();
    if (rawBody.length > 2048) return jsonError("Requête trop volumineuse.", 413);

    let body: unknown;
    try { body = JSON.parse(rawBody); } catch { return jsonError("Corps de requête invalide.", 400); }
    const emailValue = (body as { email?: unknown } | null)?.email;
    const email = typeof emailValue === "string" ? emailValue.trim().toLowerCase() : "";
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonError("Adresse e-mail invalide.", 400);
    }
    if (email === user.email.toLowerCase()) {
      return jsonError("Cette adresse correspond déjà à votre compte.", 400);
    }

    const adminClient = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error } = await adminClient.auth.admin.inviteUserByEmail(email, {
      redirectTo: `${request.nextUrl.origin}/equipe`
    });
    if (error) {
      console.error("Team invite: Supabase invitation failed", error.code);
      return jsonError("L'invitation n'a pas pu être envoyée. Vérifiez l'adresse ou réessayez plus tard.", 400);
    }
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Team invite: unexpected server error", error);
    return jsonError("Une erreur inattendue est survenue.", 500);
  }
}
