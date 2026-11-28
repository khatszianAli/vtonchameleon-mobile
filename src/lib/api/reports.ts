import { apiHeaders, getApiBase, ensureOk } from "@/lib/api/http"
import { t } from "@/lib/i18n/strings"

const REPORT_REASON_VALUES = [
  "fraud",
  "counterfeit",
  "inappropriate",
  "incorrect_pricing",
  "spam",
  "insults",
  "off_topic",
  "other",
] as const

const CHAT_REPORT_REASON_VALUES = [
  "fraud",
  "insults",
  "inappropriate",
  "spam",
  "off_topic",
  "other",
] as const

export type ReportReason = (typeof REPORT_REASON_VALUES)[number]
export type ChatReportReason = (typeof CHAT_REPORT_REASON_VALUES)[number]

function reportReasonOptionsFor(values: readonly ReportReason[] | readonly ChatReportReason[]) {
  const labelFor = (value: string) => {
    const labels: Record<string, string> = {
      fraud: t.reportReasonFraud,
      counterfeit: t.reportReasonCounterfeit,
      inappropriate: t.reportReasonInappropriate,
      incorrect_pricing: t.reportReasonIncorrectPricing,
      spam: t.reportReasonSpam,
      insults: t.reportReasonInsults,
      off_topic: t.reportReasonOffTopic,
      other: t.reportReasonOther,
    }
    return labels[value] ?? value
  }
  return values.map((value) => ({ value, label: labelFor(value) }))
}

export function getReportReasonOptions() {
  return reportReasonOptionsFor(REPORT_REASON_VALUES) as {
    value: ReportReason
    label: string
  }[]
}

export function getChatReportReasonOptions() {
  return reportReasonOptionsFor(CHAT_REPORT_REASON_VALUES) as {
    value: ChatReportReason
    label: string
  }[]
}

/** Localized report reason options for store/seller reports. */
export const REPORT_REASON_OPTIONS = getReportReasonOptions()

/** Localized report reason options for chat user reports. */
export const CHAT_REPORT_REASON_OPTIONS = getChatReportReasonOptions()

export interface StoreReportPayload {
  reported_store_id?: number
  reported_user_id?: number
  room_id?: number
  reason: ReportReason | ChatReportReason
  description?: string | null
}

export async function submitStoreReport(payload: StoreReportPayload): Promise<void> {
  const res = await fetch(`${getApiBase()}/api/reports`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    await ensureOk(res)
  }
}
