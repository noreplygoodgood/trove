'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/components/ui/use-toast'
import { Plus, Trash2, Upload } from 'lucide-react'
import type { Product } from '@/lib/types'

export function AdminProductsClient({ products }: { products: Product[] }) {
  const router = useRouter()
  const { toast } = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const [form, setForm] = useState({ name: '', sku: '', category: '' })
  const [loading, setLoading] = useState(false)

  const create = async () => {
    if (!form.name.trim()) return
    setLoading(true)
    try {
      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) throw new Error()
      setForm({ name: '', sku: '', category: '' })
      toast({ title: 'Product created' })
      router.refresh()
    } catch {
      toast({ title: 'Error', description: 'Failed to create product.', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  const remove = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      toast({ title: 'Product deleted' })
      router.refresh()
    } catch {
      toast({ title: 'Error', description: 'Failed to delete product.', variant: 'destructive' })
    }
  }

  const importCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const formData = new FormData()
    formData.append('file', file)
    try {
      const res = await fetch('/api/admin/products/import', { method: 'POST', body: formData })
      if (!res.ok) throw new Error()
      const { count } = await res.json()
      toast({ title: `Imported ${count} products` })
      router.refresh()
    } catch {
      toast({ title: 'Error', description: 'Failed to import CSV.', variant: 'destructive' })
    } finally {
      e.target.value = ''
    }
  }

  return (
    <div className="space-y-6">
      <div className="border rounded-lg p-4 space-y-3">
        <h2 className="text-sm font-semibold">Add Product</h2>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <Label>Name *</Label>
            <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} className="mt-1" />
          </div>
          <div>
            <Label>SKU</Label>
            <Input value={form.sku} onChange={e => setForm(p => ({ ...p, sku: e.target.value }))} className="mt-1" />
          </div>
          <div>
            <Label>Category</Label>
            <Input value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))} className="mt-1" />
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={create} disabled={loading || !form.name.trim()} size="sm">
            <Plus className="h-4 w-4 mr-1" />
            Add Product
          </Button>
          <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4 mr-1.5" />
            Import CSV
          </Button>
          <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={importCsv} />
        </div>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-secondary">
            <tr>
              <th className="text-left px-4 py-2.5 font-medium">Name</th>
              <th className="text-left px-4 py-2.5 font-medium">SKU</th>
              <th className="text-left px-4 py-2.5 font-medium">Category</th>
              <th className="text-right px-4 py-2.5 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {products.map(p => (
              <tr key={p.id} className="hover:bg-secondary/30">
                <td className="px-4 py-3">{p.name}</td>
                <td className="px-4 py-3 text-muted-foreground font-mono">{p.sku || '—'}</td>
                <td className="px-4 py-3 text-muted-foreground">{p.category || '—'}</td>
                <td className="px-4 py-3 text-right">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-destructive hover:text-destructive"
                    onClick={() => remove(p.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                  No products yet
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
