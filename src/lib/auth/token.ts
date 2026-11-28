const TOKEN_KEY = "vton_access_token"
const LEGACY_COOKIE_NAME = "vton_token"
const LEGACY_SECURE_COOKIE_NAME = "__Host-vton_token"
const LEGACY_COOKIE_NAMES = [LEGACY_SECURE_COOKIE_NAME, LEGACY_COOKIE_NAME] as const

function clearLegacyTokenStorage(): void {
  if (typeof window === "undefined") return
  try {
    localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Ignore unavailable or blocked browser storage.
  }
}

function clearLegacyTokenCookies(): void {
  if (typeof document === "undefined") return
  for (const cookieName of LEGACY_COOKIE_NAMES) {
    const secure = cookieName.startsWith("__Host-") ? "; Secure" : ""
    document.cookie = `${cookieName}=; path=/; max-age=0; SameSite=Lax${secure}`
  }
}

export function getStoredToken(): string | null {
  clearLegacyTokenStorage()
  return null
}

export function setStoredToken(_token: string): void {
  clearLegacyTokenStorage()
  clearLegacyTokenCookies()
}

export function clearStoredToken(): void {
  clearLegacyTokenStorage()
  clearLegacyTokenCookies()
}

export function getTokenFromCookie(_cookieHeader: string | null): string | null {
  return null
}

export function bootstrapOAuthCallbackToken(): void {
  clearStoredToken()
}
