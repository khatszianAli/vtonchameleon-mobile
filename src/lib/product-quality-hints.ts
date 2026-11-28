import type {
  ProductQualityIssue,
  ProductQualitySeverity,
  ProductRecord,
} from "@/lib/api/products"
import { productQualityIssueLabel } from "@/lib/product-quality-labels"
import {
  galleryImageCount,
  isDeprecatedShopCategory,
  storefrontImageCount,
  tryOnPhotoPresent,
} from "@/lib/product-record-media"
import { productImagesByColorFromRecord } from "@/lib/api/products"
import { DEFAULT_COLOR_KEY } from "@/lib/product-images"

const SEVERITY_RANK: Record<ProductQualitySeverity, number> = {
  high: 0,
  medium: 1,
  low: 2,
}

function hasSizeInfo(product: ProductRecord): boolean {
  if (product.is_custom_size && product.custom_size_text?.trim()) return true
  if (product.listing_size?.trim()) return true
  if (product.sizes?.length) return true
  return (
    (product.length_cm ?? 0) > 0 ||
    (product.chest_cm ?? 0) > 0 ||
    (product.waist_cm ?? 0) > 0 ||
    (product.insole_cm ?? 0) > 0
  )
}

function hasCity(product: ProductRecord): boolean {
  return Boolean(product.city_id || product.city_ids?.length || product.cities?.length)
}

function hasGarmentCategory(product: ProductRecord): boolean {
  return Boolean(product.category?.trim())
}

function hasProductColorInfo(product: ProductRecord): boolean {
  if ((product.color ?? "").trim()) return true
  const map = productImagesByColorFromRecord(product)
  return Object.entries(map).some(([colorName, urls]) => {
    const name = colorName.trim()
    if (!name || name === DEFAULT_COLOR_KEY) return false
    return urls.some((url) => url.trim())
  })
}

function issue(
  code: string,
  severity: ProductQualitySeverity,
): ProductQualityIssue {
  return {
    code,
    label: productQualityIssueLabel(code),
    severity,
  }
}

function sortIssues(issues: ProductQualityIssue[]): ProductQualityIssue[] {
  return [...issues].sort(
    (a, b) =>
      SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] ||
      a.code.localeCompare(b.code),
  )
}

/** Client-side fallback when the API did not attach quality_issues. */
export function computeClientQualityIssues(
  product: ProductRecord,
): ProductQualityIssue[] {
  const issues: ProductQualityIssue[] = []
  const description = (product.description ?? "").trim()

  if (isDeprecatedShopCategory(product.shop_category)) {
    issues.push(issue("deprecated_shop_category", "high"))
  }

  if (!description) {
    issues.push(issue("missing_description", "high"))
  } else if (description.length < 30) {
    issues.push(issue("short_description", "medium"))
  }

  if (!tryOnPhotoPresent(product)) {
    issues.push(issue("missing_try_on_image", "high"))
  }

  const storefront = storefrontImageCount(product)
  if (storefront === 0) {
    issues.push(issue("missing_images", "high"))
  } else if (storefront < 2) {
    issues.push(issue("few_images", "medium"))
  }

  if (tryOnPhotoPresent(product) && galleryImageCount(product) === 0) {
    issues.push(issue("missing_gallery_images", "low"))
  }

  if (!hasSizeInfo(product)) {
    issues.push(issue("missing_sizes", "medium"))
  }

  if (!hasCity(product)) {
    issues.push(issue("missing_city", "medium"))
  }

  if (!hasGarmentCategory(product)) {
    issues.push(issue("missing_category", "low"))
  }

  if (!(product.material ?? "").trim()) {
    issues.push(issue("missing_material", "low"))
  }

  if (!hasProductColorInfo(product)) {
    issues.push(issue("missing_color", "low"))
  }

  if (product.stock <= 0) {
    issues.push(issue("out_of_stock", "high"))
  }

  if (product.is_active === false) {
    issues.push(issue("hidden", "medium"))
  }

  return sortIssues(issues)
}
