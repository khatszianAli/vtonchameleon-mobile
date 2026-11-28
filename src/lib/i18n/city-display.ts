import { getUiLocale } from "@/lib/i18n/locale"

/**
 * Russian display names for marketplace cities.
 * API may return localized or Latin names; normalize known cities for UI.
 */
const CITY_DISPLAY_RU: Record<string, string> = {
  бишкек: "Бишкек",
  bishkek: "Бишкек",
  ош: "Ош",
  osh: "Ош",
  "джалал-абад": "Джалал-Абад",
  "jalal-abad": "Джалал-Абад",
  "кара-кол": "Каракол",
  karakol: "Каракол",
  "кара балта": "Кара-Балта",
  "kara-balta": "Кара-Балта",
  нарын: "Нарын",
  naryn: "Нарын",
  токмок: "Токмок",
  tokmok: "Токмок",
  талас: "Талас",
  talas: "Талас",
}

/** English names (the website gets these from Google Translate; the app has real EN copy). */
const CITY_DISPLAY_EN: Record<string, string> = {
  Бишкек: "Bishkek",
  Ош: "Osh",
  "Джалал-Абад": "Jalal-Abad",
  Каракол: "Karakol",
  "Кара-Балта": "Kara-Balta",
  Нарын: "Naryn",
  Токмок: "Tokmok",
  Талас: "Talas",
}

export function displayCityName(name: string | null | undefined): string {
  if (!name?.trim()) return ""
  const normalized = name.trim().toLowerCase()
  const ru = CITY_DISPLAY_RU[normalized] ?? name.trim()
  return getUiLocale() === "en" ? (CITY_DISPLAY_EN[ru] ?? ru) : ru
}

export function localizeCity<T extends { name: string; slug?: string }>(city: T): T {
  return { ...city, name: displayCityName(city.name) }
}

export function localizeCities<T extends { name: string; slug?: string }>(
  cities: T[],
): T[] {
  return cities.map(localizeCity)
}
