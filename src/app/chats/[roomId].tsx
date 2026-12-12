import { useQuery } from "@tanstack/react-query"
import { router, useLocalSearchParams } from "expo-router"
import { ArrowLeft, Flag, ImagePlus, MoreVertical, Send, ShieldBan, Smile, Sticker, X } from "lucide-react-native"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { FadeInView } from "@/components/motion/fade-in"
import { ChatMessagesSkeleton } from "@/components/motion/skeleton"
import { CounterpartyAvatar, MessageBubble, ProductBanner } from "@/components/chat/chat-ui"
import { ChatClothingWallpaper } from "@/components/chat/chat-wallpaper"
import { VoiceRecordButton } from "@/components/chat/voice"
import { AppText, fontStyle } from "@/components/ui/text"
import { Dialog, FieldLabel, OptionList } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { pickImage, UPLOAD_LIMITS } from "@/components/vton/selfie-picker"
import { useAuth } from "@/context/auth-provider"
import { setActiveChatRoomId, useChatUnread } from "@/context/chat-unread"
import { useChatMultiplexedWs } from "@/hooks/use-chat-multiplexed-ws"
import { useRequireAuth } from "@/hooks/use-require-auth"
import { confirmAction } from "@/lib/confirm"
import { formatUserFacingApiError } from "@/lib/api/api-error"
import {
  blockChatUser,
  deleteChatMessage,
  editChatMessage,
  fetchChatMessages,
  fetchChatRoom,
  fetchStickerPacks,
  markChatRoomRead,
  mergeChatMessage,
  normalizeWsMessage,
  reactToChatMessage,
  sendChatMessage,
  unblockChatUser,
} from "@/lib/api/chats"
import { fetchProduct } from "@/lib/api/products"
import { getChatReportReasonOptions, submitStoreReport, type ChatReportReason } from "@/lib/api/reports"
import { formatChatDayDivider, shouldShowDayDivider } from "@/lib/chat/message-dates"
import { t } from "@/lib/i18n/strings"
import { notifyError, notifySuccess, notifyUserMessage } from "@/lib/notifications"
import { productDraftGreeting, type ChatMessage, type MessageProductBrief, type SendChatMessagePayload } from "@/lib/types/chat"
import type { UploadFile } from "@/lib/upload-file"
import { useAppTheme } from "@/theme/theme-provider"
import { BottomSheet } from "@/components/ui/bottom-sheet"
import { Image } from "expo-image"
import { resolveAssetUrl } from "@/lib/api/http"

const EMOJI_GROUPS = [
  ["😀", "😊", "🙂", "😉", "😍", "🥰", "😘", "👍"],
  ["🙏", "👋", "✨", "🔥", "❤️", "💙", "⭐", "✅"],
  ["🛍️", "👗", "👠", "💄", "📦", "💬", "📷", "🎁"],
]

const REACTIONS = ["❤️", "👍", "😂", "😮", "🔥"]

/** /chats/[roomId] — conversation with live WebSocket updates (site ChatWorkspace, phone layout). */
export default function ChatRoomScreen() {
  const { colors, isDark } = useAppTheme()
  const insets = useSafeAreaInsets()
  const params = useLocalSearchParams<{ roomId: string; product_id?: string }>()
  const roomId = Number.parseInt(params.roomId ?? "", 10)
  const { ready } = useRequireAuth(`/chats/${params.roomId}`)
  const { user } = useAuth()
  const { refresh: refreshUnread } = useChatUnread()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [text, setText] = useState("")
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null)
  const [editing, setEditing] = useState<ChatMessage | null>(null)
  const [staged, setStaged] = useState<MessageProductBrief | null>(null)
  const [actionsFor, setActionsFor] = useState<ChatMessage | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState<ChatReportReason | "">("")
  const [reportText, setReportText] = useState("")
  const listRef = useRef<FlatList<ChatMessage>>(null)
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [stickersOpen, setStickersOpen] = useState(false)
  const stickers = useQuery({ queryKey: ["sticker-packs"], enabled: stickersOpen, queryFn: fetchStickerPacks })

  const room = useQuery({ queryKey: ["chat-room", roomId], enabled: ready && !Number.isNaN(roomId), queryFn: () => fetchChatRoom(roomId) })
  const history = useQuery({ queryKey: ["chat-messages", roomId], enabled: ready && !Number.isNaN(roomId), queryFn: () => fetchChatMessages(roomId) })

  useEffect(() => {
    if (history.data) setMessages(history.data)
  }, [history.data])
  useEffect(() => {
    setActiveChatRoomId(roomId)
    void markChatRoomRead(roomId).then(() => refreshUnread()).catch(() => {})
    return () => setActiveChatRoomId(null)
  }, [roomId, refreshUnread])
  useEffect(() => {
    const pid = Number.parseInt(params.product_id ?? "", 10)
    if (!ready || Number.isNaN(pid)) return
    void fetchProduct(pid)
      .then((record) => {
        const brief: MessageProductBrief = {
          id: record.id,
          name: record.name,
          price: String(record.price),
          currency: record.currency ?? "KGS",
          image: record.catalog_cover ?? Object.values(record.images ?? {})[0]?.[0] ?? "",
          stock: record.stock,
          is_active: true,
        }
        setStaged(brief)
      })
      .catch(() => {})
  }, [params.product_id, ready])

  const { markAsRead } = useChatMultiplexedWs(
    useCallback(
      (payload) => {
        if (payload.room_id !== roomId || !payload.message) return
        const normalized = normalizeWsMessage(payload.message, user?.id ?? 0)
        setMessages((prev) => mergeChatMessage(prev, normalized))
        if (payload.event === "message.new" && !normalized.is_own) markAsReadRef.current?.(roomId)
      },
      [roomId, user?.id],
    ),
    ready,
    // Back from the background or after a dropped connection: reload what arrived meanwhile.
    useCallback(() => {
      void history.refetch()
      void markChatRoomRead(roomId).then(() => refreshUnread()).catch(() => {})
    }, [history, roomId, refreshUnread]),
  )
  const markAsReadRef = useRef(markAsRead)
  markAsReadRef.current = markAsRead

  const activeRoom = room.data
  const blocked = Boolean(activeRoom?.blocked_by_me || activeRoom?.blocked_me)
  const blockNotice = activeRoom?.blocked_me ? t.blockedByUser : activeRoom?.blocked_by_me ? t.userBlockedNotice : null
  const conversationProduct = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) if (messages[i].product) return messages[i].product
    return activeRoom?.last_product ?? null
  }, [messages, activeRoom?.last_product])
  const reversed = useMemo(() => [...messages].reverse(), [messages])

  const send = async (payload: SendChatMessagePayload) => {
    const optimisticId = -Date.now()
    const optimistic: ChatMessage = {
      id: optimisticId,
      room_id: roomId,
      sender_id: user?.id ?? 0,
      sender_name: user?.name ?? "",
      text: payload.text ?? null,
      product_id: payload.productId ?? null,
      product: payload.productId ? staged : null,
      message_type: payload.productId ? "product" : payload.stickerUrl ? "sticker" : payload.file ? (payload.messageType ?? "image") : "text",
      media_url: payload.stickerUrl ?? payload.file?.uri ?? null,
      is_read: false,
      is_edited: false,
      is_deleted: false,
      reply_to_id: payload.replyToId ?? null,
      reply_to: replyTo ? { id: replyTo.id, sender_name: replyTo.sender_name, text: replyTo.text, message_type: replyTo.message_type, is_deleted: replyTo.is_deleted } : null,
      reactions: {},
      created_at: new Date().toISOString(),
      is_own: true,
    }
    setMessages((prev) => [...prev, optimistic])
    setReplyTo(null)
    if (payload.productId) setStaged(null)
    try {
      const sent = await sendChatMessage(roomId, payload)
      setMessages((prev) => mergeChatMessage(prev.filter((m) => m.id !== optimisticId), sent))
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticId))
      // Give the typed text back so a failed send on a bad connection can be retried.
      if (payload.text && !payload.productId && !payload.file && !payload.stickerUrl) {
        const failedText = payload.text
        setText((current) => (current ? current : failedText))
      }
      notifyUserMessage(formatUserFacingApiError(err, t.couldNotSendMessage))
    }
  }

  const submit = async () => {
    const value = text.trim()
    if (editing) {
      if (!value) return
      try {
        const updated = await editChatMessage(roomId, editing.id, value)
        setMessages((prev) => mergeChatMessage(prev, updated))
        setEditing(null)
        setText("")
      } catch (err) {
        notifyError(err, t.couldNotEditMessage)
      }
      return
    }
    if (!value && !staged) return
    setText("")
    await send({ text: value || (staged ? productDraftGreeting() : undefined), productId: staged?.id, replyToId: replyTo?.id })
  }
  const attach = async () => {
    const file: UploadFile | null = await pickImage("library", { maxBytes: UPLOAD_LIMITS.chat })
    if (file) await send({ file, messageType: "image", replyToId: replyTo?.id })
  }
  const react = async (message: ChatMessage, emoji: string) => {
    setActionsFor(null)
    try {
      const updated = await reactToChatMessage(message.id, emoji)
      setMessages((prev) => mergeChatMessage(prev, updated))
    } catch (err) {
      notifyError(err, t.couldNotAddReaction)
    }
  }
  const remove = async (message: ChatMessage) => {
    setActionsFor(null)
    if (!(await confirmAction(t.delete))) return
    try {
      const result = await deleteChatMessage(roomId, message.id)
      if (result.room_removed) return router.replace("/chats")
      setMessages((prev) => mergeChatMessage(prev, result.message))
    } catch (err) {
      notifyError(err, t.couldNotDelete)
    }
  }
  const toggleBlock = async () => {
    setMenuOpen(false)
    if (!activeRoom) return
    try {
      if (activeRoom.blocked_by_me) {
        await unblockChatUser(activeRoom.counterparty_id)
        notifySuccess(t.userUnblocked)
      } else {
        await blockChatUser(activeRoom.counterparty_id)
        notifySuccess(t.userBlockedNotice)
      }
      void room.refetch()
    } catch (err) {
      notifyError(err, t.couldNotUpdateBlockStatus)
    }
  }
  const submitReport = async () => {
    if (!activeRoom || !reportReason) return
    try {
      await submitStoreReport({ reported_user_id: activeRoom.counterparty_id, room_id: roomId, reason: reportReason, description: reportText.trim() || null })
      notifySuccess(t.reportSubmitted)
      setReportOpen(false)
    } catch (err) {
      notifyError(err, t.couldNotSubmitReport)
    }
  }

  if (!ready) return <ActivityIndicator style={{ marginTop: 64 }} />

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ paddingTop: insets.top, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.background }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 10 }}>
          <Pressable accessibilityLabel={t.backToList} onPress={() => (router.canGoBack() ? router.back() : router.replace("/chats"))} style={{ width: 36, height: 36, alignItems: "center", justifyContent: "center" }}>
            <ArrowLeft size={20} color={colors.foreground} />
          </Pressable>
          <CounterpartyAvatar name={activeRoom?.counterparty_name ?? "?"} avatarUrl={activeRoom?.counterparty_avatar_url} />
          <View style={{ flex: 1 }}>
            <AppText size={16} weight="semibold" numberOfLines={1}>
              {activeRoom?.counterparty_name ?? t.chat}
            </AppText>
            <AppText size={12} muted numberOfLines={1}>
              {activeRoom?.counterparty_shop_name ? activeRoom.counterparty_shop_name : activeRoom?.last_product_name ? t.reProduct(activeRoom.last_product_name) : t.directMessage}
            </AppText>
          </View>
          <Pressable accessibilityLabel={t.chatActions} onPress={() => setMenuOpen(true)} style={{ width: 36, height: 36, alignItems: "center", justifyContent: "center" }}>
            <MoreVertical size={20} color={colors.foreground} />
          </Pressable>
        </View>
        {blockNotice ? (
          <View style={{ borderTopWidth: 1, borderTopColor: "rgba(223,32,46,0.2)", backgroundColor: "rgba(223,32,46,0.05)", paddingHorizontal: 16, paddingVertical: 8 }}>
            <AppText size={12} color={colors.destructive}>
              {blockNotice}
            </AppText>
          </View>
        ) : null}
        {conversationProduct && conversationProduct.id > 0 ? <ProductBanner product={conversationProduct} /> : null}
      </View>

      <View style={{ flex: 1 }}>
      <ChatClothingWallpaper />
      {history.isLoading ? (
        <ChatMessagesSkeleton />
      ) : (
        <FadeInView style={{ flex: 1 }}>
        <FlatList
          ref={listRef}
          inverted
          data={reversed}
          keyExtractor={(m) => String(m.id)}
          contentContainerStyle={{ padding: 16, gap: 12, flexGrow: 1, justifyContent: "flex-end" }}
          ListFooterComponent={
            history.error ? (
              <AppText size={14} color={colors.destructive}>
                {formatUserFacingApiError(history.error, t.couldNotLoadMessages)}
              </AppText>
            ) : undefined
          }
          renderItem={({ item, index }) => {
            const chronoIndex = messages.length - 1 - index
            const showDivider = shouldShowDayDivider(messages, chronoIndex)
            return (
              <View>
                {showDivider ? (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 }}>
                    <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
                    <View style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 999, backgroundColor: isDark ? "rgba(39,39,42,0.8)" : "rgba(240,238,235,0.9)", paddingHorizontal: 12, paddingVertical: 4 }}>
                      <AppText size={11} weight="medium" muted>
                        {formatChatDayDivider(item.created_at)}
                      </AppText>
                    </View>
                    <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
                  </View>
                ) : null}
                <MessageBubble message={item} onLongPress={() => !item.is_deleted && setActionsFor(item)} />
              </View>
            )
          }}
        />
        </FadeInView>
      )}
      </View>

      <View style={{ borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.background, paddingHorizontal: 12, paddingTop: 8, paddingBottom: Math.max(insets.bottom + 8, 16), gap: 8 }}>
        {staged ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 8 }}>
            <AppText size={13} weight="medium" numberOfLines={1} style={{ flex: 1 }}>
              {staged.name}
            </AppText>
            <Pressable onPress={() => setStaged(null)}>
              <X size={16} color={colors.mutedForeground} />
            </Pressable>
          </View>
        ) : null}
        {replyTo || editing ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, borderLeftWidth: 2, borderLeftColor: colors.primary, paddingLeft: 8 }}>
            <AppText size={12} muted numberOfLines={1} style={{ flex: 1 }}>
              {editing ? t.editingMessage : `${replyTo?.sender_name}: ${replyTo?.text ?? ""}`}
            </AppText>
            <Pressable
              onPress={() => {
                setReplyTo(null)
                if (editing) {
                  setEditing(null)
                  setText("")
                }
              }}
            >
              <X size={16} color={colors.mutedForeground} />
            </Pressable>
          </View>
        ) : null}
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
          <Pressable accessibilityLabel="emoji" disabled={blocked} onPress={() => setEmojiOpen(true)} style={{ width: 32, height: 40, alignItems: "center", justifyContent: "center", opacity: blocked ? 0.4 : 1 }}>
            <Smile size={20} color={colors.mutedForeground} />
          </Pressable>
          <Pressable accessibilityLabel="stickers" disabled={blocked} onPress={() => setStickersOpen(true)} style={{ width: 32, height: 40, alignItems: "center", justifyContent: "center", opacity: blocked ? 0.4 : 1 }}>
            <Sticker size={20} color={colors.mutedForeground} />
          </Pressable>
          <Pressable accessibilityLabel={t.photo} disabled={blocked} onPress={() => void attach()} style={{ width: 32, height: 40, alignItems: "center", justifyContent: "center", opacity: blocked ? 0.4 : 1 }}>
            <ImagePlus size={20} color={colors.mutedForeground} />
          </Pressable>
          <VoiceRecordButton disabled={blocked} onRecorded={(file) => void send({ file, messageType: "audio", replyToId: replyTo?.id })} />
          <TextInput
            value={text}
            onChangeText={setText}
            editable={!blocked}
            multiline
            placeholder={blocked ? t.messagingDisabled : editing ? t.editingMessagePlaceholder : staged ? productDraftGreeting() : t.writeMessage}
            placeholderTextColor={blocked ? "rgba(223,32,46,0.7)" : colors.mutedForeground}
            style={{ flex: 1, maxHeight: 120, minHeight: 48, borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10, fontSize: 14, ...fontStyle("normal"), color: colors.foreground }}
          />
          <Pressable
            accessibilityLabel={t.send}
            disabled={blocked || (!text.trim() && !staged)}
            onPress={() => void submit()}
            style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: "#0891b2", alignItems: "center", justifyContent: "center", opacity: blocked || (!text.trim() && !staged) ? 0.5 : 1 }}
          >
            <Send size={18} color="#ffffff" />
          </Pressable>
        </View>
      </View>

      <BottomSheet open={emojiOpen} onClose={() => setEmojiOpen(false)}>
        <View style={{ gap: 4 }}>
          {EMOJI_GROUPS.map((row, i) => (
            <View key={i} style={{ flexDirection: "row", justifyContent: "space-between" }}>
              {row.map((emoji) => (
                <Pressable key={emoji} onPress={() => setText((v) => v + emoji)} style={{ padding: 6 }}>
                  <AppText size={26}>{emoji}</AppText>
                </Pressable>
              ))}
            </View>
          ))}
        </View>
      </BottomSheet>

      <BottomSheet open={stickersOpen} onClose={() => setStickersOpen(false)}>
        {stickers.isLoading ? <ActivityIndicator color={colors.primary} /> : null}
        {(stickers.data ?? []).map((pack) => (
          <View key={pack.id} style={{ marginBottom: 16 }}>
            <AppText size={12} weight="semibold" muted style={{ marginBottom: 8 }}>
              {pack.title}
            </AppText>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {pack.stickers.map((sticker) => (
                <Pressable
                  key={sticker.id}
                  onPress={() => {
                    setStickersOpen(false)
                    void send({ stickerUrl: sticker.image_url, messageType: "sticker" })
                  }}
                >
                  <Image source={{ uri: resolveAssetUrl(sticker.image_url) }} style={{ width: 72, height: 72 }} contentFit="contain" />
                </Pressable>
              ))}
            </View>
          </View>
        ))}
      </BottomSheet>

      <Dialog open={actionsFor != null} onClose={() => setActionsFor(null)}>
        <View style={{ flexDirection: "row", justifyContent: "space-around" }}>
          {REACTIONS.map((emoji) => (
            <Pressable key={emoji} onPress={() => actionsFor && void react(actionsFor, emoji)} style={{ padding: 6 }}>
              <AppText size={26}>{emoji}</AppText>
            </Pressable>
          ))}
        </View>
        <Button variant="outline" label={t.reply} onPress={() => { setReplyTo(actionsFor); setActionsFor(null) }} fullWidth />
        {actionsFor?.is_own && actionsFor.message_type === "text" ? (
          <Button variant="outline" label={t.edit} onPress={() => { setEditing(actionsFor); setText(actionsFor.text ?? ""); setActionsFor(null) }} fullWidth />
        ) : null}
        {actionsFor?.is_own ? <Button variant="destructive" label={t.delete} onPress={() => actionsFor && remove(actionsFor)} fullWidth /> : null}
      </Dialog>

      <Dialog open={menuOpen} onClose={() => setMenuOpen(false)} title={t.chatActions}>
        <Button variant="outline" label={activeRoom?.blocked_by_me ? t.unblock : t.blockUser} leftIcon={<ShieldBan size={16} color={colors.foreground} />} onPress={() => void toggleBlock()} fullWidth />
        <Button variant="outline" label={t.report} leftIcon={<Flag size={16} color={colors.foreground} />} onPress={() => { setMenuOpen(false); setReportOpen(true) }} fullWidth />
      </Dialog>

      <Dialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title={t.reportUser}
        description={t.reportAboutUser(activeRoom?.counterparty_name ?? "")}
        footer={
          <>
            <Button variant="destructive" label={t.submit} disabled={!reportReason} onPress={() => void submitReport()} fullWidth />
            <Button variant="outline" label={t.cancel} onPress={() => setReportOpen(false)} fullWidth />
          </>
        }
      >
        <View>
          <FieldLabel>{t.reason}</FieldLabel>
          <OptionList value={reportReason} options={getChatReportReasonOptions()} onChange={setReportReason} />
        </View>
        <View>
          <FieldLabel>{t.detailsOptional}</FieldLabel>
          <Input value={reportText} onChangeText={setReportText} placeholder={t.describeWhatHappened} multiline style={{ minHeight: 80, textAlignVertical: "top" }} />
        </View>
      </Dialog>
    </KeyboardAvoidingView>
  )
}
