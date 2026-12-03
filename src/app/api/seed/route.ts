import { NextResponse } from "next/server";
import { seedDatabase } from "@/lib/seed";

/**
 * Demo-data seeding. Disabled on production deployments: the route runs with
 * the service-role key, so it must not be callable against live data.
 * Enabled only outside Vercel production, or when ALLOW_SEED=true is set
 * explicitly for a one-off run.
 */
export async function POST() {
  const isProduction = process.env.VERCEL_ENV === "production";
  const explicitlyAllowed = process.env.ALLOW_SEED === "true";

  if (isProduction && !explicitlyAllowed) {
    return NextResponse.json(
      { ok: false, error: "Seeding is disabled on production." },
      { status: 403 },
    );
  }

  try {
    await seedDatabase();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[api/seed] seeding failed", error);
    return NextResponse.json(
      { ok: false, error: "Seeding failed." },
      { status: 500 },
    );
  }
}
