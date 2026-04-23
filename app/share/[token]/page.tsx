import { notFound } from 'next/navigation'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/server'
import { getPublicUrl, getSignedDownloadUrl } from '@/lib/r2'
import { formatBytes, isImageType } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { SharePasswordGate } from '@/components/share-password-gate'
import { Download, Package } from 'lucide-react'
import type { Asset } from '@/lib/types'

interface PageProps {
  params: { token: string }
  searchParams: { password?: string }
}

export default async function SharePage({ params, searchParams }: PageProps) {
  const supabase = createClient()

  const { data: shareLink } = await supabase
    .from('share_links')
    .select('*, collection:collections(*)')
    .eq('token', params.token)
    .single()

  if (!shareLink) notFound()

  if (shareLink.expires_at && new Date(shareLink.expires_at) < new Date()) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-lg font-semibold">This link has expired</p>
        </div>
      </div>
    )
  }

  if (shareLink.password_hash) {
    const bcrypt = await import('bcryptjs')
    const provided = searchParams.password || ''
    const valid = provided ? await bcrypt.compare(provided, shareLink.password_hash) : false
    if (!valid) {
      return <SharePasswordGate token={params.token} />
    }
  }

  const { data: collectionAssets } = await supabase
    .from('collection_assets')
    .select('asset:assets(id, filename, storage_key, file_type, file_size, width, height, description, archived)')
    .eq('collection_id', shareLink.collection_id)

  const assets = (collectionAssets || [])
    .map(ca => (Array.isArray(ca.asset) ? ca.asset[0] : ca.asset))
    .filter(Boolean) as unknown as Asset[]
  const canDownload = shareLink.access_type === 'download'
  const collection = shareLink.collection as { name: string; description: string | null }

  const assetsWithUrls = await Promise.all(
    assets.map(async asset => {
      let publicUrl = ''
      let downloadUrl = ''
      try {
        publicUrl = getPublicUrl(asset.storage_key)
        if (canDownload) downloadUrl = await getSignedDownloadUrl(asset.storage_key, 3600)
      } catch {}
      return { asset, publicUrl, downloadUrl }
    })
  )

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">{collection?.name}</h1>
            {collection?.description && (
              <p className="text-sm text-muted-foreground mt-0.5">{collection.description}</p>
            )}
            <p className="text-sm text-muted-foreground mt-1">{assets.length} asset{assets.length !== 1 ? 's' : ''}</p>
          </div>
          {canDownload && assets.length > 0 && (
            <Button asChild variant="outline" size="sm">
              <a href={`/api/share/${params.token}/download`}>
                <Package className="h-4 w-4 mr-1.5" />
                Download All (ZIP)
              </a>
            </Button>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
          {assetsWithUrls.map(({ asset, publicUrl, downloadUrl }) => {
            const isImg = isImageType(asset.file_type)
            return (
              <div key={asset.id} className="group rounded-lg border overflow-hidden bg-card hover:shadow-md transition-shadow">
                <div className="aspect-square bg-muted relative overflow-hidden">
                  {isImg && publicUrl ? (
                    <Image
                      src={publicUrl}
                      alt={asset.description || asset.filename}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform"
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-muted-foreground text-2xl font-mono uppercase">
                      {asset.file_type}
                    </div>
                  )}
                </div>
                <div className="p-2.5">
                  <p className="text-xs font-medium truncate">{asset.filename}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{formatBytes(asset.file_size)}</p>
                  {canDownload && downloadUrl && (
                    <a
                      href={downloadUrl}
                      download={asset.filename}
                      className="mt-2 flex items-center gap-1 text-xs text-primary hover:underline"
                    >
                      <Download className="h-3 w-3" />
                      Download
                    </a>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </main>
    </div>
  )
}
