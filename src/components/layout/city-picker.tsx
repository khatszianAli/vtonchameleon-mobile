import { Check, ChevronDown, MapPin } from "lucide-react-native"
import { useEffect, useMemo, useState } from "react"
import { FlatList, Pressable, View } from "react-native"

import { MotionModal } from "@/components/motion/motion-modal"
import { Input } from "@/components/ui/input"
import { AppText } from "@/components/ui/text"
import { useCity } from "@/context/city-provider"
import { displayCityName } from "@/lib/i18n/city-display"
import { t } from "@/lib/i18n/strings"
import { useColors } from "@/theme/theme-provider"

/** Compact city button in the teal utility bar + searchable city list (site CityPicker). */
export function CityPicker({ inverse }: { inverse?: boolean }) {
  const colors = useColors()
  const { selectedCity } = useCity()
  const [open, setOpen] = useState(false)
  const fg = inverse ? "#ffffff" : colors.foreground
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.selectDeliveryCity}
        onPress={() => setOpen(true)}
        style={{ flexDirection: "row", alignItems: "center", gap: 6, maxWidth: 160, minHeight: 32 }}
      >
        <MapPin size={16} color={fg} strokeWidth={1.75} />
        <AppText size={13} weight="medium" color={fg} numberOfLines={1} style={{ maxWidth: 110 }}>
          {selectedCity ? displayCityName(selectedCity.name) : t.chooseCity}
        </AppText>
        <ChevronDown size={14} color={fg} style={{ opacity: 0.8 }} />
      </Pressable>
      <CityListModal open={open} onClose={() => setOpen(false)} />
    </>
  )
}

export function CityListModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const colors = useColors()
  const { cities, citiesLoading, citiesError, selectedCity, setCity, reloadCities } = useCity()
  const [query, setQuery] = useState("")
  const listMissing = cities.length === 0 && !citiesLoading
  useEffect(() => {
    // The first load can fail while the API wakes up; opening the list tries again.
    if (open && listMissing) void reloadCities()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? cities.filter((c) => displayCityName(c.name).toLowerCase().includes(q)) : cities
  }, [cities, query])
  return (
    <MotionModal
      open={open}
      onClose={onClose}
      variant="dialog"
      panelStyle={{ backgroundColor: colors.card, borderRadius: 12, maxHeight: 460, overflow: "hidden", borderWidth: 1, borderColor: colors.border }}
    >
          <View style={{ padding: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
            <Input value={query} onChangeText={setQuery} placeholder={t.searchCity} autoFocus />
          </View>
          {citiesError && !citiesLoading ? (
            <View style={{ padding: 12, gap: 8 }}>
              <AppText size={12} color={colors.destructive}>
                {citiesError}
              </AppText>
              <Pressable
                accessibilityRole="button"
                onPress={() => void reloadCities()}
                style={({ pressed }) => ({
                  alignSelf: "flex-start",
                  minHeight: 36,
                  paddingHorizontal: 14,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: colors.primary,
                  justifyContent: "center",
                  backgroundColor: pressed ? colors.muted : "transparent",
                })}
              >
                <AppText size={13} weight="medium" color={colors.primary}>
                  {t.retry}
                </AppText>
              </Pressable>
            </View>
          ) : null}
          <AppText size={12} weight="medium" muted style={{ paddingHorizontal: 12, paddingTop: 8 }}>
            {t.marketplaceCities}
          </AppText>
          <FlatList
            data={filtered}
            keyExtractor={(c) => String(c.id)}
            ListEmptyComponent={
              <AppText size={14} muted style={{ padding: 16, textAlign: "center" }}>
                {citiesLoading ? t.loadingCities : t.noCityFound}
              </AppText>
            }
            renderItem={({ item }) => {
              const active = selectedCity?.id === item.id
              return (
                <Pressable
                  onPress={() => {
                    setCity({ id: item.id, name: item.name, slug: item.slug })
                    onClose()
                  }}
                  style={({ pressed }) => ({
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    paddingHorizontal: 12,
                    paddingVertical: 12,
                    backgroundColor: pressed ? colors.muted : "transparent",
                  })}
                >
                  <Check size={16} color={colors.primary} style={{ opacity: active ? 1 : 0 }} />
                  <AppText size={14} weight="medium">
                    {displayCityName(item.name)}
                  </AppText>
                </Pressable>
              )
            }}
          />
    </MotionModal>
  )
}

/** First-visit prompt — "Где вы делаете покупки?" (same copy as the site). */
export function CityPrompt() {
  const colors = useColors()
  const { promptOpen, isHydrated } = useCity()
  const [listOpen, setListOpen] = useState(false)
  if (!isHydrated || !promptOpen) return null
  return (
    <MotionModal open variant="dialog" dismissable={false} panelStyle={{ backgroundColor: colors.background, borderRadius: 12, padding: 24, alignItems: "center", gap: 12 }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: "rgba(8,145,178,0.12)", alignItems: "center", justifyContent: "center" }}>
            <MapPin size={24} color={colors.primary} />
          </View>
          <AppText size={20} weight="semibold" align="center">
            {t.whereShopping}
          </AppText>
          <AppText size={14} muted align="center">
            {t.selectCityDeliveryHint}
          </AppText>
          <Pressable
            onPress={() => setListOpen(true)}
            style={{ alignSelf: "stretch", height: 40, borderRadius: 8, borderWidth: 2, borderColor: colors.primary, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: colors.card }}
          >
            <MapPin size={16} color={colors.foreground} />
            <AppText size={14} weight="medium">
              {t.chooseCity}
            </AppText>
            <ChevronDown size={14} color={colors.mutedForeground} />
          </Pressable>
      <CityListModal open={listOpen} onClose={() => setListOpen(false)} />
    </MotionModal>
  )
}
