import { ChevronDown, Globe } from "lucide-react-native"
import { Pressable, View } from "react-native"

import { AppText } from "@/components/ui/text"
import { useLocale } from "@/context/locale-provider"
import { SITE_LANGUAGES } from "@/lib/i18n/locale"
import { useColors } from "@/theme/theme-provider"

/** RU / EN switch (the site's UniversalTranslator, limited to the two real locales). */
export function LanguageSwitcher({ compact }: { compact?: boolean }) {
  const colors = useColors()
  const { locale, setLocale } = useLocale()
  if (compact) {
    const current = SITE_LANGUAGES.find((l) => l.code === locale) ?? SITE_LANGUAGES[0]
    const other = SITE_LANGUAGES.find((l) => l.code !== locale) ?? SITE_LANGUAGES[1]
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${current.nativeLabel} → ${other.nativeLabel}`}
        onPress={() => setLocale(other.code)}
        style={{ flexDirection: "row", alignItems: "center", gap: 6, height: 32, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card }}
      >
        <Globe size={14} color={colors.mutedForeground} />
        <AppText size={12} weight="semibold">
          {current.nativeLabel}
        </AppText>
        <ChevronDown size={14} color={colors.mutedForeground} />
      </Pressable>
    )
  }
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <Globe size={16} color={colors.mutedForeground} />
      {SITE_LANGUAGES.map((lang) => {
        const active = lang.code === locale
        return (
          <Pressable
            key={lang.code}
            onPress={() => setLocale(lang.code)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: active ? colors.primary : colors.border,
              backgroundColor: active ? colors.primary : colors.card,
            }}
          >
            <AppText size={13} weight="semibold" color={active ? colors.primaryForeground : colors.foreground}>
              {lang.nativeLabel}
            </AppText>
          </Pressable>
        )
      })}
    </View>
  )
}
