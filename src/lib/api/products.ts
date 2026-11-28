import type { ImagesByColor, Product } from "@/lib/types/vton"
import { normalizeCurrency } from "@/lib/currency"
import { apiHeaders, getApiBase, ensureOk } from "@/lib/api/http"
import { resolveCatalogMediaUrl } from "@/lib/catalog-media-url"
import {
  colorNamesFromMap,
  parseImagesByColor,
} from "@/lib/product-images"
import {
  catalogImagesForColor,
  parseMediaMetaByColor,
  PRODUCT_PLACEHOLDER_IMAGE,
  storefrontGridCoverForColor,
  storefrontImagesForColor,
} from "@/lib/product-media"
import {
  extractGarmentCategory,
  extractGarmentImageUrl,
} from "@/lib/vton/garment-utils"

import type { SellerContactLink } from "@/lib/seller-contact-platforms"
import { mapApiContactLinks } from "@/lib/seller-contact-platforms"

export interface SellerProfileRecord {
  id: number
  name: string
  shop_name?: string | null
  shop_description?: string | null
  avatar_url?: string | null
  contact_links?: SellerContactLink[]
  provides_delivery?: boolean
  instagram?: string | null
  whatsapp?: string | null
  location_2gis?: string | null
  try_on_available?: boolean
  is_following?: boolean
  follower_count?: number
  seller_trust_rating?: number
  seller_review_count?: number
  cities?: { id: number; name: string; slug: string }[]
  created_at?: string | null
}

export function productImagesByColorFromRecord(
  record: ProductRecord | Record<string, unknown>,
): ImagesByColor {
  const r = record as Record<string, unknown>
  const images = r.images
  if (images && typeof images === "object" && !Array.isArray(images)) {
    const parsed = parseImagesByColor(images)
    const hasUrls = Object.values(parsed).some((urls) => urls.length > 0)
    if (hasUrls) return parsed
  }
  const legacyUrl = r.image_url ?? r.imageUrl
  if (typeof legacyUrl === "string" && legacyUrl.trim()) {
    return parseImagesByColor({ Default: [legacyUrl.trim()] })
  }
  return parseImagesByColor(images ?? undefined)
}

/** Flat gallery URLs for cards and legacy consumers. */
export function productImagesFromRecord(
  record: ProductRecord | Record<string, unknown>,
): string[] {
  const map = productImagesByColorFromRecord(record)
  const mediaMeta = parseMediaMetaByColor(
    (record as ProductRecord).media_meta,
  )
  const color = colorNamesFromMap(map)[0] ?? "Default"
  return storefrontImagesForColor(map, color, mediaMeta)
}

export type ProductQualityLevel = "high" | "medium" | "low"
export type ProductQualitySeverity = "high" | "medium" | "low"

export interface ProductQualityIssue {
  code: string
  label: string
  severity: ProductQualitySeverity
}

export interface ProductRecord {
  id: number
  name: string
  description: string
  price: string
  currency?: string
  stock: number
  images: ImagesByColor
  catalog_cover?: string
  media_meta?: Record<string, { try_on_hidden?: boolean; video_covers?: Record<string, string> }>
  /** @deprecated Use `images` — kept for API backward compatibility */
  image_url?: string
  category: string
  shop_category?: string
  brand?: string
  sku?: string
  sizes?: string[]
  listing_size?: string | null
  length_cm?: number | null
  chest_cm?: number | null
  waist_cm?: number | null
  insole_cm?: number | null
  is_custom_size?: boolean
  custom_size_text?: string | null
  color?: string
  material?: string
  rating?: number
  review_count?: number
  seller_id?: number
  seller?: SellerProfileRecord
  city_id?: number | null
  city_name?: string
  city_ids?: number[]
  cities?: { id: number; name: string; slug: string }[]
  category_ids?: number[]
  categories?: { id: number; name: string; slug: string }[]
  tags?: { id: number; name: string; slug: string }[]
  is_favorite?: boolean
  is_active?: boolean
  quality_score?: number | null
  quality_level?: ProductQualityLevel | null
  quality_issues?: ProductQualityIssue[]
  created_at: string
  updated_at: string
}

function mapSellerRecord(seller?: SellerProfileRecord) {
  if (!seller) return undefined
  return {
    id: seller.id,
    name: seller.name,
    shopName: seller.shop_name ?? null,
    shopDescription: seller.shop_description ?? null,
    avatarUrl: seller.avatar_url ?? null,
    contactLinks: mapApiContactLinks(seller.contact_links),
    providesDelivery: Boolean(seller.provides_delivery),
    instagram: seller.instagram ?? null,
    whatsapp: seller.whatsapp ?? null,
    location2gis: seller.location_2gis ?? null,
    tryOnAvailable: seller.try_on_available !== false,
  }
}

export function productImageSrc(product: ProductRecord | Record<string, unknown>): string {
  const map = productImagesByColorFromRecord(product)
  const mediaMeta = parseMediaMetaByColor((product as ProductRecord).media_meta)
  const color = colorNamesFromMap(map)[0] ?? "Default"
  const cover = storefrontGridCoverForColor(map, color, mediaMeta)
  if (cover) return resolveCatalogMediaUrl(cover)
  return extractGarmentImageUrl(product, PRODUCT_PLACEHOLDER_IMAGE)
}

/** Maps API catalog rows to the storefront `Product` shape used by grids and try-on. */
export function mapProductRecordToCatalog(record: ProductRecord): Product {
  const imagesByColor = productImagesByColorFromRecord(record)
  const mediaMeta = parseMediaMetaByColor(record.media_meta)
  const colorNames = colorNamesFromMap(imagesByColor)
  const primaryColor = colorNames[0] ?? "Default"
  const catalogUrls = catalogImagesForColor(
    imagesByColor,
    primaryColor,
    mediaMeta,
  )
  const rawCover =
    storefrontGridCoverForColor(imagesByColor, primaryColor, mediaMeta) ||
    record.catalog_cover?.trim() ||
    productImageSrc(record)
  const image = resolveCatalogMediaUrl(rawCover) || PRODUCT_PLACEHOLDER_IMAGE
  const garmentCategory = extractGarmentCategory(record, record.category)
  const categoryLabel =
    garmentCategory.charAt(0).toUpperCase() +
    garmentCategory.slice(1).replace("-", " ")

  return {
    id: record.id,
    name: record.name,
    brand: record.brand?.trim() || "VTON",
    sku: record.sku?.trim() || undefined,
    description: record.description,
    price: Number(record.price),
    currency: normalizeCurrency(record.currency),
    image,
    images: catalogUrls.length > 0 ? catalogUrls : [image],
    imagesByColor,
    mediaMeta,
    rating: Number(record.rating ?? 0),
    reviewCount: Number(record.review_count ?? 0),
    colors: colorNames.map((name) => ({ name })),
    category: categoryLabel,
    garmentCategory,
    shopCategory: record.shop_category || "Women",
    sellerId: record.seller_id ?? record.seller?.id,
    seller: mapSellerRecord(record.seller),
    tags: record.tags?.map((t) => ({ id: t.id, name: t.name, slug: t.slug })) ?? [],
    listingSize: record.listing_size ?? null,
    lengthCm: record.length_cm ?? null,
    chestCm: record.chest_cm ?? null,
    waistCm: record.waist_cm ?? null,
    insoleCm: record.insole_cm ?? null,
    isCustomSize: Boolean(record.is_custom_size),
    customSizeText: record.custom_size_text ?? null,
    isFavorite: Boolean(record.is_favorite),
  }
}

export interface FetchProductsOptions {
  shopCategory?: string
  /** Geo filter — maps to `city_id` on GET /api/products */
  cityId?: number
  /** Text search — maps to `q` on GET /api/products */
  q?: string
  page?: number
  pageSize?: number
  minPrice?: number
  maxPrice?: number
  sort?: "newest" | "price_asc" | "price_desc"
  styleSlugs?: string[]
  sizes?: string[]
  colors?: string[]
  materials?: string[]
  tag?: string
}

/** Authenticated vendor dashboard listing (scoped for sellers). */
export async function fetchManageProducts(
  options?: Pick<FetchProductsOptions, "q">,
): Promise<ProductRecord[]> {
  const params = new URLSearchParams()
  const search = options?.q?.trim()
  if (search) {
    params.set("q", search)
  }
  const qs = params.toString()
  const res = await fetch(
    `${getApiBase()}/api/products/manage${qs ? `?${qs}` : ""}`,
    { headers: apiHeaders() },
  )
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function fetchProducts(
  options?: FetchProductsOptions,
  signal?: AbortSignal,
  accessToken?: string | null,
): Promise<ProductRecord[]> {
  const params = new URLSearchParams()
  if (options?.page != null) {
    params.set("page", String(options.page))
  }
  if (options?.pageSize != null) {
    params.set("page_size", String(options.pageSize))
  }
  if (options?.shopCategory) {
    params.set("shop_category", options.shopCategory)
  }
  if (options?.cityId != null && Number.isFinite(options.cityId)) {
    params.set("city_id", String(options.cityId))
  }
  const search = options?.q?.trim()
  if (search) {
    params.set("q", search)
  }
  if (options?.minPrice != null && Number.isFinite(options.minPrice)) {
    params.set("min_price", String(options.minPrice))
  }
  if (options?.maxPrice != null && Number.isFinite(options.maxPrice)) {
    params.set("max_price", String(options.maxPrice))
  }
  if (options?.sort) {
    params.set("sort", options.sort)
  }
  if (options?.styleSlugs?.length) {
    for (const slug of options.styleSlugs) {
      params.append("style_slug", slug)
    }
  }
  if (options?.sizes?.length) {
    params.set("sizes", options.sizes.join(","))
  }
  if (options?.colors?.length) {
    params.set("colors", options.colors.join(","))
  }
  if (options?.materials?.length) {
    params.set("materials", options.materials.join(","))
  }
  if (options?.tag?.trim()) {
    params.set("tag", options.tag.trim())
  }
  const qs = params.toString()
  const res = await fetch(`${getApiBase()}/api/products${qs ? `?${qs}` : ""}`, {
    headers: apiHeaders(false, accessToken),
    signal,
    cache: "no-store",
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function fetchProduct(id: number): Promise<ProductRecord> {
  const res = await fetch(`${getApiBase()}/api/products/${id}`, {
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function createProduct(form: FormData): Promise<ProductRecord> {
  const res = await fetch(`${getApiBase()}/api/products`, {
    method: "POST",
    headers: apiHeaders(),
    body: form,
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function updateProduct(
  id: number,
  form: FormData,
): Promise<ProductRecord> {
  const res = await fetch(`${getApiBase()}/api/products/${id}`, {
    method: "PUT",
    headers: apiHeaders(),
    body: form,
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function deleteProduct(id: number): Promise<void> {
  const res = await fetch(`${getApiBase()}/api/products/${id}`, {
    method: "DELETE",
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
}

export async function duplicateProduct(id: number): Promise<ProductRecord> {
  const res = await fetch(`${getApiBase()}/api/products/${id}/duplicate`, {
    method: "POST",
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function quickUpdateProduct(
  id: number,
  payload: { price?: number; stock?: number; is_active?: boolean },
): Promise<ProductRecord> {
  const res = await fetch(`${getApiBase()}/api/products/${id}/quick`, {
    method: "PATCH",
    headers: apiHeaders(true),
    body: JSON.stringify(payload),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function bulkSetProductsActive(
  productIds: number[],
  isActive: boolean,
): Promise<ProductRecord[]> {
  const res = await fetch(`${getApiBase()}/api/products/manage/bulk-active`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify({ product_ids: productIds, is_active: isActive }),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function bulkDeleteProducts(productIds: number[]): Promise<void> {
  const res = await fetch(`${getApiBase()}/api/products/manage/bulk-delete`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify({ product_ids: productIds }),
  })
  if (!res.ok) await ensureOk(res)
}
