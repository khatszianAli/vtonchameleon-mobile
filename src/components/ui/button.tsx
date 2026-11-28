import type { ReactNode } from "react"
import { ActivityIndicator, Pressable, View, type StyleProp, type ViewStyle } from "react-native"

import { AppText } from "@/components/ui/text"
import { useColors } from "@/theme/theme-provider"

type Variant = "primary" | "outline" | "secondary" | "ghost" | "destructive" | "auth"
type Size = "sm" | "md" | "lg"

export interface ButtonProps {
  label?: string
  children?: ReactNode
  onPress?: () => void
  variant?: Variant
  size?: Size
  disabled?: boolean
  loading?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  style?: StyleProp<ViewStyle>
  textColor?: string
  fullWidth?: boolean
  accessibilityLabel?: string
}

const HEIGHT: Record<Size, number> = { sm: 32, md: 40, lg: 48 }

export function Button({
  label,
  children,
  onPress,
  variant = "primary",
  size = "md",
  disabled,
  loading,
  leftIcon,
  rightIcon,
  style,
  textColor,
  fullWidth,
  accessibilityLabel,
}: ButtonProps) {
  const colors = useColors()
  const palette: Record<Variant, { bg: string; fg: string; border?: string }> = {
    primary: { bg: colors.primary, fg: colors.primaryForeground },
    outline: { bg: "transparent", fg: colors.foreground, border: colors.border },
    secondary: { bg: colors.secondary, fg: colors.secondaryForeground },
    ghost: { bg: "transparent", fg: colors.foreground },
    destructive: { bg: colors.destructive, fg: colors.destructiveForeground },
    auth: { bg: colors.authButton, fg: colors.authButtonText },
  }
  const p = palette[variant]
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        {
          height: HEIGHT[size],
          paddingHorizontal: size === "sm" ? 12 : 16,
          borderRadius: 8,
          backgroundColor: p.bg,
          borderWidth: p.border ? 1 : 0,
          borderColor: p.border,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          opacity: disabled ? 0.6 : pressed ? 0.85 : 1,
          alignSelf: fullWidth ? "stretch" : undefined,
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={textColor ?? p.fg} size="small" /> : leftIcon}
      {label ? (
        <AppText size={14} weight="semibold" color={textColor ?? p.fg} numberOfLines={1}>
          {label}
        </AppText>
      ) : null}
      {children}
      {rightIcon ? <View>{rightIcon}</View> : null}
    </Pressable>
  )
}
