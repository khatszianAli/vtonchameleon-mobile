import type { ChatMessage, MessageProductBrief } from "@/lib/types/chat"

/** Last non-deleted product snippet in chronological order. */
export function latestProductFromMessages(
  messages: ChatMessage[],
): MessageProductBrief | null {
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i]
    if (message.is_deleted) continue
    if (message.product) return message.product
  }
  return null
}
