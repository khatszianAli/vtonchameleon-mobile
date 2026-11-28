import { PageTitle } from "@/components/layout/dashboard-screen"
import { AdminShell } from "@/components/staff/admin-overview"
import { ReportsPanel } from "@/components/staff/staff-panels"
import { t } from "@/lib/i18n/strings"

export default function AdminReportsScreen() {
  return (
    <AdminShell>
      <PageTitle title={t.navReports} />
      <ReportsPanel />
    </AdminShell>
  )
}
