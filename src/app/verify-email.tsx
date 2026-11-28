import { router, useLocalSearchParams } from "expo-router"
import { useState } from "react"
import { View } from "react-native"

import { AuthBrand, AuthLink, OtpInput, AuthNotice, AuthPrimaryButton, AuthShell, AuthTitle } from "@/components/auth/auth-ui"
import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { formatUserFacingApiError } from "@/lib/api/api-error"
import { resendVerificationEmail, verifyEmail } from "@/lib/api/auth"
import { resolvePostAuthRedirect } from "@/lib/auth/post-login-redirect"
import { clearRememberSession, readRememberSession } from "@/lib/auth/session-memory"
import { invalidateCatalogCache } from "@/lib/catalog-cache"
import { t } from "@/lib/i18n/strings"

/** /verify-email — existing POST /api/auth/verify-email + resend (unchanged backend). */
export default function VerifyEmailScreen() {
  const { establishSession } = useAuth()
  const params = useLocalSearchParams<{ email?: string; next?: string }>()
  const email = (params.email || "").trim()
  const nextPath = params.next || null
  const [code, setCode] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)

  if (!email) {
    return (
      <AuthShell>
        <AuthBrand />
        <AppText size={14} muted style={{ marginTop: 16 }}>
          {t.verificationEmailMissing}
        </AppText>
        <View style={{ marginTop: 16 }}>
          <AuthLink label={t.backToRegister} href="/register" />
        </View>
      </AuthShell>
    )
  }

  const submit = async () => {
    setError(null)
    setLoading(true)
    try {
      const data = await verifyEmail(email, code.trim(), readRememberSession() || true)
      clearRememberSession()
      invalidateCatalogCache()
      await establishSession(data.user)
      router.replace(resolvePostAuthRedirect(nextPath ?? undefined, data.user.role) as never)
    } catch (err) {
      setError(formatUserFacingApiError(err, t.verificationFailed))
    } finally {
      setLoading(false)
    }
  }
  const resend = async () => {
    setError(null)
    setInfo(null)
    setResending(true)
    try {
      await resendVerificationEmail(email)
      setInfo(t.verificationEmailResent)
    } catch (err) {
      setError(formatUserFacingApiError(err, t.verificationFailed))
    } finally {
      setResending(false)
    }
  }

  return (
    <AuthShell>
      <AuthBrand />
      <AuthTitle title={t.verifyEmailTitle} subtitle={t.verifyEmailSubtitle(email)} />
      <View style={{ marginTop: 32, gap: 20 }}>
        <OtpInput value={code} onChange={setCode} />
        {info ? <AuthNotice tone="success">{info}</AuthNotice> : null}
        {error ? <AuthNotice tone="error">{error}</AuthNotice> : null}
        <AuthPrimaryButton label={loading ? t.verifyingEmail : t.confirmEmailCode} disabled={loading || code.length < 6} onPress={() => void submit()} />
        <AuthPrimaryButton label={resending ? t.sendingCode : t.resendVerificationCode} disabled={resending} onPress={() => void resend()} />
      </View>
      <View style={{ marginTop: 24, alignItems: "center" }}>
        <AuthLink label={t.backToSignIn} href="/login" />
      </View>
    </AuthShell>
  )
}
