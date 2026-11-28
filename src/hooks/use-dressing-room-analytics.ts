
import { useCallback, useEffect, useRef } from "react"
import {
  flushDressingRoomEvents,
  queueDressingRoomEvent,
  type DressingRoomEventSection,
} from "@/lib/api/dressing-room-events"

export interface DressingRoomFilterSnapshot {
  category: string
  size: string
  tryOnOnly: boolean
}

export function useDressingRoomAnalytics(filters: DressingRoomFilterSnapshot) {
  const filtersRef = useRef(filters)
  const impressedRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    filtersRef.current = filters
  }, [filters])

  useEffect(() => {
    impressedRef.current.clear()
  }, [filters.category, filters.size, filters.tryOnOnly])

  useEffect(() => {
    return () => {
      void flushDressingRoomEvents()
    }
  }, [])

  const logImpression = useCallback(
    (productId: number, section: DressingRoomEventSection, position: number) => {
      const key = `${section}:${productId}`
      if (impressedRef.current.has(key)) return
      impressedRef.current.add(key)
      queueDressingRoomEvent({
        event:
          section === "recommended"
            ? "dressing_room_impression"
            : "dressing_room_impression_catalog",
        product_id: productId,
        section,
        metadata: {
          position,
          filters: filtersRef.current,
        },
      })
    },
    [],
  )

  const logSelect = useCallback(
    (productId: number, section: DressingRoomEventSection, position: number) => {
      queueDressingRoomEvent({
        event: "dressing_room_select",
        product_id: productId,
        section,
        metadata: {
          position,
          filters: filtersRef.current,
        },
      })
    },
    [],
  )

  const logFilterChange = useCallback((next: DressingRoomFilterSnapshot) => {
    queueDressingRoomEvent({
      event: "dressing_room_filter_change",
      metadata: { filters: next },
    })
  }, [])

  const logTryOnStart = useCallback((productId: number | undefined) => {
    if (productId == null) return
    queueDressingRoomEvent({
      event: "dressing_room_try_on_start",
      product_id: productId,
      metadata: { filters: filtersRef.current },
    })
  }, [])

  const logTryOnSuccess = useCallback((productId: number | undefined) => {
    if (productId == null) return
    queueDressingRoomEvent({
      event: "dressing_room_try_on_success",
      product_id: productId,
      metadata: { filters: filtersRef.current },
    })
  }, [])

  return {
    logImpression,
    logSelect,
    logFilterChange,
    logTryOnStart,
    logTryOnSuccess,
  }
}
