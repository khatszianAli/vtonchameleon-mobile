import { Image } from "expo-image"
import { X } from "lucide-react-native"
import { Modal, Pressable, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { AppText } from "@/components/ui/text"
import { t } from "@/lib/i18n/strings"

export interface TryOnHistoryPreview {
  imageUrl: string
  title: string
  subtitle?: string
}

/** Full-screen preview of a saved try-on result. */
export function TryOnHistoryLightbox({ preview, onClose }: { preview: TryOnHistoryPreview | null; onClose: () => void }) {
  const insets = useSafeAreaInsets()
  return (
    <Modal visible={preview != null} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.92)", paddingTop: insets.top, paddingBottom: insets.bottom }}>
        <View style={{ flexDirection: "row", alignItems: "center", padding: 16, gap: 12 }}>
          <View style={{ flex: 1 }}>
            <AppText size={16} weight="semibold" color="#fff" numberOfLines={1}>
              {preview?.title}
            </AppText>
            {preview?.subtitle ? (
              <AppText size={12} color="rgba(255,255,255,0.7)">
                {preview.subtitle}
              </AppText>
            ) : null}
          </View>
          <Pressable onPress={onClose} accessibilityLabel={t.close} style={{ padding: 8 }}>
            <X size={22} color="#fff" />
          </Pressable>
        </View>
        {preview ? <Image source={{ uri: preview.imageUrl }} style={{ flex: 1 }} contentFit="contain" /> : null}
      </View>
    </Modal>
  )
}
