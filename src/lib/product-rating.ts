export const MAX_PRODUCT_RATING = 5

export function normalizeProductReviewCount(reviewCount: number): number {
  if (!Number.isFinite(reviewCount)) return 0
  return Math.max(0, Math.floor(reviewCount))
}

export function normalizeProductRating(rating: number): number {
  if (!Number.isFinite(rating)) return 0
  return Math.min(MAX_PRODUCT_RATING, Math.max(0, rating))
}

export function hasProductReviews(reviewCount: number): boolean {
  return normalizeProductReviewCount(reviewCount) > 0
}
