import { useQuery } from "@tanstack/react-query"
import { ExternalLink, LayoutDashboard, LayoutGrid, MessageCircle, Package, Settings } from "lucide-react-native"
import type { ReactNode } from "react"
import { ActivityIndicator, Linking, View } from "react-native"

import { DashboardScreen } from "@/components/layout/dashboard-screen"
import { Button } from "@/components/ui/button"
import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { useRequireAuth } from "@/hooks/use-require-auth"
import { fetchBillingStatus } from "@/lib/api/billing"
import { billingStatusMessage } from "@/lib/billing/status-message"
import { isPlatformAdminRole, isVendorRole } from "@/lib/auth/roles"
import { t } from "@/lib/i18n/strings"
import { useColors } from "@/theme/theme-provider"

const WEBSITE = (process.env.EXPO_PUBLIC_WEBSITE_URL || "https://vtonchameleon.com").replace(/\/$/, "")

export const SELLER_NAV = () => [
  { href: "/admin", label: t.navOverview, icon: LayoutDashboard },
  { href: "/admin/products", label: t.navMyListings, icon: Package },
  { href: "/admin/storefront", label: t.navStorefrontSlots, icon: LayoutGrid },
  { href: "/chats", label: t.messages, icon: MessageCircle },
  { href: "/admin/settings", label: t.navMyStore, icon: Settings },
]

/**
 * Seller area layout (site SellerAdminLayout + SellerBillingGate). Subscription
 * payment is not available in the app: an inactive plan shows a notice that
 * links to the website.
 */
export function SellerShell({ children, refreshing, onRefresh, scroll }: { children: ReactNode; refreshing?: boolean; onRefresh?: () => void; scroll?: boolean }) {
  const colors = useColors()
  const { ready } = useRequireAuth()
  const { user } = useAuth()
  const isAdmin = isPlatformAdminRole(user?.role)
  const billing = useQuery({ queryKey: ["billing-status"], enabled: ready && !isAdmin, queryFn: fetchBillingStatus, retry: false })
  const blocked = !isAdmin && billing.data?.is_seller && ["expired", "suspended", "canceled"].includes(billing.data.status)
  const grace = !isAdmin && billing.data && billing.data.status === "grace" ? billingStatusMessage(billing.data) : null
  let body: ReactNode = children
  if (!ready || (!isAdmin && billing.isLoading)) {
    body = (
      <View style={{ padding: 48, alignItems: "center", gap: 8 }}>
        <ActivityIndicator color={colors.primary} />
        <AppText size={14} muted>
          {t.checkingSubscription}
        </AppText>
      </View>
    )
  } else if (user && !isVendorRole(user.role) && !isAdmin) {
    body = (
      <AppText size={14} muted style={{ padding: 24 }}>
        {t.accessDeniedVendor}
      </AppText>
    )
  } else if (blocked) {
    body = (
      <View style={{ borderRadius: 12, borderWidth: 1, borderColor: "rgba(245,158,11,0.4)", backgroundColor: "#fffbeb", padding: 20, gap: 12 }}>
        <AppText size={16} weight="semibold" color="#78350f">
          {billing.data ? billingStatusMessage(billing.data) : t.checkingSubscription}
        </AppText>
        <Button label={t.viewTariffs} rightIcon={<ExternalLink size={14} color={colors.primaryForeground} />} onPress={() => void Linking.openURL(`${WEBSITE}/admin`)} />
      </View>
    )
  }
  return (
    <DashboardScreen title={t.vendorDashboard} subtitle={t.vendorDashboardSubtitle} navItems={SELLER_NAV()} refreshing={refreshing} onRefresh={onRefresh} scroll={scroll}>
      {grace ? (
        <View style={{ marginBottom: 24, borderRadius: 8, borderWidth: 1, borderColor: "rgba(245,158,11,0.4)", backgroundColor: "#fffbeb", padding: 12 }}>
          <AppText size={14} color="#78350f">
            {grace}
          </AppText>
        </View>
      ) : null}
      {body}
    </DashboardScreen>
  )
}
