/** Product detail & reviews URL helpers (App Router). */

export const TRY_ON_WIDGET_ID = "try-on"
export const TRY_ON_TASK_QUERY = "tryonTask"

export function productPath(productId: number | string): string {
  return `/product/${productId}`
}

/** Product page scrolled to the in-page AI try-on widget. */
export function productTryOnPath(productId: number | string): string {
  return `${productPath(productId)}#${TRY_ON_WIDGET_ID}`
}

/** Product try-on deep link that can restore a temporary task result. */
export function productTryOnResultPath(
  productId: number | string,
  taskId: string,
): string {
  const query = new URLSearchParams({ [TRY_ON_TASK_QUERY]: taskId })
  return `${productPath(productId)}?${query.toString()}#${TRY_ON_WIDGET_ID}`
}

export function productReviewsPath(productId: number | string): string {
  return `/product/${productId}/reviews`
}
