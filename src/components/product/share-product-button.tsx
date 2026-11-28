import { router } from "expo-router"
import { Share2 } from "lucide-react-native"
import { Pressable, Share } from "react-native"

import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { formatProductPrice } from "@/lib/currency"
import { t } from "@/lib/i18n/strings"
import { useColors } from "@/theme/theme-provider"

const WEBSITE = (process.env.EXPO_PUBLIC_WEBSITE_URL || "https://vtonchameleon.com").replace(/\/$/, "")

export function productShareUrl(productId: number): string {
  return `${WEBSITE}/product/${productId}`
}

/** On phones the site uses the system share sheet — the app does the same. */
export function ShareProductButton({ product }: { product: { id: number; name: string; price: number; currency?: string } }) {
  const colors = useColors()
  const { isAuthenticated } = useAuth()
  const onPress = async () => {
    if (!isAuthenticated) {
      router.push({ pathname: "/login", params: { next: `/product/${product.id}` } })
      return
    }
    const url = productShareUrl(product.id)
    await Share.share({ title: product.name, message: `${product.name} — ${formatProductPrice(product.price, product.currency)}\n${url}`, url })
  }
  return (
    <Pressable
      onPress={() => void onPress()}
      style={({ pressed }) => ({ minHeight: 44, borderRadius: 6, borderWidth: 1, borderColor: colors.border, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: pressed ? colors.muted : "transparent" })}
    >
      <Share2 size={16} color={colors.mutedForeground} />
      <AppText size={14} weight="medium" muted>
        {t.share}
      </AppText>
    </Pressable>
  )
}
