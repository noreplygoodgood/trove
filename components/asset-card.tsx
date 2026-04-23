'use client'

import Link from 'next/link'
import Image from 'next/image'
import { cn, formatBytes, isImageType, isVideoType } from '@/lib/utils'
import { FileVideo, FileText, File, Archive } from 'lucide-react'
import type { Asset } from '@/lib/types'

interface AssetCardProps {
  asset: Asset
  publicUrl: string
  selected?: boolean
  onSelect?: (id: string) => void
  selectable?: boolean
}

export function AssetCard({ asset, publicUrl, selected, onSelect, selectable }: AssetCardProps) {
  const isImage = isImageType(asset.file_type)
  const isVideo = isVideoType(asset.file_type)

  return (
    <div
      className={cn(
        'group relative rounded-xl border bg-card overflow-hidden',
        'transition-all duration-200 ease-out',
        'hover:shadow-[0_4px_20px_rgba(0,0,0,0.10)] hover:-translate-y-0.5',
        selected && 'ring-2 ring-primary ring-offset-1 shadow-md'
      )}
    >
      {/* Selection checkbox */}
      {(selectable || selected) && (
        <button
          onClick={e => { e.preventDefault(); e.stopPropagation(); onSelect?.(asset.id) }}
          className={cn(
            'absolute top-2.5 left-2.5 z-20 h-5 w-5 rounded-md border-2 flex items-center justify-center',
            'transition-all duration-150',
            selected
              ? 'border-primary bg-primary opacity-100 shadow-sm'
              : 'border-white/80 bg-white/70 backdrop-blur-sm opacity-0 group-hover:opacity-100'
          )}
          aria-label="Select asset"
        >
          {selected && (
            <svg className="h-3 w-3 text-white" fill="none" viewBox="0 0 12 12">
              <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>
      )}

      <Link href={`/assets/${asset.id}`} className="block">
        {/* Thumbnail */}
        <div className="aspect-[4/3] relative overflow-hidden bg-zinc-100 dark:bg-zinc-900">
          {isImage && publicUrl ? (
            <Image
              src={publicUrl}
              alt={asset.description || asset.filename}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            />
          ) : isVideo ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-zinc-900/5">
              <FileVideo className="h-9 w-9 text-zinc-400" />
            </div>
          ) : asset.file_type === 'pdf' ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-red-50 dark:bg-red-950/20">
              <FileText className="h-9 w-9 text-red-400" />
            </div>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-zinc-50 dark:bg-zinc-900/50">
              <File className="h-9 w-9 text-zinc-400" />
            </div>
          )}

          {/* Subtle gradient overlay for footer readability */}
          <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/30 to-transparent pointer-events-none" />

          {/* File type badge */}
          <div className="absolute bottom-2 left-2 pointer-events-none">
            <span className="text-[10px] font-semibold uppercase tracking-wide bg-black/50 text-white/90 px-1.5 py-0.5 rounded-md backdrop-blur-[2px]">
              {asset.file_type}
            </span>
          </div>

          {/* Archived overlay */}
          {asset.archived && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <div className="flex items-center gap-1.5 bg-black/60 text-white text-xs font-medium px-3 py-1.5 rounded-full backdrop-blur-sm">
                <Archive className="h-3.5 w-3.5" />
                Archived
              </div>
            </div>
          )}
        </div>

        {/* Card footer */}
        <div className="px-3 py-2.5">
          <p
            className="text-[12px] font-medium text-foreground truncate leading-tight"
            title={asset.filename}
          >
            {asset.filename}
          </p>
          <div className="flex items-center gap-1.5 mt-1">
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {formatBytes(asset.file_size)}
            </span>
            {asset.width && asset.height && (
              <>
                <span className="text-[11px] text-muted-foreground/40">·</span>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {asset.width}×{asset.height}
                </span>
              </>
            )}
          </div>
        </div>
      </Link>
    </div>
  )
}
