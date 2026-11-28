import type { MessageReactions } from "@/lib/types/chat"

export const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"] as const

export function reactionEntries(
  reactions: MessageReactions | undefined,
): Array<[string, number[]]> {
  if (!reactions) return []
  return Object.entries(reactions).filter(([, ids]) => ids.length > 0)
}

export function userReactedWith(
  reactions: MessageReactions | undefined,
  emoji: string,
  userId: number,
): boolean {
  return (reactions?.[emoji] ?? []).includes(userId)
}

export function reactionCount(reactions: MessageReactions | undefined, emoji: string): number {
  return reactions?.[emoji]?.length ?? 0
}
