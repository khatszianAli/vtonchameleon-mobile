import { Linking } from "react-native"

import { apiHeaders, getApiBase } from "@/lib/api/http"
import type { SellerContactLink } from "@/lib/seller-contact-platforms"

export function buildTrackedContactUrl(params: {
  sellerId: number
  link: SellerContactLink
  productId?: number | null
}): string {
  const query = new URLSearchParams({
    seller_id: String(params.sellerId),
    platform: params.link.platform,
    link_id: params.link.id,
  })
  if (params.productId != null) {
    query.set("product_id", String(params.productId))
  }
  return `${getApiBase()}/api/contact/redirect?${query.toString()}`
}

/** Log click server-side (with auth when available) and open the messenger URL. */
export async function openTrackedContact(trackedUrl: string): Promise<void> {
  const response = await fetch(trackedUrl, {
    method: "GET",
    headers: apiHeaders(),
    redirect: "manual",
    credentials: "include",
  })
  const destination =
    response.headers.get("Location") ??
    (response.redirected ? response.url : null)
  if (destination) {
    await Linking.openURL(destination)
    return
  }
  if (response.ok) {
    await Linking.openURL(trackedUrl)
  }
}
