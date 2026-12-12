import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder } from "expo-audio"
import { Mic, Pause, Play, Square } from "lucide-react-native"
import { useEffect, useRef, useState } from "react"
import { Pressable, View } from "react-native"

import { AppText } from "@/components/ui/text"
import { t } from "@/lib/i18n/strings"
import { notifyUserMessage } from "@/lib/notifications"
import type { UploadFile } from "@/lib/upload-file"
import { useAppTheme } from "@/theme/theme-provider"

function mmss(seconds: number) {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

/** Mic button: tap to start recording, tap again to stop and send (site voice message). */
export function VoiceRecordButton({ disabled, onRecorded }: { disabled?: boolean; onRecorded: (file: UploadFile) => void }) {
  const { colors } = useAppTheme()
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY)
  const [recording, setRecording] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)
  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current)
  }, [])
  const start = async () => {
    const permission = await requestRecordingPermissionsAsync()
    if (!permission.granted) return notifyUserMessage(t.appPermissionDenied)
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true })
    await recorder.prepareToRecordAsync()
    recorder.record()
    setElapsed(0)
    setRecording(true)
    timer.current = setInterval(() => setElapsed((v) => v + 1), 1000)
  }
  const stop = async () => {
    if (timer.current) clearInterval(timer.current)
    setRecording(false)
    await recorder.stop()
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true })
    if (!recorder.uri) return
    if (elapsed < 1) {
      notifyUserMessage(t.appVoiceTooShort)
      return
    }
    onRecorded({ uri: recorder.uri, name: `voice-${Date.now()}.m4a`, type: "audio/mp4" })
  }
  return (
    <Pressable
      accessibilityLabel={recording ? t.stopRecording : t.voiceMessage}
      disabled={disabled}
      onPress={() => void (recording ? stop() : start())}
      style={{ height: 40, minWidth: 32, paddingHorizontal: recording ? 8 : 0, borderRadius: 20, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, backgroundColor: recording ? "rgba(223,32,46,0.1)" : "transparent", opacity: disabled ? 0.4 : 1 }}
    >
      {recording ? <Square size={16} color={colors.destructive} fill={colors.destructive} /> : <Mic size={20} color={colors.mutedForeground} />}
      {recording ? (
        <AppText size={12} weight="semibold" color={colors.destructive}>
          {mmss(elapsed)}
        </AppText>
      ) : null}
    </Pressable>
  )
}

/** Audio message bubble with play/pause and progress. */
export function VoiceMessagePlayer({ uri, own }: { uri: string; own: boolean }) {
  const { colors } = useAppTheme()
  const player = useAudioPlayer(uri)
  const status = useAudioPlayerStatus(player)
  const fg = own ? "#ffffff" : colors.foreground
  const progress = status.duration > 0 ? status.currentTime / status.duration : 0
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, width: 220 }}>
      <Pressable
        onPress={() => {
          if (status.playing) player.pause()
          else {
            // Voice messages should be heard even with the iPhone's silent switch on.
            void setAudioModeAsync({ playsInSilentMode: true }).catch(() => {})
            if (status.didJustFinish || (status.duration > 0 && status.currentTime >= status.duration)) void player.seekTo(0)
            player.play()
          }
        }}
        style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: own ? "rgba(255,255,255,0.2)" : "rgba(8,145,178,0.12)", alignItems: "center", justifyContent: "center" }}
      >
        {status.playing ? <Pause size={16} color={fg} fill={fg} /> : <Play size={16} color={fg} fill={fg} />}
      </Pressable>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ height: 4, borderRadius: 2, backgroundColor: own ? "rgba(255,255,255,0.3)" : colors.muted }}>
          <View style={{ width: `${Math.min(100, progress * 100)}%`, height: "100%", borderRadius: 2, backgroundColor: own ? "#ffffff" : colors.primary }} />
        </View>
        <AppText size={11} color={own ? "rgba(255,255,255,0.8)" : colors.mutedForeground}>
          {mmss(status.playing ? status.currentTime : status.duration)}
        </AppText>
      </View>
    </View>
  )
}
