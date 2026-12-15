import { File } from "expo-file-system"
import { Platform } from "react-native"

/**
 * Cross-platform replacement for browser `File` in uploads.
 * Native: a local `file://` (or Android `content://`) URI plus name and MIME type.
 * Web: `uri` is a blob:/data:/http URL that is fetched into a Blob.
 */
export interface UploadFile {
  uri: string
  name: string
  type: string
}

/**
 * The multipart part appended on native.
 *
 * Expo SDK 58 replaces the global `fetch` with `expo/fetch`, which builds the multipart body in JS
 * and only accepts parts that are a Blob or expose `bytes()`; React Native's `{ uri, name, type }`
 * descriptor makes it throw "Unsupported FormDataPart implementation" before any request is sent.
 * `bytes()` serves `expo/fetch`; `uri` keeps React Native's own fetch working
 * (EXPO_PUBLIC_USE_RN_FETCH). `name` and `type` become the part's filename and Content-Type.
 */
export interface NativeUploadPart {
  uri: string
  name: string
  type: string
  bytes: () => Promise<Uint8Array>
}

export function toNativeUploadPart(file: UploadFile): NativeUploadPart {
  return {
    uri: file.uri,
    name: file.name,
    type: file.type,
    bytes: () => new File(file.uri).bytes(),
  }
}

export async function appendUpload(form: FormData, field: string, file: UploadFile): Promise<void> {
  if (Platform.OS === "web") {
    const blob = await (await fetch(file.uri)).blob()
    form.append(field, blob, file.name)
    return
  }
  form.append(field, toNativeUploadPart(file) as unknown as Blob)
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
