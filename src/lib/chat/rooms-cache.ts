import type { ChatRoomListItem } from "@/lib/types/chat"

let cachedRooms: ChatRoomListItem[] | null = null
let roomsCacheLoaded = false

export function getCachedChatRooms(): ChatRoomListItem[] | null {
  return cachedRooms
}

export function isChatRoomsCacheLoaded(): boolean {
  return roomsCacheLoaded
}

export function setCachedChatRooms(rooms: ChatRoomListItem[]): void {
  cachedRooms = rooms
  roomsCacheLoaded = true
}

export function clearCachedChatRooms(): void {
  cachedRooms = null
  roomsCacheLoaded = false
}
