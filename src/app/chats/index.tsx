import { useQuery } from "@tanstack/react-query"
import { router } from "expo-router"
import { MessageCircle } from "lucide-react-native"
import { useCallback } from "react"
import { FlatList, RefreshControl, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { FadeInView } from "@/components/motion/fade-in"
import { ChatListSkeleton } from "@/components/motion/skeleton"
import { ChatEmptyState, RoomRow } from "@/components/chat/chat-ui"
import { BottomNav } from "@/components/layout/bottom-nav"
import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { useChatUnread } from "@/context/chat-unread"
import { useChatMultiplexedWs } from "@/hooks/use-chat-multiplexed-ws"
import { useRequireAuth } from "@/hooks/use-require-auth"
import { formatUserFacingApiError } from "@/lib/api/api-error"
import { fetchChatRooms, sumUnreadCount } from "@/lib/api/chats"
import { filterChatRoomsForAccountRole } from "@/lib/chat/filter-rooms-by-account-role"
import { t } from "@/lib/i18n/strings"
import { useAppTheme } from "@/theme/theme-provider"

/** /chats — conversation list (site ChatWorkspace without an active room, phone layout). */
export default function ChatsScreen() {
  const { colors, isDark } = useAppTheme()
  const insets = useSafeAreaInsets()
  const { ready } = useRequireAuth("/chats")
  const { user } = useAuth()
  const { refresh: refreshUnread } = useChatUnread()
  const rooms = useQuery({
    queryKey: ["chat-rooms", user?.id],
    enabled: ready,
    queryFn: async () => filterChatRoomsForAccountRole(await fetchChatRooms(), user?.id ?? 0, user?.role),
  })
  const onWs = useCallback(() => {
    void rooms.refetch()
    void refreshUnread()
  }, [rooms, refreshUnread])
  useChatMultiplexedWs(onWs, ready, onWs)
  const unread = sumUnreadCount(rooms.data ?? [])

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: "rgba(240,238,235,0.2)", flexDirection: "row", alignItems: "center", gap: 8 }}>
        <MessageCircle size={20} color={isDark ? "#22d3ee" : "#0e7490"} />
        <AppText size={18} weight="bold">
          {t.messages}
        </AppText>
        {unread > 0 ? (
          <View style={{ borderRadius: 999, backgroundColor: "#0891b2", paddingHorizontal: 8, paddingVertical: 2 }}>
            <AppText size={12} weight="bold" color="#09090b">
              {unread > 99 ? "99+" : String(unread)}
            </AppText>
          </View>
        ) : null}
      </View>
      {!ready || rooms.isLoading ? (
        <ChatListSkeleton />
      ) : (
        <FadeInView style={{ flex: 1 }}>
        <FlatList
          style={{ backgroundColor: colors.card }}
          data={rooms.data ?? []}
          keyExtractor={(r) => String(r.id)}
          renderItem={({ item }) => <RoomRow room={item} onPress={() => router.push(`/chats/${item.id}`)} />}
          refreshControl={<RefreshControl refreshing={rooms.isRefetching} onRefresh={() => void rooms.refetch()} tintColor={colors.primary} />}
          ListHeaderComponent={
            rooms.error ? (
              <AppText size={14} color={colors.destructive} style={{ padding: 16 }}>
                {formatUserFacingApiError(rooms.error, t.couldNotLoadChats)}
              </AppText>
            ) : undefined
          }
          ListEmptyComponent={<ChatEmptyState />}
        />
        </FadeInView>
      )}
      <BottomNav />
    </View>
  )
}
