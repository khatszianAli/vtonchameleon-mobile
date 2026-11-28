import { router } from "expo-router"
import { useEffect } from "react"
import { ActivityIndicator, View } from "react-native"

import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { fetchOnboardingStatus } from "@/lib/api/seller-onboarding"
import { isVendorRole } from "@/lib/auth/roles"
import { t } from "@/lib/i18n/strings"

/** /seller/dashboard — redirect to onboarding or /admin (same as the site). */
export default function SellerDashboardRedirect() {
  const { user, isLoading, isAuthenticated } = useAuth()
  useEffect(() => {
    if (isLoading) return
    if (!isAuthenticated) return router.replace({ pathname: "/login", params: { next: "/seller/dashboard" } })
    if (!isVendorRole(user?.role)) return router.replace("/become-seller")
    void fetchOnboardingStatus().then((s) => router.replace(s.required ? "/seller/onboarding" : "/admin"))
  }, [isLoading, isAuthenticated, user])
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 8 }}>
      <ActivityIndicator />
      <AppText size={14} muted>
        {t.openingSellerDashboard}
      </AppText>
    </View>
  )
}
