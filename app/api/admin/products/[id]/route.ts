import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { AUTH_BYPASS } from '@/lib/dev-auth'

interface Params { params: { id: string } }

export async function DELETE(_request: Request, { params }: Params) {
  const supabase = createClient()

  // TODO: remove AUTH_BYPASS branch when re-enabling auth
  if (!AUTH_BYPASS) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single()
    if (profile?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { error } = await supabase.from('products').delete().eq('id', params.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
