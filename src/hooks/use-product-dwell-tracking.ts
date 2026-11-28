import { useEffect, useRef } from "react"
import { AppState } from "react-native"

import { logProductDwell } from "@/lib/api/activities"

const MIN_DWELL_MS = 1_500
const MAX_DWELL_MS = 120_000
const FLUSH_THRESHOLD_MS = 18_000

/** One dwell event per product view — on leave, app backgrounding, or after the threshold. */
export function useProductDwellTracking(productId: number | null, enabled: boolean): void {
  const startRef = useRef<number | null>(null)
  const sentRef = useRef(false)

  useEffect(() => {
    sentRef.current = false
    startRef.current = enabled && productId != null ? Date.now() : null
    if (!enabled || productId == null) return undefined
    const flush = () => {
      if (sentRef.current || startRef.current == null) return
      const durationMs = Math.min(MAX_DWELL_MS, Date.now() - startRef.current)
      if (durationMs < MIN_DWELL_MS) return
      sentRef.current = true
      void logProductDwell(productId, durationMs, { keepalive: true }).catch(() => {})
    }
    const timer = setTimeout(flush, FLUSH_THRESHOLD_MS)
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") flush()
    })
    return () => {
      clearTimeout(timer)
      sub.remove()
      flush()
    }
  }, [productId, enabled])
}
