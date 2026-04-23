import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AUTH_BYPASS } from '@/lib/dev-auth'
import { AdminProductsClient } from '@/components/admin-products-client'
import type { Product } from '@/lib/types'

export default async function AdminProductsPage() {
  // TODO: remove AUTH_BYPASS branch when re-enabling auth
  if (!AUTH_BYPASS) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) redirect('/login')
    const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single()
    if (profile?.role !== 'admin') redirect('/')
  }

  const supabase = createClient()
  const { data: products } = await supabase.from('products').select('*').order('name')

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <h1 className="text-xl font-semibold">Manage Products</h1>
      <AdminProductsClient products={(products || []) as Product[]} />
    </div>
  )
}
