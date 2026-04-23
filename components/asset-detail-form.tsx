'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { useToast } from '@/components/ui/use-toast'
import { X, Plus } from 'lucide-react'
import type { Asset, Tag, Product } from '@/lib/types'

interface AssetDetailFormProps {
  asset: Asset
  allTags: Tag[]
  allProducts: Product[]
}

export function AssetDetailForm({ asset, allTags, allProducts }: AssetDetailFormProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    description: asset.description || '',
    capture_date: asset.capture_date || '',
    license_type: asset.license_type || '',
    license_expiry: asset.license_expiry || '',
    licensed_for_use: asset.licensed_for_use,
    region: asset.region || '',
    content_type: asset.content_type || '',
    archived: asset.archived,
  })
  const [selectedTagIds, setSelectedTagIds] = useState<Set<string>>(
    new Set(asset.tags?.map(t => t.id) || [])
  )
  const [selectedProductIds, setSelectedProductIds] = useState<Set<string>>(
    new Set(asset.products?.map(p => p.id) || [])
  )
  const [tagSearch, setTagSearch] = useState('')
  const [productSearch, setProductSearch] = useState('')

  const save = async () => {
    setSaving(true)
    try {
      const res = await fetch(`/api/assets/${asset.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          tag_ids: Array.from(selectedTagIds),
          product_ids: Array.from(selectedProductIds),
        }),
      })
      if (!res.ok) throw new Error('Save failed')
      toast({ title: 'Saved', description: 'Asset updated successfully.' })
      router.refresh()
    } catch {
      toast({ title: 'Error', description: 'Failed to save changes.', variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const toggleTag = (id: string) => {
    setSelectedTagIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleProduct = (id: string) => {
    setSelectedProductIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const filteredTags = allTags.filter(t =>
    t.name.toLowerCase().includes(tagSearch.toLowerCase()) && !selectedTagIds.has(t.id)
  )
  const filteredProducts = allProducts.filter(p =>
    p.name.toLowerCase().includes(productSearch.toLowerCase()) && !selectedProductIds.has(p.id)
  )

  return (
    <div className="space-y-6">
      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={form.description}
          onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
          className="mt-1"
          rows={3}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="capture_date">Capture Date</Label>
          <Input
            id="capture_date"
            type="date"
            value={form.capture_date}
            onChange={e => setForm(p => ({ ...p, capture_date: e.target.value }))}
            className="mt-1"
          />
        </div>
        <div>
          <Label htmlFor="region">Region</Label>
          <Input
            id="region"
            value={form.region}
            onChange={e => setForm(p => ({ ...p, region: e.target.value }))}
            className="mt-1"
            placeholder="e.g. APAC, US"
          />
        </div>
        <div>
          <Label htmlFor="content_type">Content Type</Label>
          <Input
            id="content_type"
            value={form.content_type}
            onChange={e => setForm(p => ({ ...p, content_type: e.target.value }))}
            className="mt-1"
            placeholder="e.g. Photography, Illustration"
          />
        </div>
        <div>
          <Label htmlFor="license_type">License Type</Label>
          <Input
            id="license_type"
            value={form.license_type}
            onChange={e => setForm(p => ({ ...p, license_type: e.target.value }))}
            className="mt-1"
            placeholder="e.g. RF, RM, CC0"
          />
        </div>
        <div>
          <Label htmlFor="license_expiry">License Expiry</Label>
          <Input
            id="license_expiry"
            type="date"
            value={form.license_expiry}
            onChange={e => setForm(p => ({ ...p, license_expiry: e.target.value }))}
            className="mt-1"
          />
        </div>
      </div>

      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2">
          <Checkbox
            id="licensed"
            checked={form.licensed_for_use}
            onCheckedChange={v => setForm(p => ({ ...p, licensed_for_use: !!v }))}
          />
          <Label htmlFor="licensed" className="cursor-pointer">Licensed for use</Label>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox
            id="archived"
            checked={form.archived}
            onCheckedChange={v => setForm(p => ({ ...p, archived: !!v }))}
          />
          <Label htmlFor="archived" className="cursor-pointer">Archived</Label>
        </div>
      </div>

      {/* Tags */}
      <div>
        <Label>Tags</Label>
        <div className="mt-1.5 flex flex-wrap gap-1.5 min-h-[32px] p-2 border rounded-md">
          {Array.from(selectedTagIds).map(id => {
            const tag = allTags.find(t => t.id === id)
            if (!tag) return null
            return (
              <Badge key={id} variant="secondary" className="gap-1 cursor-pointer" onClick={() => toggleTag(id)}>
                {tag.name}
                <X className="h-3 w-3" />
              </Badge>
            )
          })}
        </div>
        <Input
          className="mt-1.5"
          placeholder="Search tags to add…"
          value={tagSearch}
          onChange={e => setTagSearch(e.target.value)}
        />
        {tagSearch && filteredTags.length > 0 && (
          <div className="border rounded-md mt-1 max-h-32 overflow-y-auto divide-y">
            {filteredTags.slice(0, 8).map(t => (
              <button
                key={t.id}
                className="w-full text-left px-3 py-1.5 text-sm hover:bg-secondary flex items-center gap-2"
                onClick={() => { toggleTag(t.id); setTagSearch('') }}
              >
                <Plus className="h-3 w-3" /> {t.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Products */}
      <div>
        <Label>Products</Label>
        <div className="mt-1.5 flex flex-wrap gap-1.5 min-h-[32px] p-2 border rounded-md">
          {Array.from(selectedProductIds).map(id => {
            const product = allProducts.find(p => p.id === id)
            if (!product) return null
            return (
              <Badge key={id} variant="outline" className="gap-1 cursor-pointer" onClick={() => toggleProduct(id)}>
                {product.name}
                <X className="h-3 w-3" />
              </Badge>
            )
          })}
        </div>
        <Input
          className="mt-1.5"
          placeholder="Search products to add…"
          value={productSearch}
          onChange={e => setProductSearch(e.target.value)}
        />
        {productSearch && filteredProducts.length > 0 && (
          <div className="border rounded-md mt-1 max-h-32 overflow-y-auto divide-y">
            {filteredProducts.slice(0, 8).map(p => (
              <button
                key={p.id}
                className="w-full text-left px-3 py-1.5 text-sm hover:bg-secondary flex items-center gap-2"
                onClick={() => { toggleProduct(p.id); setProductSearch('') }}
              >
                <Plus className="h-3 w-3" /> {p.name} {p.sku && <span className="text-muted-foreground text-xs">({p.sku})</span>}
              </button>
            ))}
          </div>
        )}
      </div>

      <Button onClick={save} disabled={saving}>
        {saving ? 'Saving…' : 'Save changes'}
      </Button>
    </div>
  )
}
