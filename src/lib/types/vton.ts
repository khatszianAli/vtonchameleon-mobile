import type { UploadFile } from "@/lib/upload-file"

import type { SellerContactLink } from "@/lib/seller-contact-platforms"

export type GarmentSize = "S" | "M" | "L" | "XL"

/** Colab FASHN worker garment routing — must match backend FormData values. */
export type GarmentCategory = "tops" | "bottoms" | "one-pieces"

export const GARMENT_CATEGORY_OPTIONS: {
  value: GarmentCategory
  label: string
  description: string
}[] = [
  { value: "tops", label: "Верх", description: "Футболки, худи, жакеты" },
  { value: "bottoms", label: "Низ", description: "Джинсы, брюки, шорты" },
  {
    value: "one-pieces",
    label: "Цельные вещи",
    description: "Платья, комбинезоны, костюмы",
  },
]

export const DEFAULT_GARMENT_CATEGORY: GarmentCategory = "tops"

export type TryOnTaskStatus = "processing" | "completed" | "failed"

export interface SellerCityBrief {
  id: number
  name: string
  slug: string
}

export interface SellerProfile {
  id: number
  name: string
  shopName?: string | null
  shopDescription?: string | null
  avatarUrl?: string | null
  contactLinks?: SellerContactLink[]
  /** @deprecated Use contactLinks */
  instagram?: string | null
  /** @deprecated Use contactLinks */
  whatsapp?: string | null
  /** @deprecated Use contactLinks */
  location2gis?: string | null
  providesDelivery?: boolean
  tryOnAvailable?: boolean
  followerCount?: number
  sellerTrustRating?: number
  sellerReviewCount?: number
  cities?: SellerCityBrief[]
  createdAt?: string | null
}

/** Public display title for a seller storefront. */
export function sellerDisplayName(seller: SellerProfile): string {
  return seller.shopName?.trim() || seller.name
}

import type { ProductMediaMetaByColor } from "@/lib/product-media"

export type ImagesByColor = Record<string, string[]>

export interface ProductTag {
  id: number
  name: string
  slug: string
}

export interface Product {
  id: number
  name: string
  brand: string
  description?: string
  price: number
  currency?: string
  originalPrice?: number
  image: string
  images: string[]
  imagesByColor: ImagesByColor
  /** Per-color flags such as hiding the try-on photo from storefront galleries. */
  mediaMeta?: ProductMediaMetaByColor
  rating: number
  reviewCount: number
  colors: { name: string; hex?: string }[]
  /** Display label (e.g. "Tops"). */
  category: string
  /** VTON routing category for try-on API: tops | bottoms | one-pieces. */
  garmentCategory: GarmentCategory
  /** Storefront nav filter (Women, Men, etc.). */
  shopCategory?: string
  sellerId?: number
  seller?: SellerProfile
  sku?: string
  tags?: ProductTag[]
  listingSize?: string | null
  lengthCm?: number | null
  chestCm?: number | null
  waistCm?: number | null
  insoleCm?: number | null
  isCustomSize?: boolean
  customSizeText?: string | null
  /** Set by GET /api/products when the request includes a valid auth token. */
  isFavorite?: boolean
}

export interface StoredSelfie {
  dataUrl: string
  fileName: string
  mimeType: string
  savedAt: number
}

export interface HumanSelfie {
  previewUrl: string
  file: UploadFile
  fileName: string
  mimeType: string
}

export interface TryOnCreateResponse {
  task_id: string
  status: "processing"
}

export interface TryOnStatusResponse {
  task_id: string
  status: TryOnTaskStatus
  result_url: string | null
  error: string | null
  /** Catalog product associated with this task, when one was supplied. */
  product_id?: number | null
  queue_priority?: number | null
  queue_position?: number | null
}

/** Temporary, product-scoped result. This is intentionally separate from wardrobe history. */
export interface CompletedTryOnResult {
  taskId: string
  productId: number
  resultUrl: string
  size: GarmentSize
  category: GarmentCategory
  colorName?: string | null
  completedAt: number
}
