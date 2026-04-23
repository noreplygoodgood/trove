'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useTransition, useState } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { ChevronDown, ChevronRight, SlidersHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Tag, Product } from '@/lib/types'

interface SidebarFiltersProps {
  tags: Tag[]
  products: Product[]
  regions: string[]
  contentTypes: string[]
}

const FILE_TYPES = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'pdf', 'mp4', 'mov']
const ORIENTATIONS = ['landscape', 'portrait', 'square']

export function SidebarFilters({ tags, products, regions, contentTypes }: SidebarFiltersProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [, startTransition] = useTransition()

  const updateParam = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', '1')
    if (value) params.set(key, value)
    else params.delete(key)
    startTransition(() => router.push(`${pathname}?${params.toString()}`))
  }

  const toggleArrayParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    const existing = params.getAll(key)
    params.delete(key)
    if (existing.includes(value)) {
      existing.filter(v => v !== value).forEach(v => params.append(key, v))
    } else {
      [...existing, value].forEach(v => params.append(key, v))
    }
    params.set('page', '1')
    startTransition(() => router.push(`${pathname}?${params.toString()}`))
  }

  const clearAll = () => {
    const params = new URLSearchParams()
    const q = searchParams.get('q')
    if (q) params.set('q', q)
    startTransition(() => router.push(`${pathname}?${params.toString()}`))
  }

  const activeFileType = searchParams.get('file_type')
  const activeOrientation = searchParams.get('orientation')
  const activeRegion = searchParams.get('region')
  const activeContentType = searchParams.get('content_type')
  const activeLicensed = searchParams.get('licensed')
  const activeArchived = searchParams.get('archived')
  const activeTagIds = searchParams.getAll('tag_ids')
  const activeProductIds = searchParams.getAll('product_ids')
  const captureFrom = searchParams.get('capture_date_from') || ''
  const captureTo = searchParams.get('capture_date_to') || ''
  const addedFrom = searchParams.get('added_date_from') || ''
  const addedTo = searchParams.get('added_date_to') || ''

  const filterParamKeys = [
    'file_type', 'orientation', 'region', 'content_type',
    'licensed', 'archived', 'tag_ids', 'product_ids',
    'capture_date_from', 'capture_date_to', 'added_date_from', 'added_date_to',
  ]
  const totalActive =
    filterParamKeys.filter(k => !['tag_ids', 'product_ids'].includes(k) && searchParams.has(k)).length +
    activeTagIds.length +
    activeProductIds.length

  return (
    <aside className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="flex items-center justify-between px-4 h-12 border-b shrink-0">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-xs font-semibold tracking-wide uppercase text-muted-foreground">Filters</span>
          {totalActive > 0 && (
            <span className="inline-flex items-center justify-center h-4 min-w-[1rem] px-1 text-[10px] font-bold bg-primary text-primary-foreground rounded-full">
              {totalActive}
            </span>
          )}
        </div>
        {totalActive > 0 && (
          <button
            onClick={clearAll}
            className="text-[11px] text-muted-foreground hover:text-foreground transition-colors"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Filter sections */}
      <div className="flex-1 overflow-y-auto">

        <CollapsibleSection title="File Type" activeCount={activeFileType ? 1 : 0} defaultOpen>
          {FILE_TYPES.map(ft => (
            <FilterItem
              key={ft}
              label={ft.toUpperCase()}
              checked={activeFileType === ft}
              onChange={() => updateParam('file_type', activeFileType === ft ? null : ft)}
            />
          ))}
        </CollapsibleSection>

        <CollapsibleSection title="Orientation" activeCount={activeOrientation ? 1 : 0} defaultOpen>
          {ORIENTATIONS.map(o => (
            <FilterItem
              key={o}
              label={o.charAt(0).toUpperCase() + o.slice(1)}
              checked={activeOrientation === o}
              onChange={() => updateParam('orientation', activeOrientation === o ? null : o)}
            />
          ))}
        </CollapsibleSection>

        {regions.length > 0 && (
          <CollapsibleSection title="Region" activeCount={activeRegion ? 1 : 0}>
            {regions.map(r => (
              <FilterItem
                key={r}
                label={r}
                checked={activeRegion === r}
                onChange={() => updateParam('region', activeRegion === r ? null : r)}
              />
            ))}
          </CollapsibleSection>
        )}

        {contentTypes.length > 0 && (
          <CollapsibleSection title="Content Type" activeCount={activeContentType ? 1 : 0}>
            {contentTypes.map(ct => (
              <FilterItem
                key={ct}
                label={ct}
                checked={activeContentType === ct}
                onChange={() => updateParam('content_type', activeContentType === ct ? null : ct)}
              />
            ))}
          </CollapsibleSection>
        )}

        {products.length > 0 && (
          <CollapsibleSection title="Product" activeCount={activeProductIds.length}>
            {products.map(p => (
              <FilterItem
                key={p.id}
                label={p.name}
                checked={activeProductIds.includes(p.id)}
                onChange={() => toggleArrayParam('product_ids', p.id)}
              />
            ))}
          </CollapsibleSection>
        )}

        {tags.length > 0 && (
          <CollapsibleSection title="Tags" activeCount={activeTagIds.length}>
            {tags.map(t => (
              <FilterItem
                key={t.id}
                label={t.name}
                checked={activeTagIds.includes(t.id)}
                onChange={() => toggleArrayParam('tag_ids', t.id)}
              />
            ))}
          </CollapsibleSection>
        )}

        <CollapsibleSection title="Capture Date" activeCount={(captureFrom || captureTo) ? 1 : 0}>
          <DateRangeInputs
            fromValue={captureFrom}
            toValue={captureTo}
            onFromChange={v => updateParam('capture_date_from', v || null)}
            onToChange={v => updateParam('capture_date_to', v || null)}
          />
        </CollapsibleSection>

        <CollapsibleSection title="Date Added" activeCount={(addedFrom || addedTo) ? 1 : 0}>
          <DateRangeInputs
            fromValue={addedFrom}
            toValue={addedTo}
            onFromChange={v => updateParam('added_date_from', v || null)}
            onToChange={v => updateParam('added_date_to', v || null)}
          />
        </CollapsibleSection>

        <CollapsibleSection
          title="Status"
          activeCount={(activeLicensed === 'true' ? 1 : 0) + (activeArchived === 'true' ? 1 : 0)}
          defaultOpen
        >
          <FilterItem
            label="Licensed for use"
            checked={activeLicensed === 'true'}
            onChange={() => updateParam('licensed', activeLicensed === 'true' ? null : 'true')}
          />
          <FilterItem
            label="Show archived"
            checked={activeArchived === 'true'}
            onChange={() => updateParam('archived', activeArchived === 'true' ? null : 'true')}
          />
        </CollapsibleSection>

      </div>
    </aside>
  )
}

/* ── Collapsible section ─────────────────────────────────────── */

function CollapsibleSection({
  title,
  children,
  activeCount = 0,
  defaultOpen = false,
}: {
  title: string
  children: React.ReactNode
  activeCount?: number
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen || activeCount > 0)

  return (
    <div className="border-b last:border-0">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-4 py-2.5 text-left hover:bg-accent/40 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-foreground">{title}</span>
          {activeCount > 0 && (
            <span className="inline-flex items-center justify-center h-4 min-w-[1rem] px-1 text-[10px] font-bold bg-primary/15 text-primary rounded-full">
              {activeCount}
            </span>
          )}
        </div>
        {open
          ? <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          : <ChevronRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        }
      </button>
      {open && (
        <div className="px-4 pb-3 pt-0.5 space-y-2.5">
          {children}
        </div>
      )}
    </div>
  )
}

/* ── Filter item ─────────────────────────────────────────────── */

function FilterItem({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <div className="flex items-center gap-2.5">
      <Checkbox
        id={`filter-${label}`}
        checked={checked}
        onCheckedChange={onChange}
        className="h-3.5 w-3.5"
      />
      <Label
        htmlFor={`filter-${label}`}
        className={cn(
          'text-xs cursor-pointer select-none leading-none',
          checked ? 'text-foreground font-medium' : 'text-muted-foreground font-normal'
        )}
      >
        {label}
      </Label>
    </div>
  )
}

/* ── Date range inputs ───────────────────────────────────────── */

function DateRangeInputs({
  fromValue,
  toValue,
  onFromChange,
  onToChange,
}: {
  fromValue: string
  toValue: string
  onFromChange: (v: string) => void
  onToChange: (v: string) => void
}) {
  return (
    <div className="space-y-2">
      <div>
        <label className="text-[11px] text-muted-foreground block mb-1">From</label>
        <input
          type="date"
          value={fromValue}
          onChange={e => onFromChange(e.target.value)}
          className="w-full text-xs border rounded-md px-2 py-1.5 bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
        />
      </div>
      <div>
        <label className="text-[11px] text-muted-foreground block mb-1">To</label>
        <input
          type="date"
          value={toValue}
          onChange={e => onToChange(e.target.value)}
          className="w-full text-xs border rounded-md px-2 py-1.5 bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
        />
      </div>
    </div>
  )
}
