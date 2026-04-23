'use client'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AssetCard } from '@/components/asset-card'
import { useToast } from '@/components/ui/use-toast'
import { getPublicUrl } from '@/lib/r2-public'
import type { Asset } from '@/lib/types'

interface AddAssetsToCollectionProps {
  collectionId: string
  children: React.ReactNode
}

export function AddAssetsToCollection({ collectionId, children }: AddAssetsToCollectionProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [assets, setAssets] = useState<Asset[]>([])
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const search = useCallback(async (q: string) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/assets?q=${encodeURIComponent(q)}&limit=40`)
      const data = await res.json()
      setAssets(data.assets || [])
    } finally {
      setLoading(false)
    }
  }, [])

  const handleOpen = () => {
    setOpen(true)
    search('')
  }

  const save = async () => {
    setSaving(true)
    try {
      const res = await fetch(`/api/collections/${collectionId}/assets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ asset_ids: Array.from(selectedIds) }),
      })
      if (!res.ok) throw new Error()
      toast({ title: `${selectedIds.size} asset(s) added` })
      setOpen(false)
      setSelectedIds(new Set())
      router.refresh()
    } catch {
      toast({ title: 'Error', description: 'Failed to add assets.', variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div onClick={handleOpen}>{children}</div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Add Assets to Collection</DialogTitle>
          </DialogHeader>
          <Input
            placeholder="Search assets…"
            value={query}
            onChange={e => { setQuery(e.target.value); search(e.target.value) }}
          />
          <div className="grid grid-cols-4 gap-2 max-h-96 overflow-y-auto mt-2">
            {loading && <p className="col-span-4 text-sm text-muted-foreground text-center py-8">Loading…</p>}
            {!loading && assets.map(asset => {
              let url = ''
              try { url = getPublicUrl(asset.storage_key) } catch {}
              return (
                <AssetCard
                  key={asset.id}
                  asset={asset}
                  publicUrl={url}
                  selectable
                  selected={selectedIds.has(asset.id)}
                  onSelect={id => {
                    setSelectedIds(prev => {
                      const next = new Set(prev)
                      if (next.has(id)) next.delete(id)
                      else next.add(id)
                      return next
                    })
                  }}
                />
              )
            })}
          </div>
          <DialogFooter>
            <span className="text-sm text-muted-foreground mr-auto">
              {selectedIds.size} selected
            </span>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving || selectedIds.size === 0}>
              Add {selectedIds.size > 0 ? `${selectedIds.size} ` : ''}Asset{selectedIds.size !== 1 ? 's' : ''}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
