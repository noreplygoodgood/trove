import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { AUTH_BYPASS } from '@/lib/dev-auth'

interface Params { params: { id: string } }

export async function PATCH(request: Request, { params }: Params) {
  const supabase = createClient()

  // TODO: remove AUTH_BYPASS branch when re-enabling auth
  if (!AUTH_BYPASS) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const { tag_ids, product_ids, ...assetFields } = body

  const { error: assetError } = await supabase
    .from('assets')
    .update({ ...assetFields, updated_at: new Date().toISOString() })
    .eq('id', params.id)

  if (assetError) return NextResponse.json({ error: assetError.message }, { status: 500 })

  if (tag_ids !== undefined) {
    await supabase.from('asset_tags').delete().eq('asset_id', params.id)
    if (tag_ids.length > 0) {
      await supabase.from('asset_tags').insert(
        tag_ids.map((tid: string) => ({ asset_id: params.id, tag_id: tid }))
      )
    }
  }

  if (product_ids !== undefined) {
    await supabase.from('asset_products').delete().eq('asset_id', params.id)
    if (product_ids.length > 0) {
      await supabase.from('asset_products').insert(
        product_ids.map((pid: string) => ({ asset_id: params.id, product_id: pid }))
      )
    }
  }

  await supabase.from('assets').update({ updated_at: new Date().toISOString() }).eq('id', params.id)

  return NextResponse.json({ ok: true })
}

export async function DELETE(_request: Request, { params }: Params) {
  const supabase = createClient()

  // TODO: remove AUTH_BYPASS branch when re-enabling auth
  if (!AUTH_BYPASS) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single()
    if (profile?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { data: asset } = await supabase.from('assets').select('storage_key').eq('id', params.id).single()
  if (!asset) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { deleteFromR2 } = await import('@/lib/r2')
  await deleteFromR2(asset.storage_key)
  await supabase.from('assets').delete().eq('id', params.id)

  return NextResponse.json({ ok: true })
}
