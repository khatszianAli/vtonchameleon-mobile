import { t } from "@/lib/i18n/strings"

/** Parse the backend error JSON (kept separate from http.ts to avoid an import cycle with api-error.ts). */
export interface ApiErrorBody {
  detail: string
  code: string | null
  errorId: number | null
  technicalDetail: string | null
  resource: string | null
  current: number | null
  limit: number | null
  requiredPlan: string | null
}

export async function parseApiErrorBody(response: Response): Promise<ApiErrorBody> {
  const fallbackDetail =
    response.status === 404
      ? t.apiEndpointNotFound
      : response.statusText || "Request failed"

  try {
    const body = await response.json()
    const structuredDetail =
      body?.detail && typeof body.detail === "object" && !Array.isArray(body.detail)
        ? body.detail
        : null
    let detail = fallbackDetail
    if (typeof body?.detail === "string") {
      detail = body.detail
    } else if (Array.isArray(body?.detail)) {
      detail = body.detail.map((d: { msg?: string }) => d.msg).join(", ")
    } else if (typeof structuredDetail?.message === "string") {
      detail = structuredDetail.message
    } else if (body?.detail != null) {
      detail = String(body.detail)
    }
    const code =
      typeof body?.code === "string"
        ? body.code
        : typeof structuredDetail?.code === "string"
          ? structuredDetail.code
          : null
    const errorId = typeof body?.error_id === "number" ? body.error_id : null
    const rawDetail = detail
    return {
      detail: t.genericTechnicalError,
      code,
      errorId,
      technicalDetail: rawDetail,
      resource: typeof structuredDetail?.resource === "string" ? structuredDetail.resource : null,
      current: typeof structuredDetail?.current === "number" ? structuredDetail.current : null,
      limit: typeof structuredDetail?.limit === "number" ? structuredDetail.limit : null,
      requiredPlan:
        typeof structuredDetail?.required_plan === "string"
          ? structuredDetail.required_plan
          : null,
    }
  } catch {
    return {
      detail: t.genericTechnicalError,
      code: null,
      errorId: null,
      technicalDetail: fallbackDetail,
      resource: null,
      current: null,
      limit: null,
      requiredPlan: null,
    }
  }
}
