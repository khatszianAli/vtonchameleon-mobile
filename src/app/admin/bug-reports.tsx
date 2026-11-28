import { PageTitle } from "@/components/layout/dashboard-screen"
import { AdminShell } from "@/components/staff/admin-overview"
import { BugReportsPanel } from "@/components/staff/staff-panels"
import { t } from "@/lib/i18n/strings"

export default function AdminBugReportsScreen() {
  return (
    <AdminShell>
      <PageTitle title={t.navBugReports} />
      <BugReportsPanel canEdit />
    </AdminShell>
  )
}
