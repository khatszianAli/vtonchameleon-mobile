import type { GarmentCategory, GarmentSize } from "../types/vton"

export interface TryOnFormDataParams {
  humanImage: File
  garmentImage?: File | null
  size: GarmentSize
  category?: GarmentCategory
  productId?: number | null
  colorName?: string | null
  archiveSelfieConsent?: boolean
}

export function shouldUseCatalogGarmentResolution(
  productId: number | null | undefined,
): boolean {
  return typeof productId === "number" && Number.isFinite(productId) && productId > 0
}

function normalizeCategory(category: GarmentCategory | undefined): GarmentCategory {
  if (category === "bottoms" || category === "one-pieces" || category === "tops") {
    return category
  }
  return "tops"
}

export function buildTryOnFormData(params: TryOnFormDataParams): FormData {
  const form = new FormData()
  form.append("human_image", params.humanImage, params.humanImage.name)
  if (params.garmentImage) {
    form.append("garment_image", params.garmentImage, params.garmentImage.name)
  }
  form.append("size", params.size)
  form.append("category", normalizeCategory(params.category))
  form.append("photo_processing_consent", "true")
  if (params.archiveSelfieConsent) {
    form.append("archive_selfie_consent", "true")
  }
  if (params.productId != null) {
    form.append("product_id", String(params.productId))
  }
  const colorName = params.colorName?.trim()
  if (colorName) {
    form.append("color_name", colorName)
  }
  return form
}
