import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { AppState } from "react-native"

import { useAuth } from "@/context/auth-provider"
import { fetchChatRooms, sumUnreadCount } from "@/lib/api/chats"
import { filterChatRoomsForAccountRole } from "@/lib/chat/filter-rooms-by-account-role"

const POLL_MS = 30_000

let activeRoomId: number | null = null
/** The open conversation's unread count is suppressed (site: chat-active-room channel). */
export function setActiveChatRoomId(id: number | null) {
  activeRoomId = id
}
export function getActiveChatRoomId() {
  return activeRoomId
}

const Ctx = createContext<{ totalUnread: number; refresh: () => Promise<void> }>({
  totalUnread: 0,
  refresh: async () => {},
})

/** Unread badge source for the bottom nav (polling, like the site's useChatUnread). */
export function ChatUnreadProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, user } = useAuth()
  const [totalUnread, setTotalUnread] = useState(0)

  const refresh = useCallback(async () => {
    if (!isAuthenticated || !user) {
      setTotalUnread(0)
      return
    }
    try {
      const rooms = filterChatRoomsForAccountRole(await fetchChatRooms(), user.id, user.role)
      const adjusted = rooms.map((room) => (room.id === activeRoomId ? { ...room, unread_count: 0 } : room))
      setTotalUnread(sumUnreadCount(adjusted))
    } catch {
      /* ignore polling errors */
    }
  }, [isAuthenticated, user])

  useEffect(() => {
    void refresh()
    const id = setInterval(() => void refresh(), POLL_MS)
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh()
    })
    return () => {
      clearInterval(id)
      sub.remove()
    }
  }, [refresh])

  const value = useMemo(() => ({ totalUnread, refresh }), [totalUnread, refresh])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useChatUnread() {
  return useContext(Ctx)
}
