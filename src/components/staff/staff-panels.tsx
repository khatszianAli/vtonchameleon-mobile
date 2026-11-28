import { useQuery } from "@tanstack/react-query"
import { Bug, Flag, LayoutDashboard, Search, Users } from "lucide-react-native"
import { useState, type ReactNode } from "react"
import { ActivityIndicator, Pressable, Switch, View } from "react-native"

import { DashboardScreen, type DashboardNavItem } from "@/components/layout/dashboard-screen"
import { SectionCard } from "@/components/profile/profile-sections"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useRequireAuth } from "@/hooks/use-require-auth"
import { fetchAdminReports, fetchAdminUsers, patchAdminReport, patchAdminUserModeration, type AdminUserListItem } from "@/lib/api/admin"
import { fetchAdminBugReports, patchAdminBugReport, type BugReportStatus } from "@/lib/api/bug-reports"
import { isStaffRole } from "@/lib/auth/roles"
import { t } from "@/lib/i18n/strings"
import { notifyAdminError, notifySuccess } from "@/lib/notifications"
import { useAppTheme } from "@/theme/theme-provider"

export const MODERATOR_NAV = (): DashboardNavItem[] => [
  { href: "/moderator", label: t.navOverview, icon: LayoutDashboard },
  { href: "/moderator/reports", label: t.navReports, icon: Flag },
  { href: "/moderator/users", label: t.navUsers, icon: Users },
  { href: "/moderator/bug-reports", label: t.navBugReports, icon: Bug },
]

/** Staff layout + guard (site ModeratorGuard / DashboardLayout). */
export function StaffShell({ title, nav, children, refreshing, onRefresh }: { title: string; nav: DashboardNavItem[]; children: ReactNode; refreshing?: boolean; onRefresh?: () => void }) {
  const { ready, user } = useRequireAuth()
  return (
    <DashboardScreen title={title} subtitle={t.moderatorDashboardSubtitle} navItems={nav} refreshing={refreshing} onRefresh={onRefresh}>
      {!ready ? <ActivityIndicator /> : !isStaffRole(user?.role) ? <AppText size={14} muted>{t.staffAccessOnly}</AppText> : children}
    </DashboardScreen>
  )
}

function fmt(iso: string) {
  try {
    return new Date(iso).toLocaleString("ru-RU")
  } catch {
    return iso
  }
}

function Tabs<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const { colors } = useAppTheme()
  return (
    <View style={{ flexDirection: "row", borderRadius: 10, backgroundColor: colors.muted, padding: 4, marginBottom: 16 }}>
      {options.map((o) => (
        <Pressable key={o.value} onPress={() => onChange(o.value)} style={{ flex: 1, minHeight: 36, alignItems: "center", justifyContent: "center", borderRadius: 8, backgroundColor: value === o.value ? colors.background : "transparent" }}>
          <AppText size={13} weight="medium">
            {o.label}
          </AppText>
        </Pressable>
      ))}
    </View>
  )
}

export function ReportsPanel() {
  const { colors } = useAppTheme()
  const [tab, setTab] = useState<"pending" | "all">("pending")
  const [notes, setNotes] = useState<Record<number, string>>({})
  const reports = useQuery({ queryKey: ["admin-reports", tab], queryFn: () => fetchAdminReports(tab === "pending" ? "pending" : undefined, { limit: 50, offset: 0 }) })
  const act = async (id: number, status?: "resolved" | "dismissed") => {
    try {
      await patchAdminReport(id, { status, admin_notes: notes[id]?.trim() || undefined })
      notifySuccess(status === "resolved" ? t.reportMarkedResolved : status === "dismissed" ? t.reportDismissed : t.adminReportNotesSaved)
      await reports.refetch()
    } catch (err) {
      notifyAdminError(err, t.couldNotUpdateReport)
    }
  }
  return (
    <View>
      <Tabs value={tab} onChange={setTab} options={[{ value: "pending", label: t.underReview }, { value: "all", label: t.all }]} />
      {reports.isLoading ? <ActivityIndicator /> : null}
      <View style={{ gap: 12 }}>
        {(reports.data?.items ?? []).map((r) => (
          <SectionCard key={r.id}>
            <AppText size={14} weight="semibold">
              {r.reported_store.shop_name || r.reported_store.name} · {r.reason}
            </AppText>
            <AppText size={12} muted>
              {r.reporter.name} ({r.reporter.email}) · {fmt(r.created_at)} · {r.status}
            </AppText>
            {r.description ? <AppText size={14}>{r.description}</AppText> : null}
            <Input value={notes[r.id] ?? r.admin_notes ?? ""} onChangeText={(v) => setNotes((n) => ({ ...n, [r.id]: v }))} placeholder={t.adminReportNotesPlaceholder} multiline />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              <Button size="sm" variant="outline" label={t.adminSaveNotes} onPress={() => void act(r.id)} />
              {r.status === "pending" ? (
                <>
                  <Button size="sm" label={t.resolved} onPress={() => void act(r.id, "resolved")} />
                  <Button size="sm" variant="ghost" textColor={colors.destructive} label={t.dismiss} onPress={() => void act(r.id, "dismissed")} />
                </>
              ) : null}
            </View>
          </SectionCard>
        ))}
        {!reports.isLoading && (reports.data?.items.length ?? 0) === 0 ? <AppText size={14} muted>{t.noReports}</AppText> : null}
      </View>
    </View>
  )
}

const BUG_STATUSES: BugReportStatus[] = ["new", "in_progress", "resolved", "closed"]

export function BugReportsPanel({ canEdit }: { canEdit: boolean }) {
  const { colors } = useAppTheme()
  const reports = useQuery({ queryKey: ["admin-bug-reports"], queryFn: () => fetchAdminBugReports({ limit: 50, offset: 0 } as never) })
  const items = (reports.data as { items?: unknown[] } | undefined)?.items ?? (Array.isArray(reports.data) ? reports.data : [])
  return (
    <View style={{ gap: 12 }}>
      {reports.isLoading ? <ActivityIndicator /> : null}
      {(items as import("@/lib/api/bug-reports").BugReport[]).map((r) => (
        <SectionCard key={r.id}>
          <AppText size={14} weight="semibold">
            {r.title}
          </AppText>
          <AppText size={12} muted>
            {r.email} · {fmt(r.created_at)} {r.page_url ? `· ${r.page_url}` : ""}
          </AppText>
          <AppText size={14}>{r.description}</AppText>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {BUG_STATUSES.map((s) => (
              <Pressable
                key={s}
                disabled={!canEdit && s !== "in_progress" && s !== "resolved"}
                onPress={async () => {
                  try {
                    await patchAdminBugReport(r.id, { status: s })
                    notifySuccess(t.userSettingsSaved)
                    await reports.refetch()
                  } catch (err) {
                    notifyAdminError(err, t.couldNotSave)
                  }
                }}
                style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1, borderColor: r.status === s ? colors.primary : colors.border, backgroundColor: r.status === s ? colors.primary : "transparent" }}
              >
                <AppText size={12} color={r.status === s ? colors.primaryForeground : colors.foreground}>
                  {s}
                </AppText>
              </Pressable>
            ))}
          </View>
        </SectionCard>
      ))}
    </View>
  )
}

export function UsersPanel({ limitedMode }: { limitedMode: boolean }) {
  const { colors } = useAppTheme()
  const { user: me } = useAuth()
  const [search, setSearch] = useState("")
  const debounced = useDebouncedValue(search, 350)
  const users = useQuery({ queryKey: ["admin-users", debounced], queryFn: () => fetchAdminUsers(debounced || undefined, { limit: 50, offset: 0 }) })
  const [selected, setSelected] = useState<AdminUserListItem | null>(null)
  const [saving, setSaving] = useState(false)
  const moderate = async (payload: Parameters<typeof patchAdminUserModeration>[1], success: string) => {
    if (!selected) return
    setSaving(true)
    try {
      const updated = await patchAdminUserModeration(selected.id, payload)
      setSelected(updated)
      notifySuccess(success)
      await users.refetch()
    } catch (err) {
      notifyAdminError(err, t.couldNotSave)
    } finally {
      setSaving(false)
    }
  }
  return (
    <View>
      <AppText size={14} muted style={{ marginBottom: 12 }}>
        {t.usersModerationDesc ?? ""}
      </AppText>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 16 }}>
        <Search size={16} color={colors.mutedForeground} />
        <Input style={{ flex: 1 }} value={search} onChangeText={setSearch} placeholder={t.email} autoCapitalize="none" />
      </View>
      {users.isLoading ? <ActivityIndicator /> : null}
      <View style={{ gap: 8 }}>
        {(users.data?.items ?? []).map((u) => (
          <Pressable key={u.id} onPress={() => setSelected(u)} style={{ borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding: 12 }}>
            <AppText size={14} weight="semibold">
              {u.name || u.email} {u.shop_name ? `· ${u.shop_name}` : ""}
            </AppText>
            <AppText size={12} muted>
              {u.email} · {u.role} · {u.moderation_status} · {t.reportsCount(u.report_count)}
            </AppText>
          </Pressable>
        ))}
      </View>
      <Dialog open={selected != null} onClose={() => setSelected(null)} title={t.manageUser} description={selected ? `${selected.email} · ${selected.role}` : undefined}>
        {selected ? (
          <View style={{ gap: 14 }}>
            {limitedMode ? <AppText size={12} muted>{t.moderatorLimitedModerationHint}</AppText> : null}
            <AppText size={14} weight="semibold">
              {t.partialRestrictions}
            </AppText>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <AppText size={14} style={{ flex: 1 }}>
                {t.muteChatLabel}
              </AppText>
              <Switch disabled={saving} value={selected.is_chat_blocked} onValueChange={(v) => void moderate({ is_chat_blocked: v }, t.userSettingsSaved)} />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <AppText size={14} style={{ flex: 1 }}>
                {t.blockListingsLabel}
              </AppText>
              <Switch disabled={saving} value={selected.is_posting_blocked} onValueChange={(v) => void moderate({ is_posting_blocked: v }, t.userSettingsSaved)} />
            </View>
            {!limitedMode && selected.id !== me?.id ? (
              <View style={{ gap: 8 }}>
                <AppText size={14} weight="semibold">
                  {t.accountBan}
                </AppText>
                <Button variant="destructive" label={t.permanentBan} disabled={saving} onPress={() => void moderate({ permanent_ban: true }, t.permanentBanApplied)} />
                <Button variant="outline" label={t.liftRestrictions} disabled={saving} onPress={() => void moderate({ unban: true, is_chat_blocked: false, is_posting_blocked: false }, t.restrictionsLifted)} />
              </View>
            ) : null}
          </View>
        ) : null}
      </Dialog>
    </View>
  )
}
