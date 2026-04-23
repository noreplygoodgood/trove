import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { AUTH_BYPASS } from '@/lib/dev-auth'

interface Params { params: { id: string } }

export async function POST(request: Request, { params }: Params) {
  const supabase = createClient()

  // TODO: remove AUTH_BYPASS branch when re-enabling auth
  if (!AUTH_BYPASS) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { asset_ids } = await request.json()
  if (!Array.isArray(asset_ids) || asset_ids.length === 0) {
    return NextResponse.json({ error: 'asset_ids required' }, { status: 400 })
  }

  const { error } = await supabase.from('collection_assets').upsert(
    asset_ids.map((aid: string) => ({ collection_id: params.id, asset_id: aid })),
    { onConflict: 'collection_id,asset_id' }
  )

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}

export async function DELETE(request: Request, { params }: Params) {
  const supabase = createClient()

  // TODO: remove AUTH_BYPASS branch when re-enabling auth
  if (!AUTH_BYPASS) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { asset_ids } = await request.json()

  const { error } = await supabase
    .from('collection_assets')
    .delete()
    .eq('collection_id', params.id)
    .in('asset_id', asset_ids)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
