import type { UploadFile } from "@/lib/upload-file"
import { t } from "@/lib/i18n/strings"

export type MessageType = "text" | "sticker" | "image" | "video" | "audio" | "product" | "system"

export type ChatWsEventType =
  | "message.new"
  | "message.updated"
  | "message.deleted"
  | "message.reacted"
  | "error"

export type MessageReactions = Record<string, number[]>

export interface ChatWsPayload {
  event: ChatWsEventType
  room_id?: number
  message?: ChatMessage
  detail?: string
}

export interface ChatInitiatePayload {
  seller_id: number
  product_id?: number
}

export interface ChatInitiateResponse {
  room_id: number
}

export type SellerInboxStatus = "open" | "closed"

export interface ChatRoomListItem {
  id: number
  buyer_id: number
  seller_id: number
  counterparty_id: number
  counterparty_name: string
  counterparty_avatar_url?: string | null
  counterparty_shop_name: string | null
  last_product_name: string | null
  last_product?: MessageProductBrief | null
  last_message_text: string | null
  last_message_at: string | null
  last_message_sender_id?: number | null
  unread_count: number
  seller_inbox_status?: SellerInboxStatus
  blocked_by_me: boolean
  blocked_me: boolean
  created_at: string
  updated_at: string
}

export interface MessageProductBrief {
  id: number
  name: string
  price: string
  currency: string
  image: string
  stock?: number | null
  is_active?: boolean | null
}

export interface MessageReplyPreview {
  id: number
  sender_name: string
  text: string | null
  message_type: MessageType
  is_deleted: boolean
}

export interface ChatMessage {
  id: number
  room_id: number
  sender_id: number
  sender_name: string
  text: string | null
  product_id: number | null
  product: MessageProductBrief | null
  message_type: MessageType
  media_url: string | null
  is_read: boolean
  is_edited: boolean
  is_deleted: boolean
  reply_to_id: number | null
  reply_to: MessageReplyPreview | null
  reactions: MessageReactions
  created_at: string
  is_own: boolean
  is_system?: boolean
}

export interface SendChatMessagePayload {
  text?: string
  productId?: number
  stickerUrl?: string
  file?: UploadFile
  messageType?: MessageType
  replyToId?: number
}

export interface ChatBlockResponse {
  user_id: number
  blocked: boolean
}

export interface StickerItem {
  id: string
  image_url: string
}

export interface StickerPack {
  id: string
  title: string
  stickers: StickerItem[]
  is_custom?: boolean
}

/** @deprecated Use productDraftGreeting() for locale-aware copy */
export const PRODUCT_DRAFT_GREETING = "Здравствуйте! Меня интересует этот товар."

export function productDraftGreeting(): string {
  return t.productDraftGreeting
}

export function deletedMessageText(): string {
  return t.messageDeleted
}

export interface DeleteMessageResponse {
  message: ChatMessage
  room_removed: boolean
}
