import { useCallback, useEffect, useRef } from "react"
import { AppState } from "react-native"

import { fetchChatWebSocketTicket } from "@/lib/api/chats"
import { getWsBase } from "@/lib/api/http"
import type { ChatWsPayload } from "@/lib/types/chat"

const RECONNECT_BASE_MS = 1500
const RECONNECT_MAX_MS = 30_000

/**
 * Single multiplexed inbox WebSocket (site useChatMultiplexedWs). Authenticates
 * with a short-lived ticket from GET /api/auth/ws-ticket; reconnects after drops
 * and when the app returns to the foreground.
 *
 * iOS closes the socket while the app is in the background, so anything sent in
 * the meantime never arrives as a frame. `onReconnect` fires on every reconnect
 * and on every return to the foreground (not on the first connect) so screens can
 * reload what they missed.
 */
export function useChatMultiplexedWs(
  onEvent: (payload: ChatWsPayload) => void,
  enabled = true,
  onReconnect?: () => void,
) {
  const handlerRef = useRef(onEvent)
  const reconnectHandlerRef = useRef(onReconnect)
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    handlerRef.current = onEvent
    reconnectHandlerRef.current = onReconnect
  })

  useEffect(() => {
    if (!enabled) return
    let disposed = false
    // True from the moment a connect starts (ticket request included) until the socket closes,
    // so a foreground event during the ticket request can't open a second socket.
    let connecting = false
    let failures = 0
    let hasConnectedBefore = false

    const scheduleReconnect = () => {
      if (disposed) return
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current)
      // 1.5 s, 3 s, 6 s … up to 30 s, instead of hammering the API every 1.5 s when it is down.
      const delay = Math.min(RECONNECT_MAX_MS, RECONNECT_BASE_MS * 2 ** Math.min(failures, 5))
      failures += 1
      reconnectTimer.current = setTimeout(() => void connect(), delay)
    }
    const connect = async () => {
      if (disposed || connecting || wsRef.current) return
      if (AppState.currentState === "background") return // reconnects on return to foreground
      connecting = true
      let ticket: string
      try {
        ticket = await fetchChatWebSocketTicket()
      } catch {
        connecting = false
        scheduleReconnect()
        return
      }
      if (disposed) {
        connecting = false
        return
      }
      const ws = new WebSocket(`${getWsBase()}/api/chats/ws?token=${encodeURIComponent(ticket)}`)
      wsRef.current = ws
      ws.onopen = () => {
        failures = 0
        if (hasConnectedBefore) reconnectHandlerRef.current?.()
        hasConnectedBefore = true
      }
      ws.onmessage = (event) => {
        try {
          handlerRef.current(JSON.parse(String(event.data)) as ChatWsPayload)
        } catch {
          /* ignore malformed frames */
        }
      }
      ws.onclose = () => {
        if (wsRef.current === ws) wsRef.current = null
        connecting = false
        scheduleReconnect()
      }
      ws.onerror = () => ws.close()
    }
    void connect()
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") return
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current)
      failures = 0
      if (wsRef.current || connecting) {
        // The socket can look open after a long background and still have missed frames.
        reconnectHandlerRef.current?.()
        return
      }
      hasConnectedBefore = true // the next open is a reconnect: reload what was missed
      void connect()
    })
    return () => {
      disposed = true
      sub.remove()
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current)
      const ws = wsRef.current
      wsRef.current = null
      if (ws) {
        ws.onclose = null
        ws.close()
      }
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
