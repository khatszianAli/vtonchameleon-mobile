import { useQuery } from "@tanstack/react-query"
import { Image } from "expo-image"
import { router } from "expo-router"
import { Check, ChevronRight, KeyRound, MapPin, Pencil, Shield, Star, Trash2 } from "lucide-react-native"
import { useEffect, useState, type ReactNode } from "react"
import { Alert, Pressable, Switch, View } from "react-native"

import { Button } from "@/components/ui/button"
import { FieldLabel, OptionList } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { useVton } from "@/context/vton-provider"
import { formatUserFacingApiError } from "@/lib/api/api-error"
import { createDeliveryAddress, deleteDeliveryAddress, fetchDeliveryAddresses, updateDeliveryAddress, type DeliveryAddress } from "@/lib/api/addresses"
import { clearTryOnHistory, fetchTryOnHistory } from "@/lib/api/tryon-history"
import { updateProfile } from "@/lib/api/users"
import { t } from "@/lib/i18n/strings"
import { notifyError, notifySuccess } from "@/lib/notifications"
import { CLOTHING_SIZE_OPTIONS, SHOE_SIZE_OPTIONS } from "@/lib/sizes/constants"
import { useAppTheme, type ThemePreference } from "@/theme/theme-provider"

export function SectionCard({ title, description, children }: { title?: string; description?: string; children: ReactNode }) {
  const { colors } = useAppTheme()
  return (
    <View style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding: 24, gap: 16 }}>
      {title ? (
        <View>
          <AppText size={16} weight="semibold">
            {title}
          </AppText>
          {description ? (
            <AppText size={14} muted style={{ marginTop: 2 }}>
              {description}
            </AppText>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  )
}

function confirm(message: string): Promise<boolean> {
  return new Promise((resolve) =>
    Alert.alert(message, undefined, [
      { text: t.cancel, style: "cancel", onPress: () => resolve(false) },
      { text: "OK", style: "destructive", onPress: () => resolve(true) },
    ]),
  )
}

export function AccountSecurityCard() {
  const { colors } = useAppTheme()
  const { user } = useAuth()
  return (
    <SectionCard>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <Shield size={20} color={colors.foreground} />
        <View style={{ flex: 1 }}>
          <AppText size={14} weight="semibold">
            {t.accountSecurityTitle}
          </AppText>
          <AppText size={14} muted style={{ marginTop: 4 }}>
            {t.accountSecurityCardDesc}
          </AppText>
          {user ? (
            <AppText size={14} muted style={{ marginTop: 8 }}>
              {user.email} · {user.email_verified ? t.emailVerified : t.emailNotVerified}
            </AppText>
          ) : null}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 }}>
            <KeyRound size={14} color={colors.mutedForeground} />
            <AppText size={14} muted>
              {t.securityStatusPassword}
            </AppText>
          </View>
        </View>
      </View>
      <Button variant="secondary" label={t.openSecuritySettings} rightIcon={<ChevronRight size={16} color={colors.foreground} />} onPress={() => router.push("/profile/security")} fullWidth />
    </SectionCard>
  )
}

export function ThemeSettingsSection() {
  const { colors, preference, setPreference } = useAppTheme()
  const options: { value: ThemePreference; title: string; desc: string }[] = [
    { value: "light", title: t.themeOptionLight, desc: t.themeOptionLightDesc },
    { value: "system", title: t.themeOptionSystem, desc: t.themeOptionSystemDesc },
    { value: "dark", title: t.themeOptionDark, desc: t.themeOptionDarkDesc },
  ]
  return (
    <SectionCard title={t.themeSettingsTitle} description={t.themeSettingsDesc}>
      {options.map((o) => {
        const active = o.value === preference
        return (
          <Pressable key={o.value} onPress={() => setPreference(o.value)} style={{ flexDirection: "row", gap: 12, alignItems: "center", borderRadius: 8, borderWidth: 1, borderColor: active ? colors.primary : colors.border, backgroundColor: active ? "rgba(8,145,178,0.06)" : "transparent", padding: 12 }}>
            <View style={{ flex: 1 }}>
              <AppText size={14} weight="semibold">
                {o.title}
              </AppText>
              <AppText size={12} muted>
                {o.desc}
              </AppText>
            </View>
            {active ? <Check size={16} color={colors.primary} /> : null}
          </Pressable>
        )
      })}
    </SectionCard>
  )
}

export function DeliveryAddressesSection() {
  const { colors } = useAppTheme()
  const { refreshUser } = useAuth()
  const query = useQuery({ queryKey: ["addresses"], queryFn: fetchDeliveryAddresses })
  const [editing, setEditing] = useState<DeliveryAddress | "new" | null>(null)
  const [label, setLabel] = useState("")
  const [address, setAddress] = useState("")
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const rows = query.data ?? []
  const reload = async () => {
    await query.refetch()
    await refreshUser()
  }
  const startEdit = (row: DeliveryAddress | "new") => {
    setEditing(row)
    setLabel(row === "new" ? "" : row.label)
    setAddress(row === "new" ? "" : row.address)
    setFormError(null)
  }
  const save = async () => {
    if (!address.trim()) return setFormError(t.addressEmpty)
    setSaving(true)
    try {
      if (editing && editing !== "new") await updateDeliveryAddress(editing.id, { label: label.trim(), address: address.trim() })
      else await createDeliveryAddress({ label: label.trim(), address: address.trim(), is_default: rows.length === 0 })
      notifySuccess(t.addressSaved)
      setEditing(null)
      await reload()
    } catch (err) {
      notifyError(err, t.updateFailed)
    } finally {
      setSaving(false)
    }
  }
  return (
    <SectionCard title={t.deliveryAddressesTitle} description={t.deliveryAddressesDesc}>
      {query.isLoading ? <AppText size={14} muted>{t.loading}</AppText> : null}
      {query.error ? <AppText size={14} color={colors.destructive}>{formatUserFacingApiError(query.error, t.failedLoad)}</AppText> : null}
      {!query.isLoading && rows.length === 0 ? <AppText size={14} muted>{t.noDeliveryAddresses}</AppText> : null}
      {rows.map((row) => (
        <View key={row.id} style={{ flexDirection: "row", alignItems: "flex-start", gap: 10, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 12 }}>
          <MapPin size={16} color={colors.primary} style={{ marginTop: 2 }} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <AppText size={14} weight="semibold">
                {row.label.trim() || t.deliveryAddress}
              </AppText>
              {row.is_default ? (
                <View style={{ borderRadius: 999, backgroundColor: "rgba(8,145,178,0.1)", paddingHorizontal: 6 }}>
                  <AppText size={10} weight="semibold" color={colors.primary}>
                    {t.defaultAddressBadge}
                  </AppText>
                </View>
              ) : null}
            </View>
            <AppText size={14} muted>
              {row.address}
            </AppText>
          </View>
          {!row.is_default ? (
            <Pressable accessibilityLabel={t.setDefaultAddress} onPress={async () => { try { await updateDeliveryAddress(row.id, { is_default: true }); await reload(); notifySuccess(t.addressSaved) } catch (err) { notifyError(err, t.updateFailed) } }} style={{ padding: 4 }}>
              <Star size={16} color={colors.mutedForeground} />
            </Pressable>
          ) : null}
          <Pressable accessibilityLabel={t.editAddress} onPress={() => startEdit(row)} style={{ padding: 4 }}>
            <Pencil size={16} color={colors.mutedForeground} />
          </Pressable>
          <Pressable accessibilityLabel={t.deleteAddress} onPress={async () => { if (!(await confirm(t.deleteAddressConfirm))) return; try { await deleteDeliveryAddress(row.id); await reload(); notifySuccess(t.addressDeleted) } catch (err) { notifyError(err, t.updateFailed) } }} style={{ padding: 4 }}>
            <Trash2 size={16} color={colors.destructive} />
          </Pressable>
        </View>
      ))}
      {editing ? (
        <View style={{ gap: 12, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 16 }}>
          <AppText size={14} weight="semibold">
            {editing === "new" ? t.addAddress : t.editAddress}
          </AppText>
          <View>
            <FieldLabel>{t.addressLabel}</FieldLabel>
            <Input value={label} onChangeText={setLabel} placeholder={t.addressLabelPlaceholder} />
          </View>
          <View>
            <FieldLabel>{t.deliveryAddress}</FieldLabel>
            <Input value={address} onChangeText={setAddress} multiline />
          </View>
          {formError ? <AppText size={12} color={colors.destructive}>{formError}</AppText> : null}
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button label={saving ? t.saving : t.saveChanges} disabled={saving} onPress={() => void save()} />
            <Button variant="outline" label={t.cancel} onPress={() => setEditing(null)} />
          </View>
        </View>
      ) : (
        <Button variant="outline" label={t.addAddress} onPress={() => startEdit("new")} />
      )}
    </SectionCard>
  )
}

const NONE = "__none__"

export function DefaultSizesSection() {
  const { user, refreshUser } = useAuth()
  const [top, setTop] = useState(NONE)
  const [bottom, setBottom] = useState(NONE)
  const [shoes, setShoes] = useState(NONE)
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    if (!user) return
    setTop(user.default_size_top ?? NONE)
    setBottom(user.default_size_bottom ?? NONE)
    setShoes(user.default_size_shoes ?? NONE)
  }, [user])
  const options = (values: readonly string[]) => [{ value: NONE, label: t.defaultSizeNone }, ...values.map((v) => ({ value: v, label: v }))]
  const save = async () => {
    setSaving(true)
    try {
      await updateProfile({ default_size_top: top === NONE ? "" : top, default_size_bottom: bottom === NONE ? "" : bottom, default_size_shoes: shoes === NONE ? "" : shoes })
      await refreshUser()
      notifySuccess(t.defaultSizesSaved)
    } catch (err) {
      notifyError(err, t.updateFailed)
    } finally {
      setSaving(false)
    }
  }
  const chips = (value: string, set: (v: string) => void, values: readonly string[]) => <ChipSelect value={value} onChange={set} options={options(values)} />
  return (
    <SectionCard title={t.defaultSizesTitle} description={t.defaultSizesDesc}>
      <View>
        <FieldLabel>{t.defaultSizeTop}</FieldLabel>
        {chips(top, setTop, CLOTHING_SIZE_OPTIONS)}
      </View>
      <View>
        <FieldLabel>{t.defaultSizeBottom}</FieldLabel>
        {chips(bottom, setBottom, CLOTHING_SIZE_OPTIONS)}
      </View>
      <View>
        <FieldLabel>{t.defaultSizeShoes}</FieldLabel>
        {chips(shoes, setShoes, SHOE_SIZE_OPTIONS)}
      </View>
      <Button label={saving ? t.saving : t.saveChanges} disabled={saving} onPress={() => void save()} />
    </SectionCard>
  )
}

function ChipSelect({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  const { colors } = useAppTheme()
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} style={{ height: 32, paddingHorizontal: 12, borderRadius: 6, justifyContent: "center", borderWidth: 1, borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.primary : colors.background }}>
            <AppText size={13} weight="medium" color={active ? colors.primaryForeground : colors.foreground}>
              {o.label}
            </AppText>
          </Pressable>
        )
      })}
    </View>
  )
}

export function TryOnSettingsSection() {
  const { colors } = useAppTheme()
  const { humanSelfie, clearHumanSelfie } = useVton()
  const history = useQuery({ queryKey: ["tryon-history"], queryFn: fetchTryOnHistory })
  const [clearing, setClearing] = useState(false)
  return (
    <SectionCard title={t.tryOnSettingsTitle} description={t.tryOnSettingsDesc}>
      <View style={{ gap: 8 }}>
        <AppText size={14} weight="medium">
          {t.tryOnPhoto}
        </AppText>
        <AppText size={14} muted>
          {humanSelfie ? t.tryOnPhotoSaved : t.tryOnPhotoHint}
        </AppText>
        {humanSelfie ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 12 }}>
            <Image source={{ uri: humanSelfie.previewUrl }} style={{ width: 56, height: 56, borderRadius: 28 }} contentFit="cover" accessibilityLabel={t.yourTryOnPhoto} />
            <View style={{ flex: 1 }}>
              <AppText size={14} weight="medium">
                {t.activeSelfie}
              </AppText>
              <AppText size={12} muted>
                {t.activeSelfieHint}
              </AppText>
            </View>
            <Button size="sm" variant="outline" label={t.remove} textColor={colors.destructive} onPress={clearHumanSelfie} />
          </View>
        ) : (
          <Button label={t.uploadInFittingRoom} onPress={() => router.push("/dressing-room")} />
        )}
      </View>
      <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 16 }}>
        <AppText size={14} weight="medium">
          {t.virtualWardrobe}
        </AppText>
        <AppText size={14} muted>
          {history.isLoading ? t.loading : t.tryOnHistoryCount(history.data?.length ?? 0)}
        </AppText>
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          <Button variant="outline" label={t.openWardrobe} onPress={() => router.push("/profile/wardrobe")} />
          <Button
            variant="outline"
            textColor={colors.destructive}
            label={clearing ? t.saving : t.clearTryOnHistory}
            disabled={clearing || !history.data?.length}
            onPress={async () => {
              if (!(await confirm(t.clearTryOnHistoryConfirm))) return
              setClearing(true)
              try {
                await clearTryOnHistory()
                notifySuccess(t.tryOnHistoryCleared)
                void history.refetch()
              } catch (err) {
                notifyError(err, t.failedLoad)
              } finally {
                setClearing(false)
              }
            }}
          />
        </View>
      </View>
    </SectionCard>
  )
}

export function NotificationSettingsSection() {
  const { colors } = useAppTheme()
  const { user, refreshUser } = useAuth()
  const [chat, setChat] = useState(true)
  const [marketing, setMarketing] = useState(false)
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    if (!user) return
    setChat(user.email_notifications_enabled !== false)
    setMarketing(Boolean(user.email_marketing_enabled))
  }, [user])
  const row = (title: string, desc: string, value: boolean, set: (v: boolean) => void) => (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <View style={{ flex: 1 }}>
        <AppText size={14} weight="medium">
          {title}
        </AppText>
        <AppText size={12} muted>
          {desc}
        </AppText>
      </View>
      <Switch value={value} onValueChange={set} trackColor={{ true: colors.primary, false: colors.secondary }} thumbColor="#fff" />
    </View>
  )
  return (
    <SectionCard title={t.notificationsSettingsTitle} description={t.notificationsSettingsDesc}>
      {row(t.emailNewChatMessages, t.emailOfflineNotification, chat, setChat)}
      {row(t.emailMarketingToggle, t.emailMarketingDesc, marketing, setMarketing)}
      <Button
        label={saving ? t.saving : t.saveChanges}
        disabled={saving}
        onPress={async () => {
          setSaving(true)
          try {
            await updateProfile({ email_notifications_enabled: chat, email_marketing_enabled: marketing })
            await refreshUser()
            notifySuccess(t.notificationsSaved)
          } catch (err) {
            notifyError(err, t.updateFailed)
          } finally {
            setSaving(false)
          }
        }}
      />
    </SectionCard>
  )
}

export { OptionList }
