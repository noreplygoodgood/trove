'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/use-toast'
import { Plus, X } from 'lucide-react'
import type { Tag } from '@/lib/types'

export function AdminTagsClient({ tags }: { tags: Tag[] }) {
  const router = useRouter()
  const { toast } = useToast()
  const [newTag, setNewTag] = useState('')
  const [loading, setLoading] = useState(false)

  const create = async () => {
    if (!newTag.trim()) return
    setLoading(true)
    try {
      const res = await fetch('/api/admin/tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newTag.trim() }),
      })
      if (!res.ok) throw new Error()
      setNewTag('')
      toast({ title: 'Tag created' })
      router.refresh()
    } catch {
      toast({ title: 'Error', description: 'Failed to create tag.', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  const remove = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/tags/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      toast({ title: 'Tag deleted' })
      router.refresh()
    } catch {
      toast({ title: 'Error', description: 'Failed to delete tag.', variant: 'destructive' })
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Input
          value={newTag}
          onChange={e => setNewTag(e.target.value)}
          placeholder="New tag name…"
          onKeyDown={e => e.key === 'Enter' && create()}
        />
        <Button onClick={create} disabled={loading || !newTag.trim()}>
          <Plus className="h-4 w-4 mr-1" />
          Add
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {tags.map(tag => (
          <Badge key={tag.id} variant="secondary" className="gap-1.5 text-sm py-1 pl-3 pr-2">
            {tag.name}
            <button
              onClick={() => remove(tag.id)}
              className="hover:text-destructive transition-colors"
              aria-label={`Delete ${tag.name}`}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </Badge>
        ))}
        {tags.length === 0 && (
          <p className="text-sm text-muted-foreground">No tags yet. Create your first one above.</p>
        )}
      </div>
    </div>
  )
}
