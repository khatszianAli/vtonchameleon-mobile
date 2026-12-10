import { useQuery } from "@tanstack/react-query"
import { Image } from "expo-image"
import { router, useLocalSearchParams } from "expo-router"
import { Camera, ImageIcon, Search, SlidersHorizontal, X } from "lucide-react-native"
import { useEffect, useMemo, useState } from "react"
import { ActivityIndicator, Pressable, View } from "react-native"

import { ProductGridSkeleton } from "@/components/motion/skeleton"
import { SiteScreen } from "@/components/layout/site-screen"
import { ProductGrid } from "@/components/product/product-grid"
import { BottomSheet } from "@/components/ui/bottom-sheet"
import { Button } from "@/components/ui/button"
import { FieldLabel, OptionList } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { AppText } from "@/components/ui/text"
import { pickImage } from "@/components/vton/selfie-picker"
import { useCity } from "@/context/city-provider"
import { useSearchIntentLogger } from "@/hooks/use-search-intent-logger"
import { formatUserFacingApiError } from "@/lib/api/api-error"
import { fetchProducts, mapProductRecordToCatalog } from "@/lib/api/products"
import { visualSearchByImage } from "@/lib/api/search"
import { displayCityName } from "@/lib/i18n/city-display"
import { t } from "@/lib/i18n/strings"
import { parseSearchQuery } from "@/lib/search-query"
import {
  COLOR_FILTERS,
  MATERIAL_FILTERS,
  SIZE_FILTERS,
  STYLE_FILTERS,
  countActiveSearchFilters,
  toggleListValue,
  type SearchFilters,
  type SortKey,
} from "@/lib/search/filter-options"
import type { Product } from "@/lib/types/vton"
import type { UploadFile } from "@/lib/upload-file"
import { useAppTheme } from "@/theme/theme-provider"

type Params = Record<string, string | undefined>

function csv(value?: string) {
  return value?.trim() ? value.split(",").map((v) => v.trim()).filter(Boolean) : []
}

function filtersFromParams(p: Params): SearchFilters {
  const rawQ = p.q?.trim() ?? ""
  const explicitTag = p.tag?.trim() ?? ""
  const parsed = rawQ ? parseSearchQuery(rawQ) : { q: "", tag: undefined as string | undefined }
  return {
    q: parsed.q || (explicitTag ? "" : rawQ.replace(/^#+/, "").trim()),
    tag: explicitTag || parsed.tag || "",
    minPrice: p.minPrice ?? "",
    maxPrice: p.maxPrice ?? "",
    sort: p.sort === "price_asc" || p.sort === "price_desc" ? p.sort : "newest",
    categories: csv(p.categories),
    sizes: csv(p.sizes),
    colors: csv(p.colors),
    materials: csv(p.materials),
  }
}

function toParams(f: SearchFilters): Params {
  return {
    q: f.q || undefined,
    tag: f.tag || undefined,
    minPrice: f.minPrice.trim() || undefined,
    maxPrice: f.maxPrice.trim() || undefined,
    sort: f.sort !== "newest" ? f.sort : undefined,
    categories: f.categories.length ? f.categories.join(",") : undefined,
    sizes: f.sizes.length ? f.sizes.join(",") : undefined,
    colors: f.colors.length ? f.colors.join(",") : undefined,
    materials: f.materials.length ? f.materials.join(",") : undefined,
  }
}

function CheckGroup({ title, options, selected, onToggle }: { title: string; options: { value: string; label: string }[]; selected: string[]; onToggle: (value: string, checked: boolean) => void }) {
  const { colors } = useAppTheme()
  const [expanded, setExpanded] = useState(false)
  const visible = expanded ? options : options.slice(0, 6)
  return (
    <View style={{ gap: 8 }}>
      <AppText size={14} weight="medium">
        {title}
      </AppText>
      {visible.map((opt) => {
        const checked = selected.includes(opt.value)
        return (
          <Pressable key={opt.value} onPress={() => onToggle(opt.value, !checked)} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 }}>
            <View style={{ width: 16, height: 16, borderRadius: 4, borderWidth: 1, borderColor: checked ? colors.primary : colors.inputBorder, backgroundColor: checked ? colors.primary : "transparent", alignItems: "center", justifyContent: "center" }}>
              {checked ? <AppText size={10} weight="bold" color={colors.primaryForeground}>✓</AppText> : null}
            </View>
            <AppText size={14}>{opt.label}</AppText>
          </Pressable>
        )
      })}
      {options.length > 6 ? (
        <AppText size={12} weight="medium" color={colors.primary} onPress={() => setExpanded((v) => !v)}>
          {expanded ? "−" : `+${options.length - 6}`}
        </AppText>
      ) : null}
    </View>
  )
}

/** /search — text, tag, filters and visual search (site SearchPage, phone layout). */
export default function SearchScreen() {
  const { colors, isDark } = useAppTheme()
  const params = useLocalSearchParams<Params>()
  const filters = useMemo(() => filtersFromParams(params), [params])
  const { selectedCity } = useCity()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [priceDraft, setPriceDraft] = useState({ minPrice: filters.minPrice, maxPrice: filters.maxPrice })
  const [visual, setVisual] = useState<{ preview: string; loading: boolean; products: Product[]; error: string | null; file: UploadFile } | null>(null)

  useEffect(() => setPriceDraft({ minPrice: filters.minPrice, maxPrice: filters.maxPrice }), [filters.minPrice, filters.maxPrice])
  useEffect(() => {
    if (params.visual === "1") {
      setPickerOpen(true)
      router.setParams({ visual: undefined })
    }
  }, [params.visual])

  const push = (patch: Partial<SearchFilters>) => router.setParams(toParams({ ...filters, ...patch }) as never)
  const commitPrice = () => push({ minPrice: priceDraft.minPrice, maxPrice: priceDraft.maxPrice })
  const clearAll = () => {
    setVisual(null)
    router.replace("/search")
  }

  const query = useQuery({
    queryKey: ["search", filters, selectedCity?.id],
    enabled: !visual,
    queryFn: async () => {
      const min = filters.minPrice.trim() ? Number(filters.minPrice) : undefined
      const max = filters.maxPrice.trim() ? Number(filters.maxPrice) : undefined
      const records = await fetchProducts({
        q: filters.q || undefined,
        tag: filters.tag || undefined,
        cityId: selectedCity?.id,
        minPrice: min != null && !Number.isNaN(min) ? min : undefined,
        maxPrice: max != null && !Number.isNaN(max) ? max : undefined,
        sort: filters.sort,
        styleSlugs: filters.categories.length ? filters.categories : undefined,
        sizes: filters.sizes.length ? filters.sizes : undefined,
        colors: filters.colors.length ? filters.colors : undefined,
        materials: filters.materials.length ? filters.materials : undefined,
      })
      return records.map(mapProductRecordToCatalog)
    },
  })
  useSearchIntentLogger(filters, { enabled: !visual, source: "search_page" })

  const runVisual = async (file: UploadFile) => {
    setVisual({ preview: file.uri, loading: true, products: [], error: null, file })
    try {
      const records = await visualSearchByImage(file)
      setVisual({ preview: file.uri, loading: false, products: records.map(mapProductRecordToCatalog), error: null, file })
    } catch (err) {
      setVisual({ preview: file.uri, loading: false, products: [], error: formatUserFacingApiError(err, t.visualSearchFailed), file })
    }
  }
  const pick = async (source: "camera" | "library") => {
    setPickerOpen(false)
    const file = await pickImage(source)
    if (file) await runVisual(file)
  }

  const products = visual ? visual.products : (query.data ?? [])
  const loading = visual ? visual.loading : query.isLoading
  const error = visual ? null : query.error ? formatUserFacingApiError(query.error, t.failedLoadSearch) : null
  const resultLabel = visual ? t.similarFromPhoto : filters.tag ? t.itemsTagged(filters.tag) : filters.q ? t.resultsFor(filters.q) : t.productCatalog
  const activeCount = countActiveSearchFilters(filters)
  const surfaceBg = isDark ? "#0E0E11" : "#ffffff"

  return (
    <SiteScreen searchQuery={filters.q}>
      <View style={{ backgroundColor: surfaceBg, paddingHorizontal: 16, paddingVertical: 16, minHeight: 600 }}>
        <Pressable
          onPress={() => setFiltersOpen(true)}
          style={{ height: 40, borderRadius: 999, borderWidth: 1, borderColor: isDark ? "#27272a" : "#e4e4e7", backgroundColor: isDark ? "#16161A" : "#ffffff", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginBottom: 16 }}
        >
          <SlidersHorizontal size={16} color={colors.foreground} />
          <AppText size={14} weight="medium">
            Фильтры
          </AppText>
          {activeCount > 0 ? (
            <View style={{ minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 }}>
              <AppText size={10} weight="bold" color={colors.primaryForeground}>
                {activeCount}
              </AppText>
            </View>
          ) : null}
        </Pressable>

        {visual ? (
          <View style={{ marginBottom: 16, flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 8, borderWidth: 1, borderColor: isDark ? "rgba(39,39,42,0.6)" : "#e4e4e7", backgroundColor: isDark ? "rgba(24,24,27,0.5)" : "#fafafa", padding: 12 }}>
            <Image source={{ uri: visual.preview }} style={{ width: 60, height: 60, borderRadius: 6 }} contentFit="cover" accessibilityLabel={t.uploadedReference} />
            {visual.loading ? <ActivityIndicator color="#0e7490" /> : null}
            <AppText size={14} muted style={{ flex: 1 }}>
              {visual.loading ? t.clipAnalyzing : t.imageSearchActive}
            </AppText>
            <Pressable onPress={() => setVisual(null)} style={{ flexDirection: "row", alignItems: "center", gap: 4, padding: 6 }}>
              <X size={16} color={colors.foreground} />
              <AppText size={14} weight="medium">
                {t.clearImage}
              </AppText>
            </Pressable>
          </View>
        ) : null}
        {visual?.error ? (
          <View style={{ marginBottom: 16, borderRadius: 8, borderWidth: 1, borderColor: colors.destructive, padding: 12, gap: 8 }}>
            <AppText size={14} color={colors.destructive}>
              {visual.error}
            </AppText>
            <Button size="sm" variant="outline" label={t.retry} onPress={() => void runVisual(visual.file)} />
          </View>
        ) : null}

        <AppText size={18} weight="bold" color={isDark ? "#e4e4e7" : "#18181b"} style={{ marginTop: 16 }}>
          {resultLabel}
        </AppText>
        {filters.tag ? (
          <Pressable onPress={() => push({ tag: "" })} style={{ marginTop: 8, alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 4, borderWidth: 1, borderColor: isDark ? "#083344" : "#e5e7eb", backgroundColor: isDark ? "#18181b" : "#f3f4f6", paddingHorizontal: 8, paddingVertical: 4 }}>
            <AppText size={14} color={isDark ? "#22d3ee" : "#1f2937"}>
              #{filters.tag}
            </AppText>
            <X size={14} color={isDark ? "#22d3ee" : "#1f2937"} />
          </Pressable>
        ) : null}
        <AppText size={14} color={isDark ? "#a1a1aa" : "#71717a"} style={{ marginTop: 4 }}>
          {loading ? t.loading : t.searchResultCount(products.length)}
          {selectedCity ? ` · ${displayCityName(selectedCity.name)}` : ""}
        </AppText>

        <View style={{ marginTop: 16 }}>
          {loading ? <ProductGridSkeleton rows={3} horizontalPadding={0} /> : null}
          {error ? (
            <View style={{ borderRadius: 8, backgroundColor: "rgba(223,32,46,0.1)", paddingHorizontal: 16, paddingVertical: 12 }}>
              <AppText size={14} color={colors.destructive}>
                {error}
              </AppText>
            </View>
          ) : null}
          {!loading && !error && products.length === 0 ? (
            <View style={{ borderRadius: 12, borderWidth: 1, borderStyle: "dashed", borderColor: isDark ? "#262626" : "#d1d5db", backgroundColor: isDark ? "#171717" : "#ffffff", paddingHorizontal: 24, paddingVertical: 64, alignItems: "center" }}>
              <Search size={40} color={colors.mutedForeground} />
              <AppText size={18} weight="semibold" style={{ marginTop: 16 }}>
                {t.noResultsFound}
              </AppText>
              <AppText size={14} muted align="center" style={{ marginTop: 8 }}>
                {t.tryDifferentQuery}
              </AppText>
            </View>
          ) : null}
          {!loading && products.length > 0 ? <ProductGrid products={products} /> : null}
        </View>
      </View>

      <BottomSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Фильтры"
        description="Уточните результаты, не покидая каталог."
        footer={
          <>
            <Button style={{ flex: 1 }} variant="outline" label="Сбросить" onPress={() => { clearAll(); setFiltersOpen(false) }} />
            <Button style={{ flex: 1 }} label="Применить" onPress={() => { commitPrice(); setFiltersOpen(false) }} />
          </>
        }
      >
        <View style={{ gap: 24 }}>
          <View>
            <FieldLabel>{t.minPriceKgs}</FieldLabel>
            <Input keyboardType="number-pad" placeholder="0" value={priceDraft.minPrice} onChangeText={(v) => setPriceDraft((d) => ({ ...d, minPrice: v }))} onEndEditing={commitPrice} />
          </View>
          <View>
            <FieldLabel>{t.maxPriceKgs}</FieldLabel>
            <Input keyboardType="number-pad" placeholder="50000" value={priceDraft.maxPrice} onChangeText={(v) => setPriceDraft((d) => ({ ...d, maxPrice: v }))} onEndEditing={commitPrice} />
          </View>
          <CheckGroup title={t.categories} options={STYLE_FILTERS.map((s) => ({ value: s.slug, label: s.label }))} selected={filters.categories} onToggle={(v, c) => push({ categories: toggleListValue(filters.categories, v, c) })} />
          <CheckGroup title={t.size} options={SIZE_FILTERS.map((s) => ({ value: s, label: s }))} selected={filters.sizes} onToggle={(v, c) => push({ sizes: toggleListValue(filters.sizes, v, c) })} />
          <CheckGroup title={t.color} options={COLOR_FILTERS.map((s) => ({ value: s, label: s }))} selected={filters.colors} onToggle={(v, c) => push({ colors: toggleListValue(filters.colors, v, c) })} />
          <CheckGroup title={t.material} options={MATERIAL_FILTERS.map((s) => ({ value: s, label: s }))} selected={filters.materials} onToggle={(v, c) => push({ materials: toggleListValue(filters.materials, v, c) })} />
          <View>
            <FieldLabel>{t.sortBy}</FieldLabel>
            <OptionList<SortKey>
              value={filters.sort}
              options={[
                { value: "newest", label: t.newest },
                { value: "price_asc", label: t.priceLowToHigh },
                { value: "price_desc", label: t.priceHighToLow },
              ]}
              onChange={(v) => push({ sort: v })}
            />
          </View>
        </View>
      </BottomSheet>

      <BottomSheet open={pickerOpen} onClose={() => setPickerOpen(false)} title={t.searchByImage} description="Take a new photo or choose one from your gallery.">
        <View style={{ gap: 8 }}>
          <Button variant="outline" label={t.takePhoto} leftIcon={<Camera size={16} color={colors.foreground} />} onPress={() => void pick("camera")} fullWidth />
          <Button variant="outline" label={t.chooseFromGallery} leftIcon={<ImageIcon size={16} color={colors.foreground} />} onPress={() => void pick("library")} fullWidth />
          <Button variant="ghost" label={t.cancel} onPress={() => setPickerOpen(false)} fullWidth />
        </View>
      </BottomSheet>
    </SiteScreen>
  )
}
