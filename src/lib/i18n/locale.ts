import { DEFAULT_ACTIVE_LANGUAGE, STORAGE_KEY } from "@/lib/google-translate/constants"
import { kv } from "@/lib/storage/kv"

export type UiLocale = "ru" | "en"

export const SITE_LANGUAGES = [
  { code: "ru" as const, label: "Russian", nativeLabel: "Русский" },
  { code: "en" as const, label: "English", nativeLabel: "English" },
]

type Listener = (locale: UiLocale) => void
const listeners = new Set<Listener>()

function readStored(): UiLocale {
  return kv.get(STORAGE_KEY) === "en" ? "en" : (DEFAULT_ACTIVE_LANGUAGE as UiLocale)
}

let current: UiLocale = readStored()

/** Native app has no SSR, so the stored preference is applied immediately. */
export function getUiLocale(): UiLocale {
  return current
}

export function getStoredUiLocale(): UiLocale {
  return current
}

export function setUiLocale(locale: UiLocale): void {
  current = locale
  kv.set(STORAGE_KEY, locale)
  listeners.forEach((listener) => listener(locale))
}

export function subscribeUiLocale(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function findSiteLanguage(code: string) {
  return SITE_LANGUAGES.find((lang) => lang.code === code)
}
