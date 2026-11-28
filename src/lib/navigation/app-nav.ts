import type { LucideIcon } from "lucide-react-native"
import {
  Flame,
  Home,
  LayoutDashboard,
  MessageCircle,
  Package,
  Settings,
  Sparkles,
  User,
} from "lucide-react-native"
import { isSellerAccount, type UserRoleLegacy } from "@/lib/auth/roles"
import { t } from "@/lib/i18n/strings"

export interface AppNavLink {
  href: string
  label: string
  icon?: LucideIcon
  highlight?: boolean
}

export const BUYER_HEADER_NAV: AppNavLink[] = [
  { href: "/", label: t.home },
  { href: "/shop", label: t.shop },
  { href: "/for-you", label: t.forYou, icon: Flame, highlight: true },
  { href: "/dressing-room", label: t.fittingRoom, icon: Sparkles },
]

const SELLER_HEADER_NAV_BASE: AppNavLink[] = [
  { href: "/admin", label: t.navOverview, icon: LayoutDashboard },
  { href: "/admin/products", label: t.navMyListings, icon: Package },
  { href: "/chats", label: t.messages, icon: MessageCircle },
  { href: "/admin/settings", label: t.shopSettings, icon: Settings },
]

export interface MobileNavItem {
  href: string
  label: string
  icon: LucideIcon
}

export const BUYER_MOBILE_NAV: MobileNavItem[] = [
  { href: "/", icon: Home, label: t.home },
  { href: "/for-you", icon: Flame, label: t.forYou },
  { href: "/dressing-room", icon: Sparkles, label: t.tryOn },
  { href: "/chats", icon: MessageCircle, label: t.messages },
  { href: "/account", icon: User, label: t.profile },
]

export function sellerMobileNav(): MobileNavItem[] {
  return [
    { href: "/admin", icon: LayoutDashboard, label: t.navOverview },
    { href: "/admin/products", icon: Package, label: t.navSellerListings },
    { href: "/chats", icon: MessageCircle, label: t.messages },
    { href: "/admin/settings", icon: Settings, label: t.shopSettings },
  ]
}

export function headerNavForRole(
  role: UserRoleLegacy | undefined,
  isStorefrontPreview = false,
): AppNavLink[] {
  if (isStorefrontPreview || !isSellerAccount(role)) return BUYER_HEADER_NAV
  return SELLER_HEADER_NAV_BASE
}

export function mobileNavForRole(
  role: UserRoleLegacy | undefined,
  isStorefrontPreview = false,
): MobileNavItem[] {
  return !isStorefrontPreview && isSellerAccount(role)
    ? sellerMobileNav()
    : BUYER_MOBILE_NAV
}

export function showBuyerShoppingChrome(
  role: UserRoleLegacy | undefined,
  isStorefrontPreview = false,
): boolean {
  return isStorefrontPreview || !isSellerAccount(role)
}
