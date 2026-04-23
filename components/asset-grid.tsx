'use client'

import { AssetCard } from '@/components/asset-card'
import type { Asset } from '@/lib/types'
import { getPublicUrl } from '@/lib/r2-public'
import { Images } from 'lucide-react'

interface AssetGridProps {
  assets: Asset[]
  selectable?: boolean
  selectedIds?: Set<string>
  onSelectChange?: (ids: Set<string>) => void
}

export function AssetGrid({ assets, selectable, selectedIds, onSelectChange }: AssetGridProps) {
  const handleSelect = (id: string) => {
    if (!onSelectChange || !selectedIds) return
    const next = new Set(selectedIds)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    onSelectChange(next)
  }

  if (assets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-28 text-center select-none">
        <div className="h-16 w-16 rounded-2xl bg-muted flex items-center justify-center mb-5 shadow-inner">
          <Images className="h-7 w-7 text-muted-foreground/60" />
        </div>
        <p className="text-sm font-semibold text-foreground">No assets found</p>
        <p className="text-sm text-muted-foreground mt-1.5 max-w-[260px] leading-relaxed">
          Try adjusting your search or filters, or upload new files to get started.
        </p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
      {assets.map(asset => {
        let publicUrl = ''
        try {
          publicUrl = getPublicUrl(asset.storage_key)
        } catch { /* noop */ }

        return (
          <AssetCard
            key={asset.id}
            asset={asset}
            publicUrl={publicUrl}
            selected={selectedIds?.has(asset.id)}
            onSelect={handleSelect}
            selectable={selectable}
          />
        )
      })}
    </div>
  )
}
