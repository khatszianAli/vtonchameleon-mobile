import { resolveAssetUrl } from "@/lib/api/http"

/** Safe media URL for audio/video/image attachments (never returns ""). */
export function resolveMediaUrl(path: string | null | undefined): string | null {
  if (!path?.trim()) return null
  let trimmed = path.trim()
  const staticIdx = trimmed.indexOf("/static/stickers/")
  if (staticIdx >= 0) {
    trimmed = trimmed.slice(staticIdx)
  }
  const resolved = resolveAssetUrl(trimmed)
  return resolved.trim() ? resolved : null
}
