import { isSellerAccount, type UserRoleLegacy } from "@/lib/auth/roles"
import type { ChatRoomListItem } from "@/lib/types/chat"

export function roomHasActiveMessages(room: ChatRoomListItem): boolean {
  return (
    room.last_message_at != null &&
    (room.last_message_text?.trim()?.length ?? 0) > 0
  )
}

/** Seller accounts see seller threads; every other supported account keeps buyer-side chat behavior. */
export function isRoomVisibleForAccountRole(
  room: ChatRoomListItem,
  userId: number,
  role: UserRoleLegacy | undefined,
): boolean {
  if (userId <= 0) return false
  return isSellerAccount(role)
    ? room.seller_id === userId
    : room.buyer_id === userId
}

export function filterChatRoomsForAccountRole(
  rooms: ChatRoomListItem[],
  userId: number,
  role: UserRoleLegacy | undefined,
  options?: { requireMessages?: boolean },
): ChatRoomListItem[] {
  const requireMessages = options?.requireMessages ?? true
  return rooms.filter((room) => {
    if (requireMessages && !roomHasActiveMessages(room)) return false
    return isRoomVisibleForAccountRole(room, userId, role)
  })
}
