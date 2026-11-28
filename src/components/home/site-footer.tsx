import { router, type Href } from "expo-router"
import { Pressable, View } from "react-native"

import { AppText } from "@/components/ui/text"
import { t } from "@/lib/i18n/strings"
import { useColors } from "@/theme/theme-provider"

/** Site footer (seller plans link is intentionally omitted in the app — no billing in-app). */
export function SiteFooter() {
  const colors = useColors()
  const link = (href: string, label: string) => (
    <Pressable key={href} onPress={() => router.push(href as Href)} style={{ paddingVertical: 4 }}>
      <AppText size={14} muted>
        {label}
      </AppText>
    </Pressable>
  )
  const column = (title: string, links: [string, string][]) => (
    <View>
      <AppText size={16} weight="semibold" style={{ marginBottom: 8 }}>
        {title}
      </AppText>
      {links.map(([href, label]) => link(href, label))}
    </View>
  )
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.card, paddingHorizontal: 12, paddingVertical: 32, gap: 32 }}>
      <View>
        <Pressable onPress={() => router.navigate("/")} accessibilityLabel={t.brandHomeAria}>
          <AppText size={20} weight="bold" color={colors.primary}>
            VTON
          </AppText>
        </Pressable>
        <AppText size={14} muted style={{ marginTop: 12 }}>
          {t.footerTagline}
        </AppText>
      </View>
      {column(t.shop, [
        ["/shop", t.productCatalog],
        ["/for-you", t.forYou],
        ["/dressing-room", t.dressingRoom],
        ["/shop?category=Sale", t.shopCategorySale],
      ])}
      {column(t.homeFooterSupport, [
        ["/privacy", t.privacyPolicy],
        ["/support", t.contactSupport],
        ["/report-bug", t.reportBug],
      ])}
      {column(t.homeFooterSellers, [["/become-seller", t.becomeSeller]])}
      <View style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 24 }}>
        <AppText size={12} muted align="center">
          {new Date().getFullYear()} VTON. {t.allRightsReserved}
        </AppText>
      </View>
    </View>
  )
}
