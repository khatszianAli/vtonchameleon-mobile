import { AdminShell } from "@/components/staff/admin-overview"
import { SystemErrorsPanel } from "@/components/staff/admin-tools"

/** /admin/system-errors — website SystemErrorsAdminPanel. */
export default function AdminSystemErrorsScreen() {
  return (
    <AdminShell>
      <SystemErrorsPanel />
    </AdminShell>
  )
}
