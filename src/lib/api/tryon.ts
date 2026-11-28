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
): Promise<File> {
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
    console.error("VTON Error - Invalid URL passed to urlToFile:", {
      input: url,
      resolved: absoluteUrl,
    })
    throw new TryOnApiError(
      "Garment image URL is invalid or missing. Check that the product has an uploaded image.",
    )
  }

  const uniqueUrl = `${absoluteUrl}${absoluteUrl.includes("?") ? "&" : "?"}_cb=${Date.now()}`

  const response = await fetch(uniqueUrl, {
    mode: "cors",
    credentials: "omit",
    cache: "no-store",
  })
  if (!response.ok) {
    throw new TryOnApiError(
      `Could not load garment image (${response.status}) from ${uniqueUrl}`,
    )
  }
  const blob = await response.blob()
  if (blob.type.startsWith("video/")) {
    throw new TryOnApiError(
      "Для примерки нужно фото одежды на белом фоне, а не видео. Добавьте фото для примерки в карточке товара.",
    )
  }
  const ext = uniqueUrl.split(".").pop()?.split("?")[0] ?? "jpg"
  const mime = blob.type || `image/${ext === "png" ? "png" : "jpeg"}`
  return new File([blob], filename, { type: mime })
}

export async function createTryOnJob(params: {
  humanImage: File
  garmentImage?: File | null
  size: GarmentSize
  category?: GarmentCategory
  productId?: number | null
  colorName?: string | null
  archiveSelfieConsent?: boolean
}): Promise<TryOnCreateResponse> {
  const form = buildTryOnFormData(params as TryOnFormDataParams)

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

export async function pollTryOnUntilDone(
  taskId: string,
  onTick?: (status: TryOnStatusResponse) => void,
): Promise<TryOnStatusResponse> {
  const startedAt = Date.now()
  for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt++) {
    const status = await getTryOnStatus(taskId)
    onTick?.(status)

    if (status.status === "completed" || status.status === "failed") {
      return status
    }

    const elapsed = Date.now() - startedAt
    const delay =
      elapsed < POLL_BACKOFF_AFTER_MS ? POLL_INTERVAL_FAST_MS : POLL_INTERVAL_SLOW_MS
    await new Promise((resolve) => setTimeout(resolve, delay))
  }

  throw new TryOnApiError("Try-on timed out while waiting for results", 408, "timeout")
}
