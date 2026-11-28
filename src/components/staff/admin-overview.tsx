import { useQuery } from "@tanstack/react-query"
import { router, type Href } from "expo-router"
import { Bug, ExternalLink, Flag, LayoutDashboard, Users } from "lucide-react-native"
import { Linking, Pressable, View } from "react-native"

import { PageTitle } from "@/components/layout/dashboard-screen"
import { StaffShell } from "@/components/staff/staff-panels"
import { Button } from "@/components/ui/button"
import { AppText } from "@/components/ui/text"
import { fetchAdminOverview } from "@/lib/api/admin"
import { t } from "@/lib/i18n/strings"
import { useColors } from "@/theme/theme-provider"

const WEBSITE = (process.env.EXPO_PUBLIC_WEBSITE_URL || "https://vtonchameleon.com").replace(/\/$/, "")

export const ADMIN_NAV = () => [
  { href: "/admin", label: t.navOverview, icon: LayoutDashboard },
  { href: "/admin/reports", label: t.navReports, icon: Flag },
  { href: "/admin/users", label: t.navUsers, icon: Users },
  { href: "/admin/bug-reports", label: t.navBugReports, icon: Bug },
]

/**
 * Platform admin home. The app covers day-to-day moderation; heavy tools
 * (catalog, staff, audit log, storefront settings, subscriptions) open the website.
 */
export function AdminOverview() {
  const colors = useColors()
  const overview = useQuery({ queryKey: ["admin-overview"], queryFn: fetchAdminOverview })
  const d = overview.data
  const stat = (label: string, value: number | undefined) => (
    <View key={label} style={{ flexBasis: "47%", flexGrow: 1, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding: 12 }}>
      <AppText size={12} muted>
        {label}
      </AppText>
      <AppText size={20} weight="bold">
        {value ?? "—"}
      </AppText>
    </View>
  )
  return (
    <StaffShell title={t.adminPanel} nav={ADMIN_NAV()} refreshing={overview.isRefetching} onRefresh={() => void overview.refetch()}>
      <PageTitle title={t.adminPanel} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 24 }}>
        {stat(t.navReports, d?.pending_reports_count)}
        {stat(t.navUsers, d?.users_total)}
        {stat(t.roleSeller, d?.sellers_total)}
        {stat(t.roleBuyer, d?.buyers_total)}
        {stat(t.muteChatLabel, d?.chat_blocked_users)}
        {stat(t.blockListingsLabel, d?.posting_blocked_users)}
      </View>
      <View style={{ gap: 10 }}>
        {ADMIN_NAV()
          .slice(1)
          .map((item) => (
            <Pressable key={item.href} onPress={() => router.push(item.href as Href)} style={{ flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding: 16 }}>
              <item.icon size={20} color={colors.foreground} />
              <AppText size={14} weight="medium">
                {item.label}
              </AppText>
            </Pressable>
          ))}
        <Button variant="outline" label={`${t.adminPanel} · web`} rightIcon={<ExternalLink size={14} color={colors.foreground} />} onPress={() => void Linking.openURL(`${WEBSITE}/admin`)} />
      </View>
    </StaffShell>
  )
}
