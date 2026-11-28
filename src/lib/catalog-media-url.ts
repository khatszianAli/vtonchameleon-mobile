import { resolveAssetUrl } from "@/lib/api/http"

/** Resolve catalog still URLs from API paths (`/static/...`) or absolute URLs. */
export function resolveCatalogMediaUrl(url: string): string {
  const trimmed = url.trim()
  if (!trimmed) return ""
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("/images/")
  ) {
    return trimmed
  }
  return resolveAssetUrl(trimmed)
}
