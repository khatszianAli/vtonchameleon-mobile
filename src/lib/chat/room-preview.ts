import type { ChatMessage, ChatRoomListItem } from "@/lib/types/chat"
import { t } from "@/lib/i18n/strings"

export function previewTextForMessage(message: ChatMessage): string {
  const text = message.text?.trim()
  if (text) return text
  if (message.message_type === "sticker") return t.stickerPreview
  if (message.message_type === "image") return t.photo
  if (message.message_type === "video") return t.video
  if (message.message_type === "audio") return t.voiceMessage
  if (message.message_type === "product") return t.productCardPreview
  return t.newMessage
}

/** Move a room to the top and refresh its preview line without refetching the inbox. */
export function bumpRoomPreview(
  rooms: ChatRoomListItem[],
  roomId: number,
  message: ChatMessage,
  options?: { incrementUnread?: boolean },
): ChatRoomListItem[] {
  const targetId = String(roomId).trim()
  const index = rooms.findIndex((room) => String(room.id).trim() === targetId)
  if (index === -1) return rooms

  const room = rooms[index]
  const updated: ChatRoomListItem = {
    ...room,
    last_message_text: previewTextForMessage(message),
    last_message_at: message.created_at,
    last_message_sender_id: message.sender_id,
    updated_at: message.created_at,
    unread_count: options?.incrementUnread
      ? (room.unread_count || 0) + 1
      : room.unread_count,
    seller_inbox_status:
      options?.incrementUnread && room.seller_inbox_status === "closed"
        ? "open"
        : room.seller_inbox_status,
    last_product: message.product ?? room.last_product,
    last_product_name: message.product?.name ?? room.last_product_name,
  }

  const rest = [...rooms]
  rest.splice(index, 1)
  return [updated, ...rest]
}
