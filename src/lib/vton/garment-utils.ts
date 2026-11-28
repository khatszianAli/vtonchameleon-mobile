import { getApiBase } from "@/lib/api/http"
import {
  colorNamesFromMap,
  DEFAULT_COLOR_KEY,
  type ImagesByColor,
} from "@/lib/product-images"
import { isVideoUrl, tryOnGarmentImageForColor } from "@/lib/product-media"
import {
  DEFAULT_GARMENT_CATEGORY,
  type GarmentCategory,
  type Product,
} from "@/lib/types/vton"

const WEBSITE_ORIGIN = (process.env.EXPO_PUBLIC_WEBSITE_URL || "https://vtonchameleon.com").replace(/\/$/, "")

/** Loose product shape from API, catalog, or context. */
export type ProductLike = Product | object | null | undefined

function asRecord(product: ProductLike): Record<string, unknown> | null {
  if (!product || typeof product !== "object") return null
  return product as Record<string, unknown>
}

function pickString(value: unknown): string {
  if (value == null) return ""
  if (typeof value === "string") {
    const trimmed = value.trim()
    if (trimmed && trimmed !== "undefined" && trimmed !== "null") {
      return trimmed
    }
  }
  if (typeof value === "number" && !Number.isNaN(value)) {
    return String(value)
  }
  return ""
}

function isInvalidUrlString(value: string): boolean {
  if (!value) return true
  const lower = value.toLowerCase()
  return (
    lower === "undefined" ||
    lower === "null" ||
    lower.includes("/undefined") ||
    lower.includes("undefined/")
  )
}

/**
 * Maps DB / UI category strings to VTON API values: tops | bottoms | one-pieces.
 */
export function normalizeGarmentCategory(
  raw: string | null | undefined,
): GarmentCategory {
  const c = (raw ?? "").toLowerCase().trim()

  if (c === "top" || c === "tops") return "tops"
  if (c === "bottom" || c === "bottoms") return "bottoms"
  if (
    c === "one-piece" ||
    c === "one-pieces" ||
    c === "onepiece" ||
    c === "one_pieces"
  ) {
    return "one-pieces"
  }

  if (c === "tops" || c === "bottoms" || c === "one-pieces") {
    return c
  }

  return DEFAULT_GARMENT_CATEGORY
}

/**
 * Reads garment category from mixed API/UI field names.
 */
export function extractGarmentCategory(
  product?: ProductLike,
  explicit?: unknown,
): GarmentCategory {
  const fromExplicit = pickString(explicit)
  if (fromExplicit) return normalizeGarmentCategory(fromExplicit)

  const record = asRecord(product)
  if (!record) {
    return DEFAULT_GARMENT_CATEGORY
  }
  const raw =
    pickString(record.garmentCategory) ||
    pickString(record.category) ||
    pickString(record.category_id) ||
    pickString(record.categoryId)

  return normalizeGarmentCategory(raw)
}

/**
 * Reads image path/URL for VTON try-on from the full per-color gallery.
 * Uses the hidden try-on flat-lay when present; never picks video URLs.
 */
export function extractGarmentImageUrl(
  product?: ProductLike,
  explicitUrl?: unknown,
  colorName?: string,
): string {
  const record = asRecord(product)
  if (record?.imagesByColor && typeof record.imagesByColor === "object") {
    const map = record.imagesByColor as ImagesByColor
    const resolvedColor =
      colorName?.trim() ||
      (Array.isArray(record.colors) &&
      record.colors[0] &&
      typeof record.colors[0] === "object" &&
      "name" in (record.colors[0] as object)
        ? pickString((record.colors[0] as { name?: unknown }).name)
        : "") ||
      colorNamesFromMap(map)[0] ||
      DEFAULT_COLOR_KEY
    const fromGallery = tryOnGarmentImageForColor(map, resolvedColor)
    if (fromGallery) {
      return resolveGarmentImageUrl(fromGallery)
    }
    return ""
  }

  const fromExplicit = pickString(explicitUrl)
  if (fromExplicit && !isVideoUrl(fromExplicit)) {
    return resolveGarmentImageUrl(fromExplicit)
  }

  const record2 = record
  if (!record2) {
    return resolveGarmentImageUrl("/images/product-1.jpg")
  }
  let fromImages = ""
  if (Array.isArray(record2.images) && record2.images.length > 0) {
    const first = pickString(record2.images[0])
    if (first && !isVideoUrl(first)) {
      fromImages = first
    } else {
      for (const item of record2.images) {
        const url = pickString(item)
        if (url && !isVideoUrl(url)) {
          fromImages = url
          break
        }
      }
    }
  } else if (record2.imagesByColor && typeof record2.imagesByColor === "object") {
    const map = record2.imagesByColor as ImagesByColor
    for (const urls of Object.values(map)) {
      if (!Array.isArray(urls)) continue
      for (const item of urls) {
        const url = pickString(item)
        if (url && !isVideoUrl(url)) {
          fromImages = url
          break
        }
      }
      if (fromImages) break
    }
  } else if (record2.images && typeof record2.images === "object" && !Array.isArray(record2.images)) {
    const map = record2.images as Record<string, unknown>
    for (const urls of Object.values(map)) {
      if (!Array.isArray(urls)) continue
      for (const item of urls) {
        const url = pickString(item)
        if (url && !isVideoUrl(url)) {
          fromImages = url
          break
        }
      }
      if (fromImages) break
    }
  }

  const raw =
    fromImages ||
    pickString(record2.image_url) ||
    pickString(record2.imageUrl) ||
    (pickString(record2.image) && !isVideoUrl(pickString(record2.image))
      ? pickString(record2.image)
      : "")

  return resolveGarmentImageUrl(raw || "/images/product-1.jpg")
}

/**
 * Ensures garment images are absolute URLs the browser and VTON worker can fetch.
 */
export function resolveGarmentImageUrl(path: string | null | undefined): string {
  const trimmed = path == null ? "" : String(path).trim()
  if (isInvalidUrlString(trimmed)) return ""

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed
  }

  const apiBase = getApiBase()

  if (trimmed.startsWith("/static")) {
    return `${apiBase}${trimmed}`
  }

  if (trimmed.startsWith("/images")) {
    // Website-only public assets (demo garments) are served by the web frontend.
    return `${WEBSITE_ORIGIN}${trimmed}`
  }

  if (trimmed.startsWith("/")) {
    return `${apiBase}${trimmed}`
  }

  return `${apiBase}/${trimmed}`
}

export function isValidGarmentAbsoluteUrl(url: string): boolean {
  return Boolean(url) && !isInvalidUrlString(url)
}
