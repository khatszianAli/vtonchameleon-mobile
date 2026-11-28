import type { ViewStyle } from "react-native"

import type { ThemeColors } from "@/theme/colors"

export function formatTryOnDate(iso: string) {
  try {
    return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(iso))
  } catch {
    return ""
  }
}

export function cardStyle(colors: ThemeColors): ViewStyle {
  return { borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, shadowColor: "#000", shadowOpacity: 0.04, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1 }
}

