'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/use-toast'
import { formatDate } from '@/lib/utils'
import type { User, UserRole } from '@/lib/types'

export function AdminUsersClient({ users }: { users: User[] }) {
  const router = useRouter()
  const { toast } = useToast()
  const [updating, setUpdating] = useState<string | null>(null)

  const updateRole = async (userId: string, role: UserRole) => {
    setUpdating(userId)
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      })
      if (!res.ok) throw new Error()
      toast({ title: 'Role updated' })
      router.refresh()
    } catch {
      toast({ title: 'Error', description: 'Failed to update role.', variant: 'destructive' })
    } finally {
      setUpdating(null)
    }
  }

  return (
    <div className="border rounded-lg overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-secondary">
          <tr>
            <th className="text-left px-4 py-2.5 font-medium">Email</th>
            <th className="text-left px-4 py-2.5 font-medium">Name</th>
            <th className="text-left px-4 py-2.5 font-medium">Role</th>
            <th className="text-left px-4 py-2.5 font-medium">Joined</th>
            <th className="text-right px-4 py-2.5 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {users.map(u => (
            <tr key={u.id} className="hover:bg-secondary/30">
              <td className="px-4 py-3">{u.email}</td>
              <td className="px-4 py-3 text-muted-foreground">{u.full_name || '—'}</td>
              <td className="px-4 py-3">
                <Badge variant={u.role === 'admin' ? 'default' : 'secondary'} className="capitalize">
                  {u.role}
                </Badge>
              </td>
              <td className="px-4 py-3 text-muted-foreground">{formatDate(u.created_at)}</td>
              <td className="px-4 py-3 text-right">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={updating === u.id}
                  onClick={() => updateRole(u.id, u.role === 'admin' ? 'staff' : 'admin')}
                >
                  Make {u.role === 'admin' ? 'staff' : 'admin'}
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
