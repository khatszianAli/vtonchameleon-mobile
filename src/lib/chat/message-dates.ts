/** Calendar-day keys and localized labels for chat timeline dividers. */

import { t } from "@/lib/i18n/strings"

function toDate(iso: string): Date {
  return new Date(iso)
}

export function calendarDayKey(iso: string): string {
  const date = toDate(iso)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

export function formatChatDayDivider(iso: string, now = new Date()): string {
  const date = toDate(iso)
  const todayKey = calendarDayKey(now.toISOString())
  const messageKey = calendarDayKey(iso)

  if (messageKey === todayKey) {
    return t.chatToday
  }

  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (messageKey === calendarDayKey(yesterday.toISOString())) {
    return t.chatYesterday
  }

  const sameYear = date.getFullYear() === now.getFullYear()
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: sameYear ? "long" : "long",
    year: sameYear ? undefined : "numeric",
  }).format(date)
}

export function shouldShowDayDivider(
  messages: { created_at: string }[],
  index: number,
): boolean {
  if (index === 0) return true
  const prev = messages[index - 1]
  const curr = messages[index]
  return calendarDayKey(prev.created_at) !== calendarDayKey(curr.created_at)
}
