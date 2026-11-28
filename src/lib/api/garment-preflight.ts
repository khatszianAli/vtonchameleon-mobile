import { appendUpload, type UploadFile } from "@/lib/upload-file"
import { apiHeaders, getApiBase, parseApiError } from "@/lib/api/http"
import { ApiRequestError } from "@/lib/api/api-error"
import type {
  GarmentPreflightReject,
  GarmentPreflightSuccess,
} from "@/lib/types/garment-preflight"

export class GarmentPreflightRejectError extends Error {
  readonly reject: GarmentPreflightReject

  constructor(reject: GarmentPreflightReject) {
    super(reject.message)
    this.name = "GarmentPreflightRejectError"
    this.reject = reject
  }
}

export async function preflightGarmentImage(
  file: UploadFile,
  options?: { returnPreview?: boolean },
): Promise<GarmentPreflightSuccess> {
  const form = new FormData()
  await appendUpload(form, "image", file)

  const params = new URLSearchParams()
  if (options?.returnPreview) {
    params.set("return_preview", "true")
  }
  const query = params.toString()
  const url = `${getApiBase()}/api/garment/preflight${query ? `?${query}` : ""}`

  const res = await fetch(url, {
    method: "POST",
    headers: apiHeaders(),
    body: form,
  })

  if (res.status === 400) {
    try {
      const body = await res.json()
      const detail = body?.detail
      if (detail?.status === "rejected") {
        throw new GarmentPreflightRejectError(detail as GarmentPreflightReject)
      }
    } catch (error) {
      if (error instanceof GarmentPreflightRejectError) throw error
    }
  }

  if (!res.ok) {
    throw new ApiRequestError(await parseApiError(res), res.status)
  }

  return res.json() as Promise<GarmentPreflightSuccess>
}
