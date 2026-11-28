import { router } from "expo-router"
import type { ReactNode } from "react"
import { View } from "react-native"

import { BugReportForm } from "@/components/feedback/bug-report-form"
import { SiteScreen } from "@/components/layout/site-screen"
import { Button } from "@/components/ui/button"
import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { t } from "@/lib/i18n/strings"
import { useColors } from "@/theme/theme-provider"

/** Shared layout of /support and /report-bug (title + bug form or sign-in card). */
export function FeedbackPage({ title, subtitle, signInHint, signInLabel, next, footer }: { title: string; subtitle: string; signInHint: string; signInLabel: string; next: string; footer?: ReactNode }) {
  const colors = useColors()
  const { user, isLoading } = useAuth()
  return (
    <SiteScreen>
      <View style={{ paddingHorizontal: 12, paddingVertical: 32, gap: 24 }}>
        <View>
          <AppText size={24} weight="semibold">
            {title}
          </AppText>
          <AppText size={14} muted style={{ marginTop: 8 }}>
            {subtitle}
          </AppText>
        </View>
        {isLoading ? (
          <AppText size={14} muted>
            {t.loading}
          </AppText>
        ) : (
          <View style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding: 24, gap: 16 }}>
            {user ? (
              <BugReportForm pagePath={next} />
            ) : (
              <>
                <AppText size={14} muted>
                  {signInHint}
                </AppText>
                <View style={{ flexDirection: "row" }}>
                  <Button variant="auth" label={signInLabel} onPress={() => router.push({ pathname: "/login", params: { next } })} />
                </View>
              </>
            )}
          </View>
        )}
        {footer}
      </View>
    </SiteScreen>
  )
}
