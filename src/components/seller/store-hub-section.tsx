import { router, type Href } from "expo-router"
import { Eye, type LucideIcon } from "lucide-react-native"
import type { ReactNode } from "react"
import { View } from "react-native"

import { Button } from "@/components/ui/button"
import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { t } from "@/lib/i18n/strings"
import { canAccessMyStore, myStorePreviewHref } from "@/lib/navigation/my-store"
import { useAppTheme } from "@/theme/theme-provider"

function IconTile({ Icon }: { Icon: LucideIcon }) {
  const { colors, isDark } = useAppTheme()
  return (
    <View
      style={{
        width: 40,
        height: 40,
        borderRadius: 8,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: isDark ? "rgba(8,51,68,0.6)" : "rgba(8,145,178,0.1)",
      }}
    >
      <Icon size={20} color={isDark ? "#22d3ee" : colors.cyan700} />
    </View>
  )
}

/** Port of the site's StoreHubSection (card with a teal icon tile). */
export function StoreHubSection({
  title,
  description,
  icon,
  children,
}: {
  title: string
  description?: string
  icon: LucideIcon
  children: ReactNode
}) {
  const { colors } = useAppTheme()
  return (
    <View style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding: 20 }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12, marginBottom: 20 }}>
        <IconTile Icon={icon} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <AppText size={16} weight="semibold">
            {title}
          </AppText>
          {description ? (
            <AppText size={14} muted style={{ marginTop: 4 }}>
              {description}
            </AppText>
          ) : null}
        </View>
      </View>
      <View style={{ gap: 16 }}>{children}</View>
    </View>
  )
}

/** Port of the site's StorefrontPreviewCard — opens the public store page in preview mode. */
export function StorefrontPreviewCard() {
  const { user } = useAuth()
  const { colors, isDark } = useAppTheme()
  if (!user || !canAccessMyStore(user.role, user.id)) return null
  return (
    <View
      style={{
        gap: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: isDark ? "rgba(22,78,99,0.5)" : "rgba(8,145,178,0.2)",
        backgroundColor: colors.card,
        padding: 20,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
        <IconTile Icon={Eye} />
        <View style={{ flex: 1 }}>
          <AppText size={16} weight="semibold">
            {t.storeHubPreviewTitle}
          </AppText>
          <AppText size={14} muted style={{ marginTop: 4 }}>
            {t.storeHubPreviewDesc}
          </AppText>
        </View>
      </View>
      <Button
        variant="outline"
        style={{ borderColor: isDark ? "#155e75" : "rgba(8,145,178,0.25)" }}
        textColor={isDark ? "#67e8f9" : "#164e63"}
        label={t.viewMyStore}
        leftIcon={<Eye size={16} color={isDark ? "#67e8f9" : "#164e63"} />}
        onPress={() => router.push(myStorePreviewHref(user.id) as Href)}
      />
    </View>
  )
}
