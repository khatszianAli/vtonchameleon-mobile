import { t } from "@/lib/i18n/strings"

/** Issue codes returned by the backend quality API. */
export type ProductQualityIssueCode =
  | "deprecated_shop_category"
  | "missing_description"
  | "short_description"
  | "missing_try_on_image"
  | "missing_images"
  | "few_images"
  | "missing_gallery_images"
  | "missing_sizes"
  | "missing_city"
  | "missing_category"
  | "missing_material"
  | "missing_color"
  | "out_of_stock"
  | "hidden"

const ISSUE_LABELS: Record<ProductQualityIssueCode, () => string> = {
  deprecated_shop_category: () => t.qualityIssueDeprecatedShopCategory,
  missing_description: () => t.qualityIssueMissingDescription,
  short_description: () => t.qualityIssueShortDescription,
  missing_try_on_image: () => t.qualityIssueMissingTryOn,
  missing_images: () => t.qualityIssueMissingImages,
  few_images: () => t.qualityIssueFewImages,
  missing_gallery_images: () => t.qualityIssueMissingGallery,
  missing_sizes: () => t.qualityIssueMissingSizes,
  missing_city: () => t.qualityIssueMissingCity,
  missing_category: () => t.qualityIssueMissingCategory,
  missing_material: () => t.qualityIssueMissingMaterial,
  missing_color: () => t.qualityIssueMissingColor,
  out_of_stock: () => t.qualityIssueOutOfStock,
  hidden: () => t.qualityIssueHidden,
}

export function productQualityIssueLabel(code: string, fallback?: string): string {
  const resolver = ISSUE_LABELS[code as ProductQualityIssueCode]
  if (resolver) return resolver()
  return fallback?.trim() || code
}
