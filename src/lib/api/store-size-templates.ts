export type StoreSizeTemplateCategory = "tops" | "bottoms" | "shoes"

export interface StoreSizeTemplate {
  id?: number
  category: StoreSizeTemplateCategory
  size_label: string
  length_cm: number | null
  chest_cm: number | null
  waist_cm: number | null
  insole_cm: number | null
}

export interface StoreSizeTemplateInput {
  category: StoreSizeTemplateCategory
  size_label: string
  length_cm?: number | null
  chest_cm?: number | null
  waist_cm?: number | null
  insole_cm?: number | null
}

export const STORE_SIZE_TEMPLATE_CATEGORY_LABELS: Record<
  StoreSizeTemplateCategory,
  string
> = {
  tops: "Tops",
  bottoms: "Pants / Jeans / Skirts",
  shoes: "Shoes",
}

export function templateCategoryKey(
  garmentCategory: string,
  shopCategory: string,
): StoreSizeTemplateCategory {
  if (shopCategory.trim().toLowerCase() === "shoes") {
    return "shoes"
  }
  if (garmentCategory === "bottoms") {
    return "bottoms"
  }
  return "tops"
}

export function findStoreSizeTemplate(
  templates: StoreSizeTemplate[],
  category: StoreSizeTemplateCategory,
  sizeLabel: string,
): StoreSizeTemplate | undefined {
  const normalized = sizeLabel.trim().toUpperCase()
  if (!normalized) return undefined
  return templates.find(
    (t) =>
      t.category === category &&
      t.size_label.trim().toUpperCase() === normalized,
  )
}

export function toTemplateInput(t: StoreSizeTemplate): StoreSizeTemplateInput {
  return {
    category: t.category,
    size_label: t.size_label.trim().toUpperCase(),
    length_cm: t.length_cm,
    chest_cm: t.chest_cm,
    waist_cm: t.waist_cm,
    insole_cm: t.insole_cm,
  }
}
