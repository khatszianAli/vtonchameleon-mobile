import * as SplashScreen from "expo-splash-screen"
import { useRef, useState, type ReactNode } from "react"
import { StyleSheet, Text, View } from "react-native"
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from "react-native-reanimated"
import Svg, { Path } from "react-native-svg"
import { scheduleOnRN } from "react-native-worklets"

import { EASE_IN_OUT, EASE_OUT } from "@/components/motion/tokens"
import { VTON_PATH, VTON_VIEWBOX } from "@/components/motion/vton-glyphs"
import { t } from "@/lib/i18n/strings"

// Matches the native splash (app.json → expo-splash-screen): same colour, same outline wordmark,
// same width, centred — so the hand-off from the OS splash to this layer is invisible.
export const SPLASH_BG = "#0891b2"
export const WORD_W = 260
export const WORD_H = Math.round((WORD_W * VTON_VIEWBOX.height) / VTON_VIEWBOX.width)
const OUTLINE_PT = 1.5 // outline thickness in points
const STROKE = (OUTLINE_PT * VTON_VIEWBOX.width) / WORD_W // same thickness in glyph units
const VIEWBOX = `${-STROKE} ${-STROKE} ${VTON_VIEWBOX.width + STROKE * 2} ${VTON_VIEWBOX.height + STROKE * 2}`

const FILL_MS = 1300
const HOLD_MS = 120
const EXIT_MS = 420

/**
 * Cold-start splash: the VTON outline fills with white from the bottom up while a thin progress
 * line counts to 100%, then the word lifts and dissolves into the app (which settles from 96%).
 * Rare (once per launch) → delight budget; the app is already mounted underneath and loading,
 * touches are never blocked. Reduced motion: no fill animation, a plain fade.
 */
export function LaunchIntro({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion()
  const [done, setDone] = useState(false)
  const fill = useSharedValue(0) // 0 → 1: word fills from the bottom
  const reveal = useSharedValue(0) // 0 = splash, 1 = app
  const chrome = useSharedValue(0) // label + progress fade in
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
      chrome.set(1)
      reveal.set(withDelay(300, withTiming(1, { duration: 250, easing: EASE_OUT }, finish)))
      return
    }
    chrome.set(withTiming(1, { duration: 200, easing: EASE_OUT }))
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
  const chromeStyle = useAnimatedStyle(() => ({
    opacity: chrome.get() * interpolate(reveal.get(), [0, 0.5], [1, 0], Extrapolation.CLAMP),
  }))
  // Absolute, childless bar: width may animate without a layout pass for anything else.
  const barStyle = useAnimatedStyle(() => ({ width: fill.get() * WORD_W }))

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
          {/* Label and progress sit outside the centred word, so centring matches the native splash. */}
          <Animated.Text style={[styles.label, chromeStyle]}>VIRTUAL TRY-ON</Animated.Text>
          <Animated.View style={[styles.progressWrap, chromeStyle]}>
            <View style={styles.track}>
              <Animated.View style={[styles.bar, barStyle]} />
            </View>
            <LoadingPercent fill={fill} />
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

/** Its own component: the percent re-renders only this Text (≤100 times), never the app tree. */
function LoadingPercent({ fill }: { fill: SharedValue<number> }) {
  const [pct, setPct] = useState(0)
  useAnimatedReaction(
    () => Math.round(fill.get() * 100),
    (value, previous) => {
      if (value !== previous) scheduleOnRN(setPct, value)
    },
  )
  return <Text style={styles.caption}>{t.appLaunchLoading(pct)}</Text>
}

const styles = StyleSheet.create({
  layer: { backgroundColor: SPLASH_BG, alignItems: "center", justifyContent: "center" },
  word: { width: WORD_W, height: WORD_H },
  clip: { overflow: "hidden" },
  label: {
    position: "absolute",
    top: "50%",
    marginTop: -WORD_H / 2 - 44,
    color: "rgba(255,255,255,0.75)",
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 3.5,
  },
  progressWrap: { position: "absolute", top: "50%", marginTop: WORD_H / 2 + 28, alignItems: "center", gap: 10 },
  track: { width: WORD_W, height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.22)", overflow: "hidden" },
  bar: { position: "absolute", left: 0, top: 0, bottom: 0, borderRadius: 2, backgroundColor: "#ffffff" },
  caption: { color: "rgba(255,255,255,0.8)", fontSize: 12, fontVariant: ["tabular-nums"] },
})
