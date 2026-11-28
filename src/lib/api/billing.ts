import { apiHeaders, ensureOk, getApiBase } from "@/lib/api/http"

export type PlanCode = "start" | "growth" | "pro" | "enterprise"
export type SubscriptionStatus =
  | "pending_activation"
  | "active"
  | "pending_upgrade"
  | "pending_downgrade"
  | "pending_cancellation"
  | "grace"
  | "expired"
  | "suspended"
  | "canceled"
export type SubscriptionRequestType =
  | "new_subscription"
  | "upgrade"
  | "downgrade"
  | "cancellation"
  | "reactivation"
  | "renewal"

export interface BillingPlan {
  code: PlanCode
  title: string
  monthly_kgs: number
  product_limit: number | null
  city_limit: number | null
  analytics_days: number | null
  funnel_product_limit: number
  discovery_boost: number
  tryon_credits: number | null
  assistant_tasks_per_week: number | null
  market_insights: boolean
  csv_export: boolean
  priority_support: boolean
  queue_priority: number
  custom: boolean
  price_from: boolean
  recommended: boolean
  features: string[]
}

export interface SubscriptionRequest {
  id: number
  seller_id: number
  subscription_id: number | null
  current_plan: string | null
  requested_plan: PlanCode | null
  request_type: SubscriptionRequestType
  status: "pending" | "approved" | "rejected" | "canceled"
  requested_at: string
  effective_at: string | null
  seller_comment: string | null
  admin_comment: string | null
  invoice_reference: string | null
  reviewed_by: number | null
  reviewed_at: string | null
  seller_email: string | null
  seller_name: string | null
  seller_shop_name: string | null
}

export interface BillingUsage {
  active_products: number
  active_cities: number
  tryon_allocated: number
  tryon_used: number
  tryon_remaining: number
  tryon_period_end: string | null
}

export interface BillingStatus {
  is_seller: boolean
  subscription_id: number | null
  plan_code: PlanCode | null
  plan_title: string | null
  monthly_kgs: number | null
  status: SubscriptionStatus
  starts_at: string | null
  ends_at: string | null
  grace_ends_at: string | null
  scheduled_plan_code: PlanCode | null
  scheduled_effective_at: string | null
  product_limit: number | null
  city_limit: number | null
  analytics_days: number | null
  funnel_product_limit: number
  discovery_boost: number
  tryon_credit_limit: number | null
  assistant_tasks_per_week: number | null
  market_insights: boolean
  csv_export: boolean
  can_post_products: boolean
  can_use_tryon: boolean
  usage: BillingUsage
  pending_request: SubscriptionRequest | null
  request_history: SubscriptionRequest[]
}

export interface SubscriptionRequestPayload {
  requested_plan?: PlanCode
  request_type?: SubscriptionRequestType
  seller_comment?: string
  keep_product_ids?: number[]
  keep_city_ids?: number[]
}

export interface SuperAdminSellerSubscription {
  subscription_id: number | null
  seller_id: number
  seller_email: string
  seller_name: string
  seller_shop_name: string | null
  plan_code: PlanCode | null
  plan_title: string | null
  monthly_kgs: number | null
  status: SubscriptionStatus
  starts_at: string | null
  ends_at: string | null
  grace_ends_at: string | null
  scheduled_plan_code: PlanCode | null
  scheduled_effective_at: string | null
  invoice_reference: string | null
  admin_comment: string | null
  usage: BillingUsage
  pending_request_count: number
}

export interface SuperAdminSellerSubscriptionUpdate {
  plan_code: PlanCode
  status: SubscriptionStatus
  starts_at: string
  ends_at: string
  grace_ends_at?: string
  scheduled_plan_code?: PlanCode
  scheduled_effective_at?: string
  invoice_reference?: string
  admin_comment?: string
  reason: string
}

export interface TryOnUsageResetResult {
  seller_id: number
  subscription_id: number
  plan_code: PlanCode
  previous_usage_period_id: number | null
  new_usage_period_id: number
  previous_used: number
  allocated: number
  remaining: number
  reset_at: string
  no_op: boolean
}

export interface BulkTryOnUsageResetFailure {
  seller_id: number
  code: string
  message: string
}

export interface BulkTryOnUsageResetResult {
  batch_id: string
  eligible_count: number
  reset_count: number
  no_op_count: number
  skipped_count: number
  failed_count: number
  failures: BulkTryOnUsageResetFailure[]
}

export const BULK_TRYON_RESET_CONFIRMATION = "RESET ALL SELLER TRYON LIMITS"

export async function fetchBillingPlans(): Promise<BillingPlan[]> {
  const res = await fetch(`${getApiBase()}/api/billing/plans`, { cache: "no-store" })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function fetchBillingStatus(): Promise<BillingStatus> {
  const res = await fetch(`${getApiBase()}/api/billing/status`, {
    headers: apiHeaders(),
    cache: "no-store",
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function submitSubscriptionRequest(
  payload: SubscriptionRequestPayload,
): Promise<SubscriptionRequest> {
  const res = await fetch(`${getApiBase()}/api/billing/requests`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify(payload),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function cancelSubscriptionRequest(
  requestId: number,
): Promise<SubscriptionRequest> {
  const res = await fetch(`${getApiBase()}/api/billing/requests/${requestId}/cancel`, {
    method: "POST",
    headers: apiHeaders(true),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function fetchAdminSubscriptionRequests(
  status = "pending",
): Promise<SubscriptionRequest[]> {
  const params = new URLSearchParams({ status })
  const res = await fetch(`${getApiBase()}/api/billing/admin/requests?${params}`, {
    headers: apiHeaders(),
    cache: "no-store",
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function reviewAdminSubscriptionRequest(
  requestId: number,
  payload: {
    decision: "approve" | "reject"
    starts_at?: string
    ends_at?: string
    effective_at?: string
    admin_comment?: string
    invoice_reference?: string
  },
): Promise<SubscriptionRequest> {
  const res = await fetch(`${getApiBase()}/api/billing/admin/requests/${requestId}/review`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify(payload),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function fetchSuperAdminSellerSubscription(
  sellerId: number,
): Promise<SuperAdminSellerSubscription> {
  const res = await fetch(
    `${getApiBase()}/api/billing/admin/sellers/${sellerId}/subscription`,
    { headers: apiHeaders(), cache: "no-store" },
  )
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function putSuperAdminSellerSubscription(
  sellerId: number,
  payload: SuperAdminSellerSubscriptionUpdate,
): Promise<SuperAdminSellerSubscription> {
  const res = await fetch(
    `${getApiBase()}/api/billing/admin/sellers/${sellerId}/subscription`,
    {
      method: "PUT",
      headers: apiHeaders(true),
      body: JSON.stringify(payload),
    },
  )
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function resetSuperAdminSellerTryOnUsage(
  sellerId: number,
  payload: { reason: string; idempotency_key: string },
): Promise<TryOnUsageResetResult> {
  const res = await fetch(
    `${getApiBase()}/api/billing/admin/sellers/${sellerId}/tryon-usage/reset`,
    {
      method: "POST",
      headers: apiHeaders(true),
      body: JSON.stringify(payload),
    },
  )
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function resetAllSuperAdminSellerTryOnUsage(payload: {
  reason: string
  confirmation: typeof BULK_TRYON_RESET_CONFIRMATION
  batch_id: string
}): Promise<BulkTryOnUsageResetResult> {
  const res = await fetch(
    `${getApiBase()}/api/billing/admin/sellers/tryon-usage/reset-all`,
    {
      method: "POST",
      headers: apiHeaders(true),
      body: JSON.stringify(payload),
    },
  )
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export const PLAN_ORDER: PlanCode[] = ["start", "growth", "pro", "enterprise"]

export function comparePlans(left: PlanCode, right: PlanCode): number {
  return PLAN_ORDER.indexOf(left) - PLAN_ORDER.indexOf(right)
}
