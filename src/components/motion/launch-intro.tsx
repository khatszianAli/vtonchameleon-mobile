import * as SplashScreen from "expo-splash-screen"
import { Image } from "expo-image"
import { LinearGradient } from "expo-linear-gradient"
import { useRef, useState, type ReactNode } from "react"
import { StyleSheet, View, useWindowDimensions } from "react-native"
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated"
import { scheduleOnRN } from "react-native-worklets"

import { EASE_IN_OUT, EASE_OUT } from "@/components/motion/tokens"

// Same artwork, size and colour as the native splash (app.json → expo-splash-screen),
// so the hand-off from the OS splash to this layer is invisible.
const SPLASH_BG = "#0891b2"
const WORDMARK = require("../../../assets/images/splash-icon.png")
const WORDMARK_W = 200
const WORDMARK_H = 50
const GLINT_W = 140

/**
 * Cold-start reveal (rare → delight budget, ~0.8s, never blocks touches):
 *   0–600ms   a soft diagonal light sweeps across the splash, over the wordmark (decoration)
 *   420–840ms the wordmark lifts and dissolves, the cyan layer fades and grows a touch,
 *             while the app underneath settles from 96% to 100% (lead).
 * Reduced motion: a plain 250ms fade.
 */
export function LaunchIntro({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion()
  const { width: screenW } = useWindowDimensions()
  const [done, setDone] = useState(false)
  const reveal = useSharedValue(0) // 0 = splash, 1 = app
  const glint = useSharedValue(0)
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
      reveal.set(withTiming(1, { duration: 250, easing: EASE_OUT }, finish))
      return
    }
    glint.set(withDelay(80, withTiming(1, { duration: 520, easing: EASE_IN_OUT })))
    reveal.set(withDelay(420, withTiming(1, { duration: 420, easing: EASE_OUT }, finish)))
  }

  const appStyle = useAnimatedStyle(() => ({
    transform: [{ scale: reduced ? 1 : 0.96 + 0.04 * reveal.get() }],
  }))
  const layerStyle = useAnimatedStyle(() => ({
    opacity: 1 - reveal.get(),
    transform: [{ scale: reduced ? 1 : 1 + 0.06 * reveal.get() }],
  }))
  const wordmarkStyle = useAnimatedStyle(() => ({
    opacity: interpolate(reveal.get(), [0, 0.6], [1, 0], Extrapolation.CLAMP),
    transform: [
      { translateY: reduced ? 0 : -6 * reveal.get() },
      { scale: reduced ? 1 : 1 + 0.08 * reveal.get() },
    ],
  }))
  const glintStyle = useAnimatedStyle(() => ({
    opacity: interpolate(glint.get(), [0, 0.2, 0.8, 1], [0, 1, 1, 0]),
    transform: [{ translateX: -GLINT_W * 1.5 + glint.get() * (screenW + GLINT_W * 3) }, { rotate: "18deg" }],
  }))

  return (
    <View style={{ flex: 1, backgroundColor: SPLASH_BG }}>
      <Animated.View style={[{ flex: 1 }, appStyle]}>{children}</Animated.View>
      {done ? null : (
        <Animated.View pointerEvents="none" onLayout={start} style={[StyleSheet.absoluteFill, styles.layer, layerStyle]}>
          {reduced ? null : (
            <Animated.View style={[styles.glint, glintStyle]}>
              <LinearGradient
                colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.08)", "rgba(255,255,255,0.22)", "rgba(255,255,255,0.08)", "rgba(255,255,255,0)"]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          )}
          <Animated.View style={[styles.wordmark, wordmarkStyle]}>
            <Image source={WORDMARK} style={{ width: WORDMARK_W, height: WORDMARK_H }} contentFit="contain" />
          </Animated.View>
        </Animated.View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  layer: { backgroundColor: SPLASH_BG, alignItems: "center", justifyContent: "center" },
  wordmark: { width: WORDMARK_W, height: WORDMARK_H },
  glint: { position: "absolute", top: "-25%", bottom: "-25%", left: 0, width: GLINT_W },
})
