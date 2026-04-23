import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ShareLinkDialog } from '@/components/share-link-dialog'
import { NewCollectionDialog } from '@/components/new-collection-dialog'
import { FolderOpen, Share2, Images } from 'lucide-react'
import { formatDate } from '@/lib/utils'
import type { Collection } from '@/lib/types'

export default async function CollectionsPage() {
  const supabase = createClient()

  const { data: collections } = await supabase
    .from('collections')
    .select(`
      *,
      asset_count:collection_assets(count)
    `)
    .order('created_at', { ascending: false })

  const list = (collections || []).map(c => ({
    ...c,
    asset_count: c.asset_count?.[0]?.count ?? 0,
  })) as (Collection & { asset_count: number })[]

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Collections</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Group assets into shareable collections</p>
        </div>
        <NewCollectionDialog />
      </div>

      {list.length === 0 ? (
        <div className="border rounded-lg p-12 text-center text-muted-foreground">
          <FolderOpen className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No collections yet</p>
          <p className="text-sm mt-1">Create your first collection to get started</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {list.map(col => (
            <Card key={col.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">
                  <Link href={`/collections/${col.id}`} className="hover:underline">
                    {col.name}
                  </Link>
                </CardTitle>
                {col.description && (
                  <CardDescription className="line-clamp-2">{col.description}</CardDescription>
                )}
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Images className="h-4 w-4" />
                    {col.asset_count} asset{col.asset_count !== 1 ? 's' : ''}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/collections/${col.id}`}>View</Link>
                    </Button>
                    <ShareLinkDialog collectionId={col.id} collectionName={col.name}>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <Share2 className="h-4 w-4" />
                      </Button>
                    </ShareLinkDialog>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-2">Created {formatDate(col.created_at)}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
