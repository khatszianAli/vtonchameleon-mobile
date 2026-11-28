import type { AuthUser } from "@/lib/api/auth"
import { apiHeaders, getApiBase, ensureOk } from "@/lib/api/http"
import type { UserRole } from "@/lib/auth/roles"
import type { ChatMessage } from "@/lib/types/chat"

export type ModerationStatus =
  | "active"
  | "temporarily_banned"
  | "permanently_banned"
  | "muted"
  | "posting_blocked"

export type ReportStatus = "pending" | "resolved" | "dismissed"

export type AdminPaymentStatus = "active" | "grace_period" | "suspended"

export type AdminSubscriptionTier = "standard" | "boost" | "premium"

export interface AdminUserSubscription {
  subscription_tier: AdminSubscriptionTier
  tier_title: string
  monthly_kgs: number
  algorithm_boost: number
  queue_priority: number
  payment_status: AdminPaymentStatus
  subscription_ends_at: string | null
  grace_period_ends_at: string | null
  days_remaining: number
  shop_name: string | null
  is_seller: boolean
}

export interface AdminUserSubscriptionUpdate {
  subscription_tier?: AdminSubscriptionTier
  subscription_ends_at?: string
  extend_days?: number
  payment_status?: AdminPaymentStatus
  clear_grace?: boolean
}

export interface AdminAction {
  id: number
  admin_id: number | null
  admin_email: string | null
  admin_name: string | null
  action: string
  target_type: "user" | "report"
  target_id: number
  payload: Record<string, unknown> | null
  created_at: string
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  limit: number
  offset: number
}

export type AdminAuditLogList = PaginatedResponse<AdminAction>

export interface SystemErrorLogItem {
  id: number
  message: string
  traceback: string | null
  path: string
  method: string
  status_code: number
  error_code: string | null
  user_id: number | null
  created_at: string
}

export type AdminSystemErrorLogList = PaginatedResponse<SystemErrorLogItem>

export interface AdminOverview {
  pending_reports_count: number
  users_total: number
  sellers_total: number
  buyers_total: number
  active_subscriptions: number
  grace_period_subscriptions: number
  suspended_sellers: number
  expiring_subscriptions: number
  chat_blocked_users: number
  posting_blocked_users: number
  permanently_banned_users: number
  recent_actions_count: number
  recent_moderation_actions: number
}

export interface AdminUserListItem {
  id: number
  email: string
  name: string
  phone: string | null
  role: UserRole
  created_at: string
  is_active: boolean
  ban_expires_at: string | null
  is_chat_blocked: boolean
  is_posting_blocked: boolean
  moderation_status: ModerationStatus
  report_count: number
  active_listings_count: number
  shop_name?: string | null
  subscription_tier?: AdminSubscriptionTier | null
  subscription_ends_at?: string | null
  payment_status?: AdminPaymentStatus | null
}

export interface AdminReportUserBrief {
  id: number
  name: string
  email: string
  shop_name?: string | null
}

export interface AdminStoreReport {
  id: number
  room_id: number | null
  reason: string
  description: string | null
  admin_notes: string | null
  status: ReportStatus
  created_at: string
  reporter: AdminReportUserBrief
  reported_store: AdminReportUserBrief
}

export interface AdminUsersQuery {
  limit?: number
  offset?: number
  role?: UserRole
  moderation_status?: ModerationStatus
  payment_status?: AdminPaymentStatus
}

export interface AdminUserDetail extends AdminUserListItem {
  reports_received: AdminStoreReport[]
}

export interface AdminUserModerationPayload {
  role?: UserRole
  new_password?: string
  permanent_ban?: boolean
  temporary_ban_until?: string | null
  unban?: boolean
  is_chat_blocked?: boolean
  is_posting_blocked?: boolean
}

export interface AdminChatRoomBrief {
  id: number
  buyer_id: number
  buyer_name: string
  buyer_email: string
  seller_id: number
  seller_name: string
  seller_email: string
  seller_shop_name?: string | null
  updated_at: string
}

export interface AdminProductListItem {
  id: number
  name: string
  description: string
  price: string
  currency: string
  stock: number
  category: string
  shop_category: string
  brand: string
  is_active: boolean
  seller_id: number
  seller: {
    id: number
    name: string
    email: string
    shop_name?: string | null
  }
  image_url: string
  created_at: string
  updated_at: string
}

export async function fetchAdminOverview(): Promise<AdminOverview> {
  const res = await fetch(`${getApiBase()}/api/admin/overview`, {
    headers: apiHeaders(),
    cache: "no-store",
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function fetchAdminUsers(
  search?: string,
  params?: AdminUsersQuery,
): Promise<PaginatedResponse<AdminUserListItem>> {
  const qs = new URLSearchParams()
  if (search?.trim()) qs.set("search", search.trim())
  if (params?.limit != null) qs.set("limit", String(params.limit))
  if (params?.offset != null) qs.set("offset", String(params.offset))
  if (params?.role) qs.set("role", params.role)
  if (params?.moderation_status) qs.set("moderation_status", params.moderation_status)
  if (params?.payment_status) qs.set("payment_status", params.payment_status)
  const query = qs.toString()
  const res = await fetch(`${getApiBase()}/api/admin/users${query ? `?${query}` : ""}`, {
    headers: apiHeaders(),
    cache: "no-store",
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function fetchAdminUserChatRooms(
  userId: number,
): Promise<AdminChatRoomBrief[]> {
  const res = await fetch(`${getApiBase()}/api/admin/users/${userId}/chat-rooms`, {
    headers: apiHeaders(),
    cache: "no-store",
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function postAdminUserWarn(
  userId: number,
  payload: { reason: string },
): Promise<{ message_id: number; room_id: number }> {
  const res = await fetch(`${getApiBase()}/api/admin/users/${userId}/warn`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify(payload),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function fetchAdminProducts(
  search?: string,
  params?: { limit?: number; offset?: number },
): Promise<PaginatedResponse<AdminProductListItem>> {
  const qs = new URLSearchParams()
  if (search?.trim()) qs.set("q", search.trim())
  if (params?.limit != null) qs.set("limit", String(params.limit))
  if (params?.offset != null) qs.set("offset", String(params.offset))
  const query = qs.toString()
  const res = await fetch(`${getApiBase()}/api/admin/products${query ? `?${query}` : ""}`, {
    headers: apiHeaders(),
    cache: "no-store",
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function fetchAdminUserDetail(userId: number): Promise<AdminUserDetail> {
  const res = await fetch(`${getApiBase()}/api/admin/users/${userId}`, {
    headers: apiHeaders(),
    cache: "no-store",
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function fetchAdminUserSubscription(
  userId: number,
): Promise<AdminUserSubscription> {
  const res = await fetch(`${getApiBase()}/api/admin/users/${userId}/subscription`, {
    headers: apiHeaders(),
    cache: "no-store",
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function patchAdminUserSubscription(
  userId: number,
  body: AdminUserSubscriptionUpdate,
): Promise<AdminUserSubscription> {
  const res = await fetch(`${getApiBase()}/api/admin/users/${userId}/subscription`, {
    method: "PATCH",
    headers: apiHeaders(true),
    body: JSON.stringify(body),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function patchAdminUserModeration(
  userId: number,
  payload: AdminUserModerationPayload,
): Promise<AdminUserDetail> {
  const res = await fetch(`${getApiBase()}/api/admin/users/${userId}/moderation`, {
    method: "PATCH",
    headers: apiHeaders(true),
    body: JSON.stringify(payload),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function fetchAdminRoomMessages(roomId: number): Promise<ChatMessage[]> {
  const res = await fetch(`${getApiBase()}/api/admin/rooms/${roomId}/messages`, {
    headers: apiHeaders(),
    cache: "no-store",
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function fetchAdminReports(
  status?: ReportStatus,
  params?: { limit?: number; offset?: number },
): Promise<PaginatedResponse<AdminStoreReport>> {
  const qs = new URLSearchParams()
  if (status) qs.set("status", status)
  if (params?.limit != null) qs.set("limit", String(params.limit))
  if (params?.offset != null) qs.set("offset", String(params.offset))
  const query = qs.toString()
  const res = await fetch(
    `${getApiBase()}/api/admin/reports${query ? `?${query}` : ""}`,
    { headers: apiHeaders(), cache: "no-store" },
  )
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function patchAdminReport(
  reportId: number,
  body: { status?: "resolved" | "dismissed"; admin_notes?: string },
): Promise<AdminStoreReport> {
  const res = await fetch(`${getApiBase()}/api/admin/reports/${reportId}`, {
    method: "PATCH",
    headers: apiHeaders(true),
    body: JSON.stringify(body),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

/** @deprecated Use patchAdminReport */
export async function patchAdminReportStatus(
  reportId: number,
  status: "resolved" | "dismissed",
): Promise<AdminStoreReport> {
  return patchAdminReport(reportId, { status })
}

export async function searchAdminUserByEmail(email: string): Promise<AuthUser> {
  const params = new URLSearchParams({ email: email.trim() })
  const res = await fetch(`${getApiBase()}/api/admin/users/search?${params}`, {
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  const data = (await res.json()) as { user: AuthUser }
  return data.user
}

export async function fetchAdminAuditLog(params?: {
  target_type?: string
  target_id?: number
  action?: string
  admin_id?: number
  limit?: number
  offset?: number
}): Promise<AdminAuditLogList> {
  const search = new URLSearchParams()
  if (params?.target_type) search.set("target_type", params.target_type)
  if (params?.target_id != null) search.set("target_id", String(params.target_id))
  if (params?.action) search.set("action", params.action)
  if (params?.admin_id != null) search.set("admin_id", String(params.admin_id))
  if (params?.limit != null) search.set("limit", String(params.limit))
  if (params?.offset != null) search.set("offset", String(params.offset))
  const qs = search.toString()
  const res = await fetch(
    `${getApiBase()}/api/admin/audit-log${qs ? `?${qs}` : ""}`,
    { headers: apiHeaders(), cache: "no-store" },
  )
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function fetchAdminSystemErrors(params?: {
  limit?: number
  offset?: number
}): Promise<AdminSystemErrorLogList> {
  const search = new URLSearchParams()
  if (params?.limit != null) search.set("limit", String(params.limit))
  if (params?.offset != null) search.set("offset", String(params.offset))
  const qs = search.toString()
  const res = await fetch(
    `${getApiBase()}/api/admin/system-errors${qs ? `?${qs}` : ""}`,
    { headers: apiHeaders(), cache: "no-store" },
  )
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function patchAdminUserRole(
  userId: number,
  role: UserRole,
): Promise<AuthUser> {
  const res = await fetch(`${getApiBase()}/api/admin/users/${userId}/role`, {
    method: "PATCH",
    headers: apiHeaders(true),
    body: JSON.stringify({ role }),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export interface AdminStaffMember {
  id: number
  email: string
  name: string
  role: UserRole
  is_active: boolean
  created_at: string
}

export async function fetchStaffAccounts(): Promise<AdminStaffMember[]> {
  const res = await fetch(`${getApiBase()}/api/admin/staff`, {
    headers: apiHeaders(),
    cache: "no-store",
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function patchStaffRole(
  userId: number,
  role: UserRole,
): Promise<AdminStaffMember> {
  const res = await fetch(`${getApiBase()}/api/admin/staff/${userId}/role`, {
    method: "PATCH",
    headers: apiHeaders(true),
    body: JSON.stringify({ role }),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}
