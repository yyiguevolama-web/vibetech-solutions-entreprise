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
      } catch { return jsonError("Origine invalide.", 403); }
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
    if (!url || !publicKey || !serviceKey) return jsonError("Configuration serveur incomplète.", 503);

    const authClient = createClient(url, publicKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: { user }, error: authError } = await authClient.auth.getUser(token);
    if (authError || !user?.email) return jsonError("Session invalide. Reconnectez-vous.", 401);
    if (!hasVerifiedMfaLevel(token)) return jsonError("Validation MFA administrateur requise.", 403);

    const userClient = createClient(url, publicKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } }
    });
    const { data: profile, error: profileError } = await userClient
      .from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profileError) {
      console.error("Team invite: profile lookup failed", profileError.code);
      return jsonError("Impossible de vérifier les permissions du compte.", 500);
    }
    if (profile?.role !== "admin") return jsonError("Seul l'administrateur peut inviter des membres.", 403);

    const rawBody = await request.text();
    if (rawBody.length > 2048) return jsonError("Requête trop volumineuse.", 413);
    let body: unknown;
    try { body = JSON.parse(rawBody); } catch { return jsonError("Corps invalide.", 400); }
    const emailValue = (body as { email?: unknown; job_title?: unknown } | null)?.email;
    const titleValue = (body as { job_title?: unknown } | null)?.job_title;
    const email = typeof emailValue === "string" ? emailValue.trim().toLowerCase() : "";
    const allowedTitles = ["Directeur technique", "Chef de projet", "Développeur web et mobile", "Designer UI/UX", "Responsable commercial", "Responsable marketing et communication", "Responsable administratif et financier", "Testeur qualité (QA)", "Collaborateur"];
    const jobTitle = typeof titleValue === "string" && allowedTitles.includes(titleValue) ? titleValue : "";
    if (!jobTitle) return jsonError("Veuillez choisir un poste valide pour ce membre.", 400);
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonError("Adresse e-mail invalide.", 400);
    }
    if (email === user.email.toLowerCase()) return jsonError("Cette adresse correspond déjà à votre compte.", 400);

    const adminClient = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: userPage, error: listError } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (listError) return jsonError("Impossible de vérifier les anciens comptes. Réessayez.", 500);
    const existingUser = userPage.users.find(item => item.email?.toLowerCase() === email);
    if (existingUser) {
      const { data: existingProfile, error: existingProfileError } = await adminClient.from("profiles")
        .select("role,invited").eq("id", existingUser.id).maybeSingle();
      if (existingProfileError) return jsonError("Impossible de vérifier l'ancien collaborateur.", 500);
      if (!existingProfile || existingProfile.role !== "member" || existingProfile.invited) {
        return jsonError("Cette adresse est déjà associée à un compte actif ou non réinvitable.", 409);
      }
      const { error: unbanError } = await adminClient.auth.admin.updateUserById(existingUser.id, { ban_duration: "none" });
      if (unbanError) return jsonError("Impossible de réactiver ce compte. Contactez l'assistance.", 500);
      const { error: markError } = await adminClient.from("profiles")
        .update({ invited: true, role: "member", job_title: jobTitle }).eq("id", existingUser.id);
      if (markError) {
        await adminClient.auth.admin.updateUserById(existingUser.id, { ban_duration: "876000h" });
        return jsonError("La réactivation du profil a échoué.", 500);
      }
      const { error: mailError } = await authClient.auth.resetPasswordForEmail(email, {
        redirectTo: `${request.nextUrl.origin}/equipe`
      });
      if (mailError) {
        await adminClient.from("profiles").update({ invited: false }).eq("id", existingUser.id);
        await adminClient.auth.admin.updateUserById(existingUser.id, { ban_duration: "876000h" });
        return jsonError("Compte réactivé puis rebloqué car l'e-mail de réinitialisation n'a pas pu être envoyé.", 502);
      }
    } else {
      const { data: invited, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
        redirectTo: `${request.nextUrl.origin}/equipe`
      });
      if (inviteError || !invited.user) {
        console.error("Team invite: Supabase invitation failed", inviteError?.code);
        return jsonError("L'invitation n'a pas pu être envoyée. Vérifiez l'adresse ou réessayez.", 400);
      }
      const { error: markError } = await adminClient.from("profiles")
        .update({ invited: true, role: "member", job_title: jobTitle }).eq("id", invited.user.id);
      if (markError) {
        console.error("Team invite: failed to mark invited profile", markError.code);
        return jsonError("Invitation créée, mais activation du profil incomplète. Contactez l'administrateur.", 500);
      }
    }
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Team invite: unexpected error", error);
    return jsonError("Une erreur inattendue est survenue.", 500);
  }
}
