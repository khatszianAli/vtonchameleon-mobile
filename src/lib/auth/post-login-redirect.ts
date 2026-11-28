import {
  isSellerAccount,
  isStaffRole,
  staffHomePath,
  type UserRoleLegacy,
} from "@/lib/auth/roles"

/** Safe post-auth destination — prefers `?next=` from the login/register URL. */
export function resolvePostAuthRedirect(
  redirectTo: string | null | undefined,
  role: UserRoleLegacy,
): string {
  if (
    redirectTo &&
    redirectTo.startsWith("/") &&
    !redirectTo.startsWith("//") &&
    !redirectTo.startsWith("/login") &&
    !redirectTo.startsWith("/register")
  ) {
    return redirectTo
  }
  if (isStaffRole(role)) {
    return staffHomePath(role)
  }
  if (isSellerAccount(role)) {
    return "/admin"
  }
  if (redirectTo === "/tariffs" || redirectTo?.startsWith("/tariffs")) {
    return "/tariffs"
  }
  return "/"
}
