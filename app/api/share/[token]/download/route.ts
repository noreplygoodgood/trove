import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { r2 } from '@/lib/r2'
import { GetObjectCommand } from '@aws-sdk/client-s3'
import JSZip from 'jszip'

export const runtime = 'nodejs'
export const maxDuration = 300

interface Params { params: { token: string } }

export async function GET(_request: Request, { params }: Params) {
  const supabase = createClient()

  const { data: shareLink } = await supabase
    .from('share_links')
    .select('*')
    .eq('token', params.token)
    .single()

  if (!shareLink) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (shareLink.access_type !== 'download') {
    return NextResponse.json({ error: 'Downloads not allowed' }, { status: 403 })
  }
  if (shareLink.expires_at && new Date(shareLink.expires_at) < new Date()) {
    return NextResponse.json({ error: 'Link expired' }, { status: 410 })
  }

  const { data: collectionAssets } = await supabase
    .from('collection_assets')
    .select('asset:assets(filename, storage_key)')
    .eq('collection_id', shareLink.collection_id)

  const assets = (collectionAssets || [])
    .map(ca => (Array.isArray(ca.asset) ? ca.asset[0] : ca.asset))
    .filter(Boolean) as unknown as Array<{ filename: string; storage_key: string }>

  const zip = new JSZip()

  await Promise.all(
    assets.map(async asset => {
      try {
        const obj = await r2.send(
          new GetObjectCommand({
            Bucket: process.env.R2_BUCKET_NAME!,
            Key: asset.storage_key,
          })
        )
        if (obj.Body) {
          const chunks: Uint8Array[] = []
          const stream = obj.Body as AsyncIterable<Uint8Array>
          for await (const chunk of stream) {
            chunks.push(chunk)
          }
          zip.file(asset.filename, Buffer.concat(chunks))
        }
      } catch {}
    })
  )

  const zipBuffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' })

  // Buffer isn't directly assignable to BodyInit in newer TS; convert to Uint8Array
  return new NextResponse(new Uint8Array(zipBuffer), {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="collection.zip"`,
      'Content-Length': String(zipBuffer.length),
    },
  })
}
