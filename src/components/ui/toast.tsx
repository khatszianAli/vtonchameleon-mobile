import * as Haptics from "expo-haptics"
import { useEffect, useState } from "react"
import { Pressable, View } from "react-native"
import Animated, { FadeInDown, FadeOutUp, LinearTransition } from "react-native-reanimated"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { DURATION, EASE_OUT } from "@/components/motion/tokens"

import { AppText } from "@/components/ui/text"
import { useColors } from "@/theme/theme-provider"

type Tone = "success" | "error" | "info"
interface ToastAction {
  label: string
  onPress: () => void
}
interface ToastItem {
  id: number
  message: string
  tone: Tone
  action?: ToastAction
}

// Toasts sit at the top: they drop in from the top edge and leave the same way, exit ~20% faster.
const TOAST_ENTER = FadeInDown.duration(260).easing(EASE_OUT).withInitialValues({ opacity: 0, transform: [{ translateY: -16 }] })
const TOAST_EXIT = FadeOutUp.duration(DURATION.exit).easing(EASE_OUT)
const TOAST_REFLOW = LinearTransition.duration(DURATION.exit).easing(EASE_OUT)

let listeners: ((items: ToastItem[]) => void)[] = []
let items: ToastItem[] = []
let nextId = 1

function emit() {
  listeners.forEach((l) => l(items))
}

/** Sonner-like toasts (`notifySuccess` / `notifyError` on the site). */
export function toast(message: string, tone: Tone = "info", action?: ToastAction) {
  const item = { id: nextId++, message, tone, action }
  // Result of something the user just did → one haptic, same moment the toast appears.
  if (tone === "success") void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
  if (tone === "error") void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {})
  items = [...items, item].slice(-3)
  emit()
  setTimeout(() => {
    items = items.filter((i) => i.id !== item.id)
    emit()
  }, action ? 5000 : 3500)
}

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
  // The container stays mounted so the last toast can still play its exit.
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", top: insets.top + 8, left: 12, right: 12, gap: 8 }}>
      {list.map((item) => (
        <Animated.View key={item.id} entering={TOAST_ENTER} exiting={TOAST_EXIT} layout={TOAST_REFLOW}>
        <Pressable
          disabled={!item.action}
          onPress={() => {
            items = items.filter((i) => i.id !== item.id)
            emit()
            item.action?.onPress()
          }}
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
          {item.action ? (
            <AppText size={14} weight="semibold" color={colors.primary} style={{ marginTop: 6 }}>
              {item.action.label}
            </AppText>
          ) : null}
        </Pressable>
        </Animated.View>
      ))}
    </View>
  )
}
