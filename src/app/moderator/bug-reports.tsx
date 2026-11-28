import { PageTitle } from "@/components/layout/dashboard-screen"
import { BugReportsPanel, MODERATOR_NAV, StaffShell } from "@/components/staff/staff-panels"
import { t } from "@/lib/i18n/strings"

export default function ModeratorBugReportsScreen() {
  return (
    <StaffShell title={t.moderatorPanel} nav={MODERATOR_NAV()}>
      <PageTitle title={t.navBugReports} />
      <BugReportsPanel canEdit={false} />
    </StaffShell>
  )
}
