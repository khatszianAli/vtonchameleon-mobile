import type { SellerSettings } from "@/lib/api/seller-settings"
import {
  mapApiContactLinks,
  resolveSellerContactLinks,
} from "@/lib/seller-contact-platforms"
import { t } from "@/lib/i18n/strings"

export interface SellerChecklistItem {
  id: string
  label: string
  completed: boolean
  ctaLabel: string
  href: string
  optional?: boolean
}

export interface SellerProfileCompleteness {
  items: SellerChecklistItem[]
  requiredCompleted: number
  requiredTotal: number
  percent: number
}

const SHOP_SETTINGS = "/admin/settings?tab=shop"

function hasStoreLogo(settings: SellerSettings): boolean {
  return Boolean(settings.avatar_url?.trim())
}

function hasStoreName(settings: SellerSettings): boolean {
  return Boolean(settings.shop_name?.trim())
}

function hasStoreDescription(settings: SellerSettings): boolean {
  return Boolean(settings.shop_description?.trim())
}

function hasOperatingCity(settings: SellerSettings): boolean {
  if (settings.city_ids?.length) return true
  if (settings.city?.id) return true
  return Boolean(settings.city_id)
}

function hasContactMethod(settings: SellerSettings): boolean {
  const links = resolveSellerContactLinks({
    contactLinks: mapApiContactLinks(settings.contact_links),
    whatsapp: settings.whatsapp,
    instagram: settings.instagram,
    location2gis: settings.location_2gis,
  })
  return links.some((link) => link.url.trim().length > 0)
}

export function buildSellerProfileCompleteness(
  settings: SellerSettings,
  productCount: number,
): SellerProfileCompleteness {
  const items: SellerChecklistItem[] = [
    {
      id: "logo",
      label: t.checklistStoreLogo,
      completed: hasStoreLogo(settings),
      ctaLabel: t.checklistAddLogo,
      href: SHOP_SETTINGS,
    },
    {
      id: "name",
      label: t.checklistStoreName,
      completed: hasStoreName(settings),
      ctaLabel: t.checklistFillName,
      href: SHOP_SETTINGS,
    },
    {
      id: "description",
      label: t.checklistStoreDescription,
      completed: hasStoreDescription(settings),
      ctaLabel: t.checklistFillDescription,
      href: SHOP_SETTINGS,
    },
    {
      id: "cities",
      label: t.checklistOperatingCities,
      completed: hasOperatingCity(settings),
      ctaLabel: t.checklistSelectCity,
      href: SHOP_SETTINGS,
    },
    {
      id: "contacts",
      label: t.checklistStoreContacts,
      completed: hasContactMethod(settings),
      ctaLabel: t.checklistAddContact,
      href: SHOP_SETTINGS,
    },
    {
      id: "products",
      label: t.checklistFirstProduct,
      completed: productCount > 0,
      ctaLabel: t.checklistAddProduct,
      href: "/admin/products",
    },
    {
      id: "delivery",
      label: t.checklistDelivery,
      completed: Boolean(settings.provides_delivery),
      ctaLabel: t.checklistConfigureDelivery,
      href: SHOP_SETTINGS,
    },
    {
      id: "size_templates",
      label: t.checklistSizeTemplates,
      completed: (settings.size_templates?.length ?? 0) > 0,
      ctaLabel: t.checklistAddSizeTemplates,
      href: SHOP_SETTINGS,
      optional: true,
    },
  ]

  const required = items.filter((item) => !item.optional)
  const requiredCompleted = required.filter((item) => item.completed).length
  const requiredTotal = required.length
  const percent =
    requiredTotal === 0
      ? 100
      : Math.round((requiredCompleted / requiredTotal) * 100)

  return {
    items,
    requiredCompleted,
    requiredTotal,
    percent,
  }
}
