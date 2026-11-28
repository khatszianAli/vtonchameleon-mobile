import { t } from "@/lib/i18n/strings"
import type { Strings } from "@/lib/i18n/locales/ru"

type PostAuthDestination =
  | "home"
  | "for-you"
  | "favorites"
  | "product"
  | "messages"
  | "fitting-room"
  | "seller-plans"
  | "seller-registration"
  | "storefront-setup"
  | "seller-dashboard"
  | "dashboard"
  | "account"
  | "security"
  | "wardrobe"
  | "support"
  | "bug-report"
  | "search"
  | "catalog"
  | "collection"
  | "storefront"
  | "requested-page"

function normalizedPath(value: string | null | undefined): string {
  const raw = value?.trim() ?? ""
  if (!raw.startsWith("/") || raw.startsWith("//")) return ""

  const path = raw.split(/[?#]/, 1)[0]
  try {
    return decodeURIComponent(path).replace(/\/+$/, "") || "/"
  } catch {
    return path.replace(/\/+$/, "") || "/"
  }
}

export function classifyPostAuthDestination(
  value: string | null | undefined,
): PostAuthDestination {
  const path = normalizedPath(value)

  if (path === "/") return "home"
  if (path === "/for-you") return "for-you"
  if (path === "/wishlist" || path === "/profile/wishlist") return "favorites"
  if (path === "/product" || path.startsWith("/product/")) return "product"
  if (path === "/chats" || path.startsWith("/chats/")) return "messages"
  if (path === "/dressing-room") return "fitting-room"
  if (path === "/tariffs" || path.startsWith("/tariffs/")) return "seller-plans"
  if (path === "/become-seller") return "seller-registration"
  if (path === "/seller/onboarding") return "storefront-setup"
  if (path === "/seller/dashboard") return "seller-dashboard"
  if (path === "/admin" || path.startsWith("/admin/")) return "dashboard"
  if (path === "/profile/security" || path === "/profile/password") return "security"
  if (path === "/profile/wardrobe") return "wardrobe"
  if (path === "/account" || path === "/profile" || path.startsWith("/profile/")) {
    return "account"
  }
  if (path === "/support") return "support"
  if (path === "/report-bug") return "bug-report"
  if (path === "/search") return "search"
  if (path === "/shop") return "catalog"
  if (path === "/collections" || path.startsWith("/collections/")) return "collection"
  if (path === "/sellers" || path.startsWith("/sellers/")) return "storefront"
  if (path === "/moderator" || path.startsWith("/moderator/")) return "dashboard"
  return "requested-page"
}

export function postAuthDestinationLabel(
  value: string | null | undefined,
  strings: Strings = t,
): string {
  return strings.authDestinationLabel(classifyPostAuthDestination(value))
}
