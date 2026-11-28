import { getToken } from "next-auth/jwt"
import { NextResponse, type NextRequest } from "next/server"

// Page sections that actually require a session, matched by prefix (the page
// itself + any sub-paths). This is an allowlist of PROTECTED routes, not
// public ones — see the SEO-01 note below for why that direction matters.
const PROTECTED_PAGE_PREFIXES = [
  "/dashboard",
  "/playlists",
  "/archived",
  "/completed",
  "/settings",
  "/tasks",
  "/leaderboard",
  "/profile",
  "/g",
  "/groups",
  "/p",
  "/u",
  "/admin",
]

// These API routes carry their own auth (cron secret, unsubscribe token)
// or are intentionally public (health, auth handshake, anonymous preview).
const PUBLIC_API_PREFIXES = [
  "/api/auth",
  "/api/health",
  "/api/cron",
  "/api/email",
  "/api/playlists/preview",
]

function matchesPrefix(pathname: string, prefixes: string[]) {
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`))
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isApi = pathname.startsWith("/api")

  if (isApi) {
    if (PUBLIC_API_PREFIXES.some((p) => pathname.startsWith(p))) {
      return NextResponse.next()
    }
    const token = await getToken({
      req: request,
      secret: process.env.AUTH_SECRET,
      secureCookie: process.env.NODE_ENV === "production",
    })
    if (token) return NextResponse.next()
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // SEO-01: this used to be "redirect to /login unless the path is in a known
  // public list," which meant any unmatched/mistyped/case-wrong path (a dead
  // backlink, a bot probe, `/Blog` instead of `/blog`) got redirected to the
  // login screen instead of 404ing — crawlers couldn't tell a missing page
  // from a protected one. Flipped to the opposite direction: only redirect to
  // login for paths we know are actually protected app routes. Everything
  // else (public pages, and anything truly unknown) falls through to Next's
  // own router, which renders the real page or a real not-found.tsx.
  if (!matchesPrefix(pathname, PROTECTED_PAGE_PREFIXES)) {
    // Logged-in users skip the marketing page. Doing this redirect here (rather
    // than with an auth() call inside app/page.tsx) is what lets the landing
    // page stay statically prerendered — no per-request cookie read in the RSC.
    if (pathname === "/") {
      const token = await getToken({
        req: request,
        secret: process.env.AUTH_SECRET,
        secureCookie: process.env.NODE_ENV === "production",
      })
      if (token) {
        return NextResponse.redirect(new URL("/dashboard", request.url))
      }
    }
    return NextResponse.next()
  }

  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET,
    secureCookie: process.env.NODE_ENV === "production",
  })
  if (token) {
    return NextResponse.next()
  }

  const login = new URL("/login", request.url)
  login.searchParams.set("callbackUrl", pathname + request.nextUrl.search)
  return NextResponse.redirect(login)
}

export const config = {
  // Everything except Next internals and static assets (paths with a dot).
  matcher: ["/((?!_next|.*\\..*).*)"],
}
