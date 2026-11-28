import type { ProductRecord } from "@/lib/api/products"

export interface StorefrontCollectionSeller {
  id: number
  shop_name?: string | null
  name: string
  avatar_url?: string | null
}

export interface StorefrontCollection {
  id: number
  slug: string
  title: string
  description: string
  slot: string
  is_sponsored: boolean
  seller?: StorefrontCollectionSeller | null
  products: ProductRecord[]
  created_at?: string | null
}

export interface StorefrontCollectionListResponse {
  collections: StorefrontCollection[]
  hero: StorefrontCollection | null
}
