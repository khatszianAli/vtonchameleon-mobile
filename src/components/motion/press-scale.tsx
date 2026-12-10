import { useState, type ReactNode } from "react"
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native"
import Animated from "react-native-reanimated"

import { CSS_EASE_OUT, DURATION } from "@/components/motion/tokens"

/**
 * Press feedback for anything tappable: scale on press-in (not on release), 120ms ease-out.
 * Tens of uses a day → near-imperceptible (3%). A Reanimated CSS transition, no worklet needed.
 */
export function usePressScale(scaleTo = 0.97) {
  const [pressed, setPressed] = useState(false)
  return {
    handlers: {
      onPressIn: () => setPressed(true),
      onPressOut: () => setPressed(false),
    },
    style: {
      transform: [{ scale: pressed ? scaleTo : 1 }],
      transitionProperty: "transform",
      transitionDuration: DURATION.press,
      transitionTimingFunction: CSS_EASE_OUT,
    } as const,
  }
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable)

/** Pressable that scales down while the finger is on it (one element, so layout props stay put). */
export function PressableScale({
  scaleTo = 0.97,
  style,
  children,
  onPressIn,
  onPressOut,
  ...rest
}: Omit<PressableProps, "style" | "children"> & { scaleTo?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const press = usePressScale(scaleTo)
  return (
    <AnimatedPressable
      {...rest}
      pressRetentionOffset={16}
      onPressIn={(e) => {
        press.handlers.onPressIn()
        onPressIn?.(e)
      }}
      onPressOut={(e) => {
        press.handlers.onPressOut()
        onPressOut?.(e)
      }}
      style={[style, press.style]}
    >
      {children}
    </AnimatedPressable>
  )
}
