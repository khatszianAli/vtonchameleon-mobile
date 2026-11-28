import { useLocalSearchParams } from "expo-router"
import { useState } from "react"
import { View } from "react-native"

import {
  AuthBrand,
  AuthField,
  AuthLink,
  AuthNotice,
  AuthPrimaryButton,
  AuthShell,
  AuthSwitchRow,
  AuthTitle,
} from "@/components/auth/auth-ui"
import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { formatUserFacingApiError } from "@/lib/api/api-error"
import { postAuthDestinationLabel } from "@/lib/auth/post-auth-destination"
import { t } from "@/lib/i18n/strings"
import { useColors } from "@/theme/theme-provider"

/**
 * /login — existing POST /api/auth/login (no backend changes). The app defaults
 * "remember this device" ON so the session cookie survives app restarts.
 */
export default function LoginScreen() {
  const colors = useColors()
  const { login } = useAuth()
  const params = useLocalSearchParams<{ next?: string; reset?: string }>()
  const nextPath = params.next || null
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [rememberSession, setRememberSession] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    setError(null)
    setLoading(true)
    try {
      await login(email.trim(), password, rememberSession, nextPath ?? undefined)
    } catch (err) {
      setError(formatUserFacingApiError(err, t.loginFailed))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell>
      <AuthBrand />
      <AuthTitle title={t.signIn} subtitle={t.signInSubtitle} />
      {params.reset === "1" ? <AuthNotice tone="success">{t.passwordChangedLoginHint}</AuthNotice> : null}
      {nextPath ? <AuthNotice>{t.signInToContinueTo(postAuthDestinationLabel(nextPath))}</AuthNotice> : null}
      <View style={{ marginTop: 32, gap: 20 }}>
        <AuthField label={t.email} value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
        <View>
          <AuthField label={t.password} value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" textContentType="password" onSubmitEditing={() => void submit()} />
          <View style={{ marginTop: 8, alignItems: "flex-end" }}>
            <AuthLink label={t.forgotPasswordLink} href="/forgot-password" />
          </View>
        </View>
        <AuthSwitchRow label={t.twoFactorRememberDevice} value={rememberSession} onChange={setRememberSession} />
        {error ? <AuthNotice tone="error">{error}</AuthNotice> : null}
        <AuthPrimaryButton label={loading ? t.signingIn : t.signIn} disabled={loading} onPress={() => void submit()} />
      </View>
      <AppText size={14} color={colors.neutral500} align="center" style={{ marginTop: 24 }}>
        {t.noAccount} <AuthLink size={14} label={t.register} href={nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : "/register"} />
      </AppText>
    </AuthShell>
  )
}
