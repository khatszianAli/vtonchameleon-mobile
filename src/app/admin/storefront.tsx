import { useQuery } from "@tanstack/react-query"
import { router } from "expo-router"
import { Check, Lock } from "lucide-react-native"
import { useState } from "react"
import { Pressable, View } from "react-native"

import { SectionCard } from "@/components/profile/profile-sections"
import { SellerShell } from "@/components/seller/seller-shell"
import { BottomSheet } from "@/components/ui/bottom-sheet"
import { Button } from "@/components/ui/button"
import { FieldLabel } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { AppText } from "@/components/ui/text"
import { formatUserFacingApiError } from "@/lib/api/api-error"
import { fetchManageProducts } from "@/lib/api/products"
import {
  fetchSellerStorefront,
  submitCollectionRequest,
  updateCollectionRequest,
  type StorefrontCollectionRequest,
  type StorefrontSlotAccess,
} from "@/lib/api/seller-storefront"
import { t } from "@/lib/i18n/strings"
import { notifyError, notifySuccess, notifyUserMessage } from "@/lib/notifications"
import { useAppTheme } from "@/theme/theme-provider"

function slotName(slot: string) {
  return slot === "hero" ? t.sellerCollectionSlotSpotlight : slot === "featured" ? t.sellerCollectionSlotFeatured : slot
}
function slotHelp(slot: string) {
  return slot === "hero" ? t.sellerCollectionSlotSpotlightHelp : slot === "featured" ? t.sellerCollectionSlotFeaturedHelp : ""
}
function statusLabel(status: string) {
  if (status === "pending") return t.sellerCollectionStatusQueued
  if (status === "live" || status === "approved") return t.sellerCollectionStatusLive
  if (status === "completed") return t.sellerCollectionStatusCompleted
  if (status === "rejected") return t.sellerCollectionStatusRejected
  return status
}
function fmt(iso?: string | null) {
  if (!iso) return null
  try {
    return new Date(iso).toLocaleDateString("ru-RU")
  } catch {
    return null
  }
}

function RequestSheet({ slot, editing, onClose, onDone }: { slot: StorefrontSlotAccess; editing: StorefrontCollectionRequest | null; onClose: () => void; onDone: () => void }) {
  const { colors } = useAppTheme()
  const products = useQuery({ queryKey: ["manage-products"], queryFn: () => fetchManageProducts() })
  const [title, setTitle] = useState(editing?.title ?? "")
  const [description, setDescription] = useState(editing?.description ?? "")
  const [selected, setSelected] = useState<number[]>(editing?.product_ids ?? [])
  const [policy, setPolicy] = useState(Boolean(editing))
  const [saving, setSaving] = useState(false)
  const submit = async () => {
    if (!title.trim() || selected.length === 0) return notifyUserMessage(t.sellerCollectionRequestValidation)
    if (!editing && !policy) return notifyUserMessage(t.sellerCollectionPolicyRequired)
    setSaving(true)
    try {
      const payload = { slot: slot.slot, title: title.trim(), description: description.trim(), product_ids: selected.slice(0, slot.max_products) }
      if (editing) {
        await updateCollectionRequest(editing.id, payload)
        notifySuccess(t.sellerCollectionRequestUpdated)
      } else {
        await submitCollectionRequest(payload)
        notifySuccess(t.sellerCollectionRequestSubmitted)
      }
      onDone()
      onClose()
    } catch (err) {
      notifyError(err, t.sellerCollectionRequestError)
    } finally {
      setSaving(false)
    }
  }
  return (
    <BottomSheet
      open
      onClose={onClose}
      title={editing ? t.sellerCollectionEditTitle : t.sellerCollectionRequestTitle}
      description={`${slotName(slot.slot)} · ${t.sellerCollectionDurationDays(slot.show_duration_days)} · ${t.sellerCollectionMaxProducts(slot.max_products)}`}
      footer={
        <>
          <Button style={{ flex: 1 }} variant="outline" label={t.cancel} onPress={onClose} />
          <Button style={{ flex: 1 }} label={saving ? t.saving : editing ? t.save : t.sellerCollectionRequestSubmit} disabled={saving} onPress={() => void submit()} />
        </>
      }
    >
      <View style={{ gap: 16 }}>
        <View>
          <FieldLabel>{t.adminCollectionTitle}</FieldLabel>
          <Input value={title} onChangeText={setTitle} placeholder={t.sellerCollectionTitlePlaceholder} />
        </View>
        <View>
          <FieldLabel>{t.adminCollectionDescription}</FieldLabel>
          <Input value={description} onChangeText={setDescription} placeholder={t.sellerCollectionDescriptionPlaceholder} multiline />
        </View>
        <View style={{ gap: 6 }}>
          <FieldLabel>{t.sellerCollectionMaxProducts(slot.max_products)}</FieldLabel>
          {(products.data ?? []).filter((p) => p.is_active !== false).map((p) => {
            const on = selected.includes(p.id)
            return (
              <Pressable key={p.id} onPress={() => setSelected((prev) => (on ? prev.filter((x) => x !== p.id) : prev.length < slot.max_products ? [...prev, p.id] : prev))} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 }}>
                <View style={{ width: 18, height: 18, borderRadius: 4, borderWidth: 1, borderColor: on ? colors.primary : colors.inputBorder, backgroundColor: on ? colors.primary : "transparent", alignItems: "center", justifyContent: "center" }}>
                  {on ? <Check size={12} color={colors.primaryForeground} /> : null}
                </View>
                <AppText size={14} style={{ flex: 1 }} numberOfLines={1}>
                  {p.name}
                </AppText>
              </Pressable>
            )
          })}
        </View>
        {!editing ? (
          <Pressable onPress={() => setPolicy((v) => !v)} style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }}>
            <View style={{ width: 18, height: 18, borderRadius: 4, borderWidth: 1, borderColor: policy ? colors.primary : colors.inputBorder, backgroundColor: policy ? colors.primary : "transparent", alignItems: "center", justifyContent: "center", marginTop: 2 }}>
              {policy ? <Check size={12} color={colors.primaryForeground} /> : null}
            </View>
            <AppText size={13} muted style={{ flex: 1 }}>
              {t.sellerCollectionEditPolicy}
            </AppText>
          </Pressable>
        ) : null}
        <AppText size={12} muted>
          {t.sellerCollectionQueueHint}
        </AppText>
      </View>
    </BottomSheet>
  )
}

/** /admin/storefront — homepage collection slots (site SellerStorefrontSection). */
export default function SellerStorefrontScreen() {
  const { colors } = useAppTheme()
  const summary = useQuery({ queryKey: ["seller-storefront"], queryFn: fetchSellerStorefront })
  const [sheet, setSheet] = useState<{ slot: StorefrontSlotAccess; editing: StorefrontCollectionRequest | null } | null>(null)
  const data = summary.data
  return (
    <SellerShell refreshing={summary.isRefetching} onRefresh={() => void summary.refetch()}>
      <AppText size={14} muted style={{ marginBottom: 16 }}>
        {t.sellerStorefrontDesc}
      </AppText>
      {summary.isLoading ? <AppText size={14} muted>{t.loading}</AppText> : null}
      {summary.error ? <AppText size={14} color={colors.destructive}>{formatUserFacingApiError(summary.error, t.sellerCollectionLoadError)}</AppText> : null}
      {data ? (
        <View style={{ gap: 16 }}>
          <AppText size={13} muted>
            {t.sellerCollectionMonthlyQuota(data.access.monthly_bookings_remaining, data.access.monthly_bookings_limit)}
          </AppText>
          {data.access.slots
            .filter((s) => s.slot !== "editorial")
            .map((slot) => (
              <SectionCard key={slot.slot} title={slotName(slot.slot)} description={slotHelp(slot.slot)}>
                <AppText size={12} muted>
                  {t.sellerCollectionDurationDays(slot.show_duration_days)} · {t.sellerCollectionMaxProducts(slot.max_products)} · {t.sellerCollectionMonthlyQuota(slot.monthly_bookings_remaining, slot.monthly_bookings_limit)}
                </AppText>
                {!slot.available ? (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <Lock size={14} color={colors.mutedForeground} />
                    <AppText size={13} muted>
                      {t.appSlotUnavailable}
                    </AppText>
                  </View>
                ) : !slot.can_request_more ? (
                  <AppText size={13} muted>
                    {t.sellerCollectionSlotFull}
                  </AppText>
                ) : (
                  <Button label={t.sellerCollectionRequestCta} onPress={() => setSheet({ slot, editing: null })} fullWidth />
                )}
              </SectionCard>
            ))}
          {data.active_collections.length ? (
            <SectionCard title={t.sellerCollectionActiveTitle}>
              {data.active_collections.map((c) => (
                <View key={c.id} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <AppText size={14} weight="medium">
                      {c.title}
                    </AppText>
                    <AppText size={12} muted>
                      {slotName(c.slot)} · {c.product_count} {t.adminCollectionProductsCount}
                    </AppText>
                  </View>
                  <Button size="sm" variant="outline" label={t.view} onPress={() => router.push(`/collections/${c.slug}`)} />
                </View>
              ))}
            </SectionCard>
          ) : null}
          {data.requests.length ? (
            <SectionCard title={t.sellerCollectionRequestsTitle}>
              {data.requests.map((r) => {
                const slot = data.access.slots.find((s) => s.slot === r.slot)
                return (
                  <View key={r.id} style={{ borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 4 }}>
                    <AppText size={14} weight="medium">
                      {r.title}
                    </AppText>
                    <AppText size={12} muted>
                      {slotName(r.slot)} · {statusLabel(r.status)}
                    </AppText>
                    {fmt(r.scheduled_show_at) ? <AppText size={12} muted>{t.sellerCollectionShowOn(fmt(r.scheduled_show_at) ?? "")}</AppText> : null}
                    {["live", "approved", "completed"].includes(r.status) ? <AppText size={12} muted>{t.sellerCollectionStats(r.stats_impressions ?? 0, r.stats_clicks ?? 0)}</AppText> : null}
                    {r.admin_notes ? <AppText size={13} muted>{r.admin_notes}</AppText> : null}
                    {r.is_editable && slot ? <Button size="sm" variant="outline" label={t.edit} onPress={() => setSheet({ slot, editing: r })} /> : null}
                  </View>
                )
              })}
            </SectionCard>
          ) : null}
        </View>
      ) : null}
      {sheet ? <RequestSheet slot={sheet.slot} editing={sheet.editing} onClose={() => setSheet(null)} onDone={() => void summary.refetch()} /> : null}
    </SellerShell>
  )
}
