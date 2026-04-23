import { notFound } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { AssetGrid } from '@/components/asset-grid'
import { ShareLinkDialog } from '@/components/share-link-dialog'
import { AddAssetsToCollection } from '@/components/add-assets-to-collection'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Share2, Plus } from 'lucide-react'
import type { Asset } from '@/lib/types'

interface PageProps {
  params: { id: string }
}

export default async function CollectionDetailPage({ params }: PageProps) {
  const supabase = createClient()

  const { data: collection } = await supabase
    .from('collections')
    .select('*')
    .eq('id', params.id)
    .single()

  if (!collection) notFound()

  const { data: collectionAssets } = await supabase
    .from('collection_assets')
    .select(`
      asset:assets(
        id, filename, storage_key, file_type, file_size, width, height,
        orientation, description, archived, created_at
      )
    `)
    .eq('collection_id', params.id)

  // Supabase types nested selects as T[] even on many-to-one joins; cast via unknown
  const assets = (collectionAssets || [])
    .map(ca => (Array.isArray(ca.asset) ? ca.asset[0] : ca.asset))
    .filter(Boolean) as unknown as Asset[]

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/collections">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Collections
          </Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-xl font-semibold">{collection.name}</h1>
          {collection.description && (
            <p className="text-sm text-muted-foreground mt-0.5">{collection.description}</p>
          )}
        </div>
        <AddAssetsToCollection collectionId={collection.id}>
          <Button size="sm" variant="outline">
            <Plus className="h-4 w-4 mr-1.5" />
            Add Assets
          </Button>
        </AddAssetsToCollection>
        <ShareLinkDialog collectionId={collection.id} collectionName={collection.name}>
          <Button size="sm" variant="outline">
            <Share2 className="h-4 w-4 mr-1.5" />
            Share
          </Button>
        </ShareLinkDialog>
      </div>

      <AssetGrid assets={assets} />
    </div>
  )
}
