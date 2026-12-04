import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { authorizeClaims } from "@/lib/auth/claims";

/**
 * Next.js 16 Proxy (formerly middleware).
 *  - Refreshes the Supabase Auth session cookie on every matched request.
 *  - Pages: unauthenticated -> /login?next=..., authenticated-but-unauthorized -> /login?error=...
 *  - /api/*: 401 / 403 JSON.
 * Route handlers re-check with requireAuth(); this is not the only gate.
 */

const PUBLIC_PATHS = ["/login", "/auth/signout"];

function isPublic(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isApi = pathname.startsWith("/api/");

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    console.error("[proxy] Supabase URL / anon key missing");
    return isApi
      ? NextResponse.json({ error: "auth_misconfigured" }, { status: 503 })
      : new NextResponse("Authentication is not configured.", { status: 503 });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // Must run before any early return so refreshed cookies are written.
  let claims: Record<string, unknown> | null = null;
  try {
    const { data, error } = await supabase.auth.getClaims();
    if (!error && data?.claims) claims = data.claims as Record<string, unknown>;
  } catch (err) {
    console.error("[proxy] getClaims failed", err);
  }

  if (isPublic(pathname)) {
    if (pathname === "/login" && authorizeClaims(claims).ok) {
      const dest = request.nextUrl.clone();
      dest.pathname = "/";
      dest.search = "";
      return withCookies(NextResponse.redirect(dest), response);
    }
    return response;
  }

  const decision = authorizeClaims(claims);
  if (decision.ok) return response;

  if (isApi) {
    return withCookies(
      NextResponse.json({ error: decision.reason }, { status: decision.status }),
      response,
    );
  }

  const login = request.nextUrl.clone();
  login.pathname = "/login";
  login.search = "";
  login.searchParams.set("next", `${pathname}${search}`);
  if (decision.status === 403) login.searchParams.set("error", decision.reason);
  return withCookies(NextResponse.redirect(login), response);
}

/** Carry refreshed/cleared auth cookies onto a redirect or error response. */
function withCookies(target: NextResponse, source: NextResponse): NextResponse {
  for (const cookie of source.cookies.getAll()) target.cookies.set(cookie);
  return target;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)",
  ],
};
