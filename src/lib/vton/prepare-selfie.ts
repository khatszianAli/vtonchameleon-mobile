import { File } from "expo-file-system"
import { ImageManipulator, SaveFormat } from "expo-image-manipulator"

import type { UploadFile } from "@/lib/upload-file"

/** Longest side of the try-on selfie; plenty for the model, a fraction of a 12–48 MP photo. */
export const SELFIE_MAX_SIDE = 1600
const SELFIE_JPEG_QUALITY = 0.85

/**
 * Shrinks a camera / gallery photo before it is stored and uploaded for try-on.
 *
 * iPhone photos are 3–8 MB (HEIC or JPEG at full resolution). The API is reached through the
 * website's proxy, which rejects large request bodies, so the try-on request failed right away.
 * Decoding with `maxWidth`/`maxHeight` downsamples while loading (no full-size bitmap in memory),
 * applies the EXIF orientation and re-encodes as JPEG — typically 300–600 KB.
 * If anything goes wrong the original file is returned and the server still validates it.
 */
export async function prepareSelfieFile(file: UploadFile): Promise<UploadFile> {
  try {
    const context = ImageManipulator.manipulate(file.uri, {
      maxWidth: SELFIE_MAX_SIDE,
      maxHeight: SELFIE_MAX_SIDE,
    })
    const image = await context.renderAsync()
    const result = await image.saveAsync({
      format: SaveFormat.JPEG,
      compress: SELFIE_JPEG_QUALITY,
    })
    const baseName = file.name.replace(/\.[^./]+$/, "") || "selfie"
    return { uri: result.uri, name: `${baseName}.jpg`, type: "image/jpeg" }
  } catch {
    return file
  }
}

/** Above this the stored selfie predates resizing (or resizing failed) — shrink before upload. */
const MAX_UPLOAD_SELFIE_BYTES = 1.5 * 1024 * 1024

/**
 * Selfies saved before resizing existed are still full-size files on the device; make sure the
 * one we upload is small. Cheap for already-prepared photos (only a size check).
 */
export async function ensureUploadableSelfie(file: UploadFile): Promise<UploadFile> {
  try {
    const size = new File(file.uri).size
    if (typeof size === "number" && size > 0 && size <= MAX_UPLOAD_SELFIE_BYTES) return file
  } catch {
    // Size unknown (e.g. web blob URL): resize to be safe.
  }
  return prepareSelfieFile(file)
}
