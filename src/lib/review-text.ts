const EMPTY_REVIEW_TEXT = "No written comment"

/** Whether a review has user-visible text for the public feed. */
export function hasVisibleReviewText(body: string | null | undefined): boolean {
  const trimmed = (body ?? "").trim()
  if (!trimmed) return false
  if (trimmed === EMPTY_REVIEW_TEXT) return false
  return true
}
