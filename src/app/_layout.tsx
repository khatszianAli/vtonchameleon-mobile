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
import { SafeAreaProvider } from "react-native-safe-area-context"

import { CityPrompt } from "@/components/layout/city-picker"
import { ToastHost } from "@/components/ui/toast"
import { AuthProvider } from "@/context/auth-provider"
import { ChatUnreadProvider } from "@/context/chat-unread"
import { CityProvider } from "@/context/city-provider"
import { FavoritesProvider } from "@/context/favorites-provider"
import { LocaleProvider } from "@/context/locale-provider"
import { VtonProvider } from "@/context/vton-provider"
import { AppThemeProvider, useAppTheme } from "@/theme/theme-provider"

void SplashScreen.preventAutoHideAsync()

function ThemedStack() {
  const { colors } = useAppTheme()
  return (
    <>
      {/* The teal utility bar sits under the status bar on every page. */}
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background }, animation: "default" }} />
      <CityPrompt />
      <ToastHost />
    </>
  )
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold })
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }))

  useEffect(() => {
    if (fontsLoaded || fontError) void SplashScreen.hideAsync()
  }, [fontsLoaded, fontError])

  if (!fontsLoaded && !fontError) return null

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
                        <ThemedStack />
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
