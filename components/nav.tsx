'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { AUTH_BYPASS } from '@/lib/dev-auth'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Images, FolderOpen, Settings, LogOut, ChevronDown } from 'lucide-react'
import type { User as UserType } from '@/lib/types'

const navLinks = [
  { href: '/', label: 'Assets', icon: Images },
  { href: '/collections', label: 'Collections', icon: FolderOpen },
]

const adminLinks = [
  { href: '/admin/users', label: 'Users' },
  { href: '/admin/tags', label: 'Tags' },
  { href: '/admin/products', label: 'Products' },
]

export function Nav({ user }: { user: UserType }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  const handleSignOut = async () => {
    // TODO: remove AUTH_BYPASS check when re-enabling auth
    if (AUTH_BYPASS) return
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 sticky top-0 z-50">
      <div className="flex h-14 items-center px-5 gap-5">

        {/* Brand */}
        <Link
          href="/"
          className="font-bold text-sm tracking-tight text-foreground shrink-0 mr-1"
        >
          GOOD GOOD
        </Link>

        {/* Divider */}
        <div className="h-5 w-px bg-border shrink-0" />

        {/* Primary nav links */}
        <div className="flex items-center gap-0.5">
          {navLinks.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
                pathname === href
                  ? 'bg-secondary text-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}

          {user.role === 'admin' && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn(
                    'flex items-center gap-1.5 text-sm font-medium h-8 px-3',
                    pathname.startsWith('/admin')
                      ? 'bg-secondary text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <Settings className="h-4 w-4" />
                  Admin
                  <ChevronDown className="h-3 w-3 opacity-50" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-36">
                {adminLinks.map(({ href, label }) => (
                  <DropdownMenuItem key={href} asChild>
                    <Link href={href}>{label}</Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {/* Right side — user menu */}
        <div className="ml-auto flex items-center">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="flex items-center gap-2 h-8 px-2.5">
                {/* Avatar circle */}
                <span className="h-6 w-6 rounded-full bg-primary/10 text-primary text-[11px] font-semibold flex items-center justify-center uppercase shrink-0">
                  {(user.full_name || user.email || '?').charAt(0)}
                </span>
                <span className="text-sm hidden sm:block max-w-[140px] truncate">
                  {user.full_name || user.email}
                </span>
                <ChevronDown className="h-3 w-3 opacity-50 shrink-0" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <div className="px-2 py-2">
                <p className="text-xs font-medium text-foreground truncate">{user.full_name || 'User'}</p>
                <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground/70">
                  {user.role}
                </span>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={handleSignOut}
                className="text-destructive focus:text-destructive cursor-pointer"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

      </div>
    </nav>
  )
}
