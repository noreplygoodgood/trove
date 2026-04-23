import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { AssetGrid } from '@/components/asset-grid'
import { SidebarFilters } from '@/components/sidebar-filters'
import { SearchBar } from '@/components/search-bar'
import { ActiveFilters } from '@/components/active-filters'
import { UploadZone } from '@/components/upload-zone'
import { Button } from '@/components/ui/button'
import { Upload, ChevronLeft, ChevronRight, X } from 'lucide-react'
import Link from 'next/link'
import type { Tag, Product, Asset } from '@/lib/types'

const PAGE_SIZE = 50

interface PageProps {
  searchParams: Record<string, string | string[] | undefined>
}

function sp(v: string | string[] | undefined): string | null {
  if (!v) return null
  return Array.isArray(v) ? v[0] : v
}

function spa(v: string | string[] | undefined): string[] | null {
  if (!v) return null
  return Array.isArray(v) ? v : [v]
}

export default async function AssetsPage({ searchParams }: PageProps) {
  const supabase = createClient()
  const page = parseInt(sp(searchParams.page) || '1', 10)
  const offset = (page - 1) * PAGE_SIZE

  const tagIds = spa(searchParams.tag_ids)
  const productIds = spa(searchParams.product_ids)

  const [assetsResult, tagsResult, productsResult, regionsResult, contentTypesResult] = await Promise.all([
    supabase.rpc('search_assets', {
      search_query: sp(searchParams.q),
      p_file_type: sp(searchParams.file_type),
      p_orientation: sp(searchParams.orientation),
      p_region: sp(searchParams.region),
      p_content_type: sp(searchParams.content_type),
      p_licensed: sp(searchParams.licensed) === 'true' ? true : null,
      p_archived: sp(searchParams.archived) === 'true' ? true : false,
      p_tag_ids: tagIds,
      p_product_ids: productIds,
      p_capture_date_from: sp(searchParams.capture_date_from),
      p_capture_date_to: sp(searchParams.capture_date_to),
      p_limit: PAGE_SIZE,
      p_offset: offset,
    }),
    supabase.from('tags').select('*').order('name'),
    supabase.from('products').select('*').order('name'),
    supabase.from('assets').select('region').not('region', 'is', null),
    supabase.from('assets').select('content_type').not('content_type', 'is', null),
  ])

  const assets = (assetsResult.data || []) as Asset[]
  const tags = (tagsResult.data || []) as Tag[]
  const products = (productsResult.data || []) as Product[]
  const regions = Array.from(new Set(
    (regionsResult.data || []).map((r: { region: string }) => r.region).filter(Boolean) as string[]
  ))
  const contentTypes = Array.from(new Set(
    (contentTypesResult.data || []).map((c: { content_type: string }) => c.content_type).filter(Boolean) as string[]
  ))

  const showUpload = sp(searchParams.upload) === '1'

  // Active filter state (server-computed to avoid client-side flash)
  const filterKeys = ['file_type', 'orientation', 'region', 'content_type', 'licensed', 'archived',
    'tag_ids', 'product_ids', 'capture_date_from', 'capture_date_to', 'added_date_from', 'added_date_to']
  const hasActiveFilters = filterKeys.some(k => searchParams[k])

  // Result count label
  const totalShown = offset + assets.length
  const countLabel = assets.length === PAGE_SIZE
    ? `${offset + 1}–${totalShown}+ assets`
    : `${totalShown} asset${totalShown !== 1 ? 's' : ''}`

  // Pagination params
  const baseParams = Object.fromEntries(
    Object.entries(searchParams).map(([k, v]) => [k, Array.isArray(v) ? v.join(',') : (v || '')])
  )
  const nextParams = { ...baseParams, page: String(page + 1) }
  const prevParams = { ...baseParams, page: String(page - 1) }

  return (
    <div className="flex h-[calc(100vh-3.5rem)] overflow-hidden">

      {/* ── Sidebar ─────────────────────────────────────────────── */}
      <div className="w-60 shrink-0 border-r overflow-hidden flex flex-col">
        <Suspense>
          <SidebarFilters
            tags={tags}
            products={products}
            regions={regions}
            contentTypes={contentTypes}
          />
        </Suspense>
      </div>

      {/* ── Main content ─────────────────────────────────────────── */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">

        {/* Toolbar */}
        <div className="border-b bg-background px-5 py-2.5 flex items-center gap-3 shrink-0">
          <Suspense>
            <SearchBar />
          </Suspense>

          <div className="ml-auto flex items-center gap-3 shrink-0">
            <span className="text-xs text-muted-foreground hidden sm:block">{countLabel}</span>

            {showUpload ? (
              <Button size="sm" variant="outline" asChild>
                <Link href="?">
                  <X className="h-3.5 w-3.5 mr-1.5" />
                  Done
                </Link>
              </Button>
            ) : (
              <Button size="sm" asChild>
                <Link href="?upload=1">
                  <Upload className="h-3.5 w-3.5 mr-1.5" />
                  Upload
                </Link>
              </Button>
            )}
          </div>
        </div>

        {/* Active filter chips — only render the row when filters are active */}
        {hasActiveFilters && (
          <div className="px-5 py-2 border-b bg-background shrink-0">
            <Suspense>
              <ActiveFilters tags={tags} products={products} />
            </Suspense>
          </div>
        )}

        {/* Scrollable content area */}
        <div className="flex-1 overflow-y-auto">

          {/* Upload panel */}
          {showUpload && (
            <div className="mx-5 mt-5 rounded-xl border-2 border-dashed bg-muted/30 hover:bg-muted/50 transition-colors">
              <div className="p-6">
                <p className="text-sm font-semibold mb-1">Upload Assets</p>
                <p className="text-xs text-muted-foreground mb-4">
                  Drag and drop files here, or click to browse. Supported: images, video, PDF.
                </p>
                <UploadZone />
              </div>
            </div>
          )}

          {/* Asset grid */}
          <div className="p-5">
            <AssetGrid assets={assets} />
          </div>

          {/* Pagination */}
          {(assets.length === PAGE_SIZE || page > 1) && (
            <div className="flex items-center justify-center gap-2 pb-8">
              {page > 1 && (
                <Button variant="outline" size="sm" asChild>
                  <Link href={`?${new URLSearchParams(prevParams)}`}>
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Previous
                  </Link>
                </Button>
              )}
              <span className="text-xs text-muted-foreground px-2">Page {page}</span>
              {assets.length === PAGE_SIZE && (
                <Button variant="outline" size="sm" asChild>
                  <Link href={`?${new URLSearchParams(nextParams)}`}>
                    Next
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Link>
                </Button>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  )
}

