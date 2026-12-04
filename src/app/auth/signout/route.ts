import { NextRequest, NextResponse } from "next/server";
import { createAuthClient } from "@/lib/auth/server";

export async function POST(req: NextRequest) {
  try {
    const auth = await createAuthClient();
    const { error } = await auth.auth.signOut({ scope: "local" });
    if (error) console.error("[auth] signOut error", error.message);
  } catch (err) {
    console.error("[auth] signOut failed", err);
  }
  const dest = req.nextUrl.clone();
  dest.pathname = "/login";
  dest.search = "";
  return NextResponse.redirect(dest, { status: 303 });
}
