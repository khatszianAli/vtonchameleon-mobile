export function isMobileNavItemActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/"
  if (href === "/admin") return pathname === "/admin"
  if (href === "/chats") {
    return pathname === "/chats" || pathname.startsWith("/chats/")
  }
  if (href === "/account") {
    return pathname === "/account" || pathname.startsWith("/profile")
  }
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function isHeaderNavItemActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/"
  if (href === "/shop") {
    return (
      pathname === "/shop" ||
      pathname.startsWith("/shop/") ||
      pathname === "/product" ||
      pathname.startsWith("/product/") ||
      pathname === "/search" ||
      pathname.startsWith("/search/")
    )
  }
  return pathname === href || pathname.startsWith(`${href}/`)
}
