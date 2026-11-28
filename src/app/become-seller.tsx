import { useQuery } from "@tanstack/react-query"
import { router } from "expo-router"
import { CheckCircle2, ExternalLink, Store } from "lucide-react-native"
import { Linking, View } from "react-native"

import { SiteScreen } from "@/components/layout/site-screen"
import { Button } from "@/components/ui/button"
import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { isVendorRole } from "@/lib/auth/roles"
import { fetchOnboardingStatus } from "@/lib/api/seller-onboarding"
import { t } from "@/lib/i18n/strings"
import { useAppTheme } from "@/theme/theme-provider"

const WEBSITE = (process.env.EXPO_PUBLIC_WEBSITE_URL || "https://vtonchameleon.com").replace(/\/$/, "")

/**
 * /become-seller. Plans and payments are not offered inside the app (store
 * policies + owner's instruction): choosing a plan opens the website.
 */
export default function BecomeSellerScreen() {
  const { colors } = useAppTheme()
  const { user, isAuthenticated } = useAuth()
  const isVendor = isVendorRole(user?.role)
  const onboarding = useQuery({ queryKey: ["onboarding-status"], enabled: isAuthenticated && isVendor, queryFn: fetchOnboardingStatus })
  const steps = [t.becomeSellerStepRegister, t.becomeSellerStepPlan, t.becomeSellerStepStore]
  const onPrimary = () => {
    if (!isAuthenticated) return router.push({ pathname: "/register", params: { next: "/become-seller" } })
    if (!isVendor) return void Linking.openURL(`${WEBSITE}/tariffs`)
    router.push((onboarding.data?.required ? "/seller/onboarding" : "/admin") as never)
  }
  const label = !isAuthenticated ? t.becomeSellerCtaRegister : !isVendor ? t.becomeSellerCtaChoosePlan : onboarding.data?.required ? t.becomeSellerCtaSetUpStore : t.openSellerDashboard
  return (
    <SiteScreen>
      <View style={{ paddingHorizontal: 12, paddingVertical: 32 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 32 }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(8,145,178,0.1)", alignItems: "center", justifyContent: "center" }}>
            <Store size={24} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText size={24} weight="bold">
              {t.becomeSellerPageTitle}
            </AppText>
            <AppText size={14} muted style={{ marginTop: 4 }}>
              {t.becomeSellerPageDesc}
            </AppText>
          </View>
        </View>
        <View style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding: 24, gap: 12 }}>
          {steps.map((step, i) => (
            <View key={step} style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
              <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: "rgba(8,145,178,0.1)", alignItems: "center", justifyContent: "center", marginTop: 2 }}>
                <AppText size={12} weight="bold" color={colors.primary}>
                  {i + 1}
                </AppText>
              </View>
              <AppText size={14} style={{ flex: 1 }}>
                {step}
              </AppText>
            </View>
          ))}
        </View>
        <View style={{ marginTop: 32, gap: 12 }}>
          <Button size="lg" fullWidth label={onboarding.isLoading ? t.loading : label} disabled={onboarding.isLoading} onPress={onPrimary} rightIcon={isAuthenticated && !isVendor ? <ExternalLink size={14} color={colors.primaryForeground} /> : undefined} />
          <Button size="lg" variant="outline" fullWidth label={t.viewTariffs} rightIcon={<ExternalLink size={14} color={colors.foreground} />} onPress={() => void Linking.openURL(`${WEBSITE}/tariffs`)} />
        </View>
        {isVendor && onboarding.data?.required === false ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 16 }}>
            <CheckCircle2 size={16} color={colors.primary} />
            <AppText size={14} muted>
              {t.becomeSellerStoreReady}
            </AppText>
          </View>
        ) : null}
      </View>
    </SiteScreen>
  )
}
