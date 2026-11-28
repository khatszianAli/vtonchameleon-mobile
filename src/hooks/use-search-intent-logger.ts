
import { useEffect, useRef } from "react"
import { useAuth } from "@/context/auth-provider"
import { logSearchIntent } from "@/lib/api/activities"
import {
  buildCategoryBrowseIntentPayload,
  buildSearchIntentPayload,
} from "@/lib/search/intent-logging"
import type { SearchFilters } from "@/lib/search/filter-options"

const SEARCH_INTENT_DEBOUNCE_MS = 500

export function useSearchIntentLogger(
  filters: SearchFilters,
  options?: { enabled?: boolean; source?: string },
) {
  const { isAuthenticated } = useAuth()
  const enabled = options?.enabled !== false
  const source = options?.source ?? "search_page"
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastFingerprintRef = useRef<string | null>(null)

  useEffect(() => {
    if (!enabled || !isAuthenticated) return undefined

    const payload = buildSearchIntentPayload(filters, source)
    if (!payload) return undefined

    const fingerprint = JSON.stringify(payload)
    if (fingerprint === lastFingerprintRef.current) {
      return undefined
    }

    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }

    timerRef.current = setTimeout(() => {
      lastFingerprintRef.current = fingerprint
      void logSearchIntent(payload).catch(() => {})
    }, SEARCH_INTENT_DEBOUNCE_MS)

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [enabled, filters, isAuthenticated, source])
}

export function useCategoryBrowseIntentLogger(
  shopCategory: string | null | undefined,
  options?: { enabled?: boolean; source?: string },
) {
  const { isAuthenticated } = useAuth()
  const enabled = options?.enabled !== false
  const source = options?.source ?? "homepage"
  const lastCategoryRef = useRef<string | null>(null)

  useEffect(() => {
    if (!enabled || !isAuthenticated || !shopCategory?.trim()) return

    const normalized = shopCategory.trim()
    if (normalized === lastCategoryRef.current) return
    lastCategoryRef.current = normalized

    const payload = buildCategoryBrowseIntentPayload(normalized, source)
    if (!payload) return

    void logSearchIntent(payload).catch(() => {})
  }, [enabled, isAuthenticated, shopCategory, source])
}

export function logSearchIntentNow(
  filters: SearchFilters,
  source: string,
  isAuthenticated: boolean,
) {
  if (!isAuthenticated) return
  const payload = buildSearchIntentPayload(filters, source)
  if (!payload) return
  void logSearchIntent(payload).catch(() => {})
}

export function logTagSearchIntentNow(
  tagSlug: string,
  source: string,
  isAuthenticated: boolean,
) {
  if (!isAuthenticated) return
  const normalized = tagSlug.trim()
  if (!normalized) return
  void logSearchIntent({
    signalType: "tag_search",
    tagSlug: normalized,
    source,
  }).catch(() => {})
}

export function logTagClickIntentNow(
  tagSlug: string,
  source: string,
  isAuthenticated: boolean,
) {
  if (!isAuthenticated) return
  const normalized = tagSlug.trim()
  if (!normalized) return
  void logSearchIntent({
    signalType: "tag_click",
    tagSlug: normalized,
    source,
  }).catch(() => {})
}
