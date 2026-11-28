import { AdminShell } from "@/components/staff/admin-overview"
import { StaffPanel } from "@/components/staff/admin-tools"

/** /admin/staff — website StaffManagementPanel (SuperAdminGate). */
export default function AdminStaffScreen() {
  return (
    <AdminShell require="super">
      <StaffPanel />
    </AdminShell>
  )
}
