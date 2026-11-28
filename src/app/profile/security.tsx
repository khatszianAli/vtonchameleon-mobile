import { useQuery } from "@tanstack/react-query"
import { router } from "expo-router"
import { ChevronLeft, Globe, Monitor } from "lucide-react-native"
import { useState } from "react"
import { Alert, Linking, Pressable, View } from "react-native"

import { PasswordRequirements } from "@/components/auth/auth-ui"
import { SectionCard } from "@/components/profile/profile-sections"
import { ProfileShell } from "@/components/profile/profile-shell"
import { Button } from "@/components/ui/button"
import { FieldLabel } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { formatUserFacingApiError } from "@/lib/api/api-error"
import { changePassword } from "@/lib/api/auth"
import { deleteAccount, fetchAuthSessions, revokeAllAuthSessions, revokeAuthSession } from "@/lib/api/users"
import { deviceLabelFromUserAgent } from "@/lib/auth/device-label"
import { isPasswordStrong, passwordsMatch } from "@/lib/auth/password-policy"
import { t } from "@/lib/i18n/strings"
import { notifyError, notifySuccess } from "@/lib/notifications"
import { useAppTheme } from "@/theme/theme-provider"

const WEBSITE = (process.env.EXPO_PUBLIC_WEBSITE_URL || "https://vtonchameleon.com").replace(/\/$/, "")

function ChangePasswordSection() {
  const { colors } = useAppTheme()
  const [current, setCurrent] = useState("")
  const [next, setNext] = useState("")
  const [confirm, setConfirm] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async () => {
    if (!isPasswordStrong(next)) return setError(t.passwordTooWeak)
    if (!passwordsMatch(next, confirm)) return setError(t.passwordsDoNotMatch)
    setError(null)
    setSaving(true)
    try {
      await changePassword({ current_password: current, new_password: next, password_confirm: confirm })
      setCurrent("")
      setNext("")
      setConfirm("")
      notifySuccess(t.passwordChangedSuccess)
    } catch (err) {
      notifyError(err, t.passwordChangeFailed)
    } finally {
      setSaving(false)
    }
  }
  return (
    <SectionCard title={t.changePasswordTitle} description={t.changePasswordDesc}>
      <View>
        <FieldLabel>{t.currentPassword}</FieldLabel>
        <Input value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" />
      </View>
      <View>
        <FieldLabel>{t.password}</FieldLabel>
        <Input value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" textContentType="newPassword" />
        <PasswordRequirements password={next} />
      </View>
      <View>
        <FieldLabel>{t.passwordConfirm}</FieldLabel>
        <Input value={confirm} onChangeText={setConfirm} secureTextEntry autoCapitalize="none" />
      </View>
      {error ? <AppText size={12} color={colors.destructive}>{error}</AppText> : null}
      <View style={{ flexDirection: "row" }}>
        <Button label={saving ? t.saving : t.changePasswordAction} disabled={saving || !current || !next} onPress={() => void submit()} />
      </View>
    </SectionCard>
  )
}

function ActiveSessionsSection() {
  const { colors } = useAppTheme()
  const sessions = useQuery({ queryKey: ["auth-sessions"], queryFn: fetchAuthSessions })
  const [busy, setBusy] = useState<number | "all" | null>(null)
  const [password, setPassword] = useState("")
  return (
    <SectionCard title={t.activeSessionsTitle} description={t.activeSessionsDesc}>
      {sessions.isLoading ? <AppText size={14} muted>{t.loading}</AppText> : null}
      {sessions.error ? <AppText size={14} color={colors.destructive}>{formatUserFacingApiError(sessions.error, t.sessionsLoadFailed)}</AppText> : null}
      {(sessions.data ?? []).map((s) => (
        <View key={s.id} style={{ flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 12 }}>
          <Monitor size={16} color={colors.mutedForeground} />
          <View style={{ flex: 1 }}>
            <AppText size={14} weight="medium">
              {deviceLabelFromUserAgent(s.user_agent) || t.twoFactorUnknownDevice}
              {s.is_current ? ` · ${t.currentSession}` : ""}
            </AppText>
            <AppText size={12} muted>
              {s.ip_address} · {new Date(s.last_seen_at).toLocaleString("ru-RU")}
            </AppText>
          </View>
          {!s.is_current ? (
            <Button
              size="sm"
              variant="outline"
              label={t.revokeSession}
              disabled={busy === s.id}
              onPress={async () => {
                setBusy(s.id)
                try {
                  await revokeAuthSession(s.id)
                  notifySuccess(t.sessionRevoked)
                  await sessions.refetch()
                } catch (err) {
                  notifyError(err, t.sessionsLoadFailed)
                } finally {
                  setBusy(null)
                }
              }}
            />
          ) : null}
        </View>
      ))}
      <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 16 }}>
        <FieldLabel>{t.currentPassword}</FieldLabel>
        <Input value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" />
        <Button
          variant="outline"
          label={t.revokeAllSessions ?? t.revokeSession}
          disabled={busy === "all" || !password}
          onPress={async () => {
            setBusy("all")
            try {
              await revokeAllAuthSessions({ current_password: password })
              notifySuccess(t.allSessionsRevoked)
              setPassword("")
              await sessions.refetch()
            } catch (err) {
              notifyError(err, t.sessionsLoadFailed)
            } finally {
              setBusy(null)
            }
          }}
        />
      </View>
    </SectionCard>
  )
}

function DeleteAccountSection() {
  const { colors } = useAppTheme()
  const { user, logout } = useAuth()
  const [confirm, setConfirm] = useState("")
  const [password, setPassword] = useState("")
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = () => {
    if (confirm.trim().toUpperCase() !== "DELETE") return setError(t.deleteAccountConfirmLabel)
    setError(null)
    Alert.alert(t.deleteAccountTitle, t.deleteAccountDesc, [
      { text: t.cancel, style: "cancel" },
      {
        text: t.deleteAccountAction,
        style: "destructive",
        onPress: async () => {
          setDeleting(true)
          try {
            await deleteAccount({ confirm: confirm.trim(), password: password || undefined })
            notifySuccess(t.deleteAccountSuccess)
            logout()
          } catch (err) {
            notifyError(err, t.deleteAccountFailed)
          } finally {
            setDeleting(false)
          }
        },
      },
    ])
  }
  return (
    <SectionCard title={t.privacyAndDataTitle} description={t.privacyAndDataDesc}>
      <View style={{ gap: 4 }}>
        <AppText size={14} weight="medium">
          {t.privacyPolicy}
        </AppText>
        <AppText size={12} muted>
          {t.privacyPolicyDesc}
        </AppText>
        <AppText size={14} weight="medium" color={colors.primary} onPress={() => router.push("/privacy")}>
          {t.readPrivacyPolicy}
        </AppText>
      </View>
      <View style={{ gap: 4 }}>
        <AppText size={14} weight="medium">
          {t.exportMyData}
        </AppText>
        <AppText size={12} muted>
          {t.exportMyDataDesc}
        </AppText>
        <Button size="sm" variant="outline" label={t.exportMyData} leftIcon={<Globe size={14} color={colors.foreground} />} onPress={() => void Linking.openURL(`${WEBSITE}/profile/security`)} />
      </View>
      <View style={{ gap: 8, borderRadius: 8, borderWidth: 1, borderColor: "rgba(223,32,46,0.3)", backgroundColor: "rgba(223,32,46,0.04)", padding: 12 }}>
        <AppText size={14} weight="semibold" color={colors.destructive}>
          {t.deleteAccountTitle}
        </AppText>
        <AppText size={12} muted>
          {t.deleteAccountDesc}
        </AppText>
        {user ? <AppText size={12} muted>{t.email}: {user.email}</AppText> : null}
        <View>
          <FieldLabel>{t.deleteAccountConfirmLabel}</FieldLabel>
          <Input value={confirm} onChangeText={setConfirm} autoCapitalize="characters" placeholder="DELETE" />
        </View>
        <View>
          <FieldLabel>{t.currentPassword}</FieldLabel>
          <Input value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" placeholder={t.currentPassword} />
        </View>
        {error ? <AppText size={12} color={colors.destructive}>{error}</AppText> : null}
        <Button variant="destructive" label={deleting ? t.saving : t.deleteAccountAction} disabled={deleting} onPress={submit} />
      </View>
    </SectionCard>
  )
}

/**
 * /profile/security — password, sessions, privacy/delete account (in-app account
 * deletion is required by the App Store). Email change and 2FA codes are sent by
 * email, which is out of scope for now — those blocks link to the website.
 */
export default function ProfileSecurityScreen() {
  const { colors } = useAppTheme()
  const { user } = useAuth()
  return (
    <ProfileShell>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <Pressable onPress={() => router.push("/profile")} accessibilityLabel={t.backToProfile} style={{ padding: 6 }}>
          <ChevronLeft size={20} color={colors.foreground} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText size={18} weight="bold">
            {t.accountSecurityTitle}
          </AppText>
          <AppText size={14} muted>
            {t.accountSecurityDesc}
          </AppText>
        </View>
      </View>
      <View style={{ gap: 24 }}>
        {user ? (
          <SectionCard>
            <AppText size={14} weight="medium">
              {user.email}
            </AppText>
            <AppText size={12} weight="medium" color={user.email_verified ? "#047857" : "#b45309"}>
              {user.email_verified ? `✓ ${t.emailVerified}` : t.emailNotVerified}
            </AppText>
            <Button size="sm" variant="outline" label={`${t.changeEmailTitle ?? t.email} · 2FA`} leftIcon={<Globe size={14} color={colors.foreground} />} onPress={() => void Linking.openURL(`${WEBSITE}/profile/security`)} />
          </SectionCard>
        ) : null}
        <ChangePasswordSection />
        <ActiveSessionsSection />
        <DeleteAccountSection />
      </View>
    </ProfileShell>
  )
}
