import type { ClothingCategory } from "@/lib/api/seller-onboarding"
import { t } from "@/lib/i18n/strings"

export function clothingCategoryLabel(
  value: string | null | undefined,
): string | null {
  const key = (value || "").trim().toLowerCase()
  if (!key) return null
  const labels: Record<ClothingCategory, string> = {
    women: t.clothingCategoryWomen,
    men: t.clothingCategoryMen,
    kids: t.clothingCategoryKids,
  }
  return labels[key as ClothingCategory] ?? value ?? null
}
