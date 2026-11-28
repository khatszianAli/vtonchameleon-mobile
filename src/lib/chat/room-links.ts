import type { ChatRoomListItem } from "@/lib/types/chat"

/** Seller storefront URL when the viewer is the buyer in the room. */
export function sellerStoreHref(
  room: ChatRoomListItem,
  currentUserId: number,
): string | null {
  if (currentUserId === room.buyer_id && room.seller_id > 0) {
    return `/sellers/${room.seller_id}`
  }
  return null
}
