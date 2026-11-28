import { isVendorRole, type UserRoleLegacy } from "@/lib/auth/roles"
import { t } from "@/lib/i18n/strings"

export const MY_STORE_MANAGEMENT_PATH = "/admin/settings"

export function myStorePublicHref(sellerUserId: number): string {
  return `/sellers/${sellerUserId}`
}

/** Opens in a new tab; `preview=1` renders buyer-facing chrome without switching view role. */
export function myStorePreviewHref(sellerUserId: number): string {
  return `${myStorePublicHref(sellerUserId)}?preview=1`
}

export function canAccessMyStore(
  role: UserRoleLegacy | undefined,
  userId: number | null | undefined,
): boolean {
  return isVendorRole(role) && userId != null && userId > 0
}

export function myStorePreviewLabel(): string {
  return t.viewMyStore
}
