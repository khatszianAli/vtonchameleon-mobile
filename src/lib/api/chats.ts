import { appendUpload, type UploadFile } from "@/lib/upload-file"
import type {
  ChatInitiatePayload,
  ChatInitiateResponse,
  ChatMessage,
  ChatRoomListItem,
  ChatBlockResponse,
  DeleteMessageResponse,
  StickerPack,
  ChatWsPayload,
  MessageType,
  SendChatMessagePayload,
} from "@/lib/types/chat"
import { apiHeaders, getApiBase, ensureOk } from "@/lib/api/http"

export async function fetchChatWebSocketTicket(): Promise<string> {
  const res = await fetch(`${getApiBase()}/api/auth/ws-ticket`, {
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  const data = (await res.json()) as { ticket: string }
  return data.ticket
}

export async function initiateChat(
  payload: ChatInitiatePayload,
): Promise<ChatInitiateResponse> {
  const res = await fetch(`${getApiBase()}/api/chats/initiate`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify(payload),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function fetchChatRooms(): Promise<ChatRoomListItem[]> {
  const res = await fetch(`${getApiBase()}/api/chats`, {
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function fetchChatRoom(roomId: number): Promise<ChatRoomListItem> {
  const res = await fetch(`${getApiBase()}/api/chats/${roomId}`, {
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function fetchChatMessages(roomId: number): Promise<ChatMessage[]> {
  const res = await fetch(`${getApiBase()}/api/chats/${roomId}/messages`, {
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function markChatRoomRead(roomId: number): Promise<void> {
  const res = await fetch(`${getApiBase()}/api/chats/${roomId}/read`, {
    method: "POST",
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
}

export async function updateSellerInboxStatus(
  roomId: number,
  status: "open" | "closed",
): Promise<ChatRoomListItem> {
  const res = await fetch(`${getApiBase()}/api/chats/${roomId}/seller-inbox`, {
    method: "PATCH",
    headers: apiHeaders(true),
    body: JSON.stringify({ status }),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function sendChatMessage(
  roomId: number,
  payload: SendChatMessagePayload,
): Promise<ChatMessage> {
  const form = new FormData()
  if (payload.text?.trim()) {
    form.append("text", payload.text.trim())
  }
  if (payload.replyToId != null) {
    form.append("reply_to_id", String(payload.replyToId))
  }
  if (payload.productId != null) {
    form.append("product_id", String(payload.productId))
    form.append("message_type", "product")
  } else if (payload.stickerUrl) {
    form.append("message_type", "sticker")
    form.append("sticker_url", payload.stickerUrl)
  } else if (payload.file) {
    await appendUpload(form, "file", payload.file)
    form.append("message_type", payload.messageType ?? inferTypeFromFile(payload.file))
  } else {
    form.append("message_type", payload.messageType ?? "text")
  }

  const res = await fetch(`${getApiBase()}/api/chats/${roomId}/messages`, {
    method: "POST",
    headers: apiHeaders(),
    body: form,
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function fetchStickerPacks(): Promise<StickerPack[]> {
  const res = await fetch(`${getApiBase()}/api/chats/stickers`, {
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function blockChatUser(userId: number): Promise<ChatBlockResponse> {
  const res = await fetch(`${getApiBase()}/api/chat/block/${userId}`, {
    method: "POST",
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function unblockChatUser(userId: number): Promise<ChatBlockResponse> {
  const res = await fetch(`${getApiBase()}/api/chat/unblock/${userId}`, {
    method: "POST",
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function editChatMessage(
  roomId: number,
  messageId: number,
  text: string,
): Promise<ChatMessage> {
  const res = await fetch(`${getApiBase()}/api/chats/${roomId}/messages/${messageId}`, {
    method: "PATCH",
    headers: apiHeaders(true),
    body: JSON.stringify({ text }),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function reactToChatMessage(
  messageId: number,
  emoji: string,
): Promise<ChatMessage> {
  const res = await fetch(`${getApiBase()}/api/chats/messages/${messageId}/react`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify({ emoji }),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function deleteChatMessage(
  roomId: number,
  messageId: number,
): Promise<DeleteMessageResponse> {
  const res = await fetch(`${getApiBase()}/api/chats/${roomId}/messages/${messageId}`, {
    method: "DELETE",
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

function inferTypeFromFile(file: UploadFile): MessageType {
  if (file.type.startsWith("image/")) return "image"
  if (file.type.startsWith("video/")) return "video"
  if (file.type.startsWith("audio/")) return "audio"
  return "text"
}

export function sumUnreadCount(rooms: ChatRoomListItem[]): number {
  return rooms.reduce((sum, room) => sum + (room.unread_count ?? 0), 0)
}

export function normalizeWsMessage(
  message: ChatMessage,
  currentUserId: number,
): ChatMessage {
  return {
    ...message,
    is_own: message.sender_id === currentUserId,
  }
}

export function mergeChatMessage(
  messages: ChatMessage[],
  incoming: ChatMessage,
): ChatMessage[] {
  const normalized: ChatMessage = {
    ...incoming,
    reactions: incoming.reactions ?? {},
  }
  const index = messages.findIndex((m) => m.id === normalized.id)
  if (index >= 0) {
    const next = [...messages]
    next[index] = normalized
    return next
  }
  return [...messages, normalized]
}

export type { ChatWsPayload }
