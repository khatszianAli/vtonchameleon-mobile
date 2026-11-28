import { useId } from "react"
import { StyleSheet, View } from "react-native"
import Svg, { Defs, G, Path, Pattern, Rect } from "react-native-svg"

import { useAppTheme } from "@/theme/theme-provider"

/** Clothing doodle wallpaper behind chat messages (same artwork as the site). */
export function ChatClothingWallpaper() {
  const { isDark } = useAppTheme()
  const id = useId().replace(/:/g, "")
  const color = isDark ? "rgba(38,38,38,0.4)" : "rgba(229,231,235,0.4)"
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={`chat-wallpaper-${id}`} width={300} height={300} patternUnits="userSpaceOnUse" patternTransform="rotate(-14)">
            <G fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
              
              <G transform="translate(24 20) scale(2)">
                <Path d="M12 2 9.2 6.5H7.5l.8 15.5h8.4l.8-15.5H14.8L12 2z" />
                <Path d="M10.5 11.5h3" />
                <Path d="M9.5 14.5c1.2 1.8 2.3 2.7 2.5 2.7s1.3-.9 2.5-2.7" />
              </G>

              
              <G transform="translate(118 16) scale(2)">
                <Path d="M12 3.5 9 5.8 6.2 5 4.8 8.2 6.8 9.6V20h10.4V9.6l2-1.4L19.8 8.2 17 5.8 14 3.5" />
                <Path d="M9.5 9.5h5" />
                <Path d="M12 3.5v3.2" />
              </G>

              
              <G transform="translate(210 24) scale(2)">
                <Path d="M9.5 4.5h5l.8 2.2v13.3H8.7V6.7l.8-2.2z" />
                <Path d="M12 6.8v13.2" />
                <Path d="M10 11.5h4" />
                <Path d="M10.2 14.2h3.6" />
              </G>

              
              <G transform="translate(28 128) scale(2)">
                <Path d="M3.5 17.5h14.5c1.2 0 2.2-1 2.2-2.2v-1.6L17.2 6.2H9.8L6.8 13.7H3.5v3.8z" />
                <Path d="M7.2 13.2 9.5 8h5l2 5.2" />
                <Path d="M5.8 16.2h2v1.8H5.8z" />
                <Path d="M14.2 16.2h2v1.8h-2z" />
              </G>

              
              <G transform="translate(128 120) scale(2)">
                <Path d="M12 2.8a3.2 3.2 0 0 0-3.2 3.2V8.2H5.8v1.8h12.4V8.2h-3V6a3.2 3.2 0 0 0-3.2-3.2z" />
                <Path d="M5.8 10h12.4" />
              </G>

              
              <G transform="translate(218 118) scale(2)">
                <Path d="M8.5 9V7.2a3.5 3.5 0 0 1 7 0V9" />
                <Path d="M6.8 9h10.4l-.9 11.2H7.7L6.8 9z" />
                <Path d="M10 9h4" />
              </G>

              
              <G transform="translate(88 210) scale(1.85)">
                <Path d="M12 2 9.2 6.5H7.5l.8 15.5h8.4l.8-15.5H14.8L12 2z" />
              </G>

              <G transform="translate(178 208) scale(1.85)">
                <Path d="M12 3.5 9 5.8 6.2 5 4.8 8.2 6.8 9.6V20h10.4V9.6l2-1.4L19.8 8.2 17 5.8 14 3.5" />
              </G>

              <G transform="translate(248 200) scale(1.85)">
                <Path d="M3.5 17.5h14.5c1.2 0 2.2-1 2.2-2.2v-1.6L17.2 6.2H9.8L6.8 13.7H3.5v3.8z" />
              </G>
            </G>
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#chat-wallpaper-${id})`} />
      </Svg>
    </View>
  )
}
