import type { ChatRoomListItem } from "@/lib/types/chat"

export type SellerInboxFilter =
  | "all"
  | "unread"
  | "awaiting_reply"
  | "replied"
  | "closed"

export type SellerInboxDerivedStatus =
  | "unread"
  | "awaiting_reply"
  | "replied"
  | "closed"

export function sellerInboxDerivedStatus(
  room: ChatRoomListItem,
  sellerId: number,
): SellerInboxDerivedStatus {
  if (room.seller_inbox_status === "closed") return "closed"
  if ((room.unread_count ?? 0) > 0) return "unread"
  if (room.last_message_sender_id === sellerId) return "replied"
  if (room.last_message_sender_id != null) return "awaiting_reply"
  return "awaiting_reply"
}

export function matchesSellerInboxFilter(
  room: ChatRoomListItem,
  filter: SellerInboxFilter,
  sellerId: number,
): boolean {
  switch (filter) {
    case "all":
      return true
    case "unread":
      return (room.unread_count ?? 0) > 0
    case "awaiting_reply":
      return (
        room.seller_inbox_status !== "closed" &&
        room.last_message_sender_id != null &&
        room.last_message_sender_id !== sellerId
      )
    case "replied":
      return (
        room.seller_inbox_status !== "closed" &&
        room.last_message_sender_id === sellerId
      )
    case "closed":
      return room.seller_inbox_status === "closed"
    default:
      return true
  }
}

export function filterSellerInboxRooms(
  rooms: ChatRoomListItem[],
  filter: SellerInboxFilter,
  sellerId: number,
): ChatRoomListItem[] {
  return rooms.filter((room) => matchesSellerInboxFilter(room, filter, sellerId))
}

export function countSellerInboxRooms(
  rooms: ChatRoomListItem[],
  filter: SellerInboxFilter,
  sellerId: number,
): number {
  return filterSellerInboxRooms(rooms, filter, sellerId).length
}

export const SELLER_QUICK_REPLIES = [
  "Здравствуйте, товар в наличии.",
  "Доставка по Бишкеку доступна.",
  "Размеры доступны, уточните нужный размер.",
  "Можете приехать на примерку.",
  "Спасибо за интерес, сейчас уточню.",
] as const
