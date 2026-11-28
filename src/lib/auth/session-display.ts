import type { AuthSessionRecord } from "@/lib/api/users"

function parsedTime(value: string): number | null {
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : null
}

function activityTime(session: AuthSessionRecord): number {
  return (
    parsedTime(session.last_seen_at) ??
    parsedTime(session.created_at) ??
    Number.NEGATIVE_INFINITY
  )
}

function createdTime(session: AuthSessionRecord): number {
  return parsedTime(session.created_at) ?? Number.NEGATIVE_INFINITY
}

export function sortAuthSessionsForDisplay(
  sessions: readonly AuthSessionRecord[],
): AuthSessionRecord[] {
  return sessions
    .map((session, originalIndex) => ({ session, originalIndex }))
    .sort((left, right) => {
      if (left.session.is_current !== right.session.is_current) {
        return left.session.is_current ? -1 : 1
      }

      const leftActivity = activityTime(left.session)
      const rightActivity = activityTime(right.session)
      if (leftActivity !== rightActivity) {
        return rightActivity > leftActivity ? 1 : -1
      }

      const leftCreated = createdTime(left.session)
      const rightCreated = createdTime(right.session)
      if (leftCreated !== rightCreated) {
        return rightCreated > leftCreated ? 1 : -1
      }

      return left.originalIndex - right.originalIndex
    })
    .map(({ session }) => session)
}

export function visibleAuthSessions(
  sessions: readonly AuthSessionRecord[],
  showAllSessions: boolean,
  collapsedLimit = 3,
): AuthSessionRecord[] {
  const sorted = sortAuthSessionsForDisplay(sessions)
  return showAllSessions ? sorted : sorted.slice(0, collapsedLimit)
}
