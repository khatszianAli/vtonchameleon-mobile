import { resolveAssetUrl } from "@/lib/api/http"

export const DEFAULT_COLOR_KEY = "Default"

export type ImagesByColor = Record<string, string[]>

export function parseImagesByColor(raw: unknown): ImagesByColor {
  if (!raw || typeof raw !== "object") {
    return { [DEFAULT_COLOR_KEY]: [] }
  }
  if (Array.isArray(raw)) {
    const urls = raw
      .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
      .map((item) => resolveAssetUrl(item.trim()))
    return { [DEFAULT_COLOR_KEY]: urls }
  }
  const result: ImagesByColor = {}
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const name = key.trim() || DEFAULT_COLOR_KEY
    if (Array.isArray(value)) {
      const urls = value
        .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
        .map((item) => resolveAssetUrl(item.trim()))
      if (urls.length > 0) {
        result[name] = urls
      }
    }
  }
  return Object.keys(result).length > 0 ? result : { [DEFAULT_COLOR_KEY]: [] }
}

export function colorNamesFromMap(map: ImagesByColor): string[] {
  const keys = Object.keys(map).filter((k) => map[k]?.length)
  if (keys.length > 0) return keys
  return Object.keys(map).length > 0 ? Object.keys(map) : [DEFAULT_COLOR_KEY]
}

export function imagesForColor(map: ImagesByColor, colorName: string): string[] {
  const urls = map[colorName]
  if (urls?.length) return urls
  return map[DEFAULT_COLOR_KEY] ?? []
}

export function primaryImageFromMap(map: ImagesByColor): string {
  const names = colorNamesFromMap(map)
  const first = imagesForColor(map, names[0])
  return first[0] ?? resolveAssetUrl("/images/product-1.jpg")
}

export function flattenImagesMap(map: ImagesByColor): string[] {
  const names = colorNamesFromMap(map)
  for (const name of names) {
    const urls = map[name]
    if (urls?.length) return urls
  }
  return [primaryImageFromMap(map)]
}
