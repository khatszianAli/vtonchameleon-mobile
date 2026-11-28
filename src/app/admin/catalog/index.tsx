import { AdminShell } from "@/components/staff/admin-overview"
import { PlatformCatalogPanel } from "@/components/staff/admin-tools"

/** /admin/catalog — website PlatformCatalogPanel (PlatformAdminGate). */
export default function AdminCatalogScreen() {
  return (
    <AdminShell require="admin">
      <PlatformCatalogPanel />
    </AdminShell>
  )
}
