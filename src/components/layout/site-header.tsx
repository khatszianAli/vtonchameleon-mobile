import { router, useLocalSearchParams, usePathname } from "expo-router"
import { Camera, Menu, Moon, Search, Sparkles, Sun, Tag } from "lucide-react-native"
import { useEffect, useState } from "react"
import { Pressable, ScrollView, TextInput, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { CityPicker } from "@/components/layout/city-picker"
import { MenuSheet } from "@/components/layout/menu-sheet"
import { FONT_FAMILY, AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { showBuyerShoppingChrome } from "@/lib/navigation/app-nav"
import { shouldShowCategoryNav } from "@/lib/navigation/category-nav-visibility"
import { shouldShowMobileSearch } from "@/lib/navigation/header-visibility"
import { SHOP_CATEGORY_NAV } from "@/lib/navigation/shop-categories"
import { displayCategoryLabel } from "@/lib/i18n/category-display"
import { t } from "@/lib/i18n/strings"
import { useAppTheme, useColors } from "@/theme/theme-provider"

export function useHeaderSurface() {
  const { isDark } = useAppTheme()
  return {
    bg: isDark ? "#0E0E11" : "#ffffff",
    border: isDark ? "rgba(39,39,42,0.6)" : "#e4e4e7",
    pillBg: isDark ? "#16161A" : "#ffffff",
    pillBorder: isDark ? "#3f3f46" : "#e4e4e7",
  }
}

function ThemeToggleButton() {
  const { preference, cycle, colors } = useAppTheme()
  const Icon = preference === "light" ? Sun : preference === "system" ? Sparkles : Moon
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t.themeToggleAria} onPress={cycle} style={{ padding: 8, borderRadius: 999 }}>
      <Icon size={20} color={colors.foreground} strokeWidth={1.5} />
    </Pressable>
  )
}

/** "V T O N" wordmark — font-light uppercase with wide tracking, like the site header. */
export function Wordmark({ size = 14 }: { size?: number }) {
  const colors = useColors()
  return (
    <AppText size={size} weight="normal" color={colors.foreground} style={{ letterSpacing: size * 0.9, fontWeight: "300" }}>
      VTON
    </AppText>
  )
}

export function SearchPill({ initialQuery = "" }: { initialQuery?: string }) {
  const colors = useColors()
  const surface = useHeaderSurface()
  const [query, setQuery] = useState(initialQuery)
  useEffect(() => setQuery(initialQuery), [initialQuery])
  const submit = () => {
    const q = query.trim()
    router.push(q ? { pathname: "/search", params: { q } } : "/search")
  }
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        height: 46,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: surface.pillBorder,
        backgroundColor: surface.pillBg,
        paddingLeft: 16,
        paddingRight: 6,
        shadowColor: "#000",
        shadowOpacity: 0.05,
        shadowRadius: 2,
        shadowOffset: { width: 0, height: 1 },
        elevation: 1,
      }}
    >
      <TextInput
        value={query}
        onChangeText={setQuery}
        onSubmitEditing={submit}
        returnKeyType="search"
        placeholder={t.searchPlaceholder}
        placeholderTextColor={colors.mutedForeground}
        style={{ flex: 1, fontSize: 15, fontFamily: FONT_FAMILY.normal, color: colors.foreground, height: 44 }}
      />
      <Pressable accessibilityLabel={t.search} onPress={() => router.push({ pathname: "/search", params: { visual: "1" } })} style={{ padding: 8 }}>
        <Camera size={20} color={colors.mutedForeground} strokeWidth={1.5} />
      </Pressable>
      <Pressable accessibilityLabel={t.search} onPress={submit} style={{ padding: 8 }}>
        <Search size={20} color={colors.mutedForeground} strokeWidth={1.5} />
      </Pressable>
    </View>
  )
}

export function CategoryNav() {
  const colors = useColors()
  const surface = useHeaderSurface()
  const pathname = usePathname()
  const params = useLocalSearchParams<{ category?: string }>()
  const active = pathname === "/shop" ? (params.category ?? null) : null
  const pill = (label: string, isActive: boolean, onPress: () => void, isSale = false) => (
    <Pressable
      key={label}
      onPress={onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 999,
        backgroundColor: isActive ? colors.primary : "transparent",
      }}
    >
      {isSale ? <Tag size={14} color={isActive ? colors.primaryForeground : colors.primary} strokeWidth={2} /> : null}
      <AppText size={14} weight="medium" color={isActive ? colors.primaryForeground : isSale ? colors.primary : colors.foreground}>
        {label}
      </AppText>
    </Pressable>
  )
  return (
    <View style={{ backgroundColor: surface.bg, borderBottomWidth: 1, borderBottomColor: surface.border }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 10, gap: 4 }}>
        {pill(t.all, !active, () => router.navigate("/shop"))}
        {SHOP_CATEGORY_NAV.map((cat) =>
          pill(displayCategoryLabel(cat), active === cat, () => router.navigate({ pathname: "/shop", params: { category: cat } }), cat === "Sale"),
        )}
      </ScrollView>
    </View>
  )
}

/** Fixed site header: teal utility bar → logo row → search → category chips. */
export function SiteHeader({ searchQuery }: { searchQuery?: string }) {
  const colors = useColors()
  const surface = useHeaderSurface()
  const insets = useSafeAreaInsets()
  const pathname = usePathname()
  const { user } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const showShoppingChrome = showBuyerShoppingChrome(user?.role)
  const showSearch = showShoppingChrome && shouldShowMobileSearch(pathname)
  const showCategories = showShoppingChrome && shouldShowCategoryNav(pathname)

  return (
    <View style={{ shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 2, zIndex: 10 }}>
      <View style={{ backgroundColor: colors.primary, paddingTop: insets.top }}>
        <View style={{ paddingHorizontal: 12, paddingVertical: 8, flexDirection: "row", alignItems: "center" }}>
          <CityPicker inverse />
        </View>
      </View>
      <View
        style={{
          backgroundColor: surface.bg,
          borderBottomWidth: 1,
          borderBottomColor: surface.border,
          height: 56,
          paddingHorizontal: 12,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Pressable accessibilityRole="button" accessibilityLabel={t.menu} onPress={() => setMenuOpen(true)} style={{ padding: 8 }}>
          <Menu size={20} color={colors.foreground} strokeWidth={1.5} />
        </Pressable>
        <Pressable
          onPress={() => router.navigate("/")}
          style={{ position: "absolute", left: 0, right: 0, alignItems: "center", zIndex: -1 }}
          accessibilityRole="link"
          accessibilityLabel="VTON"
        >
          <Wordmark />
        </Pressable>
        <ThemeToggleButton />
      </View>
      {showSearch ? (
        <View style={{ backgroundColor: surface.bg, borderBottomWidth: 1, borderBottomColor: surface.border, paddingHorizontal: 12, paddingVertical: 12 }}>
          <SearchPill initialQuery={searchQuery} />
        </View>
      ) : null}
      {showCategories ? <CategoryNav /> : null}
      <MenuSheet open={menuOpen} onClose={() => setMenuOpen(false)} />
    </View>
  )
}
