'use client'

import { useState } from 'react'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/use-toast'
import { Copy, Share2, Check } from 'lucide-react'

interface ShareLinkDialogProps {
  collectionId: string
  collectionName: string
  children: React.ReactNode
}

export function ShareLinkDialog({ collectionId, collectionName, children }: ShareLinkDialogProps) {
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [shareUrl, setShareUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [form, setForm] = useState({
    access_type: 'view' as 'view' | 'download',
    expires_at: '',
    password: '',
  })

  const generate = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          collection_id: collectionId,
          access_type: form.access_type,
          expires_at: form.expires_at || null,
          password: form.password || null,
        }),
      })
      if (!res.ok) throw new Error()
      const data = await res.json()
      setShareUrl(`${window.location.origin}/share/${data.token}`)
    } catch {
      toast({ title: 'Error', description: 'Failed to generate share link.', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  const copy = () => {
    if (!shareUrl) return
    navigator.clipboard.writeText(shareUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <>
      <div onClick={() => setOpen(true)}>{children}</div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Share Collection</DialogTitle>
            <DialogDescription>
              Generate a link to share <strong>{collectionName}</strong> with external users.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label>Access Type</Label>
              <div className="flex gap-2 mt-1.5">
                {(['view', 'download'] as const).map(type => (
                  <button
                    key={type}
                    onClick={() => setForm(p => ({ ...p, access_type: type }))}
                    className="flex-1"
                  >
                    <Badge
                      variant={form.access_type === type ? 'default' : 'outline'}
                      className="w-full justify-center cursor-pointer capitalize py-1.5"
                    >
                      {type === 'view' ? 'View only' : 'Downloadable'}
                    </Badge>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label htmlFor="expires_at">Expiration Date (optional)</Label>
              <Input
                id="expires_at"
                type="datetime-local"
                value={form.expires_at}
                onChange={e => setForm(p => ({ ...p, expires_at: e.target.value }))}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="password">Password (optional)</Label>
              <Input
                id="password"
                type="password"
                value={form.password}
                onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                className="mt-1"
                placeholder="Leave blank for no password"
              />
            </div>
          </div>

          {shareUrl && (
            <div className="mt-2 p-3 bg-secondary rounded-md flex items-center gap-2">
              <span className="flex-1 text-sm font-mono truncate">{shareUrl}</span>
              <Button size="icon" variant="ghost" onClick={copy} className="shrink-0 h-8 w-8">
                {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          )}

          <DialogFooter>
            <Button onClick={generate} disabled={loading} className="gap-2">
              <Share2 className="h-4 w-4" />
              {shareUrl ? 'Regenerate' : 'Generate Link'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
