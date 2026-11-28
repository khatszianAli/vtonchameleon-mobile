import type { SellerProfile } from "@/lib/types/vton"
import { getUiLocale } from "@/lib/i18n/locale"
import { t } from "@/lib/i18n/strings"

export const NEW_SELLER_WINDOW_DAYS = 90

const DAY_IN_MS = 24 * 60 * 60 * 1000

function parseStoreCreatedAt(createdAt?: string | null): Date | null {
  if (!createdAt) return null
  const date = new Date(createdAt)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatStoreFollowerCount(count: number): string {
  return t.storeFollowerCount(count)
}

export function formatStoreCreatedAt(createdAt?: string | null): string | null {
  const date = parseStoreCreatedAt(createdAt)
  if (!date || date.getTime() > Date.now()) return null
  return date.toLocaleDateString(getUiLocale() === "en" ? "en-US" : "ru-RU", {
    month: "long",
    year: "numeric",
  })
}

export function isNewSeller(
  createdAt?: string | null,
  now: Date = new Date(),
): boolean {
  const created = parseStoreCreatedAt(createdAt)
  const nowTime = now.getTime()
  if (!created || Number.isNaN(nowTime)) return false

  const ageInMs = nowTime - created.getTime()
  return ageInMs >= 0 && ageInMs <= NEW_SELLER_WINDOW_DAYS * DAY_IN_MS
}

export function hasStoreContacts(seller: SellerProfile): boolean {
  const links = seller.contactLinks ?? []
  if (links.some((link) => link.url.trim())) return true
  return Boolean(
    seller.whatsapp?.trim() ||
      seller.instagram?.trim() ||
      seller.location2gis?.trim(),
  )
}
