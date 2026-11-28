import type {
  AdminPaymentStatus,
  AdminSubscriptionTier,
  ModerationStatus,
  ReportStatus,
} from "@/lib/api/admin"
import { getUiLocale } from "@/lib/i18n/locale"
import { t } from "@/lib/i18n/strings"

function adminDateLocale(): string {
  return getUiLocale() === "en" ? "en-US" : "ru-RU"
}

export function formatAdminDate(
  iso: string,
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium" },
): string {
  try {
    return new Intl.DateTimeFormat(adminDateLocale(), options).format(
      new Date(iso),
    )
  } catch {
    return iso
  }
}

export function subscriptionTierLabel(
  tier: AdminSubscriptionTier | string | null | undefined,
): string {
  if (!tier) return "—"
  const labels: Record<AdminSubscriptionTier, string> = {
    standard: t.adminTierStandard,
    boost: t.adminTierBoost,
    premium: t.adminTierPremium,
  }
  return labels[tier as AdminSubscriptionTier] ?? tier
}

export function adminPaymentStatusLabel(
  status: AdminPaymentStatus | string | null | undefined,
): string {
  if (!status) return "—"
  const labels: Record<AdminPaymentStatus, string> = {
    active: t.adminPaymentActive,
    grace_period: t.adminPaymentGrace,
    suspended: t.adminPaymentSuspended,
  }
  return labels[status as AdminPaymentStatus] ?? status
}

export function paymentStatusBadgeClass(status: string): string {
  if (status === "suspended") return "bg-red-100 text-red-900"
  if (status === "grace_period") return "bg-amber-100 text-amber-900"
  return "bg-emerald-100 text-emerald-900"
}

export function adminActionLabel(action: string): string {
  const labels: Record<string, string> = {
    "user.moderation_update": t.adminActionModerationUpdate,
    "user.subscription_update": t.adminActionSubscriptionUpdate,
    "user.warn": t.adminActionWarn,
    "report.status_update": t.adminActionReportStatus,
  }
  return labels[action] ?? action
}

export function formatAuditPayload(
  action: string,
  payload: Record<string, unknown> | null,
): string {
  if (!payload || Object.keys(payload).length === 0) return "—"

  if (action === "user.moderation_update") {
    const parts: string[] = []
    if (payload.password_reset) parts.push("password_reset")
    if (payload.role) parts.push(`role: ${String(payload.role)}`)
    if (payload.permanent_ban) parts.push("permanent_ban")
    if (payload.unban) parts.push("unban")
    if (payload.is_chat_blocked != null) {
      parts.push(`chat_blocked: ${String(payload.is_chat_blocked)}`)
    }
    if (payload.is_posting_blocked != null) {
      parts.push(`posting_blocked: ${String(payload.is_posting_blocked)}`)
    }
    if (payload.temporary_ban_until) {
      parts.push(`ban_until: ${String(payload.temporary_ban_until)}`)
    }
    return parts.join(", ") || "—"
  }

  if (action === "user.subscription_update") {
    const parts: string[] = []
    if (payload.subscription_tier) {
      parts.push(`tier: ${String(payload.subscription_tier)}`)
    }
    if (payload.payment_status) {
      parts.push(`status: ${String(payload.payment_status)}`)
    }
    if (payload.extend_days != null) {
      parts.push(`+${String(payload.extend_days)}d`)
    }
    if (payload.subscription_ends_at) {
      parts.push(`ends: ${String(payload.subscription_ends_at)}`)
    }
    return parts.join(", ") || "—"
  }

  if (action === "user.warn") {
    return payload.reason ? String(payload.reason) : "—"
  }

  if (action === "report.status_update") {
    const status = payload.status ? String(payload.status) : "—"
    const prev = payload.previous_status ? String(payload.previous_status) : "—"
    return `${prev} → ${status}`
  }

  return JSON.stringify(payload)
}

export function reportReasonLabel(reason: string): string {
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
  return labels[reason] ?? reason
}

export function getReportReasonLabels(): Record<string, string> {
  return {
    fraud: t.reportReasonFraud,
    counterfeit: t.reportReasonCounterfeit,
    inappropriate: t.reportReasonInappropriate,
    incorrect_pricing: t.reportReasonIncorrectPricing,
    spam: t.reportReasonSpam,
    insults: t.reportReasonInsults,
    off_topic: t.reportReasonOffTopic,
    other: t.reportReasonOther,
  }
}

export function reportStatusLabel(status: ReportStatus): string {
  const labels: Record<ReportStatus, string> = {
    pending: t.reportStatusPending,
    resolved: t.reportStatusResolved,
    dismissed: t.reportStatusDismissed,
  }
  return labels[status]
}

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  get pending() {
    return t.reportStatusPending
  },
  get resolved() {
    return t.reportStatusResolved
  },
  get dismissed() {
    return t.reportStatusDismissed
  },
}

export function moderationStatusLabel(status: ModerationStatus): string {
  const labels: Record<ModerationStatus, string> = {
    active: t.moderationActive,
    temporarily_banned: t.moderationTempBanned,
    permanently_banned: t.moderationPermBanned,
    muted: t.moderationMuted,
    posting_blocked: t.moderationPostingBlocked,
  }
  return labels[status]
}

export const MODERATION_STATUS_LABELS: Record<ModerationStatus, string> = {
  get active() {
    return t.moderationActive
  },
  get temporarily_banned() {
    return t.moderationTempBanned
  },
  get permanently_banned() {
    return t.moderationPermBanned
  },
  get muted() {
    return t.moderationMuted
  },
  get posting_blocked() {
    return t.moderationPostingBlocked
  },
}

/** @deprecated Use reportReasonLabel() or getReportReasonLabels() */
export const REPORT_REASON_LABELS: Record<string, string> = {
  get fraud() {
    return t.reportReasonFraud
  },
  get counterfeit() {
    return t.reportReasonCounterfeit
  },
  get inappropriate() {
    return t.reportReasonInappropriate
  },
  get incorrect_pricing() {
    return t.reportReasonIncorrectPricing
  },
  get spam() {
    return t.reportReasonSpam
  },
  get insults() {
    return t.reportReasonInsults
  },
  get off_topic() {
    return t.reportReasonOffTopic
  },
  get other() {
    return t.reportReasonOther
  },
}

export function userInitials(name: string, email: string): string {
  const source = name.trim() || email
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}
