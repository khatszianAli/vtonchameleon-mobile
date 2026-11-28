import { formatAdminApiError, formatUserFacingApiError } from "@/lib/api/api-error"
import { t } from "@/lib/i18n/strings"
import { toast } from "@/components/ui/toast"

/** Same toast policy as the website (`lib/notifications.ts`), rendered by ToastHost. */
export function notifySuccess(message: string) {
  toast(message, "success")
}

export function notifyInfo(message: string) {
  toast(message, "info")
}

/** User-facing error — hides technical details behind a generic fallback. */
export function notifyError(error: unknown, fallback: string = t.genericTechnicalError) {
  toast(formatUserFacingApiError(error, fallback), "error")
}

export function notifyAdminError(error: unknown, fallback: string = t.failedLoad) {
  const { title, description } = formatAdminApiError(error, fallback)
  toast(description ? `${title}\n${description}` : title, "error")
}

export function notifyUserMessage(message: string) {
  toast(message, "error")
}

export function notifyAdminMessage(title: string, description?: string) {
  toast(description ? `${title}\n${description}` : title, "error")
}
