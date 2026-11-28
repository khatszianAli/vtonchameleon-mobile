import { apiHeaders, getApiBase, ensureOk } from "@/lib/api/http"

export interface ReviewAuthor {
  id: number
  name: string
  role: string
}

export interface ReviewComment {
  id: number
  review_id: number
  user_id: number
  parent_id: number | null
  body: string
  author: ReviewAuthor
  like_count: number
  liked_by_viewer: boolean
  created_at: string
  updated_at: string
  can_edit: boolean
  can_delete: boolean
  replies: ReviewComment[]
}

export interface ProductReview {
  id: number
  product_id: number
  user_id: number
  rating: number
  body: string
  author: ReviewAuthor
  like_count: number
  liked_by_viewer: boolean
  created_at: string
  updated_at: string
  can_edit: boolean
  can_delete: boolean
  comments: ReviewComment[]
}

export interface LikeToggleResult {
  liked: boolean
  like_count: number
}

export interface ProductReviewsPage {
  items: ProductReview[]
  average_rating: number
  review_count: number
  current_user_review_id: number | null
}

export async function fetchProductReviews(productId: number): Promise<ProductReviewsPage> {
  const res = await fetch(`${getApiBase()}/api/products/${productId}/reviews`, {
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function submitProductReview(
  productId: number,
  payload: { rating: number; body: string },
): Promise<ProductReview> {
  const res = await fetch(`${getApiBase()}/api/products/${productId}/reviews`, {
    method: "POST",
    headers: { ...apiHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function updateProductReview(
  productId: number,
  reviewId: number,
  payload: { rating?: number; body?: string },
): Promise<ProductReview> {
  const res = await fetch(`${getApiBase()}/api/products/${productId}/reviews/${reviewId}`, {
    method: "PUT",
    headers: { ...apiHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function deleteProductReview(productId: number, reviewId: number): Promise<void> {
  const res = await fetch(`${getApiBase()}/api/products/${productId}/reviews/${reviewId}`, {
    method: "DELETE",
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
}

export async function createReviewComment(
  productId: number,
  reviewId: number,
  payload: { body: string; parent_id?: number | null },
): Promise<ReviewComment> {
  const res = await fetch(
    `${getApiBase()}/api/products/${productId}/reviews/${reviewId}/comments`,
    {
      method: "POST",
      headers: { ...apiHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  )
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function updateReviewComment(
  productId: number,
  reviewId: number,
  commentId: number,
  body: string,
): Promise<ReviewComment> {
  const res = await fetch(
    `${getApiBase()}/api/products/${productId}/reviews/${reviewId}/comments/${commentId}`,
    {
      method: "PUT",
      headers: { ...apiHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ body }),
    },
  )
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function deleteReviewComment(
  productId: number,
  reviewId: number,
  commentId: number,
): Promise<void> {
  const res = await fetch(
    `${getApiBase()}/api/products/${productId}/reviews/${reviewId}/comments/${commentId}`,
    {
      method: "DELETE",
      headers: apiHeaders(),
    },
  )
  if (!res.ok) await ensureOk(res)
}

export async function toggleProductReviewLike(
  productId: number,
  reviewId: number,
): Promise<LikeToggleResult> {
  const res = await fetch(
    `${getApiBase()}/api/products/${productId}/reviews/${reviewId}/like`,
    { method: "POST", headers: apiHeaders() },
  )
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function toggleProductReviewCommentLike(
  productId: number,
  reviewId: number,
  commentId: number,
): Promise<LikeToggleResult> {
  const res = await fetch(
    `${getApiBase()}/api/products/${productId}/reviews/${reviewId}/comments/${commentId}/like`,
    { method: "POST", headers: apiHeaders() },
  )
  if (!res.ok) await ensureOk(res)
  return res.json()
}
