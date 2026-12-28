import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Les invitations sont désactivées : l'espace VibeTech est réservé à son propriétaire." },
    {
      status: 403,
      headers: {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
      }
    }
  );
}
