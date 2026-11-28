import { router, useLocalSearchParams } from "expo-router"
import { useState } from "react"
import { View } from "react-native"

import { AuthBrand, AuthField, AuthLink, AuthNotice, AuthPrimaryButton, AuthShell, AuthTitle, PasswordRequirements } from "@/components/auth/auth-ui"
import { formatUserFacingApiError } from "@/lib/api/api-error"
import { resetPassword } from "@/lib/api/auth"
import { isPasswordStrong, passwordsMatch } from "@/lib/auth/password-policy"
import { t } from "@/lib/i18n/strings"

/** /reset-password?token=… — opened from the email link (deep link vtonchameleon://reset-password). */
export default function ResetPasswordScreen() {
  const { token } = useLocalSearchParams<{ token?: string }>()
  const [password, setPassword] = useState("")
  const [passwordConfirm, setPasswordConfirm] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  if (!token) {
    return (
      <AuthShell>
        <AuthBrand />
        <AuthNotice tone="error">{t.passwordResetTokenMissing}</AuthNotice>
        <View style={{ marginTop: 16 }}>
          <AuthLink label={t.forgotPasswordTitle} href="/forgot-password" />
        </View>
      </AuthShell>
    )
  }
  const submit = async () => {
    if (!isPasswordStrong(password)) return setError(t.passwordTooWeak)
    if (!passwordsMatch(password, passwordConfirm)) return setError(t.passwordsDoNotMatch)
    setError(null)
    setLoading(true)
    try {
      await resetPassword({ token, password, password_confirm: passwordConfirm })
      router.replace("/login?reset=1")
    } catch (err) {
      setError(formatUserFacingApiError(err, t.passwordResetFailed))
    } finally {
      setLoading(false)
    }
  }
  return (
    <AuthShell>
      <AuthBrand />
      <AuthTitle title={t.resetPasswordTitle} subtitle={t.resetPasswordSubtitle} />
      <View style={{ marginTop: 32, gap: 20 }}>
        <View>
          <AuthField label={t.password} value={password} onChangeText={setPassword} secureTextEntry textContentType="newPassword" />
          <PasswordRequirements password={password} />
        </View>
        <AuthField label={t.passwordConfirm} value={passwordConfirm} onChangeText={setPasswordConfirm} secureTextEntry />
        {error ? <AuthNotice tone="error">{error}</AuthNotice> : null}
        <AuthPrimaryButton label={loading ? t.savingNewPassword : t.saveNewPassword} disabled={loading} onPress={() => void submit()} />
      </View>
      <View style={{ marginTop: 24, alignItems: "center" }}>
        <AuthLink label={t.backToSignIn} href="/login" />
      </View>
    </AuthShell>
  )
}
