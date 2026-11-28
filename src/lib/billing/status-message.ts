import type { BillingStatus } from "@/lib/api/billing"
import { t } from "@/lib/i18n/strings"

export function billingStatusMessage(billing: BillingStatus): string | null {
  if (billing.scheduled_effective_at) {
    return t.subscriptionChangeScheduled(
      new Date(billing.scheduled_effective_at).toLocaleDateString(),
    )
  }
  if (billing.status === "pending_activation") return t.subscriptionPendingActivationBanner
  if (billing.status === "grace") return t.subscriptionGraceBanner
  if (["expired", "suspended", "canceled"].includes(billing.status)) {
    return t.subscriptionInactiveBanner
  }
  return null
}
