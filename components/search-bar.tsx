'use client'

import { Search, X } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useTransition } from 'react'
import { useDebouncedCallback } from 'use-debounce'
import { cn } from '@/lib/utils'

interface SearchBarProps {
  className?: string
}

export function SearchBar({ className }: SearchBarProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const handleSearch = useDebouncedCallback((term: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', '1')
    if (term) params.set('q', term)
    else params.delete('q')
    startTransition(() => router.push(`${pathname}?${params.toString()}`))
  }, 300)

  const clear = () => {
    const params = new URLSearchParams(searchParams.toString())
    params.delete('q')
    params.set('page', '1')
    startTransition(() => router.push(`${pathname}?${params.toString()}`))
  }

  const current = searchParams.get('q') || ''

  return (
    <div className={cn('relative flex-1 max-w-lg', className)}>
      <Search className={cn(
        'absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none transition-colors',
        isPending ? 'text-primary animate-pulse' : 'text-muted-foreground'
      )} />
      <input
        key={current} /* re-mount when cleared externally */
        defaultValue={current}
        onChange={e => handleSearch(e.target.value)}
        placeholder="Search assets…"
        className={cn(
          'w-full h-9 rounded-lg border bg-background pl-9 pr-9 text-sm',
          'placeholder:text-muted-foreground/60',
          'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-0',
          'transition-shadow'
        )}
      />
      {current && (
        <button
          className="absolute right-2 top-1/2 -translate-y-1/2 h-5 w-5 flex items-center justify-center rounded-full hover:bg-accent transition-colors"
          onClick={clear}
          aria-label="Clear search"
        >
          <X className="h-3 w-3 text-muted-foreground" />
        </button>
      )}
    </div>
  )
}
