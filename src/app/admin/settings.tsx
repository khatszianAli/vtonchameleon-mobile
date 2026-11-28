import { useQuery } from "@tanstack/react-query"
import { useLocalSearchParams } from "expo-router"
import { Plus, Settings, Trash2, UserRound } from "lucide-react-native"
import { useEffect, useState } from "react"
import { Pressable, Switch, View } from "react-native"

import { PageTitle } from "@/components/layout/dashboard-screen"
import { ProfileAvatarUpload } from "@/components/profile/profile-avatar-upload"
import { SectionCard, ThemeSettingsSection } from "@/components/profile/profile-sections"
import { SellerAvatar } from "@/components/seller/seller-bits"
import { SellerShell } from "@/components/seller/seller-shell"
import { Button } from "@/components/ui/button"
import { FieldLabel } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { AppText } from "@/components/ui/text"
import { pickImage } from "@/components/vton/selfie-picker"
import { useAuth } from "@/context/auth-provider"
import { useCity } from "@/context/city-provider"
import { formatUserFacingApiError } from "@/lib/api/api-error"
import { fetchSellerSettings, patchSellerSettings, uploadSellerAvatar } from "@/lib/api/seller-settings"
import { updateProfile } from "@/lib/api/users"
import { t } from "@/lib/i18n/strings"
import { notifyAdminError, notifyError, notifySuccess } from "@/lib/notifications"
import { CONTACT_PLATFORM_OPTIONS, defaultLabelForPlatform, mapApiContactLinks, newContactLink, resolveSellerContactLinks, type SellerContactLink } from "@/lib/seller-contact-platforms"
import { isValidPhone } from "@/lib/validation/phone"
import { useAppTheme } from "@/theme/theme-provider"

function ShopTab() {
  const { colors } = useAppTheme()
  const { refreshUser } = useAuth()
  const { cities } = useCity()
  const settings = useQuery({ queryKey: ["seller-settings"], queryFn: fetchSellerSettings })
  const [shopName, setShopName] = useState("")
  const [description, setDescription] = useState("")
  const [cityIds, setCityIds] = useState<number[]>([])
  const [delivery, setDelivery] = useState(false)
  const [links, setLinks] = useState<SellerContactLink[]>([])
  const [saving, setSaving] = useState(false)
  const [avatarUploading, setAvatarUploading] = useState(false)
  useEffect(() => {
    const s = settings.data
    if (!s) return
    setShopName(s.shop_name ?? "")
    setDescription(s.shop_description ?? "")
    setCityIds(s.city_ids ?? [])
    setDelivery(Boolean(s.provides_delivery))
    setLinks(resolveSellerContactLinks({ contactLinks: mapApiContactLinks(s.contact_links), whatsapp: s.whatsapp, instagram: s.instagram, location2gis: s.location_2gis }))
  }, [settings.data])

  const save = async () => {
    if (cityIds.length === 0) return notifyError(new Error(t.selectOperatingCity), t.selectOperatingCity)
    setSaving(true)
    try {
      await patchSellerSettings({
        shop_name: shopName.trim() || null,
        shop_description: description.trim() || null,
        contact_links: links.filter((l) => l.url.trim()).map((l) => ({ id: l.id, platform: l.platform, label: l.label ?? defaultLabelForPlatform(l.platform), url: l.url.trim() })),
        city_ids: cityIds,
        provides_delivery: delivery,
      })
      await settings.refetch()
      await refreshUser()
      const names = cities.filter((c) => cityIds.includes(c.id)).map((c) => c.name).join(", ") || t.yourSelectedCities
      notifySuccess(t.settingsUpdatedCities(names))
    } catch (err) {
      notifyError(err, t.couldNotSaveSettings)
    } finally {
      setSaving(false)
    }
  }
  const changeAvatar = async () => {
    const file = await pickImage("library", { allowsEditing: true })
    if (!file) return
    setAvatarUploading(true)
    try {
      await uploadSellerAvatar(file)
      await settings.refetch()
    } catch (err) {
      notifyError(err, t.couldNotUploadPhoto)
    } finally {
      setAvatarUploading(false)
    }
  }

  if (settings.isLoading) return <AppText size={14} muted>{t.loading}</AppText>
  if (settings.error) {
    return (
      <View style={{ gap: 8 }}>
        <AppText size={14} color={colors.destructive}>
          {formatUserFacingApiError(settings.error, t.failedLoadShopSettings)}
        </AppText>
        <Button variant="outline" label={t.retry} onPress={() => void settings.refetch()} />
      </View>
    )
  }
  return (
    <View style={{ gap: 24 }}>
      <SectionCard title={t.storeHubProfileTitle} description={t.storeHubProfileDesc}>
        <Pressable onPress={() => void changeAvatar()} disabled={avatarUploading} style={{ flexDirection: "row", alignItems: "center", gap: 12, opacity: avatarUploading ? 0.6 : 1 }}>
          <SellerAvatar avatarUrl={settings.data?.avatar_url} size={64} />
          <AppText size={14} weight="medium" color={colors.primary}>
            {t.uploadProfilePhoto}
          </AppText>
        </Pressable>
        <View>
          <FieldLabel>{t.storeNameLabel}</FieldLabel>
          <Input value={shopName} onChangeText={setShopName} placeholder={t.shopNamePlaceholder} maxLength={160} />
        </View>
        <View>
          <FieldLabel>{t.storeDescriptionLabel}</FieldLabel>
          <Input value={description} onChangeText={setDescription} multiline maxLength={1000} style={{ minHeight: 100, textAlignVertical: "top" }} />
        </View>
      </SectionCard>
      <SectionCard title={t.storeHubContactsTitle} description={t.storeHubContactsDesc}>
        {links.map((link) => (
          <View key={link.id} style={{ gap: 6, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 10 }}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {CONTACT_PLATFORM_OPTIONS.map((o) => {
                const active = o.value === link.platform
                return (
                  <Pressable key={o.value} onPress={() => setLinks((prev) => prev.map((l) => (l.id === link.id ? { ...l, platform: o.value, label: defaultLabelForPlatform(o.value) } : l)))} style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.primary : "transparent" }}>
                    <AppText size={12} color={active ? colors.primaryForeground : colors.foreground}>
                      {o.label}
                    </AppText>
                  </Pressable>
                )
              })}
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Input style={{ flex: 1 }} value={link.url} onChangeText={(v) => setLinks((prev) => prev.map((l) => (l.id === link.id ? { ...l, url: v } : l)))} autoCapitalize="none" placeholder={t.contactLinkPlaceholder} />
              <Pressable onPress={() => setLinks((prev) => prev.filter((l) => l.id !== link.id))} style={{ padding: 6 }}>
                <Trash2 size={16} color={colors.destructive} />
              </Pressable>
            </View>
          </View>
        ))}
        <Button variant="outline" label={t.addContact} leftIcon={<Plus size={14} color={colors.foreground} />} onPress={() => setLinks((prev) => [...prev, newContactLink()])} />
      </SectionCard>
      <SectionCard title={t.storeHubCitiesTitle} description={t.storeHubCitiesDesc}>
        <FieldLabel>{t.storeOperatingCities}</FieldLabel>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {cities.map((c) => {
            const active = cityIds.includes(c.id)
            return (
              <Pressable key={c.id} onPress={() => setCityIds((prev) => (active ? prev.filter((x) => x !== c.id) : [...prev, c.id]))} style={{ height: 32, paddingHorizontal: 12, borderRadius: 6, justifyContent: "center", borderWidth: 1, borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.primary : "transparent" }}>
                <AppText size={13} color={active ? colors.primaryForeground : colors.foreground}>
                  {c.name}
                </AppText>
              </Pressable>
            )
          })}
        </View>
        <AppText size={12} muted>
          {t.storeHubCitiesProductsHint}
        </AppText>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View style={{ flex: 1 }}>
            <AppText size={14} weight="medium">
              {t.offerDeliveryLabel}
            </AppText>
            <AppText size={12} muted>
              {t.offerDeliveryDesc}
            </AppText>
          </View>
          <Switch value={delivery} onValueChange={setDelivery} trackColor={{ true: colors.primary, false: colors.secondary }} thumbColor="#fff" />
        </View>
      </SectionCard>
      <Button label={saving ? t.saving : t.saveShopSettings} disabled={saving} onPress={() => void save()} fullWidth />
    </View>
  )
}

function AccountTab() {
  const { colors } = useAppTheme()
  const { user, refreshUser } = useAuth()
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [address, setAddress] = useState("")
  const [chat, setChat] = useState(true)
  const [marketing, setMarketing] = useState(false)
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    if (!user) return
    setName(user.name)
    setPhone(user.phone ?? "")
    setAddress(user.delivery_address ?? "")
    setChat(Boolean(user.email_notifications_enabled))
    setMarketing(Boolean(user.email_marketing_enabled))
  }, [user])
  const phoneInvalid = phone.trim() !== "" && !isValidPhone(phone)
  const save = async () => {
    setSaving(true)
    try {
      await updateProfile({ name: name.trim(), phone: phone.trim(), delivery_address: address.trim(), email_notifications_enabled: chat, email_marketing_enabled: marketing })
      await refreshUser()
      notifySuccess(t.accountSettingsSaved)
    } catch (err) {
      notifyAdminError(err, t.saveFailed)
    } finally {
      setSaving(false)
    }
  }
  const toggle = (label: string, value: boolean, set: (v: boolean) => void) => (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <AppText size={14} style={{ flex: 1 }}>
        {label}
      </AppText>
      <Switch value={value} onValueChange={set} trackColor={{ true: colors.primary, false: colors.secondary }} thumbColor="#fff" />
    </View>
  )
  return (
    <View style={{ gap: 24 }}>
      <SectionCard>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
          <ProfileAvatarUpload avatarUrl={user?.avatar_url} name={user?.name ?? ""} onUploaded={() => void refreshUser()} />
          <AppText size={14} muted style={{ flex: 1 }}>
            {user?.email}
          </AppText>
        </View>
        <View>
          <FieldLabel>{t.fullName}</FieldLabel>
          <Input value={name} onChangeText={setName} />
        </View>
        <View>
          <FieldLabel>{t.phone}</FieldLabel>
          <Input value={phone} onChangeText={setPhone} keyboardType="phone-pad" invalid={phoneInvalid} />
        </View>
        <View>
          <FieldLabel>{t.deliveryAddress}</FieldLabel>
          <Input value={address} onChangeText={setAddress} multiline />
        </View>
        {toggle(t.emailNewChatMessages, chat, setChat)}
        {toggle(t.emailMarketingToggle, marketing, setMarketing)}
        <Button label={saving ? t.saving : t.saveChanges} disabled={saving || phoneInvalid} onPress={() => void save()} />
      </SectionCard>
      <ThemeSettingsSection />
    </View>
  )
}

/** /admin/settings — seller account + store hub (site VendorSettingsForm). */
export default function SellerSettingsScreen() {
  const { colors } = useAppTheme()
  const params = useLocalSearchParams<{ tab?: string }>()
  const [tab, setTab] = useState<"account" | "shop">(params.tab === "account" ? "account" : "shop")
  useEffect(() => {
    if (params.tab === "account" || params.tab === "shop") setTab(params.tab)
  }, [params.tab])
  const item = (value: "account" | "shop", label: string, Icon: typeof Settings) => (
    <Pressable onPress={() => setTab(value)} style={{ flex: 1, minHeight: 40, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 8, backgroundColor: tab === value ? colors.background : "transparent" }}>
      <Icon size={16} color={colors.foreground} />
      <AppText size={13} weight="medium">
        {label}
      </AppText>
    </Pressable>
  )
  return (
    <SellerShell>
      <PageTitle title={t.navMyStore} subtitle={t.storeHubPageDesc} />
      <View style={{ flexDirection: "row", borderRadius: 10, backgroundColor: colors.muted, padding: 4, marginBottom: 24 }}>
        {item("account", t.personalDataTab, UserRound)}
        {item("shop", t.navMyStore, Settings)}
      </View>
      {tab === "shop" ? <ShopTab /> : <AccountTab />}
    </SellerShell>
  )
}
