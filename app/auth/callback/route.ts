import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

/**
 * Handles the PKCE code-exchange that Supabase uses for:
 *   - Email confirmation links (new users created via the dashboard)
 *   - Password-reset emails
 *
 * The password sign-in form does NOT redirect here — it calls
 * signInWithPassword() directly and the session cookie is set
 * immediately in the browser.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/'

  if (code) {
    const supabase = createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  // Something went wrong — send back to login with a visible error flag
  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`)
}
