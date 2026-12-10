import type { ReactNode } from "react"
import { ActivityIndicator, Pressable, View, type StyleProp, type ViewStyle } from "react-native"
import Animated from "react-native-reanimated"

import { usePressScale } from "@/components/motion/press-scale"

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

const AnimatedPressable = Animated.createAnimatedComponent(Pressable)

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
  const press = usePressScale()
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      onPressIn={press.handlers.onPressIn}
      onPressOut={press.handlers.onPressOut}
      pressRetentionOffset={16}
      disabled={disabled || loading}
      style={[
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
          opacity: disabled ? 0.6 : 1,
          alignSelf: fullWidth ? "stretch" : undefined,
        },
        style,
        press.style,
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
    </AnimatedPressable>
  )
}
