import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Nav } from '@/components/nav'
import { AUTH_BYPASS, MOCK_USER } from '@/lib/dev-auth'
import type { User } from '@/lib/types'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // ── Auth bypass (dev mode) ──────────────────────────────────────────────────
  // TODO: remove the AUTH_BYPASS branch when re-enabling auth
  if (AUTH_BYPASS) {
    return (
      <div className="min-h-screen flex flex-col">
        <Nav user={MOCK_USER} />
        <main className="flex-1">{children}</main>
      </div>
    )
  }

  // ── Real auth ───────────────────────────────────────────────────────────────
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!profile) redirect('/login')

  return (
    <div className="min-h-screen flex flex-col">
      <Nav user={profile as User} />
      <main className="flex-1">{children}</main>
    </div>
  )
}
