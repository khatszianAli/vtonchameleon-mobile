import { getApiBase } from "@/lib/api/http"

export type CollectionTrackEvent = "impression" | "click"

export function trackCollectionEvent(slug: string, event: CollectionTrackEvent): void {
  const normalized = slug.trim()
  if (!normalized) return

  const url = `${getApiBase()}/api/collections/${encodeURIComponent(normalized)}/track`
  const body = JSON.stringify({ event })

  try {
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" })
      if (navigator.sendBeacon(url, blob)) return
    }
  } catch {
    // fall through to fetch
  }

  void fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {
    // analytics beacon — ignore failures
  })
}
