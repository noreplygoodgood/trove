import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AUTH_BYPASS } from '@/lib/dev-auth'
import { AdminTagsClient } from '@/components/admin-tags-client'
import type { Tag } from '@/lib/types'

export default async function AdminTagsPage() {
  // TODO: remove AUTH_BYPASS branch when re-enabling auth
  if (!AUTH_BYPASS) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) redirect('/login')
    const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single()
    if (profile?.role !== 'admin') redirect('/')
  }

  const supabase = createClient()
  const { data: tags } = await supabase.from('tags').select('*').order('name')

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-6">
      <h1 className="text-xl font-semibold">Manage Tags</h1>
      <AdminTagsClient tags={(tags || []) as Tag[]} />
    </div>
  )
}
