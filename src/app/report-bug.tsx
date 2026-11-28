import { FeedbackPage } from "@/components/layout/simple-page"
import { t } from "@/lib/i18n/strings"

export default function ReportBugScreen() {
  return <FeedbackPage title={t.reportBugTitle} subtitle={t.reportBugSubtitle} signInHint={t.reportBugSignInHint} signInLabel={t.signInToReportBug} next="/report-bug" />
}
