import { Alert, Platform } from "react-native"

import { t } from "@/lib/i18n/strings"

/**
 * Yes/No confirmation. Native: Alert with Cancel/OK. Web build: window.confirm
 * (react-native-web's Alert ignores buttons, so a native-style alert would never resolve).
 */
export function confirmAction(message: string, options?: { destructive?: boolean; confirmLabel?: string }): Promise<boolean> {
  if (Platform.OS === "web") {
    return Promise.resolve(typeof window !== "undefined" && window.confirm(message))
  }
  return new Promise((resolve) =>
    Alert.alert(message, undefined, [
      { text: t.cancel, style: "cancel", onPress: () => resolve(false) },
      { text: options?.confirmLabel ?? "OK", style: options?.destructive === false ? "default" : "destructive", onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) }),
  )
}
