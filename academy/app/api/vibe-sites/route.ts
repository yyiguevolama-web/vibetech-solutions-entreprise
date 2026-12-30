import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const authorization = request.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token) return NextResponse.json({ error: "Connecte-toi pour publier ton site." }, { status: 401 });

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !anon) return NextResponse.json({ error: "Configuration Supabase indisponible." }, { status: 503 });

    const identity = await fetch(url + "/auth/v1/user", { headers: { apikey: anon, Authorization: "Bearer " + token }, cache: "no-store" });
    if (!identity.ok) return NextResponse.json({ error: "Ta session a expiré. Reconnecte-toi." }, { status: 401 });
    const user = await identity.json();
    const body = await request.json();
    const title = String(body.title || "Mon site").trim().slice(0, 100);
    const html = String(body.html || "");
    if (!html.toLowerCase().includes("<html") || html.length > 900000) return NextResponse.json({ error: "Le HTML est vide ou dépasse la taille maximale de 900 Ko." }, { status: 400 });

    const base = title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 38) || "mon-site";
    const slug = base + "-" + String(user.id).replace(/-/g, "").slice(0, 8);
    const response = await fetch(url + "/rest/v1/vibe_published_sites?on_conflict=user_id", {
      method: "POST",
      headers: { apikey: anon, Authorization: "Bearer " + token, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify({ user_id: user.id, slug, title, html, published_at: new Date().toISOString(), updated_at: new Date().toISOString() }),
      cache: "no-store"
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) return NextResponse.json({ error: result?.message || result?.details || "La base de données a refusé la publication. Vérifie la migration SQL Vibe Coding." }, { status: 502 });
    return NextResponse.json({ slug: result?.[0]?.slug || slug, title });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Erreur pendant la publication." }, { status: 500 });
  }
}
