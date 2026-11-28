/** Canonical asset path for matching gallery URLs with media_meta keys. */
export function normalizeAssetPath(url: string): string {
  const raw = (url ?? "").split("?")[0]?.trim() ?? ""
  if (!raw) return ""
  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    try {
      return new URL(raw).pathname
    } catch {
      return raw
    }
  }
  return raw.startsWith("/") ? raw : `/${raw}`
}
