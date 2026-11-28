import { Image } from "expo-image"
import { router } from "expo-router"
import { ChevronRight, MessageCircle, Play, Store } from "lucide-react-native"
import { Pressable, View } from "react-native"

import { VoiceMessagePlayer } from "@/components/chat/voice"
import { AppText } from "@/components/ui/text"
import { resolveAssetUrl } from "@/lib/api/http"
import { formatProductPrice } from "@/lib/currency"
import { t } from "@/lib/i18n/strings"
import type { ChatMessage, ChatRoomListItem, MessageProductBrief } from "@/lib/types/chat"
import { useAppTheme } from "@/theme/theme-provider"

export function formatListTime(iso: string | null): string {
  if (!iso) return ""
  try {
    const date = new Date(iso)
    const now = new Date()
    const sameDay = date.toDateString() === now.toDateString()
    return new Intl.DateTimeFormat("ru-RU", sameDay ? { hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short" }).format(date)
  } catch {
    return ""
  }
}

export function formatMessageTime(iso: string, edited: boolean): string {
  try {
    const time = new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" }).format(new Date(iso))
    return edited ? `${time} ${t.messageEdited}` : time
  } catch {
    return edited ? t.messageEdited : ""
  }
}

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

export function CounterpartyAvatar({ name, avatarUrl, size = 36 }: { name: string; avatarUrl?: string | null; size?: number }) {
  const { colors, isDark } = useAppTheme()
  const src = avatarUrl ? resolveAssetUrl(avatarUrl) : null
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: "hidden", backgroundColor: "rgba(8,51,68,0.4)", borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" }}>
      {src ? (
        <Image source={{ uri: src }} style={{ width: "100%", height: "100%" }} contentFit="cover" />
      ) : (
        <AppText size={12} weight="semibold" color={isDark ? "#67e8f9" : "#0e7490"}>
          {initialsFromName(name)}
        </AppText>
      )}
    </View>
  )
}

export function RoomRow({ room, onPress }: { room: ChatRoomListItem; onPress: () => void }) {
  const { colors, isDark } = useAppTheme()
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ paddingHorizontal: 16, paddingVertical: 12, gap: 2, backgroundColor: pressed ? colors.muted : "transparent", borderBottomWidth: 1, borderBottomColor: colors.border })}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <CounterpartyAvatar name={room.counterparty_name} avatarUrl={room.counterparty_avatar_url} />
        <AppText size={14} weight="semibold" color={isDark ? "#ffffff" : "#171717"} numberOfLines={1} style={{ flex: 1 }}>
          {room.counterparty_name}
        </AppText>
        {room.unread_count > 0 ? (
          <View style={{ minWidth: 20, height: 20, borderRadius: 10, backgroundColor: "#0891b2", alignItems: "center", justifyContent: "center", paddingHorizontal: 6 }}>
            <AppText size={10} weight="bold" color="#09090b">
              {room.unread_count > 99 ? "99+" : String(room.unread_count)}
            </AppText>
          </View>
        ) : null}
        <AppText size={10} muted>
          {formatListTime(room.last_message_at)}
        </AppText>
      </View>
      {room.last_product_name ? (
        <AppText size={12} weight="medium" color={isDark ? "#e5e5e5" : "#404040"} numberOfLines={1}>
          {room.last_product_name}
        </AppText>
      ) : null}
      {room.counterparty_shop_name ? (
        <AppText size={12} muted numberOfLines={1}>
          {room.counterparty_shop_name}
        </AppText>
      ) : null}
      {room.last_message_text ? (
        <AppText size={12} muted numberOfLines={1}>
          {room.last_message_text}
        </AppText>
      ) : null}
    </Pressable>
  )
}

export function ProductBanner({ product }: { product: MessageProductBrief }) {
  const { colors, isDark } = useAppTheme()
  const status = product.is_active === false ? t.productStatusHidden : product.stock != null && product.stock <= 0 ? t.productStatusOutOfStock : null
  return (
    <Pressable onPress={() => router.push(`/product/${product.id}`)} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: colors.background, borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <View style={{ width: 44, height: 44, borderRadius: 8, borderWidth: 1, borderColor: colors.border, overflow: "hidden", backgroundColor: "#fff" }}>
        {product.image ? <Image source={{ uri: resolveAssetUrl(product.image) }} style={{ width: "100%", height: "100%" }} contentFit="cover" /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <AppText size={14} weight="semibold" numberOfLines={2}>
          {product.name}
        </AppText>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2, flexWrap: "wrap" }}>
          <AppText size={14} weight="bold" color={isDark ? "#22d3ee" : "#0e7490"}>
            {formatProductPrice(Number(product.price), product.currency)}
          </AppText>
          {product.stock != null ? (
            <AppText size={12} muted>
              {t.chatProductStock(product.stock)}
            </AppText>
          ) : null}
          {status ? (
            <View style={{ borderRadius: 999, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 6 }}>
              <AppText size={10} muted>
                {status}
              </AppText>
            </View>
          ) : null}
        </View>
      </View>
      <ChevronRight size={20} color={colors.mutedForeground} />
    </Pressable>
  )
}

/** One message bubble: text / media / sticker / product / system (site ChatMessageItem). */
export function MessageBubble({ message, onLongPress }: { message: ChatMessage; onLongPress?: () => void }) {
  const { colors, isDark } = useAppTheme()
  const own = message.is_own
  const time = formatMessageTime(message.created_at, message.is_edited)
  const receipt = own ? (message.is_read ? " ✓✓" : " ✓") : ""
  const align = { alignItems: own ? ("flex-end" as const) : ("flex-start" as const) }

  if (message.is_system || message.message_type === "system") {
    return (
      <View style={{ alignItems: "center" }}>
        <View style={{ maxWidth: "92%", borderRadius: 8, borderWidth: 1, borderColor: isDark ? "#164e63" : "rgba(8,145,178,0.3)", backgroundColor: isDark ? "rgba(8,51,68,0.3)" : "rgba(8,145,178,0.05)", paddingHorizontal: 16, paddingVertical: 12 }}>
          <AppText size={14} align="center">
            {message.text}
          </AppText>
          <AppText size={10} muted align="center" style={{ marginTop: 4 }}>
            {formatMessageTime(message.created_at, false)}
          </AppText>
        </View>
      </View>
    )
  }
  if (message.is_deleted) {
    return (
      <View style={align}>
        <View style={{ borderRadius: 16, borderWidth: 1, borderStyle: "dashed", borderColor: colors.border, backgroundColor: "rgba(240,238,235,0.4)", paddingHorizontal: 16, paddingVertical: 10 }}>
          <AppText size={14} muted style={{ fontStyle: "italic" }}>
            {t.messageDeleted}
          </AppText>
        </View>
      </View>
    )
  }

  const reactions = Object.entries(message.reactions ?? {}).filter(([, users]) => users.length > 0)
  const reactionsRow = reactions.length ? (
    <View style={{ flexDirection: "row", gap: 4, marginTop: 4 }}>
      {reactions.map(([emoji, users]) => (
        <View key={emoji} style={{ flexDirection: "row", alignItems: "center", gap: 2, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, paddingHorizontal: 6, paddingVertical: 1 }}>
          <AppText size={12}>{emoji}</AppText>
          <AppText size={11} muted>
            {users.length}
          </AppText>
        </View>
      ))}
    </View>
  ) : null

  const media = message.media_url ? resolveAssetUrl(message.media_url) : null
  if (message.message_type === "sticker" && media) {
    return (
      <Pressable onLongPress={onLongPress} style={align}>
        <Image source={{ uri: media }} style={{ width: 128, height: 128 }} contentFit="contain" />
        <AppText size={10} muted>
          {time}
          {receipt}
        </AppText>
        {reactionsRow}
      </Pressable>
    )
  }
  if ((message.message_type === "image" || message.message_type === "video") && media) {
    return (
      <Pressable onLongPress={onLongPress} style={align}>
        <View style={{ width: 240, aspectRatio: 3 / 4, borderRadius: 16, overflow: "hidden", backgroundColor: colors.muted }}>
          <Image source={{ uri: media }} style={{ width: "100%", height: "100%" }} contentFit="cover" />
          {message.message_type === "video" ? (
            <View style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" }}>
              <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(255,255,255,0.9)", alignItems: "center", justifyContent: "center" }}>
                <Play size={22} color="#18181b" fill="#18181b" />
              </View>
            </View>
          ) : null}
        </View>
        <AppText size={10} muted style={{ marginTop: 4 }}>
          {time}
          {receipt}
        </AppText>
        {reactionsRow}
      </Pressable>
    )
  }
  if (message.message_type === "audio" && media) {
    return (
      <Pressable onLongPress={onLongPress} style={align}>
        <View style={{ borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: own ? "#0891b2" : colors.card, borderWidth: own ? 0 : 1, borderColor: colors.border }}>
          <VoiceMessagePlayer uri={media} own={own} />
          <AppText size={10} color={own ? "rgba(255,255,255,0.7)" : colors.mutedForeground} style={{ marginTop: 4 }}>
            {time}
            {receipt}
          </AppText>
        </View>
        {reactionsRow}
      </Pressable>
    )
  }
  if (message.message_type === "product" && message.product) {
    const p = message.product
    return (
      <Pressable onLongPress={onLongPress} style={align}>
        <View style={{ width: 280, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, overflow: "hidden" }}>
          <Pressable onPress={() => router.push(`/product/${p.id}`)} style={{ flexDirection: "row", gap: 12, padding: 12 }}>
            <View style={{ width: 64, height: 64, borderRadius: 8, borderWidth: 1, borderColor: colors.border, overflow: "hidden", backgroundColor: "#fff" }}>
              {p.image ? <Image source={{ uri: resolveAssetUrl(p.image) }} style={{ width: "100%", height: "100%" }} contentFit="cover" /> : null}
            </View>
            <View style={{ flex: 1 }}>
              <AppText size={14} weight="semibold" numberOfLines={2}>
                {p.name}
              </AppText>
              <AppText size={14} weight="bold" color={isDark ? "#22d3ee" : "#0e7490"}>
                {formatProductPrice(Number(p.price), p.currency)}
              </AppText>
            </View>
          </Pressable>
          {message.text ? (
            <AppText size={14} style={{ paddingHorizontal: 12, paddingBottom: 8 }}>
              {message.text}
            </AppText>
          ) : null}
          <AppText size={10} muted style={{ paddingHorizontal: 12, paddingBottom: 8 }}>
            {time}
            {receipt}
          </AppText>
        </View>
        {reactionsRow}
      </Pressable>
    )
  }
  return (
    <Pressable onLongPress={onLongPress} style={align}>
      <View
        style={{
          maxWidth: 320,
          borderRadius: 16,
          paddingHorizontal: 16,
          paddingVertical: 10,
          backgroundColor: own ? "#0891b2" : colors.card,
          borderWidth: own ? 0 : 1,
          borderColor: colors.border,
          shadowColor: "#000",
          shadowOpacity: 0.04,
          shadowRadius: 2,
          shadowOffset: { width: 0, height: 1 },
        }}
      >
        {message.reply_to ? (
          <View style={{ marginBottom: 8, borderLeftWidth: 2, borderLeftColor: own ? "rgba(255,255,255,0.5)" : "rgba(8,145,178,0.4)", backgroundColor: own ? "rgba(255,255,255,0.1)" : "rgba(240,238,235,0.5)", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}>
            <AppText size={12} weight="semibold" color={own ? "rgba(255,255,255,0.9)" : colors.mutedForeground}>
              {message.reply_to.sender_name}
            </AppText>
            <AppText size={12} numberOfLines={2} color={own ? "rgba(255,255,255,0.9)" : colors.mutedForeground}>
              {message.reply_to.text}
            </AppText>
          </View>
        ) : null}
        <AppText size={14} color={own ? "#ffffff" : colors.foreground} lineHeight={22}>
          {message.text}
        </AppText>
        <AppText size={10} color={own ? "rgba(255,255,255,0.7)" : colors.mutedForeground} style={{ marginTop: 4 }}>
          {time}
          {receipt}
        </AppText>
      </View>
      {reactionsRow}
    </Pressable>
  )
}

export function ChatEmptyState() {
  const { colors, isDark } = useAppTheme()
  return (
    <View style={{ alignItems: "center", gap: 12, padding: 32 }}>
      <View style={{ width: 96, height: 96, borderRadius: 48, borderWidth: 1, borderColor: isDark ? "#155e75" : "#e5e5e5", backgroundColor: isDark ? "#171717" : "#f5f5f5", alignItems: "center", justifyContent: "center" }}>
        <MessageCircle size={48} color={isDark ? "#0891b2" : "#a3a3a3"} />
      </View>
      <AppText size={14} color={colors.neutral600} align="center">
        {t.noMessagesYet}
      </AppText>
      <Pressable onPress={() => router.push("/shop")} style={{ height: 40, paddingHorizontal: 16, borderRadius: 6, borderWidth: 1, borderColor: "rgba(8,145,178,0.3)", flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Store size={16} color={colors.cyan700} />
        <AppText size={14} weight="medium" color={colors.cyan700}>
          {t.browseCatalog}
        </AppText>
      </Pressable>
    </View>
  )
}
