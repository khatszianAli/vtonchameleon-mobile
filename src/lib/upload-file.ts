import { Platform } from "react-native"

/**
 * Cross-platform replacement for browser `File` in uploads.
 * Native: React Native FormData accepts `{ uri, name, type }`.
 * Web: `uri` is a blob:/data:/http URL that is fetched into a Blob.
 */
export interface UploadFile {
  uri: string
  name: string
  type: string
}

export async function appendUpload(form: FormData, field: string, file: UploadFile): Promise<void> {
  if (Platform.OS === "web") {
    const blob = await (await fetch(file.uri)).blob()
    form.append(field, blob, file.name)
    return
  }
  form.append(field, { uri: file.uri, name: file.name, type: file.type } as unknown as Blob)
}

export function guessMimeType(name: string, fallback = "image/jpeg"): string {
  const ext = name.split(".").pop()?.toLowerCase()
  if (ext === "png") return "image/png"
  if (ext === "webp") return "image/webp"
  if (ext === "heic" || ext === "heif") return "image/heic"
  if (ext === "mp4") return "video/mp4"
  if (ext === "mov") return "video/quicktime"
  if (ext === "m4a") return "audio/mp4"
  if (ext === "webm") return "audio/webm"
  return fallback
}
