import { useQuery } from "@tanstack/react-query"
import { Image } from "expo-image"
import { router, type Href } from "expo-router"
import { CheckCircle2, ChevronDown, ChevronUp, Circle, ClipboardList, Lock } from "lucide-react-native"
import { useEffect, useState, type ReactNode } from "react"
import { Pressable, View } from "react-native"

import { SellerShell } from "@/components/seller/seller-shell"
import { AdminOverview } from "@/components/staff/admin-overview"
import { useAuth } from "@/context/auth-provider"
import { isPlatformAdminRole } from "@/lib/auth/roles"
import { AppText } from "@/components/ui/text"
import { resolveAssetUrl } from "@/lib/api/http"
import { fetchManageProducts } from "@/lib/api/products"
import {
  ALL_ANALYTICS_PERIODS,
  defaultMarketInsights,
  defaultPeriodForAccess,
  defaultSellerAssistant,
  fetchSellerOverview,
  sellerOverviewHasActivity,
  type SellerAnalyticsPeriod,
} from "@/lib/api/seller-analytics"
import { fetchSellerSettings } from "@/lib/api/seller-settings"
import { formatProductPrice } from "@/lib/currency"
import { t } from "@/lib/i18n/strings"
import { buildSellerProfileCompleteness } from "@/lib/seller-profile-completeness"
import { useAppTheme } from "@/theme/theme-provider"

const PERIOD_LABEL: Record<SellerAnalyticsPeriod, () => string> = {
  "7d": () => t.sellerPeriod7d,
  "30d": () => t.sellerPeriod30d,
  "90d": () => t.sellerPeriod90d,
  all: () => t.sellerPeriodAll,
}

function Section({ title, description, preview, defaultOpen, children }: { title: string; description?: string; preview?: ReactNode; defaultOpen?: boolean; children: ReactNode }) {
  const { colors } = useAppTheme()
  const [open, setOpen] = useState(Boolean(defaultOpen))
  return (
    <View style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding: 12, gap: 12 }}>
      <Pressable onPress={() => setOpen((v) => !v)} style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <AppText size={16} weight="semibold">
            {title}
          </AppText>
          {!open && description ? (
            <AppText size={12} muted style={{ marginTop: 2 }}>
              {description}
            </AppText>
          ) : null}
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <AppText size={14} weight="medium" color={colors.primary}>
            {open ? t.overviewSectionCollapse : t.overviewSectionExpand}
          </AppText>
          {open ? <ChevronUp size={16} color={colors.primary} /> : <ChevronDown size={16} color={colors.primary} />}
        </View>
      </Pressable>
      {open ? children : preview}
    </View>
  )
}

function Stat({ label, value }: { label: string; value: number | string }) {
  const { colors } = useAppTheme()
  return (
    <View style={{ flexBasis: "30%", flexGrow: 1, borderRadius: 8, backgroundColor: colors.muted, paddingHorizontal: 10, paddingVertical: 8 }}>
      <AppText size={11} muted numberOfLines={1}>
        {label}
      </AppText>
      <AppText size={18} weight="bold">
        {String(value)}
      </AppText>
    </View>
  )
}

function Checklist({ completeness }: { completeness: NonNullable<ReturnType<typeof buildSellerProfileCompleteness>> }) {
  const { colors } = useAppTheme()
  const [open, setOpen] = useState(false)
  const next = completeness.items.find((i) => !i.completed && !i.optional) ?? completeness.items.find((i) => !i.completed)
  return (
    <View style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding: 16, gap: 12 }}>
      <Pressable onPress={() => setOpen((v) => !v)} style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(8,145,178,0.1)", alignItems: "center", justifyContent: "center" }}>
          <ClipboardList size={18} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText size={16} weight="semibold">
            {t.checklistTitle}
          </AppText>
          <AppText size={14} weight="medium" style={{ marginTop: 4 }}>
            {t.checklistProgressLabel(completeness.percent)}
          </AppText>
          <AppText size={12} muted>
            {t.checklistProgress(completeness.requiredCompleted, completeness.requiredTotal)}
          </AppText>
        </View>
        {open ? <ChevronUp size={18} color={colors.foreground} /> : <ChevronDown size={18} color={colors.foreground} />}
      </Pressable>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.muted, overflow: "hidden" }}>
        <View style={{ width: `${completeness.percent}%`, height: "100%", backgroundColor: colors.primary }} />
      </View>
      {open ? (
        <>
          <AppText size={12} muted>
            {t.checklistSubtitle}
          </AppText>
          {completeness.items.map((item) => (
            <Pressable key={item.id} disabled={item.completed} onPress={() => router.push(item.href as Href)} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              {item.completed ? <CheckCircle2 size={18} color={colors.primary} /> : <Circle size={18} color={colors.mutedForeground} />}
              <AppText size={14} style={{ flex: 1, textDecorationLine: item.completed ? "line-through" : "none" }} muted={item.completed}>
                {item.label}
                {item.optional ? ` · ${t.optional}` : ""}
              </AppText>
              {!item.completed ? (
                <AppText size={12} weight="medium" color={colors.primary}>
                  {item.ctaLabel}
                </AppText>
              ) : null}
            </Pressable>
          ))}
        </>
      ) : next ? (
        <View style={{ gap: 6 }}>
          <AppText size={12} muted>
            {t.checklistNextStep}
          </AppText>
          <Pressable onPress={() => router.push(next.href as Href)} style={{ height: 36, borderRadius: 6, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" }}>
            <AppText size={14} weight="semibold" color={colors.primaryForeground}>
              {next.ctaLabel}
            </AppText>
          </Pressable>
        </View>
      ) : null}
    </View>
  )
}

/** /admin for sellers — onboarding checklist + analytics overview (site SellerOverviewContent). */
export default function AdminIndexScreen() {
  const { user } = useAuth()
  if (isPlatformAdminRole(user?.role)) return <AdminOverview />
  return <SellerOverviewScreen />
}

function SellerOverviewScreen() {
  const { colors } = useAppTheme()
  const [period, setPeriod] = useState<SellerAnalyticsPeriod | null>(null)
  const checklist = useQuery({
    queryKey: ["seller-checklist"],
    queryFn: async () => {
      const [products, settings] = await Promise.all([fetchManageProducts(), fetchSellerSettings()])
      return buildSellerProfileCompleteness(settings, products.length)
    },
  })
  const overview = useQuery({ queryKey: ["seller-overview", period], queryFn: () => fetchSellerOverview(period ?? undefined) })
  useEffect(() => {
    if (overview.data && !period) setPeriod(defaultPeriodForAccess(overview.data.access))
  }, [overview.data, period])
  const data = overview.data
  const completeness = checklist.data

  return (
    <SellerShell refreshing={overview.isRefetching} onRefresh={() => { void overview.refetch(); void checklist.refetch() }}>
      <View style={{ gap: 16 }}>
        {completeness ? <Checklist completeness={completeness} /> : null}

        {overview.isLoading ? (
          <AppText size={14} muted>
            {t.loading}
          </AppText>
        ) : data ? (
          <>
            {!sellerOverviewHasActivity(data) ? (
              <View style={{ borderRadius: 12, borderWidth: 1, borderStyle: "dashed", borderColor: colors.border, padding: 24 }}>
                <AppText size={14} muted>
                  {t.sellerOverviewEmpty}
                </AppText>
              </View>
            ) : null}
            <Section
              title={t.sellerOverviewMetrics}
              defaultOpen
              preview={
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Stat label={t.sellerKpiActiveProducts} value={data.kpis.active_products} />
                  <Stat label={t.sellerKpiFollowers} value={data.kpis.followers} />
                  <Stat label={t.sellerKpiProductsAdded} value={data.kpis.new_products} />
                </View>
              }
            >
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {ALL_ANALYTICS_PERIODS.map((p) => {
                  const allowed = data.access.allowed_periods.includes(p)
                  const active = period === p
                  return (
                    <Pressable key={p} disabled={!allowed} onPress={() => setPeriod(p)} style={{ height: 32, paddingHorizontal: 12, borderRadius: 6, flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.primary : "transparent", opacity: allowed ? 1 : 0.5 }}>
                      <AppText size={14} weight="medium" color={active ? colors.primaryForeground : colors.foreground}>
                        {PERIOD_LABEL[p]()}
                      </AppText>
                      {!allowed ? <Lock size={13} color={colors.mutedForeground} /> : null}
                    </Pressable>
                  )
                })}
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                <Stat label={t.sellerKpiActiveProducts} value={data.kpis.active_products} />
                <Stat label={t.sellerKpiViews} value={data.kpis.total_views} />
                <Stat label={t.sellerKpiFavorites} value={data.kpis.favorites} />
                <Stat label={t.sellerKpiMessages} value={data.kpis.messages} />
                <Stat label={t.sellerKpiContactClicks} value={data.kpis.contact_clicks} />
                <Stat label={t.sellerKpiTryOns} value={data.kpis.try_ons} />
                <Stat label={t.sellerKpiFollowers} value={data.kpis.followers} />
                <Stat label={t.sellerKpiProductsAdded} value={data.kpis.new_products} />
              </View>
            </Section>
            <Section title={t.sellerAssistantTitle} description={t.sellerAssistantDesc} preview={<AppText size={14} muted numberOfLines={2}>{(data.assistant ?? defaultSellerAssistant()).summary}</AppText>}>
              <AppText size={14}>{(data.assistant ?? defaultSellerAssistant()).summary}</AppText>
            </Section>
            <Section title={t.sellerTopProducts} description={t.sellerTopProductsDesc} preview={<Stat label={t.tableProduct} value={data.popular_products.length} />}>
              {data.popular_products.map((p) => (
                <Pressable key={p.id} onPress={() => router.push(`/product/${p.id}`)} style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
                  <View style={{ width: 44, height: 44, borderRadius: 6, overflow: "hidden", backgroundColor: "#fff", borderWidth: 1, borderColor: colors.border }}>
                    {p.image_url ? <Image source={{ uri: resolveAssetUrl(p.image_url) }} style={{ width: "100%", height: "100%" }} contentFit="cover" /> : null}
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppText size={14} weight="medium" numberOfLines={1}>
                      {p.name}
                    </AppText>
                    <AppText size={12} muted>
                      {formatProductPrice(Number(p.price), p.currency)} · 👁 {p.views} · ♥ {p.favorites} · ✨ {p.try_ons}
                    </AppText>
                  </View>
                </Pressable>
              ))}
            </Section>
            <Section title={t.sellerInsightsTitle} description={t.sellerInsightsDesc} preview={<Stat label={t.sellerInsightsCountLabel} value={(data.insights ?? []).length} />}>
              {(data.insights ?? []).map((insight) => (
                <View key={insight.id} style={{ borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 4 }}>
                  <AppText size={14} weight="semibold">
                    {insight.title}
                  </AppText>
                  <AppText size={13} muted>
                    {insight.description}
                  </AppText>
                  <AppText size={13} color={colors.primary}>
                    {insight.recommendation}
                  </AppText>
                </View>
              ))}
            </Section>
            <Section title={t.sellerMarketInsightsTitle} description={t.sellerMarketInsightsDesc} preview={<AppText size={14} muted numberOfLines={2}>{t.sellerMarketInsightsDesc}</AppText>}>
              {(() => {
                const m = data.market_insights ?? defaultMarketInsights()
                const rows: string[] = [
                  ...m.category_trends.map((c) => `${c.category}: ${c.recommendation}`),
                  ...m.city_opportunities.map((c) => `${c.city} · ${c.category}: ${c.recommendation}`),
                  ...(m.popular_colors.length ? [`🎨 ${m.popular_colors.map((c) => c.label).join(", ")}`] : []),
                  ...(m.popular_sizes.length ? [`📏 ${m.popular_sizes.map((c) => c.label).join(", ")}`] : []),
                ]
                return rows.length ? (
                  rows.map((row) => (
                    <AppText key={row} size={13}>
                      • {row}
                    </AppText>
                  ))
                ) : (
                  <AppText size={14} muted>
                    {t.sellerMarketInsightsDesc}
                  </AppText>
                )
              })()}
            </Section>
            <Section
              title={t.sellerFunnelTitle}
              description={t.sellerFunnelDesc}
              preview={data.funnel ? <View style={{ flexDirection: "row", gap: 8 }}><Stat label={t.sellerKpiViews} value={data.funnel.views} /><Stat label={t.sellerKpiTryOns} value={data.funnel.try_ons} /></View> : <AppText size={14} muted>{t.sellerFunnelLockedDesc}</AppText>}
            >
              {data.funnel ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  <Stat label={t.sellerKpiViews} value={data.funnel.views} />
                  <Stat label={t.sellerKpiFavorites} value={data.funnel.favorites} />
                  <Stat label={t.sellerKpiMessages} value={data.funnel.messages} />
                  <Stat label={t.sellerKpiTryOns} value={data.funnel.try_ons} />
                  <Stat label={t.sellerKpiContactClicks} value={data.funnel.contact_clicks} />
                </View>
              ) : (
                <AppText size={14} muted>
                  {t.sellerFunnelLockedDesc}
                </AppText>
              )}
            </Section>
            <Section title={t.sellerContactLeadsTitle} description={t.sellerContactLeadsDesc} preview={<Stat label={t.sellerKpiContactClicks} value={data.kpis.contact_clicks} />}>
              {data.contact_platform_stats.map((s) => (
                <View key={s.platform} style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <AppText size={14}>{s.label}</AppText>
                  <AppText size={14} weight="semibold">
                    {s.clicks}
                  </AppText>
                </View>
              ))}
            </Section>
          </>
        ) : null}
      </View>
    </SellerShell>
  )
}
