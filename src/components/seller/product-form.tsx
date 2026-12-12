import { Image } from "expo-image"
import { router } from "expo-router"
import { Camera, Film, ImagePlus, Plus, Trash2, X } from "lucide-react-native"
import { useState } from "react"
import { Pressable, Switch, View } from "react-native"

import { Button } from "@/components/ui/button"
import { FieldLabel } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { AppText } from "@/components/ui/text"
import { pickImage, pickVideo, UPLOAD_LIMITS } from "@/components/vton/selfie-picker"
import { useCity } from "@/context/city-provider"
import { resolveAssetUrl } from "@/lib/api/http"
import type { ProductRecord } from "@/lib/api/products"
import { displayCityName } from "@/lib/i18n/city-display"
import { t } from "@/lib/i18n/strings"
import { displayCategoryLabel } from "@/lib/i18n/category-display"
import { VTON_SHOP_CATEGORIES } from "@/lib/navigation/shop-categories"
import { notifyError } from "@/lib/notifications"
import { CLOTHING_SIZE_OPTIONS } from "@/lib/sizes/constants"
import { appendUpload, type UploadFile } from "@/lib/upload-file"
import { useAppTheme } from "@/theme/theme-provider"

const DEFAULT_COLOR_KEY = "Default"
const GARMENT_CATEGORIES = [
  { value: "tops", label: () => t.dressingRoomCategoryTops },
  { value: "bottoms", label: () => t.dressingRoomCategoryBottoms },
  { value: "one-pieces", label: () => t.dressingRoomCategoryOnePieces },
]

interface ColorBlock {
  key: string
  colorName: string
  existing: string[]
  tryOnFile: UploadFile | null
  galleryFiles: UploadFile[]
  videoFiles: UploadFile[]
}

function Chips<T extends string | number>({ value, options, onChange, multi }: { value: T | T[]; options: { value: T; label: string }[]; onChange: (v: T) => void; multi?: boolean }) {
  const { colors } = useAppTheme()
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
      {options.map((o) => {
        const active = multi ? (value as T[]).includes(o.value) : value === o.value
        return (
          <Pressable key={String(o.value)} onPress={() => onChange(o.value)} style={{ height: 32, paddingHorizontal: 12, borderRadius: 6, justifyContent: "center", borderWidth: 1, borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.primary : colors.background }}>
            <AppText size={13} weight="medium" color={active ? colors.primaryForeground : colors.foreground}>
              {o.label}
            </AppText>
          </Pressable>
        )
      })}
    </View>
  )
}

/**
 * Product create/edit form (site ProductFormDialog). Supports photos per colour
 * (try-on photo + gallery photos and videos; video covers are generated server-side).
 */
export function ProductForm({ product, onSubmit, submitting }: { product?: ProductRecord | null; onSubmit: (form: FormData) => Promise<void>; submitting: boolean }) {
  const { colors } = useAppTheme()
  const { cities } = useCity()
  const [name, setName] = useState(product?.name ?? "")
  const [description, setDescription] = useState(product?.description ?? "")
  const [price, setPrice] = useState(product ? String(Number(product.price)) : "")
  const [stock, setStock] = useState(product ? String(product.stock) : "1")
  const [category, setCategory] = useState(product?.category ?? "tops")
  const [shopCategory, setShopCategory] = useState(product?.shop_category ?? "Women")
  const [brand, setBrand] = useState(product?.brand ?? "")
  const [material, setMaterial] = useState(product?.material ?? "")
  const [isCustomSize, setIsCustomSize] = useState(Boolean(product?.is_custom_size))
  const [listingSize, setListingSize] = useState(product?.listing_size ?? "")
  const [customSizeText, setCustomSizeText] = useState(product?.custom_size_text ?? "")
  const [lengthCm, setLengthCm] = useState(product?.length_cm != null ? String(product.length_cm) : "")
  const [chestCm, setChestCm] = useState(product?.chest_cm != null ? String(product.chest_cm) : "")
  const [waistCm, setWaistCm] = useState(product?.waist_cm != null ? String(product.waist_cm) : "")
  const [cityIds, setCityIds] = useState<number[]>(product?.city_ids ?? [])
  const [tags, setTags] = useState((product?.tags ?? []).map((tag) => tag.name).join(", "))
  const [blocks, setBlocks] = useState<ColorBlock[]>(() => {
    const entries = Object.entries(product?.images ?? {})
    if (entries.length === 0) return [{ key: "c0", colorName: "", existing: [], tryOnFile: null, galleryFiles: [], videoFiles: [] }]
    return entries.map(([colorName, urls], i) => ({ key: `c${i}`, colorName: colorName === DEFAULT_COLOR_KEY ? "" : colorName, existing: urls, tryOnFile: null, galleryFiles: [], videoFiles: [] }))
  })
  const [error, setError] = useState<string | null>(null)

  const update = (key: string, patch: Partial<ColorBlock>) => setBlocks((prev) => prev.map((b) => (b.key === key ? { ...b, ...patch } : b)))

  const submit = async () => {
    if (!name.trim()) return setError(t.productNamePlaceholder)
    if (!price.trim() || Number.isNaN(Number(price))) return setError(t.price)
    const hasUnnamed = blocks.length > 1 && blocks.some((b) => (b.existing.length || b.tryOnFile || b.galleryFiles.length) && !b.colorName.trim())
    if (hasUnnamed) return setError(t.colorNameRequired)
    setError(null)
    const form = new FormData()
    form.append("name", name.trim())
    form.append("description", description)
    form.append("price", price.trim())
    form.append("currency", product?.currency ?? "KGS")
    form.append("stock", stock.trim() || "0")
    form.append("category", category)
    form.append("shop_category", shopCategory)
    form.append("category_ids", JSON.stringify(product?.category_ids ?? []))
    form.append("brand", brand)
    form.append("material", material)
    const jsonMap: Record<string, string[]> = {}
    for (const block of blocks) {
      const color = block.colorName.trim() || DEFAULT_COLOR_KEY
      if (block.existing.length) jsonMap[color] = block.existing
      if (block.tryOnFile) {
        await appendUpload(form, "try_on_image_files", block.tryOnFile)
        form.append("try_on_image_files_color", color)
      }
      for (const file of block.galleryFiles) {
        await appendUpload(form, "image_files", file)
        form.append("image_files_color", color)
      }
      for (const [i, file] of block.videoFiles.entries()) {
        await appendUpload(form, "video_files", file)
        form.append("video_files_color", color)
        form.append("video_bundle_ids", `${block.key}-v${i}`)
      }
    }
    form.append("images_by_color", JSON.stringify(jsonMap))
    form.append("media_meta_by_color", JSON.stringify(product?.media_meta ?? {}))
    form.append("city_ids", JSON.stringify(cityIds))
    form.append("tag_names", JSON.stringify(tags.split(",").map((s) => s.trim().replace(/^#/, "")).filter(Boolean)))
    form.append("is_custom_size", isCustomSize ? "true" : "false")
    form.append("custom_size_text", isCustomSize ? customSizeText.trim() : "")
    form.append("listing_size", isCustomSize ? "" : listingSize.trim())
    if (lengthCm.trim()) form.append("length_cm", lengthCm.trim())
    if (chestCm.trim()) form.append("chest_cm", chestCm.trim())
    if (waistCm.trim()) form.append("waist_cm", waistCm.trim())
    try {
      await onSubmit(form)
    } catch (err) {
      notifyError(err)
    }
  }

  const row = (label: string, input: React.ReactNode) => (
    <View>
      <FieldLabel>{label}</FieldLabel>
      {input}
    </View>
  )

  return (
    <View style={{ gap: 16 }}>
      {row(t.productName, <Input value={name} onChangeText={setName} />)}
      {row(t.description, <Input value={description} onChangeText={setDescription} multiline style={{ minHeight: 100, textAlignVertical: "top" }} />)}
      <View style={{ flexDirection: "row", gap: 12 }}>
        <View style={{ flex: 1 }}>{row(t.price, <Input value={price} onChangeText={setPrice} keyboardType="decimal-pad" />)}</View>
        <View style={{ flex: 1 }}>{row(t.stockQuantity, <Input value={stock} onChangeText={setStock} keyboardType="number-pad" />)}</View>
      </View>
      {row(t.catalogShowcase, <Chips value={shopCategory} options={VTON_SHOP_CATEGORIES.map((c) => ({ value: c as string, label: displayCategoryLabel(c) }))} onChange={setShopCategory} />)}
      {row(t.category, <Chips value={category} options={GARMENT_CATEGORIES.map((c) => ({ value: c.value, label: c.label() }))} onChange={setCategory} />)}
      <View style={{ flexDirection: "row", gap: 12 }}>
        <View style={{ flex: 1 }}>{row(t.brand, <Input value={brand} onChangeText={setBrand} />)}</View>
        <View style={{ flex: 1 }}>{row(t.material, <Input value={material} onChangeText={setMaterial} />)}</View>
      </View>

      <View style={{ borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <AppText size={14} weight="semibold">
            {t.size}
          </AppText>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <AppText size={12} muted>
              {t.sizeCustom}
            </AppText>
            <Switch value={isCustomSize} onValueChange={setIsCustomSize} trackColor={{ true: colors.primary, false: colors.secondary }} thumbColor="#fff" />
          </View>
        </View>
        {isCustomSize ? (
          <Input value={customSizeText} onChangeText={setCustomSizeText} placeholder={t.customSizePlaceholder} />
        ) : (
          <Chips value={listingSize} options={CLOTHING_SIZE_OPTIONS.map((s) => ({ value: s as string, label: s }))} onChange={(v) => setListingSize(v === listingSize ? "" : v)} />
        )}
        <View style={{ flexDirection: "row", gap: 8 }}>
          <View style={{ flex: 1 }}>{row(t.garmentLengthCm, <Input value={lengthCm} onChangeText={setLengthCm} keyboardType="number-pad" />)}</View>
          <View style={{ flex: 1 }}>{row(t.halfChestCm, <Input value={chestCm} onChangeText={setChestCm} keyboardType="number-pad" />)}</View>
          <View style={{ flex: 1 }}>{row(t.waistWidthCm, <Input value={waistCm} onChangeText={setWaistCm} keyboardType="number-pad" />)}</View>
        </View>
      </View>

      {blocks.map((block) => (
        <View key={block.key} style={{ borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Input value={block.colorName} onChangeText={(v) => update(block.key, { colorName: v })} placeholder={t.colorNamePlaceholder} />
            </View>
            {blocks.length > 1 ? (
              <Pressable onPress={() => setBlocks((prev) => prev.filter((b) => b.key !== block.key))} style={{ padding: 6 }}>
                <Trash2 size={18} color={colors.destructive} />
              </Pressable>
            ) : null}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {block.existing.map((url) => (
              <View key={url}>
                <Image source={{ uri: resolveAssetUrl(url) }} style={{ width: 72, height: 90, borderRadius: 6, backgroundColor: "#fff" }} contentFit="cover" />
                <Pressable onPress={() => update(block.key, { existing: block.existing.filter((u) => u !== url) })} style={{ position: "absolute", right: 2, top: 2, backgroundColor: "rgba(0,0,0,0.6)", borderRadius: 10, padding: 2 }}>
                  <X size={12} color="#fff" />
                </Pressable>
              </View>
            ))}
            {block.tryOnFile ? <Image source={{ uri: block.tryOnFile.uri }} style={{ width: 72, height: 90, borderRadius: 6, borderWidth: 2, borderColor: colors.primary }} contentFit="cover" /> : null}
            {block.galleryFiles.map((f) => (
              <Image key={f.uri} source={{ uri: f.uri }} style={{ width: 72, height: 90, borderRadius: 6 }} contentFit="cover" />
            ))}
            {block.videoFiles.map((f) => (
              <View key={f.uri} style={{ width: 72, height: 90, borderRadius: 6, backgroundColor: "#18181b", alignItems: "center", justifyContent: "center" }}>
                <Film size={20} color="#fff" />
              </View>
            ))}
          </View>
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            <Button size="sm" variant="outline" label={t.tryOnPhoto} leftIcon={<Camera size={14} color={colors.foreground} />} onPress={async () => { const f = await pickImage("library", { maxBytes: UPLOAD_LIMITS.productImage }); if (f) update(block.key, { tryOnFile: f }) }} />
            <Button size="sm" variant="outline" label={t.addGalleryPhoto} leftIcon={<ImagePlus size={14} color={colors.foreground} />} onPress={async () => { const f = await pickImage("library", { maxBytes: UPLOAD_LIMITS.productImage }); if (f) update(block.key, { galleryFiles: [...block.galleryFiles, f] }) }} />
            <Button size="sm" variant="outline" label={t.addGalleryVideo} leftIcon={<Film size={14} color={colors.foreground} />} onPress={async () => { const f = await pickVideo(); if (f) update(block.key, { videoFiles: [...block.videoFiles, f] }) }} />
          </View>
        </View>
      ))}
      <Button variant="ghost" label={t.addColorBlock} leftIcon={<Plus size={14} color={colors.foreground} />} onPress={() => setBlocks((prev) => [...prev, { key: `c${Date.now()}`, colorName: "", existing: [], tryOnFile: null, galleryFiles: [], videoFiles: [] }])} />

      {row(t.productAvailabilityByCity, <Chips multi value={cityIds} options={cities.map((c) => ({ value: c.id, label: displayCityName(c.name) }))} onChange={(id) => setCityIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))} />)}
      {row(t.productTags, <Input value={tags} onChangeText={setTags} placeholder="streetwear, oversize" autoCapitalize="none" />)}

      {error ? <AppText size={14} color={colors.destructive}>{error}</AppText> : null}
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Button label={submitting ? t.saving : t.save} disabled={submitting} onPress={() => void submit()} />
        <Button variant="outline" label={t.cancel} onPress={() => router.back()} />
      </View>
    </View>
  )
}
