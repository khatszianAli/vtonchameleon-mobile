import Constants from "expo-constants"
import { Platform } from "react-native"

import { ApiRequestError } from "@/lib/api/api-error"
import { parseApiErrorBody } from "@/lib/api/error-body"

/**
 * Native: absolute API origin (no same-origin proxy like on the website).
 * Order: EXPO_PUBLIC_API_URL → app.json extra.apiUrl → local dev backend.
 */
function resolveApiBase(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL
  const fromConfig = (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl
  const fallback = Platform.OS === "android" ? "http://10.0.2.2:8000" : "http://127.0.0.1:8000"
  return (fromEnv || fromConfig || fallback).replace(/\/$/, "")
}

const UPSTREAM_API_BASE = resolveApiBase()

let credentialedFetchInstalled = false

export function getApiBase(): string {
  return UPSTREAM_API_BASE
}

export function getUpstreamApiBase(): string {
  return UPSTREAM_API_BASE
}

export function getWsBase(): string {
  return UPSTREAM_API_BASE.replace(/^http/i, (match) =>
    match.toLowerCase() === "https" ? "wss" : "ws",
  )
}

function isApiRequest(input: RequestInfo | URL): boolean {
  const rawUrl =
    typeof input === "string" || input instanceof URL ? input.toString() : input.url
  return rawUrl.startsWith(UPSTREAM_API_BASE)
}

/**
 * The backend keeps the session in an HttpOnly cookie. Native networking stacks
 * (NSURLSession / OkHttp) store and send cookies automatically; on web we must
 * opt into credentials for cross-origin API calls.
 */
export function installCredentialedApiFetch(): void {
  if (credentialedFetchInstalled) return
  credentialedFetchInstalled = true
  const nativeFetch = globalThis.fetch.bind(globalThis)
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    if (!isApiRequest(input) || init?.credentials) {
      return nativeFetch(input, init)
    }
    return nativeFetch(input, { ...init, credentials: "include" })
  }) as typeof fetch
}

export function apiHeaders(json = false, accessToken?: string | null): HeadersInit {
  const headers: Record<string, string> = {}
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`
  }
  if (json) {
    headers["Content-Type"] = "application/json"
  }
  return headers
}

/** Auth-only headers for GET requests (no Content-Type). */
export function authHeaders(accessToken?: string | null): HeadersInit {
  return apiHeaders(false, accessToken)
}

export function resolveAssetUrl(path: string): string {
  const trimmed = path?.trim() ?? ""
  if (!trimmed) return ""
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed
  if (trimmed.startsWith("blob:")) return trimmed
  if (trimmed.startsWith("/")) return `${UPSTREAM_API_BASE}${trimmed}`
  return `${UPSTREAM_API_BASE}/${trimmed}`
}


export async function parseApiError(response: Response): Promise<string> {
  const body = await parseApiErrorBody(response)
  return body.detail
}

export async function ensureOk(response: Response): Promise<void> {
  if (response.ok) return
  const body = await parseApiErrorBody(response)
  throw new ApiRequestError(body.detail, response.status, {
    code: body.code,
    errorId: body.errorId,
    technicalDetail: body.technicalDetail,
    resource: body.resource,
    current: body.current,
    limit: body.limit,
    requiredPlan: body.requiredPlan,
  })
}

export { parseApiErrorBody, type ApiErrorBody } from "@/lib/api/error-body"
