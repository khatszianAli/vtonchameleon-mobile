import { isLoaded } from "expo-font"
import { Text as RNText, type TextProps, type TextStyle } from "react-native"

import { useColors } from "@/theme/theme-provider"

type Weight = "normal" | "medium" | "semibold" | "bold"

/** Inter, like the website (`next/font/google` Inter). */
export const FONT_FAMILY: Record<Weight, string> = {
  normal: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
}

const SYSTEM_WEIGHT: Record<Weight, TextStyle["fontWeight"]> = {
  normal: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
}

/** Inter once it is loaded; the system font (same weight) while it is still downloading. */
export function fontStyle(weight: Weight): TextStyle {
  const family = FONT_FAMILY[weight]
  return isLoaded(family) ? { fontFamily: family } : { fontWeight: SYSTEM_WEIGHT[weight] }
}

export interface AppTextProps extends TextProps {
  /** Tailwind text size in px (text-xs=12, sm=14, base=16, lg=18, xl=20, 2xl=24, 3xl=30). */
  size?: number
  weight?: Weight
  color?: string
  muted?: boolean
  align?: TextStyle["textAlign"]
  lineHeight?: number
}

export function AppText({
  size = 16,
  weight = "normal",
  color,
  muted,
  align,
  lineHeight,
  style,
  ...rest
}: AppTextProps) {
  const colors = useColors()
  return (
    <RNText
      {...rest}
      style={[
        {
          ...fontStyle(weight),
          fontSize: size,
          lineHeight: lineHeight ?? Math.round(size * (size >= 24 ? 1.25 : 1.45)),
          color: color ?? (muted ? colors.mutedForeground : colors.foreground),
          textAlign: align,
        },
        style,
      ]}
    />
  )
}
