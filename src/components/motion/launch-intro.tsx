import * as SplashScreen from "expo-splash-screen"
import { useRef, useState, type ReactNode } from "react"
import { StyleSheet, View } from "react-native"
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated"
import Svg, { Path } from "react-native-svg"
import { scheduleOnRN } from "react-native-worklets"

import { EASE_IN_OUT, EASE_OUT } from "@/components/motion/tokens"
import { VTON_PATH, VTON_VIEWBOX } from "@/components/motion/vton-glyphs"

// Matches the native splash (app.json → expo-splash-screen): same colour, same outline wordmark,
// same width, centred — so the hand-off from the OS splash to this layer is invisible.
export const SPLASH_BG = "#0891b2"
export const WORD_W = 260
export const WORD_H = Math.round((WORD_W * VTON_VIEWBOX.height) / VTON_VIEWBOX.width)
const OUTLINE_PT = 1.5 // outline thickness in points
const STROKE = (OUTLINE_PT * VTON_VIEWBOX.width) / WORD_W // same thickness in glyph units
const VIEWBOX = `${-STROKE} ${-STROKE} ${VTON_VIEWBOX.width + STROKE * 2} ${VTON_VIEWBOX.height + STROKE * 2}`

// Same overall length as the previous intro (~0.8 s): quick fill, short beat, dissolve.
const FILL_MS = 480
const HOLD_MS = 60
const EXIT_MS = 300

/**
 * Cold-start splash: the VTON outline fills with white from the bottom up, then the word lifts and
 * dissolves into the app (which settles from 96%).
 * Rare (once per launch) → delight budget; the app is already mounted underneath and loading,
 * touches are never blocked. Reduced motion: no fill animation, a plain fade.
 */
export function LaunchIntro({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion()
  const [done, setDone] = useState(false)
  const fill = useSharedValue(0) // 0 → 1: word fills from the bottom
  const reveal = useSharedValue(0) // 0 = splash, 1 = app
  const started = useRef(false)

  const start = () => {
    if (started.current) return
    started.current = true
    void SplashScreen.hideAsync().catch(() => {})
    const finish = (finished?: boolean) => {
      "worklet"
      if (finished) scheduleOnRN(setDone, true)
    }
    if (reduced) {
      fill.set(1)
      reveal.set(withDelay(150, withTiming(1, { duration: 250, easing: EASE_OUT }, finish)))
      return
    }
    fill.set(withTiming(1, { duration: FILL_MS, easing: EASE_IN_OUT }))
    reveal.set(withDelay(FILL_MS + HOLD_MS, withTiming(1, { duration: EXIT_MS, easing: EASE_OUT }, finish)))
  }

  const appStyle = useAnimatedStyle(() => ({
    transform: [{ scale: reduced ? 1 : 0.96 + 0.04 * reveal.get() }],
  }))
  const layerStyle = useAnimatedStyle(() => ({ opacity: 1 - reveal.get() }))
  const wordStyle = useAnimatedStyle(() => ({
    opacity: interpolate(reveal.get(), [0, 0.7], [1, 0], Extrapolation.CLAMP),
    transform: [{ translateY: reduced ? 0 : -8 * reveal.get() }, { scale: reduced ? 1 : 1 + 0.06 * reveal.get() }],
  }))
  // Bottom-up reveal without animating layout: the clip window slides down by the unfilled part
  // while its content slides up by the same amount, so the glyphs stay still and only the edge moves.
  const clipStyle = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - fill.get()) * WORD_H }] }))
  const clipContentStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -(1 - fill.get()) * WORD_H }] }))

  return (
    <View style={{ flex: 1, backgroundColor: SPLASH_BG }}>
      <Animated.View style={[{ flex: 1 }, appStyle]}>{children}</Animated.View>
      {done ? null : (
        <Animated.View pointerEvents="none" onLayout={start} style={[StyleSheet.absoluteFill, styles.layer, layerStyle]}>
          <Animated.View style={[styles.word, wordStyle]}>
            <Wordmark color="rgba(255,255,255,0.38)" outline />
            <Animated.View style={[StyleSheet.absoluteFill, styles.clip, clipStyle]}>
              <Animated.View style={clipContentStyle}>
                <Wordmark color="#ffffff" />
              </Animated.View>
            </Animated.View>
          </Animated.View>
        </Animated.View>
      )}
    </View>
  )
}

function Wordmark({ color, outline = false }: { color: string; outline?: boolean }) {
  return (
    <Svg width={WORD_W + OUTLINE_PT * 2} height={WORD_H + OUTLINE_PT * 2} viewBox={VIEWBOX} style={{ margin: -OUTLINE_PT }}>
      <Path d={VTON_PATH} fill={outline ? "none" : color} stroke={outline ? color : "none"} strokeWidth={outline ? STROKE : 0} strokeLinejoin="round" />
    </Svg>
  )
}

const styles = StyleSheet.create({
  layer: { backgroundColor: SPLASH_BG, alignItems: "center", justifyContent: "center" },
  word: { width: WORD_W, height: WORD_H },
  clip: { overflow: "hidden" },
})
