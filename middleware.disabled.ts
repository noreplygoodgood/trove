import { NextResponse, type NextRequest } from 'next/server'

/**
 * ─── MIDDLEWARE ───────────────────────────────────────────────────────────────
 *
 * Auth bypass mode: this middleware is a pure pass-through.
 * No Supabase calls, no redirects to /login.
 *
 * TODO: to re-enable auth, replace the body of this function with the full
 * Supabase session-refresh + route-guard implementation that was here before:
 *
 *   import { createServerClient } from '@supabase/ssr'
 *   // ... createServerClient with cookie getAll/setAll
 *   // ... await supabase.auth.getUser()
 *   // ... redirect to /login if !user
 *
 * See git history or the README for the full implementation.
 */
export function middleware(_request: NextRequest) {
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
