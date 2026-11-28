/** Matches backend `UserRole` enum values. */
export type UserRole = "BUYER" | "SELLER" | "MODERATOR" | "ADMIN" | "SUPER_ADMIN"

/** Legacy accounts may still return USER until the DB migration runs. */
export type UserRoleLegacy = UserRole | "USER"

export function isBuyerRole(role: UserRoleLegacy | undefined): boolean {
  return role === "BUYER" || role === "USER"
}

export function isVendorRole(role: UserRoleLegacy | undefined): boolean {
  return role === "SELLER"
}

export function isSellerAccount(role: UserRoleLegacy | undefined): boolean {
  return role === "SELLER"
}

export function isBuyerAccount(role: UserRoleLegacy | undefined): boolean {
  return isBuyerRole(role) && !isStaffRole(role)
}

export function isStaffRole(role: UserRoleLegacy | undefined): boolean {
  return role === "MODERATOR" || role === "ADMIN" || role === "SUPER_ADMIN"
}

export function isPlatformAdminRole(role: UserRoleLegacy | undefined): boolean {
  return role === "ADMIN" || role === "SUPER_ADMIN"
}

export function isSuperAdminRole(role: UserRoleLegacy | undefined): boolean {
  return role === "SUPER_ADMIN"
}

export function isModeratorRole(role: UserRoleLegacy | undefined): boolean {
  return role === "MODERATOR"
}

export function staffHomePath(role: UserRoleLegacy | undefined): string {
  if (isSuperAdminRole(role) || role === "ADMIN") return "/admin"
  if (isModeratorRole(role)) return "/moderator"
  return "/"
}

export function isStaffAccountRole(role: UserRole | undefined): boolean {
  return role === "MODERATOR" || role === "ADMIN" || role === "SUPER_ADMIN"
}
