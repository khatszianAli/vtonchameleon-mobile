import { useQuery } from "@tanstack/react-query"
import { Image } from "expo-image"
import { router } from "expo-router"
import { Copy, Eye, EyeOff, Pencil, Plus, Search, Trash2 } from "lucide-react-native"
import { useMemo, useState } from "react"
import { Alert, Pressable, View } from "react-native"

import { SellerShell } from "@/components/seller/seller-shell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { resolveAssetUrl } from "@/lib/api/http"
import { deleteProduct, duplicateProduct, fetchManageProducts, quickUpdateProduct, type ProductRecord } from "@/lib/api/products"
import { formatProductPrice } from "@/lib/currency"
import { t } from "@/lib/i18n/strings"
import { notifyAdminError, notifySuccess } from "@/lib/notifications"
import { useAppTheme } from "@/theme/theme-provider"

function coverOf(p: ProductRecord): string | null {
  return p.catalog_cover ?? Object.values(p.images ?? {})[0]?.[0] ?? null
}

/** /admin/products — seller listings (site seller products workbench, phone layout). */
export default function SellerProductsScreen() {
  const { colors } = useAppTheme()
  const { user } = useAuth()
  const [query, setQuery] = useState("")
  const [actingId, setActingId] = useState<number | null>(null)
  const products = useQuery({ queryKey: ["manage-products"], queryFn: () => fetchManageProducts() })
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = products.data ?? []
    return q ? list.filter((p) => p.name.toLowerCase().includes(q) || (p.sku ?? "").toLowerCase().includes(q)) : list
  }, [products.data, query])
  const postingBlocked = Boolean(user?.is_posting_blocked)

  const act = async (id: number, fn: () => Promise<unknown>, success: string, fail: string) => {
    setActingId(id)
    try {
      await fn()
      notifySuccess(success)
      await products.refetch()
    } catch (err) {
      notifyAdminError(err, fail)
    } finally {
      setActingId(null)
    }
  }

  return (
    <SellerShell refreshing={products.isRefetching} onRefresh={() => void products.refetch()}>
      <AppText size={14} muted style={{ marginBottom: 12 }}>
        {t.productWorkbenchDesc}
      </AppText>
      <Button fullWidth label={t.addProduct} disabled={postingBlocked} leftIcon={<Plus size={14} color={colors.primaryForeground} />} onPress={() => router.push("/admin/products/new")} style={{ marginBottom: 16 }} />
      {postingBlocked ? (
        <View style={{ borderRadius: 8, borderWidth: 1, borderColor: "rgba(223,32,46,0.4)", backgroundColor: "rgba(223,32,46,0.05)", padding: 12, marginBottom: 16 }}>
          <AppText size={14} color={colors.destructive}>
            {t.postingBlockedAlert}
          </AppText>
        </View>
      ) : null}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 16 }}>
        <Search size={16} color={colors.mutedForeground} />
        <Input value={query} onChangeText={setQuery} placeholder={t.searchProductsSeller} style={{ flex: 1 }} />
      </View>
      {products.isLoading ? <AppText size={14} muted>{t.loading}</AppText> : null}
      {!products.isLoading && filtered.length === 0 ? (
        <View style={{ borderRadius: 12, borderWidth: 1, borderStyle: "dashed", borderColor: colors.border, padding: 32 }}>
          <AppText size={14} muted align="center">
            {query.trim() ? t.noProductsFilterEmpty : t.noProductsSellerEmpty}
          </AppText>
          {!query.trim() ? (
            <View style={{ alignItems: "center", marginTop: 16 }}>
              <Button label={t.addProduct} disabled={postingBlocked} leftIcon={<Plus size={14} color={colors.primaryForeground} />} onPress={() => router.push("/admin/products/new")} />
            </View>
          ) : null}
        </View>
      ) : null}
      <View style={{ gap: 12 }}>
        {filtered.map((p) => {
          const cover = coverOf(p)
          const active = p.is_active !== false
          const busy = actingId === p.id
          return (
            <View key={p.id} style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding: 12, gap: 10, opacity: busy ? 0.6 : 1 }}>
              <Pressable onPress={() => router.push(`/admin/products/${p.id}`)} style={{ flexDirection: "row", gap: 12 }}>
                <View style={{ width: 64, height: 80, borderRadius: 8, overflow: "hidden", backgroundColor: "#fff", borderWidth: 1, borderColor: colors.border }}>
                  {cover ? <Image source={{ uri: resolveAssetUrl(cover) }} style={{ width: "100%", height: "100%" }} contentFit="cover" /> : null}
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText size={14} weight="semibold" numberOfLines={2}>
                    {p.name}
                  </AppText>
                  <AppText size={12} muted>
                    {t.skuLabel} {p.sku}
                  </AppText>
                  <AppText size={14} weight="bold">
                    {formatProductPrice(Number(p.price), p.currency)}
                  </AppText>
                  <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
                    <View style={{ borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, backgroundColor: active ? "#ecfdf5" : colors.muted }}>
                      <AppText size={11} weight="semibold" color={active ? "#047857" : colors.mutedForeground}>
                        {active ? t.productStatusActive : t.productStatusHidden}
                      </AppText>
                    </View>
                    <AppText size={11} muted>
                      {t.stockQuantity}: {p.stock}
                    </AppText>
                  </View>
                </View>
              </Pressable>
              <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
                <Button size="sm" variant="outline" label={t.edit} leftIcon={<Pencil size={14} color={colors.foreground} />} onPress={() => router.push(`/admin/products/${p.id}`)} />
                <Button
                  size="sm"
                  variant="outline"
                  label={active ? t.productHide : t.productPublish}
                  leftIcon={active ? <EyeOff size={14} color={colors.foreground} /> : <Eye size={14} color={colors.foreground} />}
                  onPress={() => void act(p.id, () => quickUpdateProduct(p.id, { is_active: !active }), t.productVisibilityUpdated, t.productQuickUpdateFailed)}
                />
                <Button size="sm" variant="outline" label={t.productDuplicate} leftIcon={<Copy size={14} color={colors.foreground} />} onPress={() => void act(p.id, () => duplicateProduct(p.id), t.productDuplicated, t.createFailed)} />
                <Button
                  size="sm"
                  variant="ghost"
                  textColor={colors.destructive}
                  label={t.productDelete}
                  leftIcon={<Trash2 size={14} color={colors.destructive} />}
                  onPress={() =>
                    Alert.alert(t.confirmDeleteProductDetailed, undefined, [
                      { text: t.cancel, style: "cancel" },
                      { text: t.delete, style: "destructive", onPress: () => void act(p.id, () => deleteProduct(p.id), t.productDeleted, t.deleteFailed) },
                    ])
                  }
                />
              </View>
            </View>
          )
        })}
      </View>
    </SellerShell>
  )
}
