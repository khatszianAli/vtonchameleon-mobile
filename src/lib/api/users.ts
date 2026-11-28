import { appendUpload, type UploadFile } from "@/lib/upload-file"
import type { AuthUser } from "@/lib/api/auth"
import { apiHeaders, getApiBase, ensureOk } from "@/lib/api/http"

export async function fetchCurrentUser(): Promise<AuthUser> {
  const res = await fetch(`${getApiBase()}/api/users/me`, {
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function updateProfile(payload: {
  name?: string
  email?: string
  phone?: string
  delivery_address?: string
  instagram?: string
  whatsapp?: string
  location_2gis?: string
  shop_name?: string
  shop_description?: string
  email_notifications_enabled?: boolean
  email_marketing_enabled?: boolean
  default_size_top?: string
  default_size_bottom?: string
  default_size_shoes?: string
}): Promise<AuthUser> {
  const res = await fetch(`${getApiBase()}/api/users/me`, {
    method: "PUT",
    headers: apiHeaders(true),
    body: JSON.stringify(payload),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export interface UserAvatarUploadResult {
  avatar_url: string
}

export async function uploadUserAvatar(file: UploadFile): Promise<UserAvatarUploadResult> {
  const form = new FormData()
  await appendUpload(form, "file", file)

  const res = await fetch(`${getApiBase()}/api/users/me/avatar`, {
    method: "POST",
    headers: apiHeaders(),
    body: form,
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export interface EmailActionResponse {
  message: string
  expires_in_seconds?: number
}

export async function requestEmailChange(new_email: string): Promise<EmailActionResponse> {
  const res = await fetch(`${getApiBase()}/api/users/me/change-email/request`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify({ new_email }),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function confirmEmailChange(params: {
  new_email: string
  code: string
}): Promise<AuthUser> {
  const res = await fetch(`${getApiBase()}/api/users/me/change-email/confirm`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify(params),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export interface AuthSessionRecord {
  id: number
  user_agent: string
  ip_address: string
  created_at: string
  last_seen_at: string
  is_current: boolean
}

export interface OAuthAccountRecord {
  provider: string
  created_at: string
}

export interface AccountActionResponse {
  message: string
}

export interface OAuthLinkStartResponse {
  authorize_url: string
}

export async function fetchAuthSessions(): Promise<AuthSessionRecord[]> {
  const res = await fetch(`${getApiBase()}/api/users/me/sessions`, {
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function revokeAuthSession(sessionId: number): Promise<AccountActionResponse> {
  const res = await fetch(`${getApiBase()}/api/users/me/sessions/${sessionId}`, {
    method: "DELETE",
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function revokeAllAuthSessions(params: {
  current_password: string
}): Promise<AccountActionResponse> {
  const res = await fetch(`${getApiBase()}/api/users/me/sessions`, {
    method: "DELETE",
    headers: apiHeaders(true),
    body: JSON.stringify(params),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function fetchOAuthAccounts(): Promise<OAuthAccountRecord[]> {
  const res = await fetch(`${getApiBase()}/api/users/me/oauth-accounts`, {
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function startOAuthLink(provider: string): Promise<OAuthLinkStartResponse> {
  const res = await fetch(`${getApiBase()}/api/users/me/oauth/${provider}/link`, {
    method: "POST",
    headers: apiHeaders(true),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function unlinkOAuthAccount(provider: string): Promise<AccountActionResponse> {
  const res = await fetch(`${getApiBase()}/api/users/me/oauth-accounts/${provider}`, {
    method: "DELETE",
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function downloadUserDataExport(params: {
  current_password: string
}): Promise<Blob> {
  const res = await fetch(`${getApiBase()}/api/users/me/export`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify(params),
  })
  if (!res.ok) await ensureOk(res)
  return res.blob()
}

export async function deleteAccount(params: {
  password?: string
  confirm: string
}): Promise<AccountActionResponse> {
  const res = await fetch(`${getApiBase()}/api/users/me`, {
    method: "DELETE",
    headers: apiHeaders(true),
    body: JSON.stringify(params),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}
