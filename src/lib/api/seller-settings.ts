import { appendUpload, type UploadFile } from "@/lib/upload-file"
import type { City } from "@/lib/types/city"
import type { SellerContactLink } from "@/lib/seller-contact-platforms"
import type {
  StoreSizeTemplate,
  StoreSizeTemplateInput,
} from "@/lib/api/store-size-templates"
import { apiHeaders, getApiBase, ensureOk } from "@/lib/api/http"

export interface SellerSettings {
  shop_name: string | null
  shop_description: string | null
  avatar_url: string | null
  provides_delivery: boolean
  instagram: string | null
  whatsapp: string | null
  location_2gis: string | null
  contact_links: SellerContactLink[]
  city_ids: number[]
  cities: City[]
  /** Legacy primary city (first in city_ids). */
  city_id: number | null
  city: City | null
  size_templates: StoreSizeTemplate[]
  shop_clothing_category: string | null
}

export interface SellerSettingsUpdatePayload {
  shop_name?: string | null
  shop_description?: string | null
  avatar_url?: string | null
  provides_delivery?: boolean
  instagram?: string | null
  whatsapp?: string | null
  location_2gis?: string | null
  contact_links?: SellerContactLink[]
  city_ids?: number[]
  /** @deprecated Use city_ids */
  city_id?: number | null
  size_templates?: StoreSizeTemplateInput[]
}

export interface SellerAvatarUploadResult {
  avatar_url: string
}

export async function fetchSellerSettings(): Promise<SellerSettings> {
  const res = await fetch(`${getApiBase()}/api/seller/settings`, {
    headers: apiHeaders(),
    cache: "no-store",
  })
  if (!res.ok) {
    await ensureOk(res)
  }
  return res.json()
}

export async function patchSellerSettings(
  payload: SellerSettingsUpdatePayload,
): Promise<SellerSettings> {
  const res = await fetch(`${getApiBase()}/api/seller/settings`, {
    method: "PATCH",
    headers: apiHeaders(true),
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    await ensureOk(res)
  }
  return res.json()
}

export async function uploadSellerAvatar(file: UploadFile): Promise<SellerAvatarUploadResult> {
  const form = new FormData()
  await appendUpload(form, "file", file)

  const res = await fetch(`${getApiBase()}/api/seller/avatar`, {
    method: "POST",
    headers: apiHeaders(),
    body: form,
  })
  if (!res.ok) {
    await ensureOk(res)
  }
  return res.json()
}
