import { PageTitle } from "@/components/layout/dashboard-screen"
import { ReportsPanel, MODERATOR_NAV, StaffShell } from "@/components/staff/staff-panels"
import { t } from "@/lib/i18n/strings"

export default function ModeratorReportsScreen() {
  return (
    <StaffShell title={t.moderatorPanel} nav={MODERATOR_NAV()}>
      <PageTitle title={t.navReports} />
      <ReportsPanel />
    </StaffShell>
  )
}
