/** Resolve seller user id for storefront links (API may send seller_id and/or nested seller). */
export function resolveSellerId(
  sellerId?: number | null,
  seller?: { id?: number } | null,
): number | undefined {
  if (typeof sellerId === "number" && sellerId > 0) return sellerId
  if (typeof seller?.id === "number" && seller.id > 0) return seller.id
  return undefined
}

export function sellerProfilePath(
  sellerId?: number | null,
  seller?: { id?: number } | null,
): string | null {
  const id = resolveSellerId(sellerId, seller)
  return id != null ? `/sellers/${id}` : null
}
