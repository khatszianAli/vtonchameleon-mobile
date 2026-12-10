import { useQuery } from "@tanstack/react-query"
import { Image } from "expo-image"
import { LinearGradient } from "expo-linear-gradient"
import { router, type Href } from "expo-router"
import { ChevronRight, Heart, Mail, MapPin, MessageCircle, Phone, Settings, Sparkles, Trash2, User } from "lucide-react-native"
import { useEffect, useState } from "react"
import { Pressable, ScrollView, View } from "react-native"

import { PressableScale } from "@/components/motion/press-scale"
import { SiteScreen } from "@/components/layout/site-screen"
import { ProfileAvatarUpload } from "@/components/profile/profile-avatar-upload"
import { Button } from "@/components/ui/button"
import { AppText } from "@/components/ui/text"
import { TryOnHistoryLightbox, type TryOnHistoryPreview } from "@/components/vton/try-on-history-lightbox"
import { useAuth } from "@/context/auth-provider"
import { useCity } from "@/context/city-provider"
import { useVton } from "@/context/vton-provider"
import { formatUserFacingApiError } from "@/lib/api/api-error"
import { resolveAssetUrl } from "@/lib/api/http"
import { mapProductRecordToCatalog } from "@/lib/api/products"
import { fetchTryOnHistory } from "@/lib/api/tryon-history"
import { isBuyerAccount, isSellerAccount, isStaffRole, staffHomePath } from "@/lib/auth/roles"
import { displayCityName } from "@/lib/i18n/city-display"
import { t } from "@/lib/i18n/strings"
import { useColors } from "@/theme/theme-provider"
import { cardStyle, formatTryOnDate } from "@/components/profile/profile-utils"

function display(value: string | null | undefined) {
  return value?.trim() ? value.trim() : t.notProvided
}

/** /account — mobile profile hub (site app/account/page.tsx, phone layout). */
export default function AccountScreen() {
  const colors = useColors()
  const { user, isAuthenticated, isLoading, refreshUser } = useAuth()
  const { selectedCity } = useCity()
  const { humanSelfie, clearHumanSelfie } = useVton()
  const [preview, setPreview] = useState<TryOnHistoryPreview | null>(null)
  const isBuyer = isAuthenticated && isBuyerAccount(user?.role)

  useEffect(() => {
    if (isLoading || !user) return
    if (isSellerAccount(user.role)) router.replace("/admin/settings?tab=account" as Href)
    else if (isStaffRole(user.role)) router.replace(staffHomePath(user.role) as Href)
  }, [isLoading, user])

  const tryOns = useQuery({ queryKey: ["tryon-history-recent"], enabled: isBuyer, queryFn: async () => (await fetchTryOnHistory()).slice(0, 6) })
  const name = user?.name?.trim() || t.guest
  const email = display(user?.email)
  const location = display(user?.delivery_address) !== t.notProvided ? display(user?.delivery_address) : selectedCity ? displayCityName(selectedCity.name) : t.notProvided

  const infoRow = (Icon: typeof Mail, label: string, value: string) => (
    <View style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
      <Icon size={16} color={colors.primary} style={{ marginTop: 2 }} />
      <View style={{ flex: 1 }}>
        <AppText size={12} weight="medium" muted style={{ textTransform: "uppercase", letterSpacing: 0.5 }}>
          {label}
        </AppText>
        <AppText size={14} numberOfLines={1}>
          {value}
        </AppText>
      </View>
    </View>
  )
  const tile = (Icon: typeof Mail, label: string, href: string) => (
    <PressableScale
      key={label}
      onPress={() => router.push(href as Href)}
      style={[cardStyle(colors), { flexBasis: "47%", flexGrow: 1, minHeight: 72, justifyContent: "center", paddingHorizontal: 16, paddingVertical: 12, backgroundColor: colors.card }]}
    >
      <Icon size={20} color={colors.primary} />
      <AppText size={14} weight="semibold" style={{ marginTop: 8 }}>
        {label}
      </AppText>
    </PressableScale>
  )

  return (
    <SiteScreen>
      <View style={{ paddingHorizontal: 16, paddingVertical: 24 }}>
        <AppText size={20} weight="bold">
          {t.profile}
        </AppText>
        <AppText size={14} muted style={{ marginTop: 4 }}>
          {t.profileSubtitle}
        </AppText>
        {!isLoading && !isAuthenticated ? (
          <View style={{ marginTop: 32, borderRadius: 16, borderWidth: 1, borderStyle: "dashed", borderColor: colors.border, backgroundColor: colors.card, padding: 32, alignItems: "center" }}>
            <User size={40} color={colors.mutedForeground} />
            <AppText size={14} weight="medium" style={{ marginTop: 16 }}>
              {t.signInToViewProfile}
            </AppText>
            <Button style={{ marginTop: 16 }} label={t.signIn} onPress={() => router.push({ pathname: "/login", params: { next: "/account" } })} />
          </View>
        ) : (
          <View style={{ marginTop: 24, gap: 20 }}>
            <View style={[cardStyle(colors), { overflow: "hidden" }]}>
              <LinearGradient colors={["rgba(8,145,178,0.1)", "rgba(8,145,178,0.05)", "transparent"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 20 }}>
                <View style={{ flexDirection: "row", gap: 16, alignItems: "flex-start" }}>
                  <ProfileAvatarUpload avatarUrl={user?.avatar_url} name={name} disabled={!isAuthenticated || isLoading} onUploaded={() => void refreshUser()} />
                  <View style={{ flex: 1 }}>
                    <AppText size={18} weight="bold" numberOfLines={1}>
                      {isLoading ? t.loading : name}
                    </AppText>
                    <AppText size={14} muted numberOfLines={1} style={{ marginTop: 2 }}>
                      {isLoading ? "…" : email}
                    </AppText>
                    <Pressable
                      onPress={() => router.push("/profile")}
                      style={{ marginTop: 12, alignSelf: "flex-start", height: 32, borderRadius: 999, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.background }}
                    >
                      <Settings size={14} color={colors.foreground} />
                      <AppText size={12} weight="medium">
                        {t.editProfile}
                      </AppText>
                    </Pressable>
                  </View>
                </View>
              </LinearGradient>
              <View style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 20, paddingVertical: 16, gap: 12 }}>
                {infoRow(Mail, t.email, email)}
                {infoRow(Phone, t.phone, display(user?.phone))}
                {infoRow(MapPin, t.location, location)}
              </View>
            </View>

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
              {tile(Sparkles, t.fittingRoom, "/dressing-room")}
              {tile(Heart, t.favorites, "/profile/wishlist")}
              {tile(MessageCircle, t.messages, "/chats")}
              {tile(Settings, t.settings, "/profile")}
            </View>

            <View style={[cardStyle(colors), { padding: 20 }]}>
              <AppText size={16} weight="semibold">
                {t.tryOnPhoto}
              </AppText>
              <AppText size={14} muted style={{ marginTop: 4 }}>
                {humanSelfie ? t.tryOnPhotoSaved : t.tryOnPhotoHint}
              </AppText>
              {humanSelfie ? (
                <View style={{ marginTop: 16, flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: "rgba(240,238,235,0.3)", padding: 12 }}>
                  <Image source={{ uri: humanSelfie.previewUrl }} style={{ width: 56, height: 56, borderRadius: 28, borderWidth: 2, borderColor: colors.primary }} contentFit="cover" />
                  <View style={{ flex: 1 }}>
                    <AppText size={14} weight="medium">
                      {t.activeSelfie}
                    </AppText>
                    <AppText size={12} muted>
                      {t.activeSelfieHint}
                    </AppText>
                  </View>
                  <Button variant="outline" size="sm" label={t.remove} textColor={colors.destructive} leftIcon={<Trash2 size={16} color={colors.destructive} />} onPress={clearHumanSelfie} />
                </View>
              ) : (
                <Button style={{ marginTop: 16 }} fullWidth label={t.uploadInFittingRoom} onPress={() => router.push("/dressing-room")} />
              )}
            </View>

            <View style={[cardStyle(colors), { padding: 20 }]}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <AppText size={16} weight="semibold">
                    {t.recentTryOns}
                  </AppText>
                  <AppText size={14} muted style={{ marginTop: 4 }}>
                    {t.recentTryOnsSubtitle}
                  </AppText>
                </View>
                <Pressable onPress={() => router.push("/profile/wardrobe")} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <AppText size={12} weight="medium" color={colors.primary}>
                    {t.viewAll}
                  </AppText>
                  <ChevronRight size={14} color={colors.primary} />
                </Pressable>
              </View>
              {tryOns.isLoading ? (
                <AppText size={14} muted style={{ marginTop: 24 }}>
                  {t.loadingRecentTryOns}
                </AppText>
              ) : null}
              {tryOns.error ? (
                <View style={{ marginTop: 24, borderRadius: 8, backgroundColor: "rgba(223,32,46,0.1)", paddingHorizontal: 12, paddingVertical: 8 }}>
                  <AppText size={14} color={colors.destructive}>
                    {formatUserFacingApiError(tryOns.error, t.couldNotLoadTryOns)}
                  </AppText>
                </View>
              ) : null}
              {!tryOns.isLoading && !tryOns.error && (tryOns.data?.length ?? 0) === 0 ? (
                <View style={{ marginTop: 24, borderRadius: 12, borderWidth: 1, borderStyle: "dashed", borderColor: colors.border, backgroundColor: "rgba(240,238,235,0.2)", paddingHorizontal: 16, paddingVertical: 32, alignItems: "center" }}>
                  <Sparkles size={32} color={colors.mutedForeground} />
                  <AppText size={14} weight="medium" style={{ marginTop: 12 }}>
                    {t.noTryOnsYet}
                  </AppText>
                  <AppText size={14} muted align="center" style={{ marginTop: 4 }}>
                    {t.startInFittingRoom}
                  </AppText>
                  <Button style={{ marginTop: 16 }} label={t.openFittingRoom} onPress={() => router.push("/dressing-room")} />
                </View>
              ) : null}
              {tryOns.data && tryOns.data.length > 0 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingTop: 16 }}>
                  {tryOns.data.map((item) => {
                    const product = item.product ? mapProductRecordToCatalog(item.product) : null
                    const imageUrl = resolveAssetUrl(item.result_image_url)
                    const label = product?.name ?? t.virtualLook
                    return (
                      <View key={item.id} style={{ width: 144, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background, overflow: "hidden" }}>
                        <Pressable onPress={() => setPreview({ imageUrl, title: label, subtitle: formatTryOnDate(item.created_at) })}>
                          <Image source={{ uri: imageUrl }} style={{ width: "100%", aspectRatio: 3 / 4 }} contentFit="cover" />
                        </Pressable>
                        <Pressable onPress={() => router.push((product ? `/product/${product.id}` : "/profile/wardrobe") as Href)} style={{ padding: 8 }}>
                          <AppText size={12} weight="medium" numberOfLines={1}>
                            {label}
                          </AppText>
                          <AppText size={11} muted>
                            {formatTryOnDate(item.created_at)}
                          </AppText>
                        </Pressable>
                      </View>
                    )
                  })}
                </ScrollView>
              ) : null}
            </View>
          </View>
        )}
      </View>
      <TryOnHistoryLightbox preview={preview} onClose={() => setPreview(null)} />
    </SiteScreen>
  )
}
