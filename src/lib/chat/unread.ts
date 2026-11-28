import type { ChatRoomListItem } from "@/lib/types/chat"

export function zeroRoomUnread(
  rooms: ChatRoomListItem[],
  roomId: number,
): ChatRoomListItem[] {
  return rooms.map((room) =>
    room.id === roomId ? { ...room, unread_count: 0 } : room,
  )
}

export function sumUnreadFromRooms(rooms: ChatRoomListItem[]): number {
  return rooms.reduce((sum, room) => sum + (room.unread_count ?? 0), 0)
}
