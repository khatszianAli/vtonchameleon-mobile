import { router, usePathname, type Href } from "expo-router"
import { Pressable, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { useChatUnread } from "@/context/chat-unread"
import { isMobileNavItemActive } from "@/lib/navigation/active-route"
import { mobileNavForRole } from "@/lib/navigation/app-nav"
import { isActiveChatConversation } from "@/lib/navigation/header-visibility"
import { t } from "@/lib/i18n/strings"
import { useAppTheme } from "@/theme/theme-provider"

const AUTH_GATED = new Set(["/dressing-room", "/chats"])

/** Fixed bottom navigation — identical items/colors to the site's MobileNav. */
export function BottomNav() {
  const { colors, isDark } = useAppTheme()
  const insets = useSafeAreaInsets()
  const pathname = usePathname()
  const { isAuthenticated, user } = useAuth()
  const { totalUnread } = useChatUnread()
  if (isActiveChatConversation(pathname)) return null
  const items = mobileNavForRole(user?.role).filter((item) => isAuthenticated || !AUTH_GATED.has(item.href))
  const tryOnColor = isDark ? "#22d3ee" : colors.primary

  return (
    <View
      accessibilityLabel={t.primaryNavigation}
      style={{
        borderTopWidth: 1,
        borderTopColor: colors.border,
        backgroundColor: colors.background,
        paddingBottom: insets.bottom,
        flexDirection: "row",
      }}
    >
      {items.map((item) => {
        const isForYou = item.href === "/for-you"
        const isTryOn = item.href === "/dressing-room"
        const isMessages = item.href === "/chats"
        const active = isMobileNavItemActive(pathname, item.href)
        const color = isForYou
          ? active
            ? colors.forYou
            : colors.forYouInactive
          : isTryOn
            ? tryOnColor
            : active
              ? colors.primary
              : colors.mutedForeground
        const labelColor = isForYou ? (active ? colors.forYou : colors.mutedForeground) : color
        const Icon = item.icon
        return (
          <Pressable
            key={item.href}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => router.navigate(item.href as Href)}
            style={{ flex: 1, minHeight: 64, alignItems: "center", justifyContent: "center", gap: 2, paddingVertical: 6 }}
          >
            <Icon size={20} color={color} strokeWidth={isTryOn && active ? 2 : 1.5} style={{ opacity: isTryOn && !active ? 0.8 : 1 }} />
            <AppText
              size={9}
              weight={isTryOn && active ? "semibold" : "medium"}
              color={labelColor}
              numberOfLines={1}
              style={{ opacity: isTryOn && !active ? 0.8 : 1 }}
            >
              {item.label}
            </AppText>
            {isMessages && totalUnread > 0 ? (
              <View
                style={{
                  position: "absolute",
                  right: 8,
                  top: 4,
                  minWidth: 16,
                  height: 16,
                  borderRadius: 8,
                  backgroundColor: colors.primary,
                  alignItems: "center",
                  justifyContent: "center",
                  paddingHorizontal: 4,
                }}
              >
                <AppText size={9} weight="bold" color={colors.primaryForeground}>
                  {totalUnread > 9 ? "9+" : String(totalUnread)}
                </AppText>
              </View>
            ) : null}
          </Pressable>
        )
      })}
    </View>
  )
}
