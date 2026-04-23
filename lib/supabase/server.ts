import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

/**
 * Standard server client — for Server Components, Route Handlers, and
 * Server Actions.  The cookie store is read/write, but response headers
 * can't be injected here; the extra `headers` arg is ignored (the middleware
 * handles headers for token-refresh responses on every navigation).
 */
export function createClient() {
  const cookieStore = cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Called from a Server Component where cookies can't be mutated.
            // The middleware refreshes the session cookie on the next request.
          }
        },
      },
    }
  )
}

/**
 * Service-role client — bypasses RLS.  Only for admin API routes.
 */
export function createAdminClient() {
  const cookieStore = cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {}
        },
      },
    }
  )
}
