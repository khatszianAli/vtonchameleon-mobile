import { router, type Href } from "expo-router"
import { Bug, Flag, Users } from "lucide-react-native"
import { Pressable, View } from "react-native"

import { PageTitle } from "@/components/layout/dashboard-screen"
import { MODERATOR_NAV, StaffShell } from "@/components/staff/staff-panels"
import { AppText } from "@/components/ui/text"
import { t } from "@/lib/i18n/strings"
import { useColors } from "@/theme/theme-provider"

export default function ModeratorHomeScreen() {
  const colors = useColors()
  const tile = (href: string, label: string, Icon: typeof Flag) => (
    <Pressable key={href} onPress={() => router.push(href as Href)} style={{ flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding: 16 }}>
      <Icon size={20} color={colors.foreground} />
      <AppText size={14} weight="medium">
        {label}
      </AppText>
    </Pressable>
  )
  return (
    <StaffShell title={t.moderatorPanel} nav={MODERATOR_NAV()}>
      <PageTitle title={t.moderatorPanel} subtitle={t.moderatorDashboardSubtitle} />
      <View style={{ gap: 12 }}>
        {tile("/moderator/reports", t.navReports, Flag)}
        {tile("/moderator/users", t.navUsers, Users)}
        {tile("/moderator/bug-reports", t.navBugReports, Bug)}
        <AppText size={14} muted style={{ marginTop: 8 }}>
          {t.moderatorLimitedModerationHint}
        </AppText>
      </View>
    </StaffShell>
  )
}
