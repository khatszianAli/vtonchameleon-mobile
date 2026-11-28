const MAX_IMAGE_BYTES = 12 * 1024 * 1024

export function validateImageFile(file: File): string | null {
  if (!file.type.startsWith("image/")) {
    return "Please choose an image file (JPEG, PNG, WebP, or GIF)."
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return "Image is too large. Please use a file under 12 MB."
  }
  return null
}
