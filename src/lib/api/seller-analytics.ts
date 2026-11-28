import { apiHeaders, getApiBase, ensureOk } from "@/lib/api/http"

export type SellerAnalyticsPeriod = "7d" | "30d" | "90d" | "all"
export type AnalyticsLevel = "basic" | "funnel" | "full"
export type UpgradeTier = "growth" | "pro" | "boost" | "premium"

export interface SellerAnalyticsAccess {
  tier: string
  analytics_level: AnalyticsLevel
  allowed_periods: SellerAnalyticsPeriod[]
  funnel_available: boolean
  upgrade_required_for: UpgradeTier | null
  funnel_product_limit: number
  insights_available: boolean
  insights_advanced_available: boolean
  insights_limit: number
  market_insights_available: boolean
  upgrade_required_for_market_insights: "pro" | "premium" | null
  assistant_available: boolean
  assistant_advanced_available: boolean
  assistant_market_available: boolean
  upgrade_required_for_assistant_market: "pro" | "premium" | null
}

export type PricePosition = "below_market" | "near_market" | "above_market"

export interface PricePositioningItem {
  product_id: number
  product_name: string
  product_price: string
  market_avg_price: string
  market_min_price: string
  market_max_price: string
  difference_percent: number
  position: PricePosition
  sample_size: number
  recommendation: string
}

export interface CategoryTrendItem {
  category: string
  signal_count: number
  growth_percent: number | null
  top_signal: string
  recommendation: string
}

export interface PopularAttributeItem {
  label: string
  signal_count: number
  growth_percent: number | null
}

export interface CityOpportunityItem {
  city: string
  category: string
  signal_count: number
  seller_product_count: number
  recommendation: string
}

export interface MarketInsights {
  price_positioning: PricePositioningItem[]
  category_trends: CategoryTrendItem[]
  popular_colors: PopularAttributeItem[]
  popular_sizes: PopularAttributeItem[]
  city_opportunities: CityOpportunityItem[]
}

export type InsightSeverity = "high" | "medium" | "low"
export type InsightScope = "store" | "product"

export interface SellerInsight {
  id: string
  scope: InsightScope
  severity: InsightSeverity
  title: string
  description: string
  recommendation: string
  product_id: number | null
  product_name: string | null
  product_image_url: string | null
  cta_label: string | null
  cta_href: string | null
  cta_target: string | null
}

export interface SellerOverviewKpis {
  active_products: number
  total_views: number
  favorites: number
  try_ons: number
  messages: number
  contact_clicks: number
  followers: number
  new_products: number
}

export interface ContactPlatformStat {
  platform: string
  label: string
  clicks: number
}

export interface ProductFunnel {
  views: number
  favorites: number
  messages: number
  try_ons: number
  contact_clicks: number
  favorite_rate: number | null
  message_rate: number | null
  try_on_rate: number | null
  contact_rate: number | null
}

export interface FunnelProduct {
  id: number
  name: string
  image_url: string
  price: string
  currency: string
  views: number
  favorites: number
  messages: number
  try_ons: number
  contact_clicks: number
  favorite_rate: number | null
  message_rate: number | null
  try_on_rate: number | null
  contact_rate: number | null
  quality_score: number | null
}

export interface PopularProduct {
  id: number
  name: string
  image_url: string
  price: string
  currency: string
  views: number
  favorites: number
  try_ons: number
  messages: number
  contact_clicks: number
  is_active: boolean
  stock: number
}

export type AssistantPriority = "high" | "medium" | "low"

export interface AssistantWeeklyAction {
  id: string
  priority: AssistantPriority
  title: string
  reason: string
  action: string
  cta_label: string | null
  cta_href: string | null
  cta_target: string | null
  product_id: number | null
  product_name: string | null
}

export interface SellerAssistant {
  summary: string
  weekly_plan: AssistantWeeklyAction[]
  focus_areas: string[]
  profile: Record<string, unknown> | null
}

export interface SellerOverview {
  period: SellerAnalyticsPeriod
  access: SellerAnalyticsAccess
  kpis: SellerOverviewKpis
  popular_products: PopularProduct[]
  funnel: ProductFunnel | null
  funnel_products: FunnelProduct[]
  contact_platform_stats: ContactPlatformStat[]
  insights: SellerInsight[]
  market_insights: MarketInsights
  assistant: SellerAssistant
}

export const ALL_ANALYTICS_PERIODS: SellerAnalyticsPeriod[] = [
  "7d",
  "30d",
  "90d",
  "all",
]

export function defaultAccessFallback(): SellerAnalyticsAccess {
  return {
    tier: "start",
    analytics_level: "basic",
    allowed_periods: ["7d"],
    funnel_available: false,
    upgrade_required_for: "growth",
    funnel_product_limit: 0,
    insights_available: true,
    insights_advanced_available: false,
    insights_limit: 3,
    market_insights_available: false,
    upgrade_required_for_market_insights: "pro",
    assistant_available: true,
    assistant_advanced_available: false,
    assistant_market_available: false,
    upgrade_required_for_assistant_market: "pro",
  }
}

export function defaultSellerAssistant(): SellerAssistant {
  return {
    summary: "",
    weekly_plan: [],
    focus_areas: [],
    profile: null,
  }
}

export function defaultMarketInsights(): MarketInsights {
  return {
    price_positioning: [],
    category_trends: [],
    popular_colors: [],
    popular_sizes: [],
    city_opportunities: [],
  }
}

export async function fetchSellerOverview(
  period?: SellerAnalyticsPeriod,
): Promise<SellerOverview> {
  const params = new URLSearchParams()
  if (period) params.set("period", period)
  const qs = params.toString()
  const res = await fetch(
    `${getApiBase()}/api/seller/overview${qs ? `?${qs}` : ""}`,
    {
      headers: apiHeaders(),
      cache: "no-store",
    },
  )
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export function sellerOverviewHasActivity(overview: SellerOverview): boolean {
  const { kpis } = overview
  return (
    kpis.active_products > 0 ||
    kpis.total_views > 0 ||
    kpis.favorites > 0 ||
    kpis.try_ons > 0 ||
    kpis.messages > 0 ||
    kpis.contact_clicks > 0 ||
    kpis.followers > 0 ||
    kpis.new_products > 0 ||
    overview.popular_products.length > 0
  )
}

export function defaultPeriodForAccess(
  access: SellerAnalyticsAccess,
): SellerAnalyticsPeriod {
  if (access.allowed_periods.includes("30d")) return "30d"
  return access.allowed_periods[access.allowed_periods.length - 1] ?? "7d"
}
