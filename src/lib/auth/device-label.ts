const IOS_VERSION_RE = /(?:iphone os|cpu os) (\d+)[_.](\d+)/i
const ANDROID_VERSION_RE = /android (\d+(?:\.\d+)?)/i

function browserName(uaLower: string): string | null {
  if (uaLower.includes("edg/") || uaLower.includes("edge/")) return "Edge"
  if (uaLower.includes("opr/") || uaLower.includes("opera")) return "Opera"
  if (uaLower.includes("firefox/")) return "Firefox"
  if (uaLower.includes("crios/") || uaLower.includes("chrome/")) return "Chrome"
  if (uaLower.includes("safari/")) return "Safari"
  return null
}

function iosVersion(uaLower: string): string | null {
  const match = uaLower.match(IOS_VERSION_RE)
  return match ? `${match[1]}.${match[2]}` : null
}

function androidVersion(uaLower: string): string | null {
  const match = uaLower.match(ANDROID_VERSION_RE)
  return match?.[1] ?? null
}

/** Short readable label for a browser User-Agent string. */
export function deviceLabelFromUserAgent(userAgent: string | null | undefined): string {
  const ua = userAgent?.trim() ?? ""
  if (!ua) return ""

  const uaLower = ua.toLowerCase()
  const browser = browserName(uaLower)

  if (uaLower.includes("ipad")) {
    const version = iosVersion(uaLower)
    return version ? `iPad (iOS ${version})` : "iPad"
  }

  if (uaLower.includes("iphone") || uaLower.includes("ipod")) {
    const version = iosVersion(uaLower)
    return version ? `iPhone (iOS ${version})` : "iPhone"
  }

  if (uaLower.includes("android")) {
    const version = androidVersion(uaLower)
    const device = version ? `Android ${version}` : "Android"
    if (browser && browser !== "Safari") return `${device} · ${browser}`
    return device
  }

  if (uaLower.includes("mac os x") || uaLower.includes("macintosh")) {
    return browser ? `${browser} · macOS` : "macOS"
  }

  if (uaLower.includes("windows nt")) {
    return browser ? `${browser} · Windows` : "Windows"
  }

  if (uaLower.includes("linux")) {
    return browser ? `${browser} · Linux` : "Linux"
  }

  if (browser) return browser
  return ua.length > 60 ? `${ua.slice(0, 57)}...` : ua
}

/** Prefer API label when it already looks human-readable. */
export function displayDeviceLabel(
  label: string | null | undefined,
  userAgent: string | null | undefined,
): string {
  const trimmed = label?.trim() ?? ""
  if (trimmed && !trimmed.toLowerCase().startsWith("mozilla/")) {
    return trimmed
  }
  return deviceLabelFromUserAgent(userAgent) || trimmed
}
