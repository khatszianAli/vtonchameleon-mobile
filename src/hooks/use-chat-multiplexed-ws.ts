import { useCallback, useEffect, useRef } from "react"
import { AppState } from "react-native"

import { fetchChatWebSocketTicket } from "@/lib/api/chats"
import { getWsBase } from "@/lib/api/http"
import type { ChatWsPayload } from "@/lib/types/chat"

/**
 * Single multiplexed inbox WebSocket (site useChatMultiplexedWs). Authenticates
 * with a short-lived ticket from GET /api/auth/ws-ticket; reconnects after drops
 * and when the app returns to the foreground.
 */
export function useChatMultiplexedWs(onEvent: (payload: ChatWsPayload) => void, enabled = true) {
  const handlerRef = useRef(onEvent)
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  handlerRef.current = onEvent

  useEffect(() => {
    if (!enabled) return
    let disposed = false
    const scheduleReconnect = () => {
      if (disposed) return
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current)
      reconnectTimer.current = setTimeout(() => void connect(), 1500)
    }
    const connect = async () => {
      if (disposed || wsRef.current) return
      let ticket: string
      try {
        ticket = await fetchChatWebSocketTicket()
      } catch {
        scheduleReconnect()
        return
      }
      if (disposed) return
      const ws = new WebSocket(`${getWsBase()}/api/chats/ws?token=${encodeURIComponent(ticket)}`)
      wsRef.current = ws
      ws.onmessage = (event) => {
        try {
          handlerRef.current(JSON.parse(String(event.data)) as ChatWsPayload)
        } catch {
          /* ignore malformed frames */
        }
      }
      ws.onclose = () => {
        wsRef.current = null
        scheduleReconnect()
      }
      ws.onerror = () => ws.close()
    }
    void connect()
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active" && !wsRef.current) void connect()
    })
    return () => {
      disposed = true
      sub.remove()
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current)
      wsRef.current?.close()
      wsRef.current = null
    }
  }, [enabled])

  const sendEvent = useCallback((roomId: number, payload: Record<string, unknown>) => {
    const ws = wsRef.current
    if (!ws || ws.readyState !== WebSocket.OPEN) return
    ws.send(JSON.stringify({ ...payload, room_id: roomId }))
  }, [])
  const markAsRead = useCallback((roomId: number) => sendEvent(roomId, { event: "read_messages" }), [sendEvent])
  return { sendEvent, markAsRead }
}
