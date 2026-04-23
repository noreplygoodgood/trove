'use client'

import { useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, CheckCircle2, AlertCircle, Loader2, X, FileImage } from 'lucide-react'
import { cn, formatBytes } from '@/lib/utils'
import { useRouter } from 'next/navigation'

/* ── Types ───────────────────────────────────────────────────────────────── */

type UploadStatus = 'pending' | 'uploading' | 'done' | 'error'

interface UploadItem {
  id: string
  file: File
  status: UploadStatus
  error?: string
  preview?: string // object URL for images
}

/* ── Component ───────────────────────────────────────────────────────────── */

export function UploadZone() {
  const [items, setItems] = useState<UploadItem[]>([])
  const router = useRouter()

  // Update a single item by id
  const updateItem = (id: string, patch: Partial<UploadItem>) =>
    setItems(prev => prev.map(it => (it.id === id ? { ...it, ...patch } : it)))

  const uploadOne = async (item: UploadItem) => {
    updateItem(item.id, { status: 'uploading' })

    const formData = new FormData()
    formData.append('file', item.file)

    try {
      const res = await fetch('/api/upload', { method: 'POST', body: formData })
      const data = await res.json()

      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)

      updateItem(item.id, { status: 'done' })

      // Refresh the server component so the new asset appears in the grid
      router.refresh()
    } catch (err) {
      updateItem(item.id, { status: 'error', error: (err as Error).message })
    }
  }

  const onDrop = (acceptedFiles: File[]) => {
    const newItems: UploadItem[] = acceptedFiles.map((file, i) => ({
      id: `${Date.now()}-${i}-${file.name}`,
      file,
      status: 'pending' as UploadStatus,
      preview: file.type.startsWith('image/')
        ? URL.createObjectURL(file)
        : undefined,
    }))

    setItems(prev => [...prev, ...newItems])

    // Fire all uploads concurrently — each is an independent HTTP request
    newItems.forEach(item => uploadOne(item))
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.avif', '.svg', '.tiff'],
      'video/*': ['.mp4', '.mov', '.webm'],
      'application/pdf': ['.pdf'],
    },
    multiple: true,
  })

  const doneCount = items.filter(i => i.status === 'done').length
  const errorCount = items.filter(i => i.status === 'error').length
  const activeCount = items.filter(i => i.status === 'uploading' || i.status === 'pending').length
  const totalCount = items.length

  const clearCompleted = () => {
    setItems(prev => {
      // Revoke object URLs to free memory
      prev
        .filter(i => i.status === 'done' && i.preview)
        .forEach(i => URL.revokeObjectURL(i.preview!))
      return prev.filter(i => i.status !== 'done')
    })
  }

  const removeItem = (id: string) => {
    setItems(prev => {
      const item = prev.find(i => i.id === id)
      if (item?.preview) URL.revokeObjectURL(item.preview)
      return prev.filter(i => i.id !== id)
    })
  }

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      <div
        {...getRootProps()}
        className={cn(
          'relative border-2 border-dashed rounded-xl p-10 text-center cursor-pointer',
          'transition-all duration-150',
          isDragActive
            ? 'border-primary bg-primary/5 scale-[1.01]'
            : 'border-border hover:border-primary/40 hover:bg-accent/30'
        )}
      >
        <input {...getInputProps()} />

        <div className="flex flex-col items-center gap-3 select-none pointer-events-none">
          <div className={cn(
            'h-12 w-12 rounded-xl flex items-center justify-center transition-colors',
            isDragActive ? 'bg-primary/10' : 'bg-muted'
          )}>
            {isDragActive
              ? <FileImage className="h-6 w-6 text-primary" />
              : <Upload className="h-6 w-6 text-muted-foreground" />
            }
          </div>

          <div>
            <p className="text-sm font-semibold text-foreground">
              {isDragActive ? 'Release to upload' : 'Drag & drop files here'}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              or <span className="text-primary font-medium">click to browse</span>
              {' · '}Images, video, PDF
            </p>
          </div>
        </div>
      </div>

      {/* Upload list */}
      {items.length > 0 && (
        <div className="border rounded-xl overflow-hidden">
          {/* List header */}
          <div className="flex items-center justify-between px-4 py-2.5 bg-muted/40 border-b">
            <div className="flex items-center gap-2">
              {activeCount > 0 && (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
              )}
              <span className="text-xs font-medium text-foreground">
                {activeCount > 0
                  ? `Uploading… ${doneCount}/${totalCount}`
                  : errorCount > 0
                  ? `${doneCount} uploaded, ${errorCount} failed`
                  : `${doneCount} file${doneCount !== 1 ? 's' : ''} uploaded`
                }
              </span>
            </div>
            {doneCount > 0 && activeCount === 0 && (
              <button
                onClick={clearCompleted}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                Clear done
              </button>
            )}
          </div>

          {/* File rows */}
          <div className="divide-y max-h-72 overflow-y-auto">
            {items.map(item => (
              <FileRow
                key={item.id}
                item={item}
                onRemove={() => removeItem(item.id)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/* ── File row ─────────────────────────────────────────────────────────────── */

function FileRow({ item, onRemove }: { item: UploadItem; onRemove: () => void }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 group">
      {/* Thumbnail / icon */}
      <div className="h-9 w-9 rounded-md bg-muted shrink-0 overflow-hidden flex items-center justify-center">
        {item.preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.preview} alt="" className="h-full w-full object-cover" />
        ) : (
          <Upload className="h-4 w-4 text-muted-foreground" />
        )}
      </div>

      {/* Name + size */}
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-foreground truncate">{item.file.name}</p>
        <p className="text-[11px] text-muted-foreground tabular-nums">
          {formatBytes(item.file.size)}
        </p>
      </div>

      {/* Status icon / remove */}
      <div className="shrink-0 flex items-center gap-1.5">
        {item.status === 'pending' && (
          <span className="h-4 w-4 rounded-full border-2 border-muted-foreground/30" />
        )}
        {item.status === 'uploading' && (
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
        )}
        {item.status === 'done' && (
          <CheckCircle2 className="h-4 w-4 text-green-500" />
        )}
        {item.status === 'error' && (
          <div className="flex items-center gap-1.5 text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="text-[11px] max-w-[120px] truncate" title={item.error}>
              {item.error}
            </span>
          </div>
        )}
        {/* Remove button — only when not in flight */}
        {item.status !== 'uploading' && (
          <button
            onClick={onRemove}
            className="h-5 w-5 rounded-md flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-accent transition-all"
            aria-label="Remove"
          >
            <X className="h-3 w-3 text-muted-foreground" />
          </button>
        )}
      </div>
    </div>
  )
}
