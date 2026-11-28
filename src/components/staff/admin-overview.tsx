import { useQuery } from "@tanstack/react-query"
import { router, type Href } from "expo-router"
import { AlertTriangle, Bug, ExternalLink, Flag, LayoutDashboard, LayoutGrid, Package, ScrollText, Shield, Users } from "lucide-react-native"
import type { ReactNode } from "react"
import { Linking, Pressable, View } from "react-native"

import { PageTitle } from "@/components/layout/dashboard-screen"
import type { DashboardNavItem } from "@/components/layout/dashboard-screen"
import { StaffShell } from "@/components/staff/staff-panels"
import { useAuth } from "@/context/auth-provider"
import { Button } from "@/components/ui/button"
import { AppText } from "@/components/ui/text"
import { fetchAdminOverview } from "@/lib/api/admin"
import { isPlatformAdminRole, isSuperAdminRole } from "@/lib/auth/roles"
import { t } from "@/lib/i18n/strings"
import { useColors } from "@/theme/theme-provider"

const WEBSITE = (process.env.EXPO_PUBLIC_WEBSITE_URL || "https://vtonchameleon.com").replace(/\/$/, "")

/** Same items and order as the website's PlatformStaffAdminLayout. */
export const ADMIN_NAV = (superAdmin = false): DashboardNavItem[] => [
  { href: "/admin", label: t.navOverview, icon: LayoutDashboard },
  { href: "/admin/catalog", label: t.navAllProducts, icon: Package },
  { href: "/admin/collections", label: t.navCollections, icon: LayoutGrid },
  { href: "/admin/users", label: t.navUsers, icon: Users },
  { href: "/admin/reports", label: t.navReports, icon: Flag },
  { href: "/admin/bug-reports", label: t.navBugReports, icon: Bug },
  { href: "/admin/system-errors", label: t.navSystemErrors, icon: AlertTriangle },
  { href: "/admin/audit", label: t.navAuditLog, icon: ScrollText },
  ...(superAdmin ? [{ href: "/admin/staff", label: t.navStaff, icon: Shield }] : []),
]

/**
 * Shell for platform-admin pages: admin nav (Staff for super admins) and the
 * website's role gates (PlatformAdminGate / SuperAdminGate).
 */
export function AdminShell({
  children,
  require = "staff",
  refreshing,
  onRefresh,
}: {
  children: ReactNode
  require?: "staff" | "admin" | "super"
  refreshing?: boolean
  onRefresh?: () => void
}) {
  const { user } = useAuth()
  const superAdmin = isSuperAdminRole(user?.role)
  const allowed =
    require === "super" ? superAdmin : require === "admin" ? isPlatformAdminRole(user?.role) : true
  return (
    <StaffShell title={superAdmin ? t.superAdminPanel : t.adminDashboard} nav={ADMIN_NAV(superAdmin)} refreshing={refreshing} onRefresh={onRefresh}>
      {allowed ? (
        children
      ) : (
        <AppText size={14} muted>
          {require === "super" ? t.superAdminAccessOnly : t.adminAccessOnly}
        </AppText>
      )}
    </StaffShell>
  )
}

/**
 * Platform admin home. Subscriptions/tariff tools stay on the website
 * (the app has no billing UI).
 */
export function AdminOverview() {
  const colors = useColors()
  const { user } = useAuth()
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
    <AdminShell refreshing={overview.isRefetching} onRefresh={() => void overview.refetch()}>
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
        {ADMIN_NAV(isSuperAdminRole(user?.role))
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
    </AdminShell>
  )
}
