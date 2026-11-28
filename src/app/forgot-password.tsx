import { useState } from "react"
import { View } from "react-native"

import { AuthBrand, AuthField, AuthLink, AuthNotice, AuthPrimaryButton, AuthShell, AuthTitle } from "@/components/auth/auth-ui"
import { formatUserFacingApiError } from "@/lib/api/api-error"
import { forgotPassword } from "@/lib/api/auth"
import { t } from "@/lib/i18n/strings"

/** /forgot-password — existing endpoint, unchanged. */
export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState("")
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const submit = async () => {
    setError(null)
    setMessage(null)
    setLoading(true)
    try {
      await forgotPassword(email.trim())
      setMessage(t.passwordResetEmailSent)
    } catch (err) {
      setError(formatUserFacingApiError(err, t.passwordResetEmailFailed))
    } finally {
      setLoading(false)
    }
  }
  return (
    <AuthShell>
      <AuthBrand />
      <AuthTitle title={t.forgotPasswordTitle} subtitle={t.forgotPasswordSubtitle} />
      <View style={{ marginTop: 32, gap: 20 }}>
        <AuthField label={t.email} value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" />
        {message ? <AuthNotice tone="success">{message}</AuthNotice> : null}
        {error ? <AuthNotice tone="error">{error}</AuthNotice> : null}
        <AuthPrimaryButton label={loading ? t.sendingPasswordResetLink : t.sendPasswordResetLink} disabled={loading || !email} onPress={() => void submit()} />
      </View>
      <View style={{ marginTop: 24, alignItems: "center" }}>
        <AuthLink label={t.backToSignIn} href="/login" />
      </View>
    </AuthShell>
  )
}
