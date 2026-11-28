import type { ProductRecord } from "@/lib/api/products"
import { productImagesByColorFromRecord } from "@/lib/api/products"

/** Storefront rows suitable for AI virtual try-on (seller enabled + garment photo). */
export function isTryOnEligibleRecord(record: ProductRecord): boolean {
  if (record.is_custom_size) return false
  if (record.seller?.try_on_available === false) return false
  const imagesByColor = productImagesByColorFromRecord(record)
  return Object.values(imagesByColor).some((urls) => urls.length > 0)
}

export function pickTryOnEligibleRecords(
  records: ProductRecord[],
  limit: number,
): ProductRecord[] {
  const picked: ProductRecord[] = []
  for (const record of records) {
    if (!isTryOnEligibleRecord(record)) continue
    picked.push(record)
    if (picked.length >= limit) break
  }
  return picked
}
