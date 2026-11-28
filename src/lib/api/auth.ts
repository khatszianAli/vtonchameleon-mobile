import {
  apiHeaders,
  ensureOk,
  getApiBase,
  getUpstreamApiBase,
} from "@/lib/api/http"
import { clearTrustedDeviceToken, getTrustedDeviceToken } from "@/lib/auth/trusted-device"

import type { UserRoleLegacy } from "@/lib/auth/roles"

export type { UserRole, UserRoleLegacy } from "@/lib/auth/roles"

export interface AuthUser {
  id: number
  email: string
  name: string
  avatar_url?: string | null
  phone: string | null
  delivery_address: string | null
  instagram: string | null
  whatsapp: string | null
  location_2gis: string | null
  shop_name: string | null
  shop_description: string | null
  role: UserRoleLegacy
  is_chat_blocked: boolean
  is_posting_blocked: boolean
  email_notifications_enabled: boolean
  email_marketing_enabled: boolean
  email_verified: boolean
  default_size_top: string | null
  default_size_bottom: string | null
  default_size_shoes: string | null
  subscription_tier?: string | null
  payment_status?: string | null
  seller_onboarding_completed?: boolean
  two_factor_enabled?: boolean
  created_at: string
}

export interface TokenResponse {
  access_token: string
  token_type: string
  user: AuthUser
}

export interface RegisterPendingResponse {
  pending_verification: boolean
  email: string
  message: string
  expires_in_seconds: number
}

export type RegisterResponse = TokenResponse | RegisterPendingResponse

export function isRegisterPending(
  data: RegisterResponse,
): data is RegisterPendingResponse {
  return "pending_verification" in data && data.pending_verification === true
}

export interface OAuthProviders {
  google: boolean
  apple: boolean
  instagram: boolean
}

export async function fetchOAuthProviders(): Promise<OAuthProviders> {
  const res = await fetch(`${getApiBase()}/api/auth/oauth/providers`, {
    headers: apiHeaders(false),
    credentials: "include",
  })
  if (!res.ok) await ensureOk(res)
  return (await res.json()) as OAuthProviders
}

export function oauthStartUrl(
  provider: "google" | "apple" | "instagram",
  options?: { accountType?: "buyer" | "seller"; nextPath?: string },
): string {
  const params = new URLSearchParams()
  if (options?.accountType) params.set("account_type", options.accountType)
  if (options?.nextPath) params.set("next", options.nextPath)
  const qs = params.toString()
  return `${getUpstreamApiBase()}/api/auth/oauth/${provider}/start${qs ? `?${qs}` : ""}`
}

export type LoginResponse = TokenResponse | TwoFactorPendingResponse

export interface TwoFactorPendingResponse {
  pending_2fa: boolean
  challenge_token: string
  email: string
  message: string
  expires_in_seconds: number
}

export function isLoginPending2fa(data: LoginResponse): data is TwoFactorPendingResponse {
  return "pending_2fa" in data && data.pending_2fa === true
}

export interface VerifyTwoFactorResponse extends TokenResponse {
  trusted_device_token?: string | null
}

export interface TwoFactorSetupResponse {
  challenge_token: string
  message: string
  expires_in_seconds: number
}

export interface TrustedDevice {
  id: number
  label: string
  user_agent: string
  ip_address: string
  created_at: string
  last_used_at: string
  expires_at: string
}

export async function login(
  email: string,
  password: string,
  rememberSession = false,
): Promise<LoginResponse> {
  getTrustedDeviceToken()

  const body = new URLSearchParams()
  body.set("username", email)
  body.set("password", password)
  body.set("remember_session", rememberSession ? "true" : "false")

  const res = await fetch(`${getApiBase()}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
    credentials: "include",
  })
  if (!res.ok) await ensureOk(res)
  return (await res.json()) as LoginResponse
}

export async function logoutSession(): Promise<PasswordActionResponse> {
  const res = await fetch(`${getApiBase()}/api/auth/logout`, {
    method: "POST",
    headers: apiHeaders(false),
    credentials: "include",
  })
  if (!res.ok) await ensureOk(res)
  return (await res.json()) as PasswordActionResponse
}

export async function verifyTwoFactor(params: {
  challenge_token: string
  code: string
  remember_device?: boolean
  remember_session?: boolean
}): Promise<VerifyTwoFactorResponse> {
  const res = await fetch(`${getApiBase()}/api/auth/verify-2fa`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify({
      challenge_token: params.challenge_token,
      code: params.code,
      remember_device: params.remember_device === true,
      remember_session: params.remember_session === true,
    }),
    credentials: "include",
  })
  if (!res.ok) await ensureOk(res)
  return (await res.json()) as VerifyTwoFactorResponse
}

export async function startEnableTwoFactor(): Promise<TwoFactorSetupResponse> {
  const res = await fetch(`${getApiBase()}/api/auth/2fa/enable`, {
    method: "POST",
    headers: apiHeaders(true),
  })
  if (!res.ok) await ensureOk(res)
  return (await res.json()) as TwoFactorSetupResponse
}

export async function confirmEnableTwoFactor(params: {
  challenge_token: string
  code: string
}): Promise<PasswordActionResponse> {
  const res = await fetch(`${getApiBase()}/api/auth/2fa/enable/confirm`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify(params),
  })
  if (!res.ok) await ensureOk(res)
  return (await res.json()) as PasswordActionResponse
}

export async function startDisableTwoFactor(): Promise<TwoFactorSetupResponse> {
  const res = await fetch(`${getApiBase()}/api/auth/2fa/disable/send-code`, {
    method: "POST",
    headers: apiHeaders(true),
  })
  if (!res.ok) await ensureOk(res)
  return (await res.json()) as TwoFactorSetupResponse
}

export async function confirmDisableTwoFactor(params: {
  challenge_token: string
  code: string
}): Promise<PasswordActionResponse> {
  const res = await fetch(`${getApiBase()}/api/auth/2fa/disable/confirm`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify(params),
  })
  if (!res.ok) await ensureOk(res)
  return (await res.json()) as PasswordActionResponse
}

export async function disableTwoFactorWithPassword(
  current_password: string,
): Promise<PasswordActionResponse> {
  const res = await fetch(`${getApiBase()}/api/auth/2fa/disable`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify({ current_password }),
  })
  if (!res.ok) await ensureOk(res)
  return (await res.json()) as PasswordActionResponse
}

export async function fetchTrustedDevices(): Promise<TrustedDevice[]> {
  const res = await fetch(`${getApiBase()}/api/auth/2fa/devices`, {
    headers: apiHeaders(false),
  })
  if (!res.ok) await ensureOk(res)
  const data = (await res.json()) as { devices: TrustedDevice[] }
  return data.devices
}

export async function revokeTrustedDevice(deviceId: number): Promise<PasswordActionResponse> {
  const res = await fetch(`${getApiBase()}/api/auth/2fa/devices/${deviceId}`, {
    method: "DELETE",
    headers: apiHeaders(false),
  })
  if (!res.ok) await ensureOk(res)
  return (await res.json()) as PasswordActionResponse
}

export async function revokeAllTrustedDevices(params: {
  current_password: string
}): Promise<PasswordActionResponse> {
  const res = await fetch(`${getApiBase()}/api/auth/2fa/devices/revoke-all`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify(params),
  })
  if (!res.ok) await ensureOk(res)
  return (await res.json()) as PasswordActionResponse
}

export interface PasswordActionResponse {
  message: string
}

export async function register(params: {
  email: string
  password: string
  password_confirm: string
  name?: string
  account_type?: "buyer" | "seller"
}): Promise<RegisterResponse> {
  const res = await fetch(`${getApiBase()}/api/auth/register`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify(params),
    credentials: "include",
  })
  if (!res.ok) await ensureOk(res)
  return (await res.json()) as RegisterResponse
}

export async function verifyEmail(
  email: string,
  code: string,
  rememberSession = false,
): Promise<TokenResponse> {
  const res = await fetch(`${getApiBase()}/api/auth/verify-email`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify({ email, code, remember_session: rememberSession }),
    credentials: "include",
  })
  if (!res.ok) await ensureOk(res)
  return (await res.json()) as TokenResponse
}

export async function resendVerificationEmail(email: string): Promise<RegisterPendingResponse> {
  const res = await fetch(`${getApiBase()}/api/auth/resend-verification`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify({ email }),
  })
  if (!res.ok) await ensureOk(res)
  return (await res.json()) as RegisterPendingResponse
}

export async function forgotPassword(email: string): Promise<PasswordActionResponse> {
  const res = await fetch(`${getApiBase()}/api/auth/forgot-password`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify({ email }),
  })
  if (!res.ok) await ensureOk(res)
  return (await res.json()) as PasswordActionResponse
}

export async function resetPassword(params: {
  token: string
  password: string
  password_confirm: string
}): Promise<PasswordActionResponse> {
  const res = await fetch(`${getApiBase()}/api/auth/reset-password`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify(params),
  })
  if (!res.ok) await ensureOk(res)
  return (await res.json()) as PasswordActionResponse
}

export async function requestPasswordResetEmail(): Promise<PasswordActionResponse> {
  const res = await fetch(`${getApiBase()}/api/auth/request-password-reset-email`, {
    method: "POST",
    headers: apiHeaders(true),
  })
  if (!res.ok) await ensureOk(res)
  return (await res.json()) as PasswordActionResponse
}

export async function changePassword(params: {
  current_password: string
  new_password: string
  password_confirm: string
}): Promise<PasswordActionResponse> {
  const res = await fetch(`${getApiBase()}/api/auth/change-password`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify(params),
  })
  if (!res.ok) await ensureOk(res)
  return (await res.json()) as PasswordActionResponse
}
