import { kv } from "@/lib/storage/kv"
import type { SelectedCity } from "@/lib/types/city"

/** Same key as the website (cookie/localStorage there, kv-store here). */
export const CITY_STORAGE_KEY = "vton_selected_city"

function isValidCity(value: unknown): value is SelectedCity {
  if (!value || typeof value !== "object") return false
  const row = value as Record<string, unknown>
  return (
    typeof row.id === "number" &&
    Number.isFinite(row.id) &&
    typeof row.name === "string" &&
    row.name.trim().length > 0 &&
    typeof row.slug === "string" &&
    row.slug.trim().length > 0
  )
}

export function parseStoredCity(raw: string | null | undefined): SelectedCity | null {
  if (!raw?.trim()) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isValidCity(parsed)) return null
    return { id: parsed.id, name: parsed.name.trim(), slug: parsed.slug.trim() }
  } catch {
    return null
  }
}

export function readPersistedCity(): SelectedCity | null {
  return parseStoredCity(kv.get(CITY_STORAGE_KEY))
}

export function persistCity(city: SelectedCity): void {
  kv.set(CITY_STORAGE_KEY, JSON.stringify(city))
}

export function clearPersistedCity(): void {
  kv.remove(CITY_STORAGE_KEY)
}
