import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react"

import { kv } from "@/lib/storage/kv"
import { classicDarkColors, darkColors, lightColors, type ThemeColors } from "@/theme/colors"

/** Same preferences and cycle order as the website header button. */
export const THEME_PREFERENCES = ["light", "system", "dark"] as const
export type ThemePreference = (typeof THEME_PREFERENCES)[number]
const THEME_STORAGE_KEY = "theme"

function normalize(value: string | null): ThemePreference {
  return (THEME_PREFERENCES as readonly string[]).includes(value ?? "")
    ? (value as ThemePreference)
    : "light"
}

interface ThemeContextValue {
  preference: ThemePreference
  isDark: boolean
  colors: ThemeColors
  setPreference: (value: ThemePreference) => void
  cycle: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(() =>
    normalize(kv.get(THEME_STORAGE_KEY)),
  )

  const setPreference = useCallback((value: ThemePreference) => {
    kv.set(THEME_STORAGE_KEY, value)
    setPreferenceState(value)
  }, [])

  const cycle = useCallback(() => {
    const index = THEME_PREFERENCES.indexOf(preference)
    setPreference(THEME_PREFERENCES[(index + 1) % THEME_PREFERENCES.length])
  }, [preference, setPreference])

  const value = useMemo<ThemeContextValue>(() => {
    // Site: "system" = classic obsidian dark, "dark" = soft dark (not OS-following).
    const colors =
      preference === "light" ? lightColors : preference === "system" ? classicDarkColors : darkColors
    return { preference, isDark: preference !== "light", colors, setPreference, cycle }
  }, [preference, setPreference, cycle])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useAppTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error("useAppTheme must be used inside AppThemeProvider")
  return ctx
}

export function useColors(): ThemeColors {
  return useAppTheme().colors
}
