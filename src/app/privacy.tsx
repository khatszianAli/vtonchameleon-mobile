import { router } from "expo-router"
import { View } from "react-native"

import { SiteScreen } from "@/components/layout/site-screen"
import { Button } from "@/components/ui/button"
import { AppText } from "@/components/ui/text"
import { t } from "@/lib/i18n/strings"

export default function PrivacyScreen() {
  const section = (title: string, body: string) => (
    <View style={{ marginTop: 32, gap: 8 }}>
      <AppText size={18} weight="semibold">
        {title}
      </AppText>
      <AppText size={14} muted lineHeight={22}>
        {body}
      </AppText>
    </View>
  )
  return (
    <SiteScreen>
      <View style={{ paddingHorizontal: 16, paddingVertical: 32 }}>
        <AppText size={24} weight="bold">
          {t.privacyPageTitle}
        </AppText>
        <AppText size={14} muted lineHeight={22} style={{ marginTop: 16 }}>
          {t.privacyPageIntro}
        </AppText>
        {section(t.privacyPageDataWeCollect, t.privacyPageDataWeCollectBody)}
        {section(t.privacyPageHowWeUse, t.privacyPageHowWeUseBody)}
        {section(t.privacyPageYourRights, t.privacyPageYourRightsBody)}
        <View style={{ marginTop: 40, flexDirection: "row" }}>
          <Button variant="outline" label={t.accountSecurity} onPress={() => router.push("/profile/security")} />
        </View>
      </View>
    </SiteScreen>
  )
}
