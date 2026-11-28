import { PageTitle } from "@/components/layout/dashboard-screen"
import { UsersPanel, MODERATOR_NAV, StaffShell } from "@/components/staff/staff-panels"
import { t } from "@/lib/i18n/strings"

export default function ModeratorUsersScreen() {
  return (
    <StaffShell title={t.moderatorPanel} nav={MODERATOR_NAV()}>
      <PageTitle title={t.navUsers} />
      <UsersPanel limitedMode />
    </StaffShell>
  )
}
