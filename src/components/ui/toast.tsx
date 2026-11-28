import { useEffect, useState } from "react"
import { View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { AppText } from "@/components/ui/text"
import { useColors } from "@/theme/theme-provider"

type Tone = "success" | "error" | "info"
interface ToastItem {
  id: number
  message: string
  tone: Tone
}

let listeners: ((items: ToastItem[]) => void)[] = []
let items: ToastItem[] = []
let nextId = 1

function emit() {
  listeners.forEach((l) => l(items))
}

/** Sonner-like toasts (`notifySuccess` / `notifyError` on the site). */
export function toast(message: string, tone: Tone = "info") {
  const item = { id: nextId++, message, tone }
  items = [...items, item].slice(-3)
  emit()
  setTimeout(() => {
    items = items.filter((i) => i.id !== item.id)
    emit()
  }, 3500)
}
export const notifySuccess = (m: string) => toast(m, "success")
export const notifyError = (m: string) => toast(m, "error")
export const notifyInfo = (m: string) => toast(m, "info")

export function ToastHost() {
  const colors = useColors()
  const insets = useSafeAreaInsets()
  const [list, setList] = useState<ToastItem[]>(items)
  useEffect(() => {
    listeners.push(setList)
    return () => {
      listeners = listeners.filter((l) => l !== setList)
    }
  }, [])
  if (!list.length) return null
  return (
    <View pointerEvents="none" style={{ position: "absolute", top: insets.top + 8, left: 12, right: 12, gap: 8 }}>
      {list.map((item) => (
        <View
          key={item.id}
          style={{
            backgroundColor: colors.card,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: item.tone === "error" ? colors.destructive : item.tone === "success" ? colors.primary : colors.border,
            paddingHorizontal: 16,
            paddingVertical: 12,
            shadowColor: "#000",
            shadowOpacity: 0.1,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 4 },
            elevation: 4,
          }}
        >
          <AppText size={14} weight="medium" color={item.tone === "error" ? colors.destructive : colors.foreground}>
            {item.message}
          </AppText>
        </View>
      ))}
    </View>
  )
}
