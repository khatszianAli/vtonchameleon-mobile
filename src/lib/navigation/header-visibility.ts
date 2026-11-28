/** Mobile search is for discovery/browsing only — not task-focused pages. */
export function shouldShowMobileSearch(pathname: string): boolean {
  if (pathname === "/chats" || pathname.startsWith("/chats/")) return false
  if (pathname === "/account") return false
  if (pathname === "/profile" || pathname.startsWith("/profile/")) return false
  return true
}

export function isChatPath(pathname: string): boolean {
  return pathname === "/chats" || pathname.startsWith("/chats/")
}

export function isActiveChatConversation(pathname: string): boolean {
  return /^\/chats\/\d+/.test(pathname)
}

/** Full global site header is replaced by in-chat chrome on mobile. */
export function shouldHideGlobalHeaderOnMobile(pathname: string): boolean {
  return isChatPath(pathname)
}
