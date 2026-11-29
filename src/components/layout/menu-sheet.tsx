import { router, usePathname, type Href } from "expo-router"
import {
  Bug,
  Flame,
  Heart,
  Home,
  LayoutDashboard,
  LayoutGrid,
  LogIn,
  LogOut,
  MessageCircle,
  Package,
  Search,
  Settings,
  Shield,
  Sparkles,
  Store,
  User,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react-native"
import { Modal, Pressable, ScrollView, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { LanguageSwitcher } from "@/components/layout/language-switcher"
import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { isBuyerRole, isStaffRole, isVendorRole, staffHomePath } from "@/lib/auth/roles"
import { t } from "@/lib/i18n/strings"
import { useColors } from "@/theme/theme-provider"

interface Item {
  href: string
  label: string
  icon: LucideIcon
  active?: boolean
  forYou?: boolean
  onPress?: () => void
}

/** Left drawer — same sections and links as the website MobileMenuSheet. */
export function MenuSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const colors = useColors()
  const insets = useSafeAreaInsets()
  const pathname = usePathname()
  const { isAuthenticated, user, logout } = useAuth()
  const isSellerNavigation = isVendorRole(user?.role)
  const isStaffNavigation = isStaffRole(user?.role)
  const showBecomeSeller = !isAuthenticated || (user != null && isBuyerRole(user.role))

  const go = (href: string) => {
    onClose()
    router.push(href as Href)
  }
  const goAuthed = (href: string) => go(isAuthenticated ? href : `/login?next=${encodeURIComponent(href)}`)

  const buyerBrowse: Item[] = [
    { href: "/", label: t.home, icon: Home, active: pathname === "/" },
    { href: "/for-you", label: t.forYou, icon: Flame, active: pathname.startsWith("/for-you"), forYou: true },
    { href: "/search", label: t.search, icon: Search, active: pathname === "/search" },
    ...(isAuthenticated
      ? [{ href: "/dressing-room", label: t.fittingRoom, icon: Sparkles, active: pathname.startsWith("/dressing-room") }]
      : []),
    { href: "/profile/wishlist", label: t.favorites, icon: Heart, onPress: () => goAuthed("/profile/wishlist") },
  ]
  const buyerAccount: Item[] = isAuthenticated
    ? [
        { href: "/chats", label: t.messages, icon: MessageCircle, onPress: () => goAuthed("/chats") },
        { href: "/account", label: t.profile, icon: User, active: pathname === "/account" },
        { href: "/profile", label: t.editProfileSettings, icon: Settings, active: pathname === "/profile" },
        { href: "/profile/security", label: t.accountSecurity, icon: Shield, active: pathname.startsWith("/profile/security") },
      ]
    : [{ href: "/login", label: t.signIn, icon: LogIn }]
  const sellerLinks: Item[] = [
    { href: "/admin", label: t.navOverview, icon: LayoutDashboard, active: pathname === "/admin" },
    { href: "/admin/products", label: t.navSellerListings, icon: Package, active: pathname.startsWith("/admin/products") },
    { href: "/admin/storefront", label: t.navStorefrontSlots, icon: LayoutGrid, active: pathname.startsWith("/admin/storefront") },
    { href: "/chats", label: t.messages, icon: MessageCircle, active: pathname.startsWith("/chats") },
    { href: "/admin/settings?tab=account", label: t.personalDataTab, icon: UserRound },
    { href: "/admin/settings?tab=shop", label: t.shopSettings, icon: Settings },
  ]

  const renderItem = (item: Item) => {
    const tint = item.forYou ? colors.red500 : item.active ? colors.primary : colors.neutral700
    const Icon = item.icon
    return (
      <Pressable
        key={item.href + item.label}
        onPress={item.onPress ?? (() => go(item.href))}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          minHeight: 44,
          paddingHorizontal: 12,
          borderRadius: 8,
          backgroundColor: item.active ? "rgba(8,145,178,0.08)" : pressed ? colors.muted : "transparent",
        })}
      >
        <Icon size={20} color={tint} />
        <AppText size={15} weight={item.active ? "semibold" : "medium"} color={tint}>
          {item.label}
        </AppText>
      </Pressable>
    )
  }
  const heading = (label: string) => (
    <AppText size={11} weight="semibold" muted style={{ textTransform: "uppercase", letterSpacing: 1, paddingHorizontal: 12, marginTop: 16, marginBottom: 6 }}>
      {label}
    </AppText>
  )

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, flexDirection: "row" }}>
        <View style={{ width: "86%", maxWidth: 352, backgroundColor: colors.background, paddingTop: insets.top, paddingBottom: insets.bottom }}>
          <View style={{ padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 2 }}>
            <AppText size={16} weight="semibold">
              {t.menu}
            </AppText>
            <AppText size={12} muted>
              {t.menuDescription}
            </AppText>
            <Pressable onPress={onClose} accessibilityLabel={t.close} style={{ position: "absolute", right: 10, top: 10, width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
              <X size={20} color={colors.foreground} />
            </Pressable>
            <View style={{ marginTop: 12 }}>
              <LanguageSwitcher />
            </View>
          </View>
          <ScrollView contentContainerStyle={{ padding: 8 }}>
            {isSellerNavigation ? (
              <>
                {heading(t.sellerDashboard)}
                {sellerLinks.map(renderItem)}
              </>
            ) : isStaffNavigation ? (
              <>
                {heading(t.account)}
                {renderItem({
                  href: staffHomePath(user?.role),
                  label: user?.role === "SUPER_ADMIN" ? t.superAdminPanel : user?.role === "MODERATOR" ? t.moderatorPanel : t.adminPanel,
                  icon: Shield,
                })}
                {renderItem({ href: "/chats", label: t.messages, icon: MessageCircle })}
              </>
            ) : (
              <>
                {heading(t.browse)}
                {buyerBrowse.map(renderItem)}
                {heading(t.account)}
                {buyerAccount.map(renderItem)}
              </>
            )}
          </ScrollView>
          <View style={{ padding: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
            {isAuthenticated ? renderItem({ href: "/report-bug", label: t.reportBug, icon: Bug }) : null}
            {showBecomeSeller ? renderItem({ href: "/become-seller", label: t.becomeSeller, icon: Store }) : null}
            {isAuthenticated ? (
              <Pressable
                onPress={() => {
                  onClose()
                  logout()
                }}
                style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44, paddingHorizontal: 12 }}
              >
                <LogOut size={20} color={colors.destructive} />
                <AppText size={15} weight="medium" color={colors.destructive}>
                  {t.logOut}
                </AppText>
              </Pressable>
            ) : null}
          </View>
        </View>
        <Pressable style={{ flex: 1, backgroundColor: colors.overlay }} onPress={onClose} />
      </View>
    </Modal>
  )
}
