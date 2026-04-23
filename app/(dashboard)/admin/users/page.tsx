import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AUTH_BYPASS } from '@/lib/dev-auth'
import { AdminUsersClient } from '@/components/admin-users-client'
import type { User } from '@/lib/types'

export default async function AdminUsersPage() {
  // TODO: remove AUTH_BYPASS branch when re-enabling auth
  if (!AUTH_BYPASS) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) redirect('/login')
    const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single()
    if (profile?.role !== 'admin') redirect('/')
  }

  const supabase = createClient()
  const { data: users } = await supabase.from('users').select('*').order('created_at')

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <h1 className="text-xl font-semibold">Manage Users</h1>
      <AdminUsersClient users={(users || []) as User[]} />
    </div>
  )
}
