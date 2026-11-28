const TRUSTED_DEVICE_KEY = "vton_trusted_device"
const LEGACY_TRUSTED_DEVICE_COOKIE = "vton_trusted_device"

function clearLegacyTrustedDeviceStorage(): void {
  if (typeof window === "undefined") return
  try {
    localStorage.removeItem(TRUSTED_DEVICE_KEY)
  } catch {
    // Ignore unavailable or blocked browser storage.
  }
}

function clearLegacyTrustedDeviceCookie(): void {
  if (typeof document === "undefined") return
  document.cookie = `${LEGACY_TRUSTED_DEVICE_COOKIE}=; path=/api/auth; max-age=0; SameSite=Lax`
  document.cookie = `${LEGACY_TRUSTED_DEVICE_COOKIE}=; path=/api/auth; max-age=0; SameSite=None; Secure`
}

export function getTrustedDeviceToken(): string | null {
  clearLegacyTrustedDeviceStorage()
  clearLegacyTrustedDeviceCookie()
  return null
}

export function setTrustedDeviceToken(_token: string): void {
  clearLegacyTrustedDeviceStorage()
  clearLegacyTrustedDeviceCookie()
}

export function clearTrustedDeviceToken(): void {
  clearLegacyTrustedDeviceStorage()
  clearLegacyTrustedDeviceCookie()
}
