import { Plus, Trash2 } from "lucide-react-native"
import { useMemo, useState } from "react"
import { Pressable, View } from "react-native"

import { Button } from "@/components/ui/button"
import { FieldLabel } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { AppText } from "@/components/ui/text"
import type { StoreSizeTemplate, StoreSizeTemplateCategory } from "@/lib/api/store-size-templates"
import { t } from "@/lib/i18n/strings"
import { CLOTHING_SIZE_OPTIONS, SHOE_SIZE_OPTIONS } from "@/lib/sizes/constants"
import { useAppTheme } from "@/theme/theme-provider"

const CATEGORIES = ["tops", "bottoms", "shoes"] as const

function categoryLabel(cat: StoreSizeTemplateCategory): string {
  if (cat === "tops") return t.sizeTemplateTops
  if (cat === "bottoms") return t.sizeTemplateBottoms
  return t.sizeTemplateShoes
}

function parseOptionalCm(value: string): number | null {
  const trimmed = value.trim().replace(",", ".")
  if (!trimmed) return null
  const n = Number(trimmed)
  return Number.isFinite(n) && n >= 0 ? n : null
}

function details(template: StoreSizeTemplate): string {
  if (template.category === "shoes") {
    return template.insole_cm != null ? t.insoleCmDetail(template.insole_cm) : t.noMeasurements
  }
  const parts =
    template.category === "bottoms"
      ? [
          template.waist_cm != null ? t.waistCmDetail(template.waist_cm) : null,
          template.length_cm != null ? t.lengthCmDetail(template.length_cm) : null,
        ]
      : [
          template.length_cm != null ? t.backCmDetail(template.length_cm) : null,
          template.chest_cm != null ? t.chestCmDetail(template.chest_cm) : null,
        ]
  return parts.filter(Boolean).join(" · ") || t.noMeasurements
}

/** Port of the site's StoreSizeTemplatesEditor (embedded mode in the store hub). */
export function StoreSizeTemplatesEditor({
  value,
  onChange,
  disabled,
}: {
  value: StoreSizeTemplate[]
  onChange: (templates: StoreSizeTemplate[]) => void
  disabled?: boolean
}) {
  const { colors, isDark } = useAppTheme()
  const [adding, setAdding] = useState(false)
  const [category, setCategory] = useState<StoreSizeTemplateCategory>("tops")
  const [size, setSize] = useState("")
  const [length, setLength] = useState("")
  const [chest, setChest] = useState("")
  const [waist, setWaist] = useState("")
  const [insole, setInsole] = useState("")
  const sizeOptions = category === "shoes" ? SHOE_SIZE_OPTIONS : CLOTHING_SIZE_OPTIONS

  const reset = () => {
    setAdding(false)
    setCategory("tops")
    setSize("")
    setLength("")
    setChest("")
    setWaist("")
    setInsole("")
  }

  const add = () => {
    const size_label = size.trim().toUpperCase()
    if (!size_label) return
    if (value.some((row) => row.category === category && row.size_label === size_label)) return
    const row: StoreSizeTemplate = {
      id: undefined,
      category,
      size_label,
      length_cm: parseOptionalCm(length),
      chest_cm: parseOptionalCm(chest),
      waist_cm: parseOptionalCm(waist),
      insole_cm: parseOptionalCm(insole),
    }
    onChange(
      [...value, row].sort((a, b) =>
        a.category !== b.category ? a.category.localeCompare(b.category) : a.size_label.localeCompare(b.size_label),
      ),
    )
    reset()
  }

  const grouped = useMemo(() => {
    const map = new Map<StoreSizeTemplateCategory, StoreSizeTemplate[]>()
    for (const row of value) map.set(row.category, [...(map.get(row.category) ?? []), row])
    return map
  }, [value])

  const chip = (active: boolean, label: string, onPress: () => void, key: string) => (
    <Pressable
      key={key}
      disabled={disabled}
      onPress={onPress}
      style={{
        minHeight: 32,
        paddingHorizontal: 12,
        borderRadius: 6,
        justifyContent: "center",
        borderWidth: 1,
        borderColor: active ? colors.primary : colors.border,
        backgroundColor: active ? colors.primary : "transparent",
      }}
    >
      <AppText size={13} color={active ? colors.primaryForeground : colors.foreground}>
        {label}
      </AppText>
    </Pressable>
  )

  const cmField = (label: string, text: string, set: (v: string) => void) => (
    <View style={{ flex: 1, minWidth: 140 }}>
      <FieldLabel>{label}</FieldLabel>
      <Input value={text} onChangeText={set} keyboardType="decimal-pad" editable={!disabled} />
    </View>
  )

  return (
    <View style={{ gap: 16 }}>
      {value.length === 0 ? (
        <AppText size={14} muted>
          {t.noTemplatesYet}
        </AppText>
      ) : (
        <View style={{ gap: 16 }}>
          {CATEGORIES.map((cat) => {
            const items = grouped.get(cat)
            if (!items?.length) return null
            return (
              <View key={cat} style={{ gap: 8 }}>
                <AppText size={12} weight="medium" muted style={{ textTransform: "uppercase", letterSpacing: 0.6 }}>
                  {categoryLabel(cat)}
                </AppText>
                {items.map((template) => {
                  const index = value.indexOf(template)
                  return (
                    <View
                      key={`${template.category}-${template.size_label}-${template.id ?? index}`}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 8,
                        borderRadius: 8,
                        borderWidth: 1,
                        borderColor: isDark ? "#27272a" : "#e4e4e7",
                        backgroundColor: isDark ? "rgba(24,24,27,0.6)" : "#fafafa",
                        paddingLeft: 12,
                        paddingRight: 4,
                        paddingVertical: 4,
                      }}
                    >
                      <AppText size={14} weight="medium" style={{ flex: 1 }}>
                        {template.size_label}
                        <AppText size={14} muted>
                          {"  "}
                          {details(template)}
                        </AppText>
                      </AppText>
                      <Pressable
                        disabled={disabled}
                        accessibilityLabel={t.removeTemplateAria(template.size_label)}
                        onPress={() => onChange(value.filter((_, i) => i !== index))}
                        style={{ width: 36, height: 36, alignItems: "center", justifyContent: "center" }}
                      >
                        <Trash2 size={16} color={colors.destructive} />
                      </Pressable>
                    </View>
                  )
                })}
              </View>
            )
          })}
        </View>
      )}

      {adding ? (
        <View style={{ gap: 16, borderRadius: 8, borderWidth: 1, borderColor: isDark ? "#27272a" : "#e4e4e7", backgroundColor: isDark ? "#09090b" : "#ffffff", padding: 16 }}>
          <View>
            <FieldLabel>{t.category}</FieldLabel>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {CATEGORIES.map((cat) =>
                chip(category === cat, categoryLabel(cat), () => {
                  setCategory(cat)
                  setSize("")
                }, cat),
              )}
            </View>
          </View>
          <View>
            <FieldLabel>{t.size}</FieldLabel>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {sizeOptions.map((s) => chip(size === s, s, () => setSize(s), s))}
            </View>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16 }}>
            {category === "shoes" ? (
              cmField(t.insoleLengthCm, insole, setInsole)
            ) : category === "bottoms" ? (
              <>
                {cmField(t.waistWidthCm, waist, setWaist)}
                {cmField(t.garmentLengthCm, length, setLength)}
              </>
            ) : (
              <>
                {cmField(t.backLengthCm, length, setLength)}
                {cmField(t.halfChestCm, chest, setChest)}
              </>
            )}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Button size="sm" variant="auth" label={t.saveTemplate} disabled={disabled || !size} onPress={add} />
            <Button size="sm" variant="outline" label={t.cancel} disabled={disabled} onPress={reset} />
          </View>
        </View>
      ) : (
        <View style={{ alignSelf: "flex-start" }}>
          <Button
            size="sm"
            variant="outline"
            disabled={disabled}
            label={t.addTemplate}
            leftIcon={<Plus size={16} color={colors.foreground} />}
            onPress={() => setAdding(true)}
          />
        </View>
      )}
    </View>
  )
}
