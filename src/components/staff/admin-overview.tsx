import { useQuery } from "@tanstack/react-query"
import { router, type Href } from "expo-router"
import { AlertTriangle, Bug, ChevronDown, ChevronUp, Flag, LayoutDashboard, LayoutGrid, Package, ScrollText, Shield, ShieldAlert, Store, Users, type LucideIcon } from "lucide-react-native"
import { useState, type ReactNode } from "react"
import { Pressable, View } from "react-native"

import type { DashboardNavItem } from "@/components/layout/dashboard-screen"
import { StaffShell } from "@/components/staff/staff-panels"
import { useAuth } from "@/context/auth-provider"
import { Button } from "@/components/ui/button"
import { AppText } from "@/components/ui/text"
import { fetchAdminOverview } from "@/lib/api/admin"
import { isPlatformAdminRole, isSuperAdminRole } from "@/lib/auth/roles"
import { t } from "@/lib/i18n/strings"
import { useAppTheme } from "@/theme/theme-provider"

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

function KpiCard({ label, value, icon: Icon, href, highlight }: { label: string; value: number; icon: LucideIcon; href?: string; highlight?: boolean }) {
  const { colors, isDark } = useAppTheme()
  return (
    <Pressable
      disabled={!href}
      onPress={() => href && router.push(href as Href)}
      style={{
        flexBasis: "47%",
        flexGrow: 1,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: highlight ? "rgba(245,158,11,0.4)" : colors.border,
        backgroundColor: highlight ? (isDark ? "rgba(69,26,3,0.2)" : "rgba(255,251,235,0.5)") : colors.card,
        padding: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
        <AppText size={12} weight="medium" muted style={{ flex: 1 }}>
          {label}
        </AppText>
        <Icon size={16} color={highlight ? "#d97706" : colors.primary} />
      </View>
      <AppText size={20} weight="bold" style={{ marginTop: 6 }}>
        {value.toLocaleString()}
      </AppText>
    </Pressable>
  )
}

/** Site OverviewMobileSection: collapsible card with stat chips while collapsed. */
function OverviewSection({ title, preview, children }: { title: string; preview?: ReactNode; children: ReactNode }) {
  const { colors } = useAppTheme()
  const [open, setOpen] = useState(false)
  return (
    <View style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card }}>
      <Pressable onPress={() => setOpen((v) => !v)} style={{ flexDirection: "row", alignItems: "flex-start", gap: 12, padding: 12 }}>
        <AppText size={16} weight="semibold" style={{ flex: 1 }}>
          {title}
        </AppText>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <AppText size={14} weight="medium" color={colors.primary}>
            {open ? t.overviewSectionCollapse : t.overviewSectionExpand}
          </AppText>
          {open ? <ChevronUp size={16} color={colors.primary} /> : <ChevronDown size={16} color={colors.primary} />}
        </View>
      </Pressable>
      {open ? (
        <View style={{ borderTopWidth: 1, borderTopColor: colors.border, padding: 12 }}>{children}</View>
      ) : preview ? (
        <View style={{ paddingHorizontal: 12, paddingBottom: 12, marginTop: -2 }}>{preview}</View>
      ) : null}
    </View>
  )
}

function StatPreview({ items }: { items: { label: string; value: number }[] }) {
  const { colors } = useAppTheme()
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
      {items.map((item) => (
        <View key={item.label} style={{ flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 8, backgroundColor: colors.muted, paddingHorizontal: 8, paddingVertical: 2 }}>
          <AppText size={12} muted>
            {item.label}
          </AppText>
          <AppText size={12} weight="semibold">
            {item.value}
          </AppText>
        </View>
      ))}
    </View>
  )
}

/**
 * Platform admin home — website PlatformAdminOverviewPanel. The subscription KPIs and
 * subscription requests blocks are left out (the app has no tariff/billing UI).
 */
export function AdminOverview() {
  const { colors } = useAppTheme()
  const overview = useQuery({ queryKey: ["admin-overview"], queryFn: fetchAdminOverview })
  const d = overview.data
  const grid = (children: ReactNode) => <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{children}</View>
  return (
    <AdminShell refreshing={overview.isRefetching} onRefresh={() => void overview.refetch()}>
      <View style={{ gap: 16 }}>
        <AppText size={14} muted>
          {t.adminPlatformOverviewDesc}
        </AppText>
        {overview.isLoading ? (
          <View style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding: 24 }}>
            <AppText size={14} muted>
              {t.loading}
            </AppText>
          </View>
        ) : !d ? (
          <View style={{ borderRadius: 12, borderWidth: 1, borderStyle: "dashed", borderColor: colors.border, padding: 24 }}>
            <AppText size={14} muted>
              {overview.error instanceof Error ? overview.error.message : t.adminOverviewLoadFailed}
            </AppText>
          </View>
        ) : (
          <>
            {grid(
              <>
                <KpiCard label={t.adminKpiPendingReports} value={d.pending_reports_count} icon={Flag} href="/admin/reports" highlight={d.pending_reports_count > 0} />
                <KpiCard label={t.adminKpiUsersTotal} value={d.users_total} icon={Users} href="/admin/users" />
                <KpiCard label={t.adminKpiSellersTotal} value={d.sellers_total} icon={Store} href="/admin/users" />
                <KpiCard label={t.adminKpiSuspendedSellers} value={d.suspended_sellers} icon={ShieldAlert} href="/admin/users" highlight={d.suspended_sellers > 0} />
              </>,
            )}
            <OverviewSection
              title={t.adminKpiModerationSection}
              preview={
                <StatPreview
                  items={[
                    { label: t.adminKpiChatBlocked, value: d.chat_blocked_users },
                    { label: t.adminKpiPostingBlocked, value: d.posting_blocked_users },
                    { label: t.adminKpiPermBanned, value: d.permanently_banned_users },
                  ]}
                />
              }
            >
              {grid(
                <>
                  <KpiCard label={t.adminKpiChatBlocked} value={d.chat_blocked_users} icon={ShieldAlert} />
                  <KpiCard label={t.adminKpiPostingBlocked} value={d.posting_blocked_users} icon={ShieldAlert} />
                  <KpiCard label={t.adminKpiPermBanned} value={d.permanently_banned_users} icon={ShieldAlert} />
                  <KpiCard label={t.adminKpiRecentModeration} value={d.recent_moderation_actions} icon={Flag} href="/admin/audit" />
                </>,
              )}
            </OverviewSection>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              <Button label={t.navReports} onPress={() => router.push("/admin/reports")} />
              <Button variant="outline" label={t.navUsers} onPress={() => router.push("/admin/users")} />
              <Button variant="outline" label={t.navAuditLog} onPress={() => router.push("/admin/audit")} />
            </View>
          </>
        )}
      </View>
    </AdminShell>
  )
}
