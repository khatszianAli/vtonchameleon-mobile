import { PageTitle } from "@/components/layout/dashboard-screen"
import { ADMIN_NAV } from "@/components/staff/admin-overview"
import { ReportsPanel, StaffShell } from "@/components/staff/staff-panels"
import { t } from "@/lib/i18n/strings"

export default function AdminReportsScreen() {
  return (
    <StaffShell title={t.adminPanel} nav={ADMIN_NAV()}>
      <PageTitle title={t.navReports} />
      <ReportsPanel />
    </StaffShell>
  )
}
