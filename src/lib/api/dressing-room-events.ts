import { authHeaders, getApiBase, ensureOk } from "@/lib/api/http"

export type DressingRoomEventName =
  | "dressing_room_impression"
  | "dressing_room_impression_catalog"
  | "dressing_room_select"
  | "dressing_room_try_on_start"
  | "dressing_room_try_on_success"
  | "dressing_room_filter_change"

export type DressingRoomEventSection = "recommended" | "catalog"

export interface DressingRoomEventPayload {
  event: DressingRoomEventName
  product_id?: number
  section?: DressingRoomEventSection
  metadata?: Record<string, unknown>
}

const pending: DressingRoomEventPayload[] = []
let flushTimer: ReturnType<typeof setTimeout> | null = null

async function postDressingRoomEvents(
  events: DressingRoomEventPayload[],
): Promise<void> {
  if (events.length === 0) return
  const res = await fetch(`${getApiBase()}/api/dressing-room/events`, {
    method: "POST",
    headers: {
      ...authHeaders(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ events }),
    keepalive: true,
  })
  if (!res.ok) {
    await ensureOk(res)
  }
}

export function queueDressingRoomEvent(event: DressingRoomEventPayload): void {
  pending.push(event)
  if (flushTimer) return
  flushTimer = setTimeout(() => {
    flushTimer = null
    const batch = pending.splice(0, pending.length)
    void postDressingRoomEvents(batch).catch(() => {
      // Analytics must not break UX.
    })
  }, 500)
}

export async function flushDressingRoomEvents(): Promise<void> {
  if (flushTimer) {
    clearTimeout(flushTimer)
    flushTimer = null
  }
  const batch = pending.splice(0, pending.length)
  if (batch.length === 0) return
  await postDressingRoomEvents(batch)
}
