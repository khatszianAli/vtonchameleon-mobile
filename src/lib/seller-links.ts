/** Normalize seller contact fields into outbound URLs. */

export function whatsappHref(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ""
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  const digits = trimmed.replace(/\D/g, "")
  return digits ? `https://wa.me/${digits}` : ""
}

export function instagramHref(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ""
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  const handle = trimmed.replace(/^@/, "").replace(/^\//, "")
  return handle ? `https://instagram.com/${handle}` : ""
}

export function twoGisHref(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ""
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://2gis.com/${trimmed.replace(/^\//, "")}`
}

/** True when the value looks like an embeddable 2GIS widget URL. */
export function is2GisEmbedUrl(raw: string): boolean {
  const href = twoGisHref(raw)
  return /widget|embed|iframe/i.test(href)
}
