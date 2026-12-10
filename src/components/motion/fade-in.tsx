import type { ReactNode } from "react"
import type { StyleProp, ViewStyle } from "react-native"
import Animated, { FadeIn, FadeInUp, ReduceMotion } from "react-native-reanimated"

import { DURATION, EASE_OUT } from "@/components/motion/tokens"

// Layout-animation builders live at module scope (rebuilding them per render costs a re-render each time).
const FADE = FadeIn.duration(DURATION.enter).easing(EASE_OUT).reduceMotion(ReduceMotion.Never)
const RISE = FadeInUp.duration(DURATION.enter).easing(EASE_OUT).withInitialValues({ transform: [{ translateY: 8 }] }).reduceMotion(ReduceMotion.System)

/**
 * Content the user was waiting on (it replaces a skeleton) fades in once, so it doesn't pop.
 * One entrance per container — never put this on rows of a virtualized list.
 * `rise` adds an 8px lift; under reduced motion only the fade remains.
 */
export function FadeInView({ children, rise = false, style }: { children: ReactNode; rise?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View entering={rise ? RISE : FADE} style={style}>
      {children}
    </Animated.View>
  )
}
