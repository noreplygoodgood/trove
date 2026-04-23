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

  const formData = await request.formData()
  const file = formData.get('file') as File | null
  if (!file) return NextResponse.json({ error: 'No file' }, { status: 400 })

  const text = await file.text()
  const lines = text.split('\n').filter(l => l.trim())
  if (lines.length < 2) return NextResponse.json({ count: 0 })

  const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/"/g, ''))
  const nameIdx = headers.indexOf('name')
  const skuIdx = headers.indexOf('sku')
  const categoryIdx = headers.indexOf('category')

  if (nameIdx === -1) return NextResponse.json({ error: 'CSV must have a "name" column' }, { status: 400 })

  const rows = lines.slice(1).map(line => {
    const cols = line.split(',').map(c => c.trim().replace(/"/g, ''))
    return {
      name: cols[nameIdx],
      sku: skuIdx >= 0 ? (cols[skuIdx] || null) : null,
      category: categoryIdx >= 0 ? (cols[categoryIdx] || null) : null,
    }
  }).filter(r => r.name)

  const { error } = await supabase.from('products').upsert(rows, { onConflict: 'name' })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ count: rows.length })
}
