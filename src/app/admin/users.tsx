import { PageTitle } from "@/components/layout/dashboard-screen"
import { AdminShell } from "@/components/staff/admin-overview"
import { UsersPanel } from "@/components/staff/staff-panels"
import { t } from "@/lib/i18n/strings"

export default function AdminUsersScreen() {
  return (
    <AdminShell>
      <PageTitle title={t.navUsers} />
      <UsersPanel limitedMode={false} />
    </AdminShell>
  )
}
