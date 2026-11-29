import * as ImagePicker from "expo-image-picker"
import { Camera, ImageIcon, Upload, X } from "lucide-react-native"
import { Modal, Pressable, View } from "react-native"

import { Button } from "@/components/ui/button"
import { AppText } from "@/components/ui/text"
import { useVton } from "@/context/vton-provider"
import { t } from "@/lib/i18n/strings"
import { notifyError, notifyUserMessage } from "@/lib/notifications"
import { guessMimeType, type UploadFile } from "@/lib/upload-file"
import { useColors } from "@/theme/theme-provider"

/** Pick a photo from the camera or the gallery as an UploadFile. */
export async function pickImage(source: "camera" | "library", options?: { allowsEditing?: boolean }): Promise<UploadFile | null> {
  const permission =
    source === "camera" ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync()
  if (!permission.granted) {
    notifyUserMessage(t.appPermissionDenied)
    return null
  }
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.9, allowsEditing: options?.allowsEditing }
  const result = source === "camera" ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts)
  if (result.canceled || !result.assets?.[0]) return null
  const asset = result.assets[0]
  const name = asset.fileName || `photo-${Date.now()}.jpg`
  return { uri: asset.uri, name, type: asset.mimeType || guessMimeType(name) }
}

/** Pick a video from the gallery (seller product media). */
export async function pickVideo(): Promise<UploadFile | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
  if (!permission.granted) {
    notifyUserMessage(t.appPermissionDenied)
    return null
  }
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["videos"], quality: 1 })
  if (result.canceled || !result.assets?.[0]) return null
  const asset = result.assets[0]
  const name = asset.fileName || `video-${Date.now()}.mp4`
  return { uri: asset.uri, name, type: asset.mimeType || guessMimeType(name, "video/mp4") }
}

/** SelfieUploadDialog — "Загрузите своё фото" with camera / gallery actions. */
export function SelfieUploadDialog({ open, onClose, onUploaded }: { open: boolean; onClose: () => void; onUploaded?: () => void }) {
  const colors = useColors()
  const { setHumanSelfieFromFile } = useVton()
  const handle = async (source: "camera" | "library") => {
    try {
      const file = await pickImage(source)
      if (!file) return
      await setHumanSelfieFromFile(file)
      onClose()
      onUploaded?.()
    } catch (error) {
      notifyError(error, t.couldNotUploadPhoto)
    }
  }
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: colors.overlay, justifyContent: "center", padding: 16 }}>
        <Pressable onPress={(e) => e.stopPropagation()} style={{ backgroundColor: colors.background, borderRadius: 12, padding: 24, gap: 16 }}>
          <Pressable onPress={onClose} style={{ position: "absolute", right: 12, top: 12, padding: 4 }} accessibilityLabel={t.close}>
            <X size={18} color={colors.mutedForeground} />
          </Pressable>
          <View style={{ gap: 6 }}>
            <AppText size={18} weight="semibold">
              {t.uploadYourPhoto}
            </AppText>
            <AppText size={14} muted>
              {t.selfieSavedAcross}
            </AppText>
          </View>
          <View style={{ alignItems: "center", paddingVertical: 8 }}>
            <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: "rgba(8,145,178,0.1)", alignItems: "center", justifyContent: "center" }}>
              <Upload size={28} color={colors.primary} />
            </View>
          </View>
          <Button label={t.appTakePhoto} leftIcon={<Camera size={16} color={colors.primaryForeground} />} onPress={() => void handle("camera")} size="lg" fullWidth />
          <Button
            variant="outline"
            label={t.appChooseFromGallery}
            leftIcon={<ImageIcon size={16} color={colors.foreground} />}
            onPress={() => void handle("library")}
            size="lg"
            fullWidth
          />
        </Pressable>
      </Pressable>
    </Modal>
  )
}
