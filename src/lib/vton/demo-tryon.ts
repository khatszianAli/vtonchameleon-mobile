import type { Product } from "@/lib/types/vton"

/** Simulated GPU inference delay for grant/demo reviewers. */
export const DEMO_TRY_ON_DELAY_MS = 2000

/** Grant demo — reliable public assets (no local /static dependency). */
export const DEMO_TRY_ON_BEFORE_URL =
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=600&auto=format&fit=crop"

export const DEMO_TRY_ON_AFTER_URL =
  "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=600&auto=format&fit=crop"

/** First item in any catalog list is the grant demo SKU. */
export function getFirstCatalogProductId(products: Product[]): number | undefined {
  return products[0]?.id
}

export function isDemoTryOnProduct(
  productId: number | null | undefined,
  firstCatalogProductId: number | undefined,
): boolean {
  if (productId == null || firstCatalogProductId == null) return false
  return productId === firstCatalogProductId
}

/** Pre-baked before/after assets for demo mode (no A100 required). */
export function getDemoTryOnAssets(garmentImageUrl: string) {
  return {
    beforeUrl: DEMO_TRY_ON_BEFORE_URL,
    afterUrl: DEMO_TRY_ON_AFTER_URL,
    garmentUrl: garmentImageUrl,
  }
}

export async function runDemoTryOnMock(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, DEMO_TRY_ON_DELAY_MS))
}
