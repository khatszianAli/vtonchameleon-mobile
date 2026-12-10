import { useEffect, useState, type ReactNode } from "react"
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from "react-native"
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated"
import { scheduleOnRN } from "react-native-worklets"

import { DURATION, EASE_OUT, SPRING } from "@/components/motion/tokens"
import { t } from "@/lib/i18n/strings"
import { useColors } from "@/theme/theme-provider"

type Variant = "sheet" | "drawer" | "dialog"

/**
 * Modal with real enter/exit motion. The dimmed backdrop only fades; the panel moves on its own
 * (sheet from the bottom, drawer from the left, dialog scales from 0.96). Exits play before the
 * Modal unmounts and run ~20% faster than entries. Reduced motion: opacity only.
 */
export function MotionModal({
  open,
  onClose,
  variant,
  children,
  panelStyle,
  dismissable = true,
  avoidKeyboard = true,
}: {
  open: boolean
  onClose?: () => void
  variant: Variant
  children: ReactNode
  panelStyle?: StyleProp<ViewStyle>
  dismissable?: boolean
  avoidKeyboard?: boolean
}) {
  const colors = useColors()
  const reduced = useReducedMotion()
  const { width: screenW, height: screenH } = useWindowDimensions()
  const [mounted, setMounted] = useState(open)
  const progress = useSharedValue(0)
  const size = useSharedValue(0)

  useEffect(() => {
    if (open) {
      setMounted(true)
      progress.set(
        variant === "dialog" || reduced
          ? withTiming(1, { duration: DURATION.enter, easing: EASE_OUT })
          : withSpring(1, SPRING.sheet),
      )
    } else if (mounted) {
      progress.set(
        withTiming(0, { duration: DURATION.exit, easing: EASE_OUT }, (finished) => {
          if (finished) scheduleOnRN(setMounted, false)
        }),
      )
    }
    // `mounted` intentionally not a dependency: only `open` drives the animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, variant, reduced])

  const fallback = variant === "drawer" ? screenW : screenH
  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.get() }))
  const panelAnimatedStyle = useAnimatedStyle(() => {
    const p = progress.get()
    if (reduced) return { opacity: p }
    const distance = size.get() || fallback
    if (variant === "sheet") return { transform: [{ translateY: (1 - p) * distance }] }
    if (variant === "drawer") return { transform: [{ translateX: -(1 - p) * distance }] }
    return { opacity: p, transform: [{ scale: 0.96 + 0.04 * p }] }
  })

  const close = dismissable ? onClose : undefined
  const panel = (
    <Animated.View
      onLayout={(e) => size.set(variant === "drawer" ? e.nativeEvent.layout.width : e.nativeEvent.layout.height)}
      style={[variant === "sheet" ? styles.sheet : variant === "drawer" ? styles.drawer : null, panelStyle, panelAnimatedStyle]}
    >
      {children}
    </Animated.View>
  )

  const body = (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }, backdropStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel={close ? t.close : undefined} disabled={!close} />
      </Animated.View>
      {variant === "dialog" ? (
        <View pointerEvents="box-none" style={styles.dialogWrap}>
          {panel}
        </View>
      ) : (
        panel
      )}
    </View>
  )

  return (
    <Modal visible={mounted} transparent animationType="none" statusBarTranslucent onRequestClose={() => close?.()}>
      {avoidKeyboard && variant !== "drawer" ? (
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
          {body}
        </KeyboardAvoidingView>
      ) : (
        body
      )}
    </Modal>
  )
}

const styles = StyleSheet.create({
  sheet: { position: "absolute", left: 0, right: 0, bottom: 0 },
  drawer: { position: "absolute", left: 0, top: 0, bottom: 0 },
  dialogWrap: { flex: 1, justifyContent: "center", padding: 16 },
})
