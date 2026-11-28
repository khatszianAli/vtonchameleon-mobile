import { AdminShell } from "@/components/staff/admin-overview"
import { AuditLogPanel } from "@/components/staff/admin-tools"

/** /admin/audit — website AdminAuditLogPanel (AdminOnlyGate). */
export default function AdminAuditScreen() {
  return (
    <AdminShell require="admin">
      <AuditLogPanel />
    </AdminShell>
  )
}
