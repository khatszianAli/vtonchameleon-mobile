import type { ReactNode } from "react"
import { ActivityIndicator, View, type StyleProp, type ViewStyle } from "react-native"

import { PressableScale } from "@/components/motion/press-scale"
import { AppText } from "@/components/ui/text"
import { useColors } from "@/theme/theme-provider"

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const colors = useColors()
  return (
    <View
      style={[
        {
          backgroundColor: colors.card,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      {children}
    </View>
  )
}

/** Rounded pill chip (home quick links, category filters). */
export function Chip({
  label,
  icon,
  active,
  onPress,
  tone = "default",
  style,
}: {
  label: string
  icon?: ReactNode
  active?: boolean
  onPress?: () => void
  tone?: "default" | "primary-soft"
  style?: StyleProp<ViewStyle>
}) {
  const colors = useColors()
  const soft = tone === "primary-soft"
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          paddingHorizontal: 16,
          height: 36,
          borderRadius: 999,
          borderWidth: 1,
          borderColor: active ? colors.primary : soft ? "rgba(8,145,178,0.3)" : colors.border,
          backgroundColor: active ? colors.primary : soft ? "rgba(8,145,178,0.05)" : colors.card,
        },
        style,
      ]}
    >
      {icon}
      <AppText size={14} weight="medium" color={active ? colors.primaryForeground : colors.foreground}>
        {label}
      </AppText>
    </PressableScale>
  )
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  const colors = useColors()
  return <View style={[{ height: 1, backgroundColor: colors.border }, style]} />
}

export function Loader({ style }: { style?: StyleProp<ViewStyle> }) {
  const colors = useColors()
  return (
    <View style={[{ padding: 32, alignItems: "center" }, style]}>
      <ActivityIndicator color={colors.primary} />
    </View>
  )
}

export function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string
  description?: string
  icon?: ReactNode
  action?: ReactNode
}) {
  const colors = useColors()
  return (
    <View
      style={{
        borderRadius: 12,
        borderWidth: 1,
        borderStyle: "dashed",
        borderColor: colors.neutral300,
        backgroundColor: colors.card,
        paddingHorizontal: 24,
        paddingVertical: 48,
        alignItems: "center",
        gap: 8,
      }}
    >
      {icon}
      <AppText size={16} weight="semibold" align="center">
        {title}
      </AppText>
      {description ? (
        <AppText size={14} muted align="center">
          {description}
        </AppText>
      ) : null}
      {action}
    </View>
  )
}

export function Badge({ label, color, bg }: { label: string; color?: string; bg?: string }) {
  const colors = useColors()
  return (
    <View
      style={{
        alignSelf: "flex-start",
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 999,
        backgroundColor: bg ?? colors.secondary,
      }}
    >
      <AppText size={11} weight="semibold" color={color ?? colors.secondaryForeground}>
        {label}
      </AppText>
    </View>
  )
}
