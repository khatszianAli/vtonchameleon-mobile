import type { ProductRecord } from "@/lib/api/products"
import { productImagesByColorFromRecord } from "@/lib/api/products"
import { colorNamesFromMap, imagesForColor } from "@/lib/product-images"
import {
  isVideoUrl,
  parseMediaMetaByColor,
  storefrontImagesForColor,
} from "@/lib/product-media"

const DEPRECATED_SHOP_CATEGORIES = new Set(["Shoes", "Accessories", "Home"])

export function isDeprecatedShopCategory(value: string | null | undefined): boolean {
  const normalized = (value ?? "").trim()
  return DEPRECATED_SHOP_CATEGORIES.has(normalized)
}

/** Flat-lay try-on photo exists at index 0 for at least one color. */
export function tryOnPhotoPresent(record: ProductRecord): boolean {
  const map = productImagesByColorFromRecord(record)
  return Object.values(map).some((urls) => {
    const first = urls[0]?.trim() ?? ""
    return Boolean(first) && !isVideoUrl(first)
  })
}

/** Storefront-visible images (respects try_on_hidden). */
export function storefrontImageCount(record: ProductRecord): number {
  const map = productImagesByColorFromRecord(record)
  const meta = parseMediaMetaByColor(record.media_meta)
  let total = 0
  for (const color of colorNamesFromMap(map)) {
    total += storefrontImagesForColor(map, color, meta).length
  }
  return total
}

/** Gallery photos beyond the try-on flat-lay (index 0). */
export function galleryImageCount(record: ProductRecord): number {
  const map = productImagesByColorFromRecord(record)
  let total = 0
  for (const color of colorNamesFromMap(map)) {
    const urls = imagesForColor(map, color).filter((url) => url.trim())
    if (urls.length <= 1) continue
    total += urls.length - 1
  }
  return total
}
