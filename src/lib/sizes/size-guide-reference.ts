import type { GarmentCategory } from "@/lib/types/vton"
import { measurementKindForProduct } from "@/lib/sizes/constants"

export interface SizeGuideMeasurement {
  label: string
  value: number
  unit?: string
}

export interface ReferenceSizeRow {
  size: string
  ru: string
  intl: string
  cmRange: string
}

const TOPS_REFERENCE: ReferenceSizeRow[] = [
  { size: "XS", ru: "40–42", intl: "XS", cmRange: "Chest ~80–84 cm" },
  { size: "S", ru: "42–44", intl: "S", cmRange: "Chest ~84–88 cm" },
  { size: "M", ru: "44–46", intl: "M", cmRange: "Chest ~88–92 cm" },
  { size: "L", ru: "46–48", intl: "L", cmRange: "Chest ~92–96 cm" },
  { size: "XL", ru: "48–50", intl: "XL", cmRange: "Chest ~96–100 cm" },
  { size: "XXL", ru: "50–52", intl: "XXL", cmRange: "Chest ~100–104 cm" },
]

const BOTTOMS_REFERENCE: ReferenceSizeRow[] = [
  { size: "XS", ru: "38–40", intl: "XS", cmRange: "Waist ~60–64 cm" },
  { size: "S", ru: "40–42", intl: "S", cmRange: "Waist ~64–68 cm" },
  { size: "M", ru: "42–44", intl: "M", cmRange: "Waist ~68–72 cm" },
  { size: "L", ru: "44–46", intl: "L", cmRange: "Waist ~72–76 cm" },
  { size: "XL", ru: "46–48", intl: "XL", cmRange: "Waist ~76–80 cm" },
  { size: "XXL", ru: "48–50", intl: "XXL", cmRange: "Waist ~80–84 cm" },
]

const SHOES_REFERENCE: ReferenceSizeRow[] = [
  { size: "36", ru: "36", intl: "US ~5", cmRange: "Insole ~23 cm" },
  { size: "37", ru: "37", intl: "US ~5.5", cmRange: "Insole ~23.5 cm" },
  { size: "38", ru: "38", intl: "US ~6.5", cmRange: "Insole ~24 cm" },
  { size: "39", ru: "39", intl: "US ~7", cmRange: "Insole ~24.5 cm" },
  { size: "40", ru: "40", intl: "US ~8", cmRange: "Insole ~25 cm" },
  { size: "41", ru: "41", intl: "US ~8.5", cmRange: "Insole ~25.5 cm" },
  { size: "42", ru: "42", intl: "US ~9.5", cmRange: "Insole ~26 cm" },
  { size: "43", ru: "43", intl: "US ~10", cmRange: "Insole ~26.5 cm" },
  { size: "44", ru: "44", intl: "US ~10.5", cmRange: "Insole ~27 cm" },
  { size: "45", ru: "45", intl: "US ~11.5", cmRange: "Insole ~27.5 cm" },
]

export function referenceTableForProduct(
  garmentCategory: GarmentCategory,
  shopCategory: string,
): ReferenceSizeRow[] {
  const kind = measurementKindForProduct(garmentCategory, shopCategory)
  if (kind === "shoes") return SHOES_REFERENCE
  if (kind === "bottoms") return BOTTOMS_REFERENCE
  return TOPS_REFERENCE
}

export function referenceTableTitle(
  garmentCategory: GarmentCategory,
  shopCategory: string,
): string {
  const kind = measurementKindForProduct(garmentCategory, shopCategory)
  if (kind === "shoes") return "Shoe size reference"
  if (kind === "bottoms") return "Pants & skirts size reference"
  return "Tops & dresses size reference"
}

export interface ProductSizeGuideData {
  garmentCategory: GarmentCategory
  shopCategory?: string
  listingSize?: string | null
  isCustomSize?: boolean
  customSizeText?: string | null
  lengthCm?: number | null
  chestCm?: number | null
  waistCm?: number | null
  insoleCm?: number | null
}

export function sellerMeasurementsFromProduct(
  product: ProductSizeGuideData,
): SizeGuideMeasurement[] {
  if (product.isCustomSize && product.customSizeText?.trim()) {
    return []
  }
  const kind = measurementKindForProduct(
    product.garmentCategory,
    product.shopCategory ?? "",
  )
  const items: SizeGuideMeasurement[] = []
  if (kind === "shoes") {
    if (product.insoleCm != null && product.insoleCm > 0) {
      items.push({ label: "Insole length", value: product.insoleCm, unit: "cm" })
    }
    return items
  }
  if (kind === "bottoms") {
    if (product.waistCm != null && product.waistCm > 0) {
      items.push({ label: "Waist width", value: product.waistCm, unit: "cm" })
    }
    if (product.lengthCm != null && product.lengthCm > 0) {
      items.push({ label: "Garment length", value: product.lengthCm, unit: "cm" })
    }
    return items
  }
  if (product.lengthCm != null && product.lengthCm > 0) {
    items.push({ label: "Back length", value: product.lengthCm, unit: "cm" })
  }
  if (product.chestCm != null && product.chestCm > 0) {
    items.push({ label: "Half chest", value: product.chestCm, unit: "cm" })
  }
  return items
}

export function hasSellerSizeGuideContent(product: ProductSizeGuideData): boolean {
  if (product.isCustomSize && product.customSizeText?.trim()) return true
  return sellerMeasurementsFromProduct(product).length > 0
}
