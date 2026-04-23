/**
 * ─── DEV AUTH BYPASS ──────────────────────────────────────────────────────────
 *
 * When NEXT_PUBLIC_AUTH_BYPASS=true in .env.local:
 *   • All server-side route guards are skipped
 *   • API routes use MOCK_USER_ID instead of a real session
 *   • The nav renders a "Dev User (admin)" label and a no-op sign-out
 *
 * To re-enable auth:
 *   1. Set NEXT_PUBLIC_AUTH_BYPASS=false  (or delete the line)
 *   2. Restore middleware.ts  (see TODO comments in that file)
 *   3. That's it — every consumer checks AUTH_BYPASS before bypassing
 *
 * NEXT_PUBLIC_ prefix is intentional: the nav component is a Client Component
 * and needs to read this value in the browser.
 */

import type { User } from '@/lib/types'

export const AUTH_BYPASS =
  process.env.NEXT_PUBLIC_AUTH_BYPASS === 'true'

/** Stable UUID used as the mock user's id in the database */
export const MOCK_USER_ID = '00000000-0000-0000-0000-000000000001'

export const MOCK_USER: User = {
  id: MOCK_USER_ID,
  email: 'dev@localhost',
  full_name: 'Dev User',
  role: 'admin',          // full access so every UI surface is visible
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
}
