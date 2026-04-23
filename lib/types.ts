export type UserRole = 'admin' | 'staff'

export interface User {
  id: string
  email: string
  full_name: string | null
  role: UserRole
  created_at: string
  updated_at: string
}

export interface Tag {
  id: string
  name: string
  created_at: string
}

export interface Product {
  id: string
  name: string
  sku: string | null
  category: string | null
  created_at: string
  updated_at: string
}

export interface Asset {
  id: string
  filename: string
  storage_key: string
  file_type: string
  mime_type: string | null
  file_size: number
  width: number | null
  height: number | null
  orientation: 'landscape' | 'portrait' | 'square' | null
  sha256: string
  description: string | null
  capture_date: string | null
  license_type: string | null
  license_expiry: string | null
  licensed_for_use: boolean
  region: string | null
  content_type: string | null
  archived: boolean
  uploaded_by: string | null
  created_at: string
  updated_at: string
  tags?: Tag[]
  products?: Product[]
}

export interface Collection {
  id: string
  name: string
  description: string | null
  created_by: string | null
  created_at: string
  updated_at: string
  asset_count?: number
}

export interface CollectionWithAssets extends Collection {
  assets: Asset[]
}

export interface ShareLink {
  id: string
  token: string
  collection_id: string
  access_type: 'view' | 'download'
  expires_at: string | null
  password_hash: string | null
  created_by: string | null
  created_at: string
}

export interface AssetFilters {
  search?: string
  file_type?: string
  orientation?: string
  region?: string
  content_type?: string
  licensed?: boolean
  archived?: boolean
  tag_ids?: string[]
  product_ids?: string[]
  capture_date_from?: string
  capture_date_to?: string
}
