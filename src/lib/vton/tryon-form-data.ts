import type { GarmentCategory, GarmentSize } from "../types/vton"
import { appendUpload, type UploadFile } from "../upload-file"

export interface TryOnFormDataParams {
  humanImage: UploadFile
  garmentImage?: UploadFile | null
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

export async function buildTryOnFormData(params: TryOnFormDataParams): Promise<FormData> {
  const form = new FormData()
  await appendUpload(form, "human_image", params.humanImage)
  if (params.garmentImage) {
    await appendUpload(form, "garment_image", params.garmentImage)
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
