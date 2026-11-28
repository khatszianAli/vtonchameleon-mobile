import { apiHeaders, getApiBase, ensureOk } from "@/lib/api/http"
import type { PaginatedResponse } from "@/lib/api/admin"

export type BugReportStatus = "new" | "in_progress" | "resolved" | "closed"

export interface BugReport {
  id: number
  user_id: number | null
  email: string
  title: string
  description: string
  page_url: string | null
  status: BugReportStatus
  admin_notes?: string | null
  reporter_name?: string | null
  created_at: string
  updated_at?: string
}

export interface BugReportCreate {
  title: string
  description: string
  page_url?: string
  email?: string
}

export async function submitBugReport(payload: BugReportCreate): Promise<BugReport> {
  const res = await fetch(`${getApiBase()}/api/bug-reports`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify(payload),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function fetchAdminBugReports(params?: {
  status?: BugReportStatus
  limit?: number
  offset?: number
}): Promise<PaginatedResponse<BugReport>> {
  const search = new URLSearchParams()
  if (params?.status) search.set("status", params.status)
  if (params?.limit != null) search.set("limit", String(params.limit))
  if (params?.offset != null) search.set("offset", String(params.offset))
  const qs = search.toString()
  const res = await fetch(
    `${getApiBase()}/api/admin/bug-reports${qs ? `?${qs}` : ""}`,
    { headers: apiHeaders(), cache: "no-store" },
  )
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function patchAdminBugReport(
  reportId: number,
  payload: { status?: BugReportStatus; admin_notes?: string },
): Promise<BugReport> {
  const res = await fetch(`${getApiBase()}/api/admin/bug-reports/${reportId}`, {
    method: "PATCH",
    headers: apiHeaders(true),
    body: JSON.stringify(payload),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}
