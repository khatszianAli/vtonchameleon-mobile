import { useQuery } from "@tanstack/react-query"
import { Image } from "expo-image"
import { router } from "expo-router"
import { Trash2 } from "lucide-react-native"
import { useState } from "react"
import { Alert, Pressable, View, useWindowDimensions } from "react-native"

import { PageTitle } from "@/components/layout/dashboard-screen"
import { ProfileShell } from "@/components/profile/profile-shell"
import { Button } from "@/components/ui/button"
import { AppText } from "@/components/ui/text"
import { TryOnHistoryLightbox, type TryOnHistoryPreview } from "@/components/vton/try-on-history-lightbox"
import { formatUserFacingApiError } from "@/lib/api/api-error"
import { resolveAssetUrl } from "@/lib/api/http"
import { clearTryOnHistory, deleteTryOnHistoryItem, fetchTryOnHistory, type TryOnHistoryRecord } from "@/lib/api/tryon-history"
import { t } from "@/lib/i18n/strings"
import { notifyError, notifySuccess } from "@/lib/notifications"
import { useColors } from "@/theme/theme-provider"

function subtitleFor(item: TryOnHistoryRecord): string {
  const parts: string[] = []
  if (item.size) parts.push(t.sizeBadge(item.size))
  try {
    parts.push(new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(item.created_at)))
  } catch {
    /* ignore */
  }
  return parts.join(" · ")
}

function confirm(message: string): Promise<boolean> {
  return new Promise((resolve) =>
    Alert.alert(message, undefined, [
      { text: t.cancel, style: "cancel", onPress: () => resolve(false) },
      { text: "OK", style: "destructive", onPress: () => resolve(true) },
    ]),
  )
}

/** /profile/wardrobe — saved try-on looks in two columns (site masonry grid). */
export default function WardrobeScreen() {
  const colors = useColors()
  const { width } = useWindowDimensions()
  const query = useQuery({ queryKey: ["tryon-history"], queryFn: fetchTryOnHistory })
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [preview, setPreview] = useState<(TryOnHistoryPreview & { id?: number }) | null>(null)
  const items = query.data ?? []
  const colWidth = (width - 32 - 16) / 2

  const remove = async (id: number) => {
    if (!(await confirm(t.deleteTryOnHistoryConfirm))) return
    setDeletingId(id)
    try {
      await deleteTryOnHistoryItem(id)
      notifySuccess(t.tryOnHistoryItemDeleted)
      setPreview(null)
      void query.refetch()
    } catch (err) {
      notifyError(err, t.deleteFailed)
    } finally {
      setDeletingId(null)
    }
  }
  const clearAll = async () => {
    if (!(await confirm(t.clearTryOnHistoryConfirm))) return
    try {
      await clearTryOnHistory()
      notifySuccess(t.tryOnHistoryCleared)
      void query.refetch()
    } catch (err) {
      notifyError(err, t.deleteFailed)
    }
  }

  const columns: TryOnHistoryRecord[][] = [[], []]
  items.forEach((item, i) => columns[i % 2].push(item))

  return (
    <ProfileShell refreshing={query.isRefetching} onRefresh={() => void query.refetch()}>
      <PageTitle
        title={t.virtualWardrobe}
        subtitle={t.everyAiTryOn}
        hint={t.tryOnHistoryRetentionHint}
        action={items.length > 0 ? <Button variant="outline" size="sm" label={t.clearTryOnHistory} onPress={() => void clearAll()} /> : undefined}
      />
      {query.isLoading ? <AppText size={14} muted>{t.loadingYourLooks}</AppText> : null}
      {query.error ? (
        <AppText size={14} color={colors.destructive}>
          {formatUserFacingApiError(query.error, t.couldNotLoadTryOns)}
        </AppText>
      ) : null}
      {!query.isLoading && !query.error && items.length === 0 ? (
        <View style={{ borderRadius: 16, borderWidth: 1, borderStyle: "dashed", borderColor: colors.border, backgroundColor: colors.card, padding: 40, alignItems: "center" }}>
          <AppText size={14} weight="medium">
            {t.noTryOnsYet}
          </AppText>
          <AppText size={14} muted align="center" style={{ marginTop: 8 }}>
            {t.generateLookHint}
          </AppText>
          <Button variant="auth" style={{ marginTop: 16 }} label={t.openDressingRoom} onPress={() => router.push("/dressing-room")} />
        </View>
      ) : null}
      <View style={{ flexDirection: "row", gap: 16 }}>
        {columns.map((col, ci) => (
          <View key={ci} style={{ width: colWidth, gap: 16 }}>
            {col.map((item) => {
              const imageUrl = resolveAssetUrl(item.result_image_url)
              return (
                <View key={item.id} style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, overflow: "hidden" }}>
                  <Pressable accessibilityLabel={t.openTryOnPhoto} onPress={() => setPreview({ id: item.id, imageUrl, title: item.product?.name ?? t.virtualLook, subtitle: subtitleFor(item) })}>
                    <Image source={{ uri: imageUrl }} style={{ width: "100%", aspectRatio: 3 / 4, backgroundColor: colors.muted }} contentFit="contain" />
                  </Pressable>
                  <Pressable
                    accessibilityLabel={t.deleteTryOnHistoryItem}
                    disabled={deletingId === item.id}
                    onPress={() => void remove(item.id)}
                    style={{ position: "absolute", right: 8, top: 8, width: 32, height: 32, borderRadius: 6, backgroundColor: colors.secondary, alignItems: "center", justifyContent: "center" }}
                  >
                    <Trash2 size={16} color={colors.secondaryForeground} />
                  </Pressable>
                </View>
              )
            })}
          </View>
        ))}
      </View>
      <TryOnHistoryLightbox preview={preview} onClose={() => setPreview(null)} />
    </ProfileShell>
  )
}
