import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { AUTH_BYPASS, MOCK_USER_ID } from '@/lib/dev-auth'
import bcrypt from 'bcryptjs'

export async function POST(request: Request) {
  const supabase = createClient()

  // TODO: remove AUTH_BYPASS branch when re-enabling auth
  let userId: string
  if (AUTH_BYPASS) {
    userId = MOCK_USER_ID
  } else {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    userId = user.id
  }

  const { collection_id, access_type, expires_at, password } = await request.json()

  let password_hash: string | null = null
  if (password) {
    password_hash = await bcrypt.hash(password, 10)
  }

  const { data, error } = await supabase
    .from('share_links')
    .insert({
      collection_id,
      access_type: access_type || 'view',
      expires_at: expires_at || null,
      password_hash,
      created_by: userId,
    })
    .select('token')
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json(data)
}
