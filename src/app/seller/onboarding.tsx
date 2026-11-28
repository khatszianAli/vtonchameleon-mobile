import { router } from "expo-router"
import { Store } from "lucide-react-native"
import { useEffect, useState } from "react"
import { ActivityIndicator, View } from "react-native"

import { SiteScreen } from "@/components/layout/site-screen"
import { Button } from "@/components/ui/button"
import { FieldLabel, OptionList } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { CLOTHING_CATEGORY_OPTIONS, fetchOnboardingStatus, submitSellerOnboarding, type ClothingCategory } from "@/lib/api/seller-onboarding"
import { isVendorRole } from "@/lib/auth/roles"
import { t } from "@/lib/i18n/strings"
import { notifyError, notifySuccess } from "@/lib/notifications"
import { useAppTheme } from "@/theme/theme-provider"

/** /seller/onboarding — first store setup (site SellerOnboardingPage). */
export default function SellerOnboardingScreen() {
  const { colors } = useAppTheme()
  const { user, isLoading, isAuthenticated, refreshUser } = useAuth()
  const [shopName, setShopName] = useState("")
  const [phone, setPhone] = useState("")
  const [instagram, setInstagram] = useState("")
  const [category, setCategory] = useState<ClothingCategory>("women")
  const [submitting, setSubmitting] = useState(false)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    if (isLoading) return
    if (!isAuthenticated) return router.replace({ pathname: "/login", params: { next: "/seller/onboarding" } })
    if (!isVendorRole(user?.role)) return router.replace("/become-seller")
    void fetchOnboardingStatus()
      .then((s) => {
        if (s.completed) router.replace("/admin")
      })
      .catch(() => {})
      .finally(() => setChecking(false))
  }, [isLoading, isAuthenticated, user])
  useEffect(() => {
    if (user?.phone) setPhone(user.phone)
    if (user?.shop_name) setShopName(user.shop_name)
    if (user?.instagram) setInstagram(user.instagram)
  }, [user])

  const submit = async () => {
    setSubmitting(true)
    try {
      await submitSellerOnboarding({ shop_name: shopName.trim(), phone: phone.trim(), instagram: instagram.trim() || null, clothing_category: category })
      await refreshUser()
      notifySuccess(t.storeCreatedWelcome)
      router.replace("/admin")
    } catch (err) {
      notifyError(err, t.couldNotSaveDetails)
    } finally {
      setSubmitting(false)
    }
  }

  if (isLoading || checking) {
    return (
      <SiteScreen>
        <ActivityIndicator style={{ marginTop: 64 }} color={colors.primary} />
      </SiteScreen>
    )
  }
  const label = (v: ClothingCategory, fallback: string) => (v === "women" ? t.shopCategoryWomen : v === "men" ? t.shopCategoryMen : v === "kids" ? t.shopCategoryKids : fallback)
  return (
    <SiteScreen>
      <View style={{ paddingHorizontal: 24, paddingVertical: 40 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 32 }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(8,145,178,0.1)", alignItems: "center", justifyContent: "center" }}>
            <Store size={24} color="#0e7490" />
          </View>
          <View style={{ flex: 1 }}>
            <AppText size={24} weight="bold">
              {t.setUpStore}
            </AppText>
            <AppText size={14} muted>
              {t.setUpStoreDesc}
            </AppText>
          </View>
        </View>
        <View style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding: 24, gap: 20 }}>
          <View>
            <FieldLabel>{t.storeBrandName}</FieldLabel>
            <Input value={shopName} onChangeText={setShopName} placeholder={t.storeNamePlaceholder} />
          </View>
          <View>
            <FieldLabel>{t.contactPhoneWhatsApp}</FieldLabel>
            <Input value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder={t.phonePlaceholder} />
          </View>
          <View>
            <FieldLabel>{t.instagramOptional}</FieldLabel>
            <Input value={instagram} onChangeText={setInstagram} autoCapitalize="none" placeholder={t.instagramPlaceholder} />
          </View>
          <View>
            <FieldLabel>{t.clothingCategory}</FieldLabel>
            <OptionList<ClothingCategory> value={category} options={CLOTHING_CATEGORY_OPTIONS.map((o) => ({ value: o.value, label: label(o.value, o.label) }))} onChange={setCategory} />
          </View>
          <Button fullWidth label={submitting ? t.saving : t.openSellerDashboard} disabled={submitting || !shopName.trim() || !phone.trim()} onPress={() => void submit()} />
        </View>
      </View>
    </SiteScreen>
  )
}
