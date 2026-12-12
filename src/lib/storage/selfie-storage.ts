import { File, Paths } from "expo-file-system"

import { kv } from "@/lib/storage/kv"
import type { HumanSelfie, StoredSelfie } from "@/lib/types/vton"
import type { UploadFile } from "@/lib/upload-file"

const STORAGE_KEY = "vton_human_selfie"
const PRODUCT_KEY = "vton_selected_product_id"
const CATEGORY_KEY = "vton_garment_category"

/**
 * Native: the selfie file is copied into the app's document directory (kept across launches).
 * iOS can move the app container to a new path after a reinstall or update, so we keep only the
 * file name and rebuild the full path from the current document directory on every launch.
 */
function selfieFileFor(stored: StoredSelfie): File {
  const name = stored.dataUrl.split("/").pop() ?? stored.dataUrl
  return new File(Paths.document, name)
}

export function loadStoredSelfie(): StoredSelfie | null {
  try {
    const raw = kv.get(STORAGE_KEY)
    if (!raw) return null
    const stored = JSON.parse(raw) as StoredSelfie
    const file = selfieFileFor(stored)
    if (!file.exists) return null
    return { ...stored, dataUrl: file.uri }
  } catch {
    return null
  }
}

export function saveStoredSelfie(selfie: StoredSelfie): void {
  // Store the bare file name; loadStoredSelfie() resolves it against the current document dir.
  const name = selfie.dataUrl.split("/").pop() ?? selfie.dataUrl
  kv.set(STORAGE_KEY, JSON.stringify({ ...selfie, dataUrl: name }))
}

export function clearStoredSelfie(): void {
  try {
    const raw = kv.get(STORAGE_KEY)
    if (raw) {
      const file = selfieFileFor(JSON.parse(raw) as StoredSelfie)
      if (file.exists) file.delete()
    }
  } catch {
    /* ignore */
  }
  kv.remove(STORAGE_KEY)
}

export async function storedSelfieToHuman(stored: StoredSelfie): Promise<HumanSelfie> {
  return {
    previewUrl: stored.dataUrl,
    file: { uri: stored.dataUrl, name: stored.fileName, type: stored.mimeType },
    fileName: stored.fileName,
    mimeType: stored.mimeType,
  }
}

export async function fileToStoredSelfie(file: UploadFile): Promise<StoredSelfie> {
  const ext = file.name.split(".").pop() || "jpg"
  const target = new File(Paths.document, `selfie-${Date.now()}.${ext}`)
  new File(file.uri).copy(target)
  clearStoredSelfie()
  return { dataUrl: target.uri, fileName: file.name, mimeType: file.type || "image/jpeg", savedAt: Date.now() }
}

export function loadSelectedProductId(): number | null {
  const raw = kv.get(PRODUCT_KEY)
  if (!raw) return null
  const id = Number.parseInt(raw, 10)
  return Number.isNaN(id) ? null : id
}

export function saveSelectedProductId(id: number): void {
  kv.set(PRODUCT_KEY, String(id))
}

export function loadGarmentCategory(): string | null {
  return kv.get(CATEGORY_KEY)
}

export function saveGarmentCategory(category: string): void {
  kv.set(CATEGORY_KEY, category)
}
