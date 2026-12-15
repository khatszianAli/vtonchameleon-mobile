export type BuyerTryOnErrorKind =
  | "availability"
  | "catalog-garment"
  | "human-photo"
  | "garment-photo"
  | "photo"
  | "photo-too-large"
  | "generic"

const AVAILABILITY_CODES = new Set([
  "TRYON_CREDITS_EXHAUSTED",
  "TRYON_CREDIT_PERIOD_ERROR",
  "SUBSCRIPTION_REQUIRED",
  "SUBSCRIPTION_EXPIRED",
])

const PHOTO_CODES = new Set([
  "invalid_image",
  "invalid_photo",
  "invalid_human_image",
  "invalid_garment_image",
  "human_photo_not_suitable",
  "garment_photo_not_suitable",
])

const CATALOG_GARMENT_CODES = new Set([
  "GARMENT_IMAGE_UNAVAILABLE",
  "GARMENT_IMAGE_INVALID",
  "GARMENT_IMAGE_DOWNLOAD_FAILED",
])

export interface BuyerTryOnErrorInput {
  code?: string | null
  statusCode?: number
  message?: string | null
}

export function classifyBuyerTryOnError(
  error: BuyerTryOnErrorInput,
): BuyerTryOnErrorKind {
  const code = error.code ?? ""
  // 413 comes from the proxy in front of the API when the upload is too big.
  if (error.statusCode === 413) return "photo-too-large"
  if (AVAILABILITY_CODES.has(code)) return "availability"
  if (CATALOG_GARMENT_CODES.has(code)) return "catalog-garment"

  const message = (error.message ?? "").toLowerCase()
  const isPhotoFailure =
    PHOTO_CODES.has(code) ||
    error.statusCode === 400 ||
    error.statusCode === 422 ||
    error.statusCode == null
  if (!isPhotoFailure) return "generic"

  if (
    /human[_ -]?image|person[_ -]?image|selfie|full.?body|полный рост|позу тела/.test(
      message,
    ) ||
    code === "invalid_human_image" ||
    code === "human_photo_not_suitable"
  ) {
    return "human-photo"
  }
  if (
    /garment[_ -]?image|product[_ -]?image|cloth[_ -]?image|flat.?lay|фото товара|одежд/.test(
      message,
    ) ||
    code === "invalid_garment_image" ||
    code === "garment_photo_not_suitable"
  ) {
    return "garment-photo"
  }
  if (PHOTO_CODES.has(code) || /photo|image|фото|изображен|снимк/.test(message)) {
    return "photo"
  }
  return "generic"
}
