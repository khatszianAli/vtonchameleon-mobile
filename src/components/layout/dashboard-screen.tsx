import { router, usePathname, type Href } from "expo-router"
import { LogOut, Menu, Moon, Sparkles, Sun, X, type LucideIcon } from "lucide-react-native"
import { useState, type ReactNode } from "react"
import { Modal, Pressable, RefreshControl, ScrollView, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { LanguageSwitcher } from "@/components/layout/language-switcher"
import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { t } from "@/lib/i18n/strings"
import { useAppTheme } from "@/theme/theme-provider"

export interface DashboardNavItem {
  href: string
  label: string
  icon: LucideIcon
}

/**
 * Site DashboardLayout on phones: top bar (menu sheet, title, theme, language),
 * content below, no bottom navigation. Used by /profile/*, seller and staff areas.
 */
export function DashboardScreen({
  title,
  navItems,
  children,
  scroll = true,
  refreshing,
  onRefresh,
  subtitle,
}: {
  title: string
  navItems: DashboardNavItem[]
  children: ReactNode
  scroll?: boolean
  refreshing?: boolean
  onRefresh?: () => void
  subtitle?: string
}) {
  const { colors, preference, cycle } = useAppTheme()
  const insets = useSafeAreaInsets()
  const pathname = usePathname()
  const { logout } = useAuth()
  const [open, setOpen] = useState(false)
  const ThemeIcon = preference === "light" ? Sun : preference === "system" ? Sparkles : Moon

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ paddingTop: insets.top, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <View style={{ height: 60, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Pressable onPress={() => setOpen(true)} accessibilityLabel={t.menu} style={{ width: 36, height: 36, borderRadius: 8, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" }}>
            <Menu size={20} color={colors.foreground} />
          </Pressable>
          <AppText size={16} weight="semibold" numberOfLines={1} style={{ flex: 1 }}>
            {title}
          </AppText>
          <Pressable onPress={cycle} accessibilityLabel={t.themeToggleAria} style={{ padding: 6 }}>
            <ThemeIcon size={18} color={colors.mutedForeground} strokeWidth={1.5} />
          </Pressable>
          <LanguageSwitcher compact />
        </View>
      </View>
      {scroll ? (
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32 }}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} tintColor={colors.primary} /> : undefined}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>{children}</View>
      )}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, flexDirection: "row" }}>
          <View style={{ width: "82%", maxWidth: 320, backgroundColor: colors.card, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 8 }}>
            <View style={{ paddingHorizontal: 16, paddingVertical: 12, flexDirection: "row", alignItems: "center" }}>
              <Pressable onPress={() => router.navigate("/")} style={{ flex: 1 }}>
                <AppText size={20} weight="bold" color={colors.primary}>
                  VTON
                </AppText>
                {subtitle ? (
                  <AppText size={12} muted>
                    {subtitle}
                  </AppText>
                ) : null}
              </Pressable>
              <Pressable onPress={() => setOpen(false)} style={{ padding: 8 }} accessibilityLabel={t.close}>
                <X size={20} color={colors.foreground} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ padding: 8, gap: 2 }}>
              {navItems.map((item) => {
                const active = pathname === item.href.split("?")[0]
                const Icon = item.icon
                return (
                  <Pressable
                    key={item.href}
                    onPress={() => {
                      setOpen(false)
                      router.push(item.href as Href)
                    }}
                    style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 8, backgroundColor: active ? "rgba(8,145,178,0.1)" : "transparent" }}
                  >
                    <Icon size={18} color={active ? colors.primary : colors.neutral600} />
                    <AppText size={14} weight="medium" color={active ? colors.primary : colors.neutral700}>
                      {item.label}
                    </AppText>
                  </Pressable>
                )
              })}
            </ScrollView>
            <Pressable
              onPress={() => {
                setOpen(false)
                logout()
              }}
              style={{ flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: 8, paddingHorizontal: 12, paddingVertical: 10 }}
            >
              <LogOut size={16} color={colors.neutral600} />
              <AppText size={14} weight="medium" color={colors.neutral600}>
                {t.logOut}
              </AppText>
            </Pressable>
          </View>
          <Pressable style={{ flex: 1, backgroundColor: colors.overlay }} onPress={() => setOpen(false)} />
        </View>
      </Modal>
    </View>
  )
}

export function PageTitle({ title, subtitle, hint, action }: { title: string; subtitle?: string; hint?: string; action?: ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12, marginBottom: 24 }}>
      <View style={{ flex: 1 }}>
        <AppText size={18} weight="bold">
          {title}
        </AppText>
        {subtitle ? (
          <AppText size={14} muted style={{ marginTop: 4 }}>
            {subtitle}
          </AppText>
        ) : null}
        {hint ? (
          <AppText size={12} muted style={{ marginTop: 4 }}>
            {hint}
          </AppText>
        ) : null}
      </View>
      {action}
    </View>
  )
}
