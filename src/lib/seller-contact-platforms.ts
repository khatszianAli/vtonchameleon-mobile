import type { LucideIcon } from "lucide-react-native"
import {
  Globe,
  Camera as Instagram,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from "lucide-react-native"
import {
  instagramHref,
  is2GisEmbedUrl,
  twoGisHref,
  whatsappHref,
} from "@/lib/seller-links"

export type SellerContactPlatform =
  | "whatsapp"
  | "telegram"
  | "instagram"
  | "website"
  | "phone"
  | "location_2gis"
  | "custom"

export interface SellerContactLink {
  id: string
  platform: SellerContactPlatform | string
  label?: string | null
  url: string
}

export const CONTACT_PLATFORM_OPTIONS: {
  value: SellerContactPlatform
  label: string
}[] = [
  { value: "whatsapp", label: "WhatsApp" },
  { value: "telegram", label: "Telegram" },
  { value: "instagram", label: "Instagram" },
  { value: "website", label: "Website" },
  { value: "phone", label: "Phone" },
  { value: "location_2gis", label: "2GIS" },
  { value: "custom", label: "Other" },
]

export function defaultLabelForPlatform(platform: string): string {
  return (
    CONTACT_PLATFORM_OPTIONS.find((o) => o.value === platform)?.label ?? "Contact"
  )
}

export function contactHref(link: SellerContactLink): string {
  const raw = link.url.trim()
  if (!raw) return ""
  switch (link.platform) {
    case "whatsapp":
      return whatsappHref(raw)
    case "instagram":
      return instagramHref(raw)
    case "location_2gis":
      return twoGisHref(raw)
    case "telegram": {
      if (/^https?:\/\//i.test(raw)) return raw
      const handle = raw.replace(/^@/, "").replace(/^t\.me\//i, "")
      return handle ? `https://t.me/${handle}` : ""
    }
    case "phone": {
      if (/^https?:\/\//i.test(raw)) return raw
      const digits = raw.replace(/\D/g, "")
      return digits ? `tel:+${digits}` : ""
    }
    case "website":
      return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
    default:
      return /^https?:\/\//i.test(raw) ? raw : raw.includes("@") ? `mailto:${raw}` : `https://${raw}`
  }
}

export function contactDisplayLabel(link: SellerContactLink): string {
  return link.label?.trim() || defaultLabelForPlatform(link.platform)
}

export function contactIcon(platform: string): LucideIcon {
  switch (platform) {
    case "whatsapp":
      return MessageCircle
    case "telegram":
      return Send
    case "instagram":
      return Instagram
    case "phone":
      return Phone
    case "location_2gis":
      return MapPin
    case "website":
      return Globe
    default:
      return Globe
  }
}

export function contactButtonClass(platform: string): string {
  switch (platform) {
    case "whatsapp":
      return "bg-[#25D366] text-white hover:bg-[#1ebe57]"
    case "telegram":
      return "bg-[#229ED9] text-white hover:bg-[#1a8bc4]"
    case "instagram":
      return "bg-gradient-to-r from-purple-600 to-pink-500 text-white hover:opacity-90"
    default:
      return ""
  }
}

export function find2GisEmbedLink(links: SellerContactLink[]): SellerContactLink | null {
  for (const link of links) {
    if (link.platform === "location_2gis" && is2GisEmbedUrl(link.url)) {
      return link
    }
  }
  return null
}

export function newContactLink(): SellerContactLink {
  return {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`.slice(0, 12),
    platform: "whatsapp",
    label: "WhatsApp",
    url: "",
  }
}

export function mapApiContactLinks(
  links?: { id: string; platform: string; label?: string | null; url: string }[] | null,
): SellerContactLink[] {
  if (!links?.length) return []
  return links.map((l) => ({
    id: l.id,
    platform: l.platform as SellerContactPlatform,
    label: l.label ?? null,
    url: l.url,
  }))
}

export function legacyLinksFromSeller(seller: {
  whatsapp?: string | null
  instagram?: string | null
  location2gis?: string | null
}): SellerContactLink[] {
  const out: SellerContactLink[] = []
  if (seller.whatsapp?.trim()) {
    out.push({
      id: "legacy-wa",
      platform: "whatsapp",
      label: "WhatsApp",
      url: seller.whatsapp.trim(),
    })
  }
  if (seller.instagram?.trim()) {
    out.push({
      id: "legacy-ig",
      platform: "instagram",
      label: "Instagram",
      url: seller.instagram.trim(),
    })
  }
  if (seller.location2gis?.trim()) {
    out.push({
      id: "legacy-2gis",
      platform: "location_2gis",
      label: "2GIS",
      url: seller.location2gis.trim(),
    })
  }
  return out
}

export function resolveSellerContactLinks(seller: {
  contactLinks?: SellerContactLink[]
  whatsapp?: string | null
  instagram?: string | null
  location2gis?: string | null
}): SellerContactLink[] {
  if (seller.contactLinks && seller.contactLinks.length > 0) {
    return seller.contactLinks
  }
  return legacyLinksFromSeller(seller)
}
