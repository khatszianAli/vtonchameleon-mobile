import { useLocalSearchParams } from "expo-router"
import { Bell, Ruler, Sparkles, UserRound } from "lucide-react-native"
import { useEffect, useMemo, useState } from "react"
import { Pressable, View } from "react-native"

import { PageTitle } from "@/components/layout/dashboard-screen"
import { ProfileAvatarUpload } from "@/components/profile/profile-avatar-upload"
import {
  AccountSecurityCard,
  DefaultSizesSection,
  DeliveryAddressesSection,
  NotificationSettingsSection,
  SectionCard,
  ThemeSettingsSection,
  TryOnSettingsSection,
} from "@/components/profile/profile-sections"
import { ProfileShell } from "@/components/profile/profile-shell"
import { Button } from "@/components/ui/button"
import { FieldLabel } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { updateProfile } from "@/lib/api/users"
import { t } from "@/lib/i18n/strings"
import { notifyError, notifySuccess } from "@/lib/notifications"
import { isValidPhone } from "@/lib/validation/phone"
import { useAppTheme } from "@/theme/theme-provider"

type Tab = "personal" | "sizes" | "tryon" | "notifications"

/** /profile — buyer settings with the same four tabs as the site. */
export default function ProfileSettingsScreen() {
  const { colors } = useAppTheme()
  const params = useLocalSearchParams<{ tab?: string }>()
  const { user, refreshUser } = useAuth()
  const [tab, setTab] = useState<Tab>("personal")
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    const v = params.tab
    setTab(v === "sizes" || v === "tryon" || v === "notifications" ? v : "personal")
  }, [params.tab])
  useEffect(() => {
    if (user) {
      setName(user.name)
      setPhone(user.phone ?? "")
    }
  }, [user])
  const dirty = useMemo(() => Boolean(user) && (name.trim() !== (user?.name ?? "").trim() || phone.trim() !== (user?.phone ?? "").trim()), [user, name, phone])
  const phoneInvalid = phone.trim() !== "" && !isValidPhone(phone)

  const tabs: { value: Tab; label: string; icon: typeof Bell }[] = [
    { value: "personal", label: t.profileTabPersonal, icon: UserRound },
    { value: "sizes", label: t.profileTabSizes, icon: Ruler },
    { value: "tryon", label: t.profileTabTryOn, icon: Sparkles },
    { value: "notifications", label: t.profileTabNotifications, icon: Bell },
  ]

  const save = async () => {
    if (phoneInvalid) return
    setSaving(true)
    try {
      await updateProfile({ name: name.trim(), phone: phone.trim() })
      await refreshUser()
      notifySuccess(t.profileSaved)
    } catch (err) {
      notifyError(err, t.updateFailed)
    } finally {
      setSaving(false)
    }
  }

  return (
    <ProfileShell>
      <PageTitle title={t.myProfile} subtitle={t.updateProfileDetails} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4, borderRadius: 10, backgroundColor: colors.muted, padding: 4, marginBottom: 24 }}>
        {tabs.map((item) => {
          const active = item.value === tab
          const Icon = item.icon
          return (
            <Pressable
              key={item.value}
              onPress={() => setTab(item.value)}
              style={{ flexBasis: "48%", flexGrow: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 10, borderRadius: 8, backgroundColor: active ? colors.background : "transparent", shadowColor: "#000", shadowOpacity: active ? 0.06 : 0, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } }}
            >
              <Icon size={16} color={colors.foreground} />
              <AppText size={12} weight="medium">
                {item.label}
              </AppText>
            </Pressable>
          )
        })}
      </View>
      {tab === "personal" ? (
        <View style={{ gap: 24 }}>
          <AccountSecurityCard />
          <SectionCard>
            {dirty ? (
              <View style={{ borderRadius: 8, backgroundColor: "#fffbeb", borderWidth: 1, borderColor: "#fcd34d", paddingHorizontal: 12, paddingVertical: 8 }}>
                <AppText size={12} color="#92400e">
                  {t.unsavedChangesBanner}
                </AppText>
              </View>
            ) : null}
            <View style={{ flexDirection: "row", alignItems: "center", gap: 16, borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 16 }}>
              <ProfileAvatarUpload avatarUrl={user?.avatar_url} name={user?.name ?? ""} onUploaded={() => void refreshUser()} />
              <View style={{ flex: 1 }}>
                <AppText size={14} weight="medium">
                  {t.profilePhoto}
                </AppText>
                <AppText size={12} muted>
                  {t.profilePhotoHint}
                </AppText>
              </View>
            </View>
            <View>
              <FieldLabel>{t.fullName}</FieldLabel>
              <Input value={name} onChangeText={setName} />
            </View>
            {user ? (
              <View style={{ gap: 6 }}>
                <FieldLabel>{t.email}</FieldLabel>
                <Input value={user.email} editable={false} style={{ opacity: 0.6 }} />
                <AppText size={12} muted>
                  {t.emailReadOnlyHint}
                </AppText>
                <View style={{ alignSelf: "flex-start", borderRadius: 999, backgroundColor: user.email_verified ? "#ecfdf5" : "#fffbeb", paddingHorizontal: 8, paddingVertical: 2 }}>
                  <AppText size={12} weight="medium" color={user.email_verified ? "#047857" : "#b45309"}>
                    {user.email_verified ? `✓ ${t.emailVerified}` : t.emailNotVerified}
                  </AppText>
                </View>
              </View>
            ) : null}
            <View>
              <FieldLabel>{t.phone}</FieldLabel>
              <Input value={phone} onChangeText={setPhone} keyboardType="phone-pad" invalid={phoneInvalid} />
              {phoneInvalid ? (
                <AppText size={12} color={colors.destructive} style={{ marginTop: 4 }}>
                  {t.invalidPhone}
                </AppText>
              ) : null}
            </View>
            <View style={{ flexDirection: "row" }}>
              <Button label={saving ? t.saving : t.saveChanges} disabled={saving || !dirty || phoneInvalid} onPress={() => void save()} />
            </View>
          </SectionCard>
          <ThemeSettingsSection />
          <DeliveryAddressesSection />
        </View>
      ) : tab === "sizes" ? (
        <DefaultSizesSection />
      ) : tab === "tryon" ? (
        <TryOnSettingsSection />
      ) : (
        <NotificationSettingsSection />
      )}
    </ProfileShell>
  )
}
