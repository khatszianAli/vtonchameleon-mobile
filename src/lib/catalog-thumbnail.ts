import type { Product } from "@/lib/types/vton"
import { resolveCatalogMediaUrl } from "@/lib/catalog-media-url"
import { DEFAULT_COLOR_KEY } from "@/lib/product-images"
import {
  catalogThumbnailSrc,
  isTryOnHiddenForColor,
  isVideoUrl,
  PRODUCT_PLACEHOLDER_IMAGE,
  storefrontGridCoverForColor,
  tryOnGarmentImageForColor,
} from "@/lib/product-media"

function imagesMapForProduct(product: Product): {
  map: Product["imagesByColor"]
  colorName: string
} {
  const colorName = product.colors[0]?.name ?? DEFAULT_COLOR_KEY
  const map = product.imagesByColor ?? { [colorName]: product.images }
  return { map, colorName }
}

/** Best-effort still cover for storefront cards, spotlights, and collection previews. */
export function storefrontCoverForProduct(product: Product): string {
  const { map, colorName } = imagesMapForProduct(product)
  const mediaMeta = product.mediaMeta

  const fromGrid = storefrontGridCoverForColor(map, colorName, mediaMeta)
  if (fromGrid) return fromGrid

  if (!isTryOnHiddenForColor(mediaMeta, colorName)) {
    const tryOn = tryOnGarmentImageForColor(map, colorName)
    if (tryOn) return resolveCatalogMediaUrl(tryOn)
  }

  const precomputed = product.image?.trim()
  if (precomputed && !isVideoUrl(precomputed)) {
    return resolveCatalogMediaUrl(precomputed)
  }

  return catalogThumbnailSrc(
    precomputed ?? "",
    product.images,
    PRODUCT_PLACEHOLDER_IMAGE,
    { mediaMeta, colorName },
  )
}

/** Resolve the still thumbnail shown on product cards across the storefront. */
export function productCatalogThumbnail(product: Product): string {
  return storefrontCoverForProduct(product)
}
