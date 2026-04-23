'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useTransition } from 'react'
import { X } from 'lucide-react'
import type { Tag, Product } from '@/lib/types'

interface ActiveFiltersProps {
  tags: Tag[]
  products: Product[]
}

interface Chip {
  key: string
  label: string
  param: string
  value?: string
}

export function ActiveFilters({ tags, products }: ActiveFiltersProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [, startTransition] = useTransition()

  const chips: Chip[] = []

  const q = searchParams.get('q')
  const fileType = searchParams.get('file_type')
  const orientation = searchParams.get('orientation')
  const region = searchParams.get('region')
  const contentType = searchParams.get('content_type')
  const licensed = searchParams.get('licensed')
  const archived = searchParams.get('archived')
  const tagIds = searchParams.getAll('tag_ids')
  const productIds = searchParams.getAll('product_ids')
  const captureFrom = searchParams.get('capture_date_from')
  const captureTo = searchParams.get('capture_date_to')
  const addedFrom = searchParams.get('added_date_from')
  const addedTo = searchParams.get('added_date_to')

  if (fileType) chips.push({ key: 'file_type', label: fileType.toUpperCase(), param: 'file_type' })
  if (orientation) chips.push({ key: 'orientation', label: orientation.charAt(0).toUpperCase() + orientation.slice(1), param: 'orientation' })
  if (region) chips.push({ key: 'region', label: region, param: 'region' })
  if (contentType) chips.push({ key: 'content_type', label: contentType, param: 'content_type' })
  if (licensed === 'true') chips.push({ key: 'licensed', label: 'Licensed', param: 'licensed' })
  if (archived === 'true') chips.push({ key: 'archived', label: 'Archived', param: 'archived' })
  if (captureFrom) chips.push({ key: 'capture_date_from', label: `Captured from ${captureFrom}`, param: 'capture_date_from' })
  if (captureTo) chips.push({ key: 'capture_date_to', label: `Captured to ${captureTo}`, param: 'capture_date_to' })
  if (addedFrom) chips.push({ key: 'added_date_from', label: `Added from ${addedFrom}`, param: 'added_date_from' })
  if (addedTo) chips.push({ key: 'added_date_to', label: `Added to ${addedTo}`, param: 'added_date_to' })

  tagIds.forEach(id => {
    const tag = tags.find(t => t.id === id)
    if (tag) chips.push({ key: `tag_${id}`, label: `#${tag.name}`, param: 'tag_ids', value: id })
  })
  productIds.forEach(id => {
    const product = products.find(p => p.id === id)
    if (product) chips.push({ key: `product_${id}`, label: product.name, param: 'product_ids', value: id })
  })

  if (chips.length === 0) return null

  const removeChip = (param: string, value?: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value) {
      const existing = params.getAll(param)
      params.delete(param)
      existing.filter(v => v !== value).forEach(v => params.append(param, v))
    } else {
      params.delete(param)
    }
    params.set('page', '1')
    startTransition(() => router.push(`${pathname}?${params.toString()}`))
  }

  const clearAll = () => {
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    startTransition(() => router.push(`${pathname}?${params.toString()}`))
  }

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {chips.map(chip => (
        <span
          key={chip.key}
          className="inline-flex items-center gap-1 text-[11px] font-medium bg-primary/10 text-primary border border-primary/20 rounded-full px-2.5 py-1 leading-none"
        >
          {chip.label}
          <button
            onClick={() => removeChip(chip.param, chip.value)}
            className="ml-0.5 rounded-full p-0.5 hover:bg-primary/20 transition-colors"
            aria-label={`Remove ${chip.label} filter`}
          >
            <X className="h-2.5 w-2.5" />
          </button>
        </span>
      ))}
      {chips.length > 1 && (
        <button
          onClick={clearAll}
          className="text-[11px] text-muted-foreground hover:text-foreground underline-offset-2 hover:underline transition-colors"
        >
          Clear all
        </button>
      )}
    </div>
  )
}
