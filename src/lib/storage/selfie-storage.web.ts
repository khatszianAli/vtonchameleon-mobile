import { kv } from "@/lib/storage/kv"
import type { HumanSelfie, StoredSelfie } from "@/lib/types/vton"
import type { UploadFile } from "@/lib/upload-file"

const STORAGE_KEY = "vton_human_selfie"
const PRODUCT_KEY = "vton_selected_product_id"
const CATEGORY_KEY = "vton_garment_category"

/** Web build: same data-URL storage as the website. */
export function loadStoredSelfie(): StoredSelfie | null {
  try {
    const raw = kv.get(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as StoredSelfie) : null
  } catch {
    return null
  }
}

export function saveStoredSelfie(selfie: StoredSelfie): void {
  kv.set(STORAGE_KEY, JSON.stringify(selfie))
}

export function clearStoredSelfie(): void {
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
  const blob = await (await fetch(file.uri)).blob()
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
  return { dataUrl, fileName: file.name, mimeType: file.type || "image/jpeg", savedAt: Date.now() }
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
