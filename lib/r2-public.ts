/**
 * Generate a public URL for an asset stored in Supabase Storage.
 *
 * storageKey is the path within the 'assets' bucket: "{sha256}/{filename}"
 * NEXT_PUBLIC_SUPABASE_URL is already in .env.local so this works in any
 * client or server component without importing any heavy SDK.
 */
export function getPublicUrl(storageKey: string): string {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!supabaseUrl || !storageKey) return ''
  return `${supabaseUrl}/storage/v1/object/public/assets/${storageKey}`
}
