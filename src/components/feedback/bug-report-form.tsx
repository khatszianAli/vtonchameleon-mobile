import { useState } from "react"
import { View } from "react-native"

import { Button } from "@/components/ui/button"
import { FieldLabel } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/context/auth-provider"
import { submitBugReport } from "@/lib/api/bug-reports"
import { t } from "@/lib/i18n/strings"
import { notifyError, notifySuccess } from "@/lib/notifications"

export function BugReportForm({ pagePath = "" }: { pagePath?: string }) {
  const { user } = useAuth()
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [pageUrl, setPageUrl] = useState(pagePath)
  const [email, setEmail] = useState(user?.email ?? "")
  const [submitting, setSubmitting] = useState(false)
  const valid = title.trim().length >= 3 && description.trim().length >= 10 && email.trim().length > 0
  const submit = async () => {
    setSubmitting(true)
    try {
      await submitBugReport({ title: title.trim(), description: description.trim(), page_url: pageUrl.trim() || undefined, email: email.trim() || undefined })
      notifySuccess(t.bugReportSuccess)
      setTitle("")
      setDescription("")
    } catch (err) {
      notifyError(err, t.bugReportFailed)
    } finally {
      setSubmitting(false)
    }
  }
  return (
    <View style={{ gap: 16 }}>
      <View>
        <FieldLabel>{t.bugReportTitleLabel}</FieldLabel>
        <Input value={title} onChangeText={setTitle} />
      </View>
      <View>
        <FieldLabel>{t.bugReportDescriptionLabel}</FieldLabel>
        <Input value={description} onChangeText={setDescription} multiline style={{ minHeight: 130, textAlignVertical: "top" }} />
      </View>
      <View>
        <FieldLabel>{t.bugReportPageUrlLabel}</FieldLabel>
        <Input value={pageUrl} onChangeText={setPageUrl} placeholder="/products/123" autoCapitalize="none" />
      </View>
      <View>
        <FieldLabel>{t.bugReportEmailLabel}</FieldLabel>
        <Input value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
      </View>
      <View style={{ flexDirection: "row" }}>
        <Button label={submitting ? t.saving : t.bugReportSubmit} disabled={submitting || !valid} onPress={() => void submit()} />
      </View>
    </View>
  )
}
