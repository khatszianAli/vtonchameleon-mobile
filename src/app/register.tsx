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
  PasswordRequirements,
} from "@/components/auth/auth-ui"
import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { formatUserFacingApiError } from "@/lib/api/api-error"
import { postAuthDestinationLabel } from "@/lib/auth/post-auth-destination"
import { isPasswordStrong, passwordsMatch } from "@/lib/auth/password-policy"
import { t } from "@/lib/i18n/strings"
import { useColors } from "@/theme/theme-provider"

/** /register — existing POST /api/auth/register → /verify-email (no backend changes). */
export default function RegisterScreen() {
  const colors = useColors()
  const { register } = useAuth()
  const params = useLocalSearchParams<{ next?: string }>()
  const nextPath = params.next || null
  const isSellerSignup = nextPath === "/tariffs" || nextPath?.startsWith("/tariffs") === true || nextPath === "/become-seller" || nextPath === "/seller/onboarding"
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [passwordConfirm, setPasswordConfirm] = useState("")
  const [rememberSession, setRememberSession] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    setError(null)
    if (!isPasswordStrong(password)) return setError(t.passwordTooWeak)
    if (!passwordsMatch(password, passwordConfirm)) return setError(t.passwordsDoNotMatch)
    setLoading(true)
    try {
      await register(email.trim(), password, passwordConfirm, name.trim() || undefined, nextPath ?? undefined, isSellerSignup ? "seller" : "buyer", rememberSession)
    } catch (err) {
      setError(formatUserFacingApiError(err, t.registrationFailed))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell>
      <AuthBrand />
      <AuthTitle title={t.createAccount} subtitle={t.joinVirtualTryOn} />
      {nextPath ? <AuthNotice>{t.afterRegistrationReturnTo(postAuthDestinationLabel(nextPath))}</AuthNotice> : null}
      <View style={{ marginTop: 32, gap: 20 }}>
        <AuthField label={t.fullName} value={name} onChangeText={setName} autoCapitalize="words" autoComplete="name" />
        <AuthField label={t.email} value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" />
        <View>
          <AuthField label={t.password} value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" textContentType="newPassword" />
          <PasswordRequirements password={password} />
        </View>
        <View>
          <AuthField label={t.passwordConfirm} value={passwordConfirm} onChangeText={setPasswordConfirm} secureTextEntry autoComplete="new-password" />
          {passwordConfirm && !passwordsMatch(password, passwordConfirm) ? (
            <AppText size={12} color="#dc2626" style={{ marginTop: 8 }}>
              {t.passwordsDoNotMatch}
            </AppText>
          ) : null}
        </View>
        <AuthSwitchRow label={t.twoFactorRememberDevice} value={rememberSession} onChange={setRememberSession} />
        {error ? <AuthNotice tone="error">{error}</AuthNotice> : null}
        <AuthPrimaryButton label={loading ? t.creatingAccount : t.register} disabled={loading} onPress={() => void submit()} />
      </View>
      <AppText size={14} color={colors.neutral500} align="center" style={{ marginTop: 24 }}>
        {t.alreadyHaveAccount} <AuthLink size={14} label={t.signIn} href={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"} />
      </AppText>
    </AuthShell>
  )
}
