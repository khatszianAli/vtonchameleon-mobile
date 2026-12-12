import { Directory, File, Paths } from "expo-file-system"
import { Platform } from "react-native"

import { isVideoUrl } from "@/lib/product-media"
import type { UploadFile } from "@/lib/upload-file"
import { handleApiUnauthorized } from "@/lib/auth/guest-guards"
import { apiHeaders, getApiBase } from "@/lib/api/http"
import type {
  GarmentCategory,
  GarmentSize,
  TryOnCreateResponse,
  TryOnStatusResponse,
} from "@/lib/types/vton"
import {
  extractGarmentImageUrl,
  isValidGarmentAbsoluteUrl,
  resolveGarmentImageUrl,
} from "@/lib/vton/garment-utils"
import {
  buildTryOnFormData,
  type TryOnFormDataParams,
} from "@/lib/vton/tryon-form-data"

// Cloud FASHN balanced+1k: poll 2s for 30s, then 4s; up to ~12 minutes.
const POLL_INTERVAL_FAST_MS = 2000
const POLL_INTERVAL_SLOW_MS = 4000
const POLL_BACKOFF_AFTER_MS = 30_000
const MAX_POLL_ATTEMPTS = 180

export class TryOnApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public code?: string,
  ) {
    super(message)
    this.name = "TryOnApiError"
  }
}

async function parseError(
  response: Response,
): Promise<{ message: string; code?: string }> {
  try {
    const body = await response.json()
    const structuredDetail =
      body?.detail && typeof body.detail === "object" && !Array.isArray(body.detail)
        ? body.detail
        : null
    const code =
      typeof body?.code === "string"
        ? body.code
        : typeof structuredDetail?.code === "string"
          ? structuredDetail.code
          : undefined
    if (typeof body?.detail === "string") return { message: body.detail, code }
    if (Array.isArray(body?.detail)) {
      return {
        message: body.detail.map((d: { msg?: string }) => d.msg).join(", "),
        code,
      }
    }
    if (typeof structuredDetail?.message === "string") {
      return { message: structuredDetail.message, code }
    }
    return { message: response.statusText || "Request failed", code }
  } catch {
    return { message: response.statusText || "Request failed" }
  }
}

export async function urlToFile(
  url: string | null | undefined,
  filename: string,
): Promise<UploadFile> {
  const input =
    url == null
      ? ""
      : typeof url === "string"
        ? url.trim()
        : String(url).trim()

  const absoluteUrl = input.includes("://")
    ? resolveGarmentImageUrl(input)
    : extractGarmentImageUrl(null, input)

  if (!isValidGarmentAbsoluteUrl(absoluteUrl)) {
    throw new TryOnApiError(
      "Garment image URL is invalid or missing. Check that the product has an uploaded image.",
    )
  }
  if (isVideoUrl(absoluteUrl)) {
    throw new TryOnApiError(
      "Для примерки нужно фото одежды на белом фоне, а не видео. Добавьте фото для примерки в карточке товара.",
    )
  }
  const ext = absoluteUrl.split(".").pop()?.split("?")[0] ?? "jpg"
  const type = `image/${ext === "png" ? "png" : "jpeg"}`
  if (Platform.OS === "web") {
    return { uri: absoluteUrl, name: filename, type }
  }
  // Native FormData uploads local files; download the garment into the cache first.
  try {
    const file = await File.downloadFileAsync(absoluteUrl, new Directory(Paths.cache), { idempotent: true })
    return { uri: file.uri, name: filename, type }
  } catch {
    throw new TryOnApiError(`Could not load garment image from ${absoluteUrl}`)
  }
}

export async function createTryOnJob(params: {
  humanImage: UploadFile
  garmentImage?: UploadFile | null
  size: GarmentSize
  category?: GarmentCategory
  productId?: number | null
  colorName?: string | null
  archiveSelfieConsent?: boolean
}): Promise<TryOnCreateResponse> {
  const form = await buildTryOnFormData(params as TryOnFormDataParams)

  const response = await fetch(`${getApiBase()}/api/tryon`, {
    method: "POST",
    headers: apiHeaders(),
    body: form,
  })

  if (response.status === 401) {
    handleApiUnauthorized()
    throw new TryOnApiError("Please sign in to use virtual try-on", 401, "unauthorized")
  }
  if (!response.ok) {
    const error = await parseError(response)
    throw new TryOnApiError(error.message, response.status, error.code)
  }

  return response.json() as Promise<TryOnCreateResponse>
}

export async function getTryOnStatus(taskId: string): Promise<TryOnStatusResponse> {
  const response = await fetch(`${getApiBase()}/api/tryon/status/${taskId}`, {
    headers: apiHeaders(),
  })

  if (response.status === 401) {
    handleApiUnauthorized()
    throw new TryOnApiError("Please sign in to use virtual try-on", 401, "unauthorized")
  }
  if (!response.ok) {
    const error = await parseError(response)
    throw new TryOnApiError(error.message, response.status, error.code)
  }

  return response.json() as Promise<TryOnStatusResponse>
}

/** Network drops and 5xx/429 answers while polling are temporary: the job keeps running on the server. */
function isTransientPollError(error: unknown): boolean {
  if (error instanceof TryOnApiError) {
    const code = error.statusCode ?? 0
    return code === 429 || code >= 500
  }
  // fetch() rejects with a TypeError when the phone loses the connection.
  return true
}

const MAX_CONSECUTIVE_POLL_FAILURES = 6

export async function pollTryOnUntilDone(
  taskId: string,
  onTick?: (status: TryOnStatusResponse) => void,
): Promise<TryOnStatusResponse> {
  const startedAt = Date.now()
  let consecutiveFailures = 0
  for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt++) {
    try {
      const status = await getTryOnStatus(taskId)
      consecutiveFailures = 0
      onTick?.(status)

      if (status.status === "completed" || status.status === "failed") {
        return status
      }
    } catch (error) {
      consecutiveFailures += 1
      if (!isTransientPollError(error) || consecutiveFailures >= MAX_CONSECUTIVE_POLL_FAILURES) {
        throw error
      }
    }

    const elapsed = Date.now() - startedAt
    const delay =
      elapsed < POLL_BACKOFF_AFTER_MS ? POLL_INTERVAL_FAST_MS : POLL_INTERVAL_SLOW_MS
    await new Promise((resolve) => setTimeout(resolve, delay))
  }

  throw new TryOnApiError("Try-on timed out while waiting for results", 408, "timeout")
}
