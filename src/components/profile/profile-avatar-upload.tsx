import { Image } from "expo-image"
import { User } from "lucide-react-native"
import { useState } from "react"
import { ActivityIndicator, Pressable, View } from "react-native"

import { AppText } from "@/components/ui/text"
import { pickImage } from "@/components/vton/selfie-picker"
import { resolveAssetUrl } from "@/lib/api/http"
import { uploadUserAvatar } from "@/lib/api/users"
import { t } from "@/lib/i18n/strings"
import { notifyError } from "@/lib/notifications"
import { useColors } from "@/theme/theme-provider"

/** Round avatar with camera badge — tap to pick a new photo (site ProfileAvatarUpload). */
export function ProfileAvatarUpload({ avatarUrl, name, disabled, onUploaded, size = 64 }: { avatarUrl?: string | null; name: string; disabled?: boolean; onUploaded?: () => void; size?: number }) {
  const colors = useColors()
  const [uploading, setUploading] = useState(false)
  const src = avatarUrl ? resolveAssetUrl(avatarUrl) : null
  const onPress = async () => {
    const file = await pickImage("library", { allowsEditing: true })
    if (!file) return
    setUploading(true)
    try {
      await uploadUserAvatar(file)
      onUploaded?.()
    } catch (err) {
      notifyError(err, t.couldNotUploadPhoto)
    } finally {
      setUploading(false)
    }
  }
  return (
    <Pressable disabled={disabled || uploading} onPress={() => void onPress()} accessibilityLabel={src ? t.changeProfilePhoto : t.uploadProfilePhoto}>
      <View style={{ width: size, height: size, borderRadius: size / 2, overflow: "hidden", backgroundColor: "rgba(8,145,178,0.15)", alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "rgba(8,145,178,0.3)" }}>
        {src ? (
          <Image source={{ uri: src }} style={{ width: "100%", height: "100%" }} contentFit="cover" />
        ) : (
          <User size={size * 0.4} color={colors.primary} strokeWidth={1.75} />
        )}
        {uploading ? (
          <View style={{ position: "absolute", inset: 0, backgroundColor: "rgba(0,0,0,0.35)", alignItems: "center", justifyContent: "center" }}>
            <ActivityIndicator color="#fff" />
          </View>
        ) : null}
      </View>
    </Pressable>
  )
}
