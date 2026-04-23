import { NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { AUTH_BYPASS, MOCK_USER_ID } from '@/lib/dev-auth'
import { sha256, getOrientation } from '@/lib/utils'

export const runtime = 'nodejs'
export const maxDuration = 60

const STORAGE_BUCKET = 'assets'
const IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'webp', 'avif', 'tiff', 'gif']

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

  const formData = await request.formData()
  const file = formData.get('file') as File | null
  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })

  // ── Read file bytes ────────────────────────────────────────────────────────
  const bytes = await file.arrayBuffer()
  const buffer = Buffer.from(bytes)
  const hash = sha256(buffer)

  const filename = file.name.replace(/[^a-zA-Z0-9._\-]/g, '_') // sanitise
  const ext = filename.split('.').pop()?.toLowerCase() || 'bin'
  const contentType = file.type || 'application/octet-stream'

  // Storage path within the 'assets' bucket
  const storagePath = `${hash}/${filename}`

  // ── Extract image metadata ─────────────────────────────────────────────────
  let width: number | null = null
  let height: number | null = null
  let orientation: 'landscape' | 'portrait' | 'square' | null = null

  if (IMAGE_EXTS.includes(ext)) {
    try {
      const sharp = (await import('sharp')).default
      const meta = await sharp(buffer).metadata()
      width = meta.width ?? null
      height = meta.height ?? null
      if (width && height) orientation = getOrientation(width, height)
    } catch {
      // Sharp failed — continue without dimensions (non-fatal)
    }
  }

  // ── Deduplication check ────────────────────────────────────────────────────
  const { data: existing } = await supabase
    .from('assets')
    .select('id')
    .eq('sha256', hash)
    .single()

  if (existing) {
    return NextResponse.json({ id: existing.id, duplicate: true })
  }

  // ── Upload file to Supabase Storage ───────────────────────────────────────
  // Uses the service-role client so it bypasses RLS on the storage bucket.
  // Requires SUPABASE_SERVICE_ROLE_KEY in .env.local.
  const adminClient = createAdminClient()
  const { error: storageError } = await adminClient.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, buffer, {
      contentType,
      upsert: false, // don't overwrite — dedup check above handles duplicates
    })

  if (storageError && storageError.message !== 'The resource already exists') {
    return NextResponse.json({ error: storageError.message }, { status: 500 })
  }

  // ── Create asset record ────────────────────────────────────────────────────
  const { data: asset, error: dbError } = await supabase
    .from('assets')
    .insert({
      filename: file.name, // store original filename in DB
      storage_key: storagePath,
      file_type: ext,
      mime_type: contentType,
      file_size: buffer.length,
      width,
      height,
      orientation,
      sha256: hash,
      uploaded_by: userId,
    })
    .select()
    .single()

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 })
  }

  return NextResponse.json(asset)
}
