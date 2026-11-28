/** Pick a MediaRecorder MIME type that works across Safari and Chrome. */

const AUDIO_CANDIDATES = [
  "audio/mp4",
  "audio/aac",
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/ogg",
]

export function getSupportedAudioMimeType(): string {
  if (typeof MediaRecorder === "undefined") return ""
  for (const type of AUDIO_CANDIDATES) {
    if (MediaRecorder.isTypeSupported(type)) return type
  }
  return ""
}

export function extensionForMime(mime: string): string {
  if (mime.includes("mp4") || mime.includes("aac")) return ".m4a"
  if (mime.includes("ogg")) return ".ogg"
  return ".webm"
}

export function fileFromRecordedBlob(blob: Blob, mimeType: string): File {
  const ext = extensionForMime(mimeType)
  return new File([blob], `voice-${Date.now()}${ext}`, {
    type: mimeType.split(";")[0] || "audio/mp4",
  })
}
