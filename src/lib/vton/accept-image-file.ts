import { t } from "@/lib/i18n/strings"

/** File input accept list for selfies / try-on uploads. */
export const TRY_ON_IMAGE_ACCEPT =
  "image/*,.heic,.heif,image/heic,image/heif"

const IMAGE_EXT_PATTERN =
  /\.(avif|bmp|gif|heic|heif|jpe?g|png|tiff?|webp)$/i

export function isLikelyImageFile(file: File): boolean {
  const type = file.type.trim().toLowerCase()
  if (type.startsWith("image/")) return true
  return IMAGE_EXT_PATTERN.test(file.name.trim())
}

/** Reject obvious non-images before upload; server normalizes HEIC and orientation. */
export async function assertDecodableImageFile(file: File): Promise<void> {
  if (!isLikelyImageFile(file)) {
    throw new Error(t.unsupportedImageFormat)
  }

  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file)
      bitmap.close()
      return
    } catch {
      // HEIC and some mobile formats may fail in-browser — backend will decode.
      if (/\.(heic|heif)$/i.test(file.name) || /heic|heif/i.test(file.type)) {
        return
      }
      throw new Error(t.unsupportedImageFormat)
    }
  }
}
