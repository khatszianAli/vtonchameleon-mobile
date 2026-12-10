import { Easing, cubicBezier } from "react-native-reanimated"

/**
 * Motion tokens — one easing family for the whole app (Emil Kowalski / Expo animation skill).
 * Never ease-in on UI; never approximate these values.
 */
export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1) // entering / exiting UI
export const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1) // moving on screen
export const EASE_SHEET = Easing.bezier(0.32, 0.72, 0, 1) // iOS sheet curve

/**
 * Same curve for Reanimated CSS transitions. On iOS/Android a "cubic-bezier(...)" string is
 * rejected (only predefined names are allowed) and throws at render — use the helper.
 */
export const CSS_EASE_OUT = cubicBezier(0.23, 1, 0.32, 1)

export const DURATION = {
  press: 120, // press feedback
  small: 180, // chip / toggle / small state change
  enter: 240, // content arriving after loading
  exit: 200, // exits are ~20% faster than entries
} as const

/** Springs use Apple's designer parameters (duration + dampingRatio). */
export const SPRING = {
  settle: { duration: 400, dampingRatio: 1 },
  sheet: { duration: 300, dampingRatio: 0.85 },
  pop: { duration: 350, dampingRatio: 0.55 }, // user-caused delight (heart)
} as const
