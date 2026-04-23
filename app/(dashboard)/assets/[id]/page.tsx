import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/server'
import { AssetDetailForm } from '@/components/asset-detail-form'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { getPublicUrl, getSignedDownloadUrl } from '@/lib/r2'
import { formatBytes, formatDate, isImageType } from '@/lib/utils'
import { ArrowLeft, Download, ExternalLink } from 'lucide-react'
import type { Asset, Tag, Product } from '@/lib/types'

interface PageProps {
  params: { id: string }
}

export default async function AssetDetailPage({ params }: PageProps) {
  const supabase = createClient()

  const { data: asset } = await supabase
    .from('assets_with_relations')
    .select('*')
    .eq('id', params.id)
    .single()

  if (!asset) notFound()

  const [tagsResult, productsResult] = await Promise.all([
    supabase.from('tags').select('*').order('name'),
    supabase.from('products').select('*').order('name'),
  ])

  const allTags = (tagsResult.data || []) as Tag[]
  const allProducts = (productsResult.data || []) as Product[]

  let publicUrl = ''
  let downloadUrl = ''
  try {
    publicUrl = getPublicUrl(asset.storage_key)
    downloadUrl = await getSignedDownloadUrl(asset.storage_key, 600)
  } catch {}

  const isImg = isImageType(asset.file_type)

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back
          </Link>
        </Button>
        <h1 className="text-lg font-semibold truncate flex-1">{asset.filename}</h1>
        {downloadUrl && (
          <Button size="sm" variant="outline" asChild>
            <a href={downloadUrl} download={asset.filename} target="_blank" rel="noopener noreferrer">
              <Download className="h-4 w-4 mr-1.5" />
              Download
            </a>
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Preview */}
        <div>
          <div className="rounded-lg border overflow-hidden bg-muted aspect-square relative">
            {isImg && publicUrl ? (
              <Image
                src={publicUrl}
                alt={asset.description || asset.filename}
                fill
                className="object-contain"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
                <span className="text-4xl font-mono uppercase">{asset.file_type}</span>
              </div>
            )}
          </div>

          {/* Metadata */}
          <div className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <MetaItem label="File type" value={asset.file_type.toUpperCase()} />
              <MetaItem label="Size" value={formatBytes(asset.file_size)} />
              {asset.width && asset.height && (
                <MetaItem label="Dimensions" value={`${asset.width} × ${asset.height}`} />
              )}
              {asset.orientation && (
                <MetaItem label="Orientation" value={asset.orientation} className="capitalize" />
              )}
              <MetaItem label="Added" value={formatDate(asset.created_at)} />
              {asset.capture_date && <MetaItem label="Captured" value={formatDate(asset.capture_date)} />}
            </div>

            <Separator />

            <div>
              <p className="text-xs text-muted-foreground font-mono break-all">
                SHA256: {asset.sha256}
              </p>
            </div>

            {publicUrl && (
              <Button variant="outline" size="sm" asChild className="w-full">
                <a href={publicUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                  Open original
                </a>
              </Button>
            )}
          </div>
        </div>

        {/* Edit form */}
        <div>
          <h2 className="font-semibold mb-4">Details</h2>
          <AssetDetailForm
            asset={asset as Asset}
            allTags={allTags}
            allProducts={allProducts}
          />
        </div>
      </div>
    </div>
  )
}

function MetaItem({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`text-sm font-medium ${className || ''}`}>{value}</p>
    </div>
  )
}
