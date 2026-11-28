import { router, useLocalSearchParams } from "expo-router"
import { useState } from "react"
import { View } from "react-native"

import { AuthBrand, AuthLink, OtpInput, AuthNotice, AuthPrimaryButton, AuthShell, AuthSwitchRow, AuthTitle } from "@/components/auth/auth-ui"
import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { formatUserFacingApiError } from "@/lib/api/api-error"
import { verifyTwoFactor } from "@/lib/api/auth"
import { resolvePostAuthRedirect } from "@/lib/auth/post-login-redirect"
import { clearRememberSession, clearTwoFactorChallengeToken, readRememberSession, readTwoFactorChallengeToken } from "@/lib/auth/session-memory"
import { invalidateCatalogCache } from "@/lib/catalog-cache"
import { t } from "@/lib/i18n/strings"

/** /login/verify-2fa — existing POST /api/auth/verify-2fa (unchanged backend). */
export default function VerifyTwoFactorScreen() {
  const { refreshUser } = useAuth()
  const params = useLocalSearchParams<{ email?: string; next?: string; challenge?: string }>()
  const challengeToken = params.challenge || readTwoFactorChallengeToken()
  const [rememberDevice, setRememberDevice] = useState(readRememberSession())
  const [code, setCode] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  if (!challengeToken) {
    return (
      <AuthShell>
        <AuthBrand />
        <AppText size={14} muted style={{ marginTop: 16 }}>
          {t.twoFactorChallengeMissing}
        </AppText>
        <View style={{ marginTop: 16 }}>
          <AuthLink label={t.backToSignIn} href="/login" />
        </View>
      </AuthShell>
    )
  }

  const verify = async () => {
    if (code.length < 6) return
    setError(null)
    setLoading(true)
    try {
      const data = await verifyTwoFactor({ challenge_token: challengeToken, code, remember_device: rememberDevice, remember_session: rememberDevice })
      invalidateCatalogCache()
      await refreshUser()
      clearTwoFactorChallengeToken()
      clearRememberSession()
      router.replace(resolvePostAuthRedirect(params.next || undefined, data.user.role) as never)
    } catch (err) {
      setError(formatUserFacingApiError(err, t.twoFactorVerifyFailed))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell>
      <AuthBrand />
      <AuthTitle title={t.twoFactorLoginTitle} subtitle={t.twoFactorLoginSubtitle(params.email || t.yourEmail)} />
      <View style={{ marginTop: 32, gap: 20 }}>
        <OtpInput value={code} onChange={setCode} />
        <AuthSwitchRow label={t.twoFactorRememberDevice} value={rememberDevice} onChange={setRememberDevice} />
        {error ? <AuthNotice tone="error">{error}</AuthNotice> : null}
        <AuthPrimaryButton label={loading ? t.verifyingEmail : t.twoFactorConfirmLogin} disabled={loading || code.length < 6} onPress={() => void verify()} />
      </View>
      <View style={{ marginTop: 24, alignItems: "center" }}>
        <AuthLink label={t.backToSignIn} href="/login" />
      </View>
    </AuthShell>
  )
}
