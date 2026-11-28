import { appendUpload, type UploadFile } from "@/lib/upload-file"
import type { StickerPack } from "@/lib/types/chat"
import { throwIfNotOk } from "@/lib/api/api-error"
import { apiHeaders, getApiBase } from "@/lib/api/http"

export async function fetchAllStickerPacks(): Promise<StickerPack[]> {
  const res = await fetch(`${getApiBase()}/api/stickers`, {
    headers: apiHeaders(),
  })
  await throwIfNotOk(res)
  return res.json()
}

export async function uploadCustomSticker(file: UploadFile): Promise<StickerPack[]> {
  const form = new FormData()
  await appendUpload(form, "file", file)
  const res = await fetch(`${getApiBase()}/api/stickers/upload`, {
    method: "POST",
    headers: apiHeaders(),
    body: form,
  })
  await throwIfNotOk(res)
  return fetchAllStickerPacks()
}

export interface TelegramImportResult {
  pack: StickerPack
  imported_count: number
  skipped_count: number
}

export async function importTelegramStickerPack(
  packLinkOrName: string,
): Promise<TelegramImportResult> {
  let res: Response
  try {
    res = await fetch(`${getApiBase()}/api/stickers/import-telegram`, {
      method: "POST",
      headers: apiHeaders(true),
      body: JSON.stringify({ pack_link_or_name: packLinkOrName.trim() }),
    })
  } catch (error) {
    throw error instanceof Error ? error : new Error("Load failed")
  }
  await throwIfNotOk(res)
  return res.json()
}

export async function deleteStickerPack(packId: string): Promise<void> {
  const ref = packId.startsWith("db:") ? packId : `db:${packId}`
  const res = await fetch(`${getApiBase()}/api/stickers/packs/${encodeURIComponent(ref)}`, {
    method: "DELETE",
    headers: apiHeaders(),
  })
  await throwIfNotOk(res)
}

export function stickerUrlForSend(imageUrl: string): string {
  const idx = imageUrl.indexOf("/static/stickers/")
  if (idx >= 0) return imageUrl.slice(idx)
  return imageUrl
}
