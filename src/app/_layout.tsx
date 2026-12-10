import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { Stack } from "expo-router"
import * as SplashScreen from "expo-splash-screen"
import { StatusBar } from "expo-status-bar"
import { useEffect, useState } from "react"
import { GestureHandlerRootView } from "react-native-gesture-handler"
import { useReducedMotion } from "react-native-reanimated"
import { SafeAreaProvider } from "react-native-safe-area-context"

import { CityPrompt } from "@/components/layout/city-picker"
import { LaunchIntro } from "@/components/motion/launch-intro"
import { ToastHost } from "@/components/ui/toast"
import { AuthProvider } from "@/context/auth-provider"
import { ChatUnreadProvider } from "@/context/chat-unread"
import { CityProvider } from "@/context/city-provider"
import { FavoritesProvider } from "@/context/favorites-provider"
import { LocaleProvider } from "@/context/locale-provider"
import { VtonProvider } from "@/context/vton-provider"
import { AppThemeProvider, useAppTheme } from "@/theme/theme-provider"

void SplashScreen.preventAutoHideAsync()

const FONT_WAIT_MS = 3000

const TAB_ROUTES = ["index", "for-you", "dressing-room", "chats/index", "account", "admin/index", "admin/products/index", "admin/settings"]

function ThemedStack() {
  const { colors } = useAppTheme()
  const reduced = useReducedMotion()
  return (
    <>
      {/* The teal utility bar sits under the status bar on every page. */}
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background }, animation: reduced ? "fade" : "default" }}>
        {/* Bottom-nav destinations are peers, not a hierarchy: switching between them never slides. */}
        {TAB_ROUTES.map((name) => (
          <Stack.Screen key={name} name={name} options={{ animation: "none" }} />
        ))}
      </Stack>
      <CityPrompt />
      <ToastHost />
    </>
  )
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold })
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }))
  // Never block startup on fonts: on a slow connection (Expo Go fetches them from the dev
  // server) open the app with the system font and let Inter apply once it arrives.
  const [fontWaitOver, setFontWaitOver] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setFontWaitOver(true), FONT_WAIT_MS)
    return () => clearTimeout(id)
  }, [])
  const ready = fontsLoaded || Boolean(fontError) || fontWaitOver

  if (!ready) return null

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AppThemeProvider>
            <LocaleProvider>
              <AuthProvider>
                <CityProvider>
                  <FavoritesProvider>
                    <ChatUnreadProvider>
                      <VtonProvider>
                        {/* LaunchIntro hides the native splash on its first frame and plays the reveal. */}
                        <LaunchIntro>
                          <ThemedStack />
                        </LaunchIntro>
                      </VtonProvider>
                    </ChatUnreadProvider>
                  </FavoritesProvider>
                </CityProvider>
              </AuthProvider>
            </LocaleProvider>
          </AppThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
