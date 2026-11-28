import { FeedbackPage } from "@/components/layout/simple-page"
import { AppText } from "@/components/ui/text"
import { t } from "@/lib/i18n/strings"

export default function SupportScreen() {
  return (
    <FeedbackPage
      title={t.supportTitle}
      subtitle={t.supportSubtitle}
      signInHint={t.supportSignInHint}
      signInLabel={t.signInToContactSupport}
      next="/support"
      footer={
        <AppText size={12} muted>
          {t.supportSellerChatHint}
        </AppText>
      }
    />
  )
}
