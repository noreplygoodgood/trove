import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { AUTH_BYPASS } from '@/lib/dev-auth'

export async function POST(request: Request) {
  const supabase = createClient()

  // TODO: remove AUTH_BYPASS branch when re-enabling auth
  if (!AUTH_BYPASS) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single()
    if (profile?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { name } = await request.json()
  if (!name) return NextResponse.json({ error: 'Name required' }, { status: 400 })

  const { data, error } = await supabase.from('tags').insert({ name }).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json(data)
}
