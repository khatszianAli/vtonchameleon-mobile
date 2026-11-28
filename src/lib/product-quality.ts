import type {
  ProductQualityIssue,
  ProductQualityLevel,
  ProductRecord,
} from "@/lib/api/products"
import { computeClientQualityIssues } from "@/lib/product-quality-hints"
import { productQualityIssueLabel } from "@/lib/product-quality-labels"
import { qualityBand } from "@/lib/product-quality-label"

const SEVERITY_WEIGHT: Record<string, number> = {
  high: 40,
  medium: 25,
  low: 10,
}

export type ProductEditFocusSection =
  | "sizes"
  | "description"
  | "media"
  | "cities"
  | "categories"

const NON_IMPROVEMENT_CODES = new Set(["out_of_stock", "hidden"])

function localizeIssues(issues: ProductQualityIssue[]): ProductQualityIssue[] {
  return issues.map((item) => ({
    ...item,
    label: productQualityIssueLabel(item.code, item.label),
  }))
}

export function productQualityScore(product: ProductRecord): number | null {
  if (product.quality_score != null) return product.quality_score
  return null
}

export function productQualityLevel(
  product: ProductRecord,
): ProductQualityLevel | null {
  if (product.quality_level) return product.quality_level
  const score = productQualityScore(product)
  return qualityBand(score)
}

export function productQualityIssues(product: ProductRecord): ProductQualityIssue[] {
  if (product.quality_issues?.length) {
    return localizeIssues(product.quality_issues)
  }
  return computeClientQualityIssues(product)
}

export function isLowQualityProduct(product: ProductRecord): boolean {
  const level = productQualityLevel(product)
  if (level === "low") return true
  const score = productQualityScore(product)
  return score != null && score < 50
}

export function productNeedsQualityImprovement(product: ProductRecord): boolean {
  const level = productQualityLevel(product)
  if (level === "low" || level === "medium") return true
  return productQualityIssues(product).some(
    (issue) =>
      !NON_IMPROVEMENT_CODES.has(issue.code) && issue.severity !== "low",
  )
}

export function issueSeverityScore(product: ProductRecord): number {
  return productQualityIssues(product).reduce(
    (sum, issue) => sum + (SEVERITY_WEIGHT[issue.severity] ?? 0),
    0,
  )
}

export function productAttentionScore(product: ProductRecord): number {
  const score = productQualityScore(product) ?? 100
  let attention = (100 - score) * 3 + issueSeverityScore(product)
  if (product.is_active === false) attention += 35
  if (product.stock <= 0) attention += 30
  return attention
}

export function focusSectionForIssueCode(
  code: string,
): ProductEditFocusSection | null {
  switch (code) {
    case "missing_sizes":
      return "sizes"
    case "missing_description":
    case "short_description":
      return "description"
    case "missing_try_on_image":
    case "missing_images":
    case "few_images":
    case "missing_gallery_images":
    case "missing_color":
      return "media"
    case "missing_city":
      return "cities"
    case "missing_category":
    case "deprecated_shop_category":
    case "missing_material":
      return "categories"
    default:
      return null
  }
}

export function topImprovementFocus(
  product: ProductRecord,
): ProductEditFocusSection | null {
  const issues = productQualityIssues(product)
  for (const issue of issues) {
    const focus = focusSectionForIssueCode(issue.code)
    if (focus) return focus
  }
  return null
}

export function shouldShowImproveAction(product: ProductRecord): boolean {
  return productNeedsQualityImprovement(product)
}

export function productHasActionableQualityIssues(product: ProductRecord): boolean {
  return productQualityIssues(product).some(
    (issue) => !NON_IMPROVEMENT_CODES.has(issue.code),
  )
}
