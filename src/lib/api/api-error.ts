import { parseApiErrorBody } from "@/lib/api/error-body"
import { t } from "@/lib/i18n/strings"
import type { Strings } from "@/lib/i18n/locales/ru"

export class ApiRequestError extends Error {
  readonly status: number
  readonly code: string | null
  readonly errorId: number | null
  readonly technicalDetail: string | null
  readonly resource: string | null
  readonly current: number | null
  readonly limit: number | null
  readonly requiredPlan: string | null

  constructor(
    message: string,
    status: number,
    options?: {
      code?: string | null
      errorId?: number | null
      technicalDetail?: string | null
      resource?: string | null
      current?: number | null
      limit?: number | null
      requiredPlan?: string | null
    },
  ) {
    super(message)
    this.name = "ApiRequestError"
    this.status = status
    this.code = options?.code ?? null
    this.errorId = options?.errorId ?? null
    this.technicalDetail = options?.technicalDetail ?? null
    this.resource = options?.resource ?? null
    this.current = options?.current ?? null
    this.limit = options?.limit ?? null
    this.requiredPlan = options?.requiredPlan ?? null
  }
}

const NETWORK_ERROR_PATTERN =
  /load failed|failed to fetch|networkerror|network error|fetch failed/i

const TECHNICAL_LEAK_PATTERN =
  /relation|store_follows|sql|database|undefined table|traceback|internal server error|request validation failed/i

const TECHNICAL_ERROR_CODES = new Set([
  "internal_error",
  "validation_error",
  "http_500",
  "http_502",
  "http_503",
  "http_504",
])

export function isNetworkErrorMessage(message: string): boolean {
  return NETWORK_ERROR_PATTERN.test(message)
}

export function isTechnicalApiError(error: unknown): boolean {
  if (error instanceof ApiRequestError) {
    if (error.status >= 500) return true
    if (error.code && TECHNICAL_ERROR_CODES.has(error.code)) return true
    if (error.technicalDetail && TECHNICAL_LEAK_PATTERN.test(error.technicalDetail)) {
      return true
    }
    const detail = error.message.trim()
    if (!detail || isNetworkErrorMessage(detail)) return true
    if (TECHNICAL_LEAK_PATTERN.test(detail)) return true
    return false
  }
  if (error instanceof Error) {
    const message = error.message.trim()
    if (!message || isNetworkErrorMessage(message)) return true
    if (TECHNICAL_LEAK_PATTERN.test(message)) return true
    return false
  }
  return true
}

/**
 * Map failures to localized, call-site-owned copy.
 * Raw API details remain available to admin diagnostics but are never returned here.
 */
export function formatUserFacingApiError(
  error: unknown,
  fallback: string,
  strings: Strings = t,
): string {
  if (error instanceof ApiRequestError) {
    if (error.code === "SUBSCRIPTION_REQUIRED") return strings.subscriptionRequiredError
    if (error.code === "SUBSCRIPTION_EXPIRED") return strings.subscriptionExpiredError
    if (error.code === "PLAN_CHANGE_ALREADY_SCHEDULED") {
      return strings.planRequestAlreadyPending
    }
    if (error.code === "TRYON_CREDITS_EXHAUSTED") {
      return strings.tryonCreditsExhaustedError
    }
    if (error.code === "PLAN_LIMIT_REACHED") {
      return strings.planLimitReachedError(
        error.resource ?? "resource",
        error.current,
        error.limit,
        error.requiredPlan ? strings.planCodeLabel(error.requiredPlan) : null,
      )
    }
    const diagnostic = error.technicalDetail?.trim() || error.message.trim()
    if (isNetworkErrorMessage(diagnostic)) return strings.networkErrorTryAgain
  } else if (error instanceof Error && isNetworkErrorMessage(error.message)) {
    return strings.networkErrorTryAgain
  }
  return fallback.trim() || strings.genericTechnicalError
}

export interface AdminErrorDetails {
  title: string
  description: string
}

function formatTimestamp(date = new Date()): string {
  return date.toLocaleString()
}

/** Full error details for admin toasts and panels. */
export function formatAdminApiError(
  error: unknown,
  fallback: string,
): AdminErrorDetails {
  const occurredAt = formatTimestamp()
  if (error instanceof ApiRequestError) {
    const lines = [
      `${t.adminErrorOccurredAt}: ${occurredAt}`,
      `${t.adminErrorStatus}: ${error.status}`,
    ]
    if (error.code) lines.push(`${t.adminErrorCode}: ${error.code}`)
    if (error.errorId != null) lines.push(`${t.adminErrorLogId}: ${error.errorId}`)
    const detail = error.technicalDetail?.trim() || error.message.trim()
    if (detail) lines.push(`${t.adminErrorMessage}: ${detail}`)
    return {
      title: detail || fallback,
      description: lines.join("\n"),
    }
  }
  if (error instanceof Error) {
    const detail = error.message.trim() || fallback
    return {
      title: detail,
      description: `${t.adminErrorOccurredAt}: ${occurredAt}\n${t.adminErrorMessage}: ${detail}`,
    }
  }
  return {
    title: fallback,
    description: `${t.adminErrorOccurredAt}: ${occurredAt}`,
  }
}

export async function throwIfNotOk(res: Response): Promise<void> {
  if (res.ok) return
  const body = await parseApiErrorBody(res)
  throw new ApiRequestError(body.detail, res.status, {
    code: body.code,
    errorId: body.errorId,
    technicalDetail: body.technicalDetail,
    resource: body.resource,
    current: body.current,
    limit: body.limit,
    requiredPlan: body.requiredPlan,
  })
}
