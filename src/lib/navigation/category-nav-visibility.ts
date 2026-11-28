/** Category chips only on product discovery / browsing surfaces. */
export function shouldShowCategoryNav(pathname: string): boolean {
  if (pathname === "/shop" || pathname.startsWith("/shop/")) return true
  if (pathname === "/search" || pathname.startsWith("/search/")) return true
  if (pathname.startsWith("/for-you")) return true
  return false
}
