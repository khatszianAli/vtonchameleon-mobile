import { AdminShell } from "@/components/staff/admin-overview"
import { StorefrontCollectionsPanel } from "@/components/staff/admin-tools"

/** /admin/collections — website StorefrontCollectionsPanel (PlatformAdminGate). */
export default function AdminCollectionsScreen() {
  return (
    <AdminShell require="admin">
      <StorefrontCollectionsPanel />
    </AdminShell>
  )
}
