import { Heart, MessageCircle, Shield, Sparkles, User } from "lucide-react-native"
import type { ReactNode } from "react"
import { ActivityIndicator, View } from "react-native"

import { DashboardScreen } from "@/components/layout/dashboard-screen"
import { useRequireAuth } from "@/hooks/use-require-auth"
import { t } from "@/lib/i18n/strings"

/** /profile/* layout (BuyerGuard + DashboardLayout with the buyer nav). */
export function ProfileShell({ children, refreshing, onRefresh, scroll }: { children: ReactNode; refreshing?: boolean; onRefresh?: () => void; scroll?: boolean }) {
  const { ready } = useRequireAuth()
  return (
    <DashboardScreen
      title={t.myAccount}
      subtitle={t.profileSubtitle}
      refreshing={refreshing}
      onRefresh={onRefresh}
      scroll={scroll}
      navItems={[
        { href: "/profile", label: t.myProfile, icon: User },
        { href: "/profile/security", label: t.accountSecurity, icon: Shield },
        { href: "/profile/wardrobe", label: t.virtualWardrobe, icon: Sparkles },
        { href: "/profile/wishlist", label: t.wishlist, icon: Heart },
        { href: "/chats", label: t.messages, icon: MessageCircle },
      ]}
    >
      {ready ? children : <View style={{ padding: 48 }}><ActivityIndicator /></View>}
    </DashboardScreen>
  )
}
