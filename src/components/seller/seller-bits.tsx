import { Image } from "expo-image"
import { router } from "expo-router"
import { Flag, Info, MessageCircle, Store } from "lucide-react-native"
import { useState } from "react"
import { Pressable, View } from "react-native"

import { Button } from "@/components/ui/button"
import { Dialog, FieldLabel, OptionList } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { initiateChat } from "@/lib/api/chats"
import { buildTrackedContactUrl, openTrackedContact } from "@/lib/api/contact-redirect"
import { resolveAssetUrl } from "@/lib/api/http"
import { getReportReasonOptions, submitStoreReport, type ReportReason } from "@/lib/api/reports"
import { t } from "@/lib/i18n/strings"
import { sellerProfilePath } from "@/lib/navigation/seller-links"
import { notifyError, notifySuccess } from "@/lib/notifications"
import { contactDisplayLabel, contactIcon, resolveSellerContactLinks, type SellerContactLink } from "@/lib/seller-contact-platforms"
import { sellerDisplayName, type SellerProfile } from "@/lib/types/vton"
import { useAppTheme } from "@/theme/theme-provider"

export function SellerAvatar({ avatarUrl, size = 40 }: { avatarUrl?: string | null; size?: number }) {
  const { colors } = useAppTheme()
  const src = avatarUrl ? resolveAssetUrl(avatarUrl) : null
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: "hidden", backgroundColor: colors.muted, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" }}>
      {src ? <Image source={{ uri: src }} style={{ width: "100%", height: "100%" }} contentFit="cover" /> : <Store size={size * 0.3} color={colors.mutedForeground} strokeWidth={1.5} />}
    </View>
  )
}

const BRAND: Record<string, string> = { whatsapp: "#25D366", telegram: "#229ED9", instagram: "#c026d3" }

function ContactBadge({ link, sellerId, productId }: { link: SellerContactLink; sellerId: number; productId?: number | null }) {
  const { colors } = useAppTheme()
  const [opening, setOpening] = useState(false)
  const Icon = contactIcon(link.platform)
  const brand = BRAND[link.platform]
  const fg = brand ? "#ffffff" : colors.foreground
  return (
    <Pressable
      disabled={opening}
      onPress={async () => {
        setOpening(true)
        try {
          await openTrackedContact(buildTrackedContactUrl({ sellerId, link, productId }))
        } finally {
          setOpening(false)
        }
      }}
      style={{ height: 32, paddingHorizontal: 12, borderRadius: 6, flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: brand ?? "transparent", borderWidth: brand ? 0 : 1, borderColor: colors.border, opacity: opening ? 0.6 : 1 }}
    >
      <Icon size={16} color={fg} />
      <AppText size={14} weight="medium" color={fg}>
        {contactDisplayLabel(link)}
      </AppText>
    </Pressable>
  )
}

export function SellerContactBadges({ seller, productId }: { seller: SellerProfile; productId?: number | null }) {
  const links = resolveSellerContactLinks(seller)
  if (links.length === 0) return null
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {links.map((link) => (
        <ContactBadge key={link.id} link={link} sellerId={seller.id} productId={productId} />
      ))}
    </View>
  )
}

export function SellerContacts({ seller, productId, hideProfileLink }: { seller: SellerProfile; productId?: number | null; hideProfileLink?: boolean }) {
  const { colors } = useAppTheme()
  const name = sellerDisplayName(seller)
  const links = resolveSellerContactLinks(seller)
  const profileHref = sellerProfilePath(seller.id)
  if (links.length === 0 && !profileHref) return null
  return (
    <View style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding: 24, gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <SellerAvatar avatarUrl={seller.avatarUrl} />
        <View style={{ flex: 1 }}>
          <AppText size={16} weight="semibold">
            {t.sellerContacts}
          </AppText>
          <AppText size={14} muted>
            {name}
          </AppText>
        </View>
      </View>
      <SellerContactBadges seller={seller} productId={productId} />
      {!hideProfileLink && profileHref ? (
        <Pressable onPress={() => router.push(profileHref as never)}>
          <AppText size={14} weight="medium" color={colors.primary}>
            {t.viewSellerProfile}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  )
}

export function ChatWithSellerButton({ sellerId, productId, variant = "primary" }: { sellerId: number; productId: number; variant?: "primary" | "secondary" }) {
  const { colors } = useAppTheme()
  const { isAuthenticated } = useAuth()
  const [loading, setLoading] = useState(false)
  const secondary = variant === "secondary"
  const onPress = async () => {
    if (!isAuthenticated) {
      router.push({ pathname: "/login", params: { next: `/product/${productId}` } })
      return
    }
    setLoading(true)
    try {
      const { room_id } = await initiateChat({ seller_id: sellerId, product_id: productId })
      router.push({ pathname: "/chats/[roomId]", params: { roomId: String(room_id), product_id: String(productId) } })
    } catch (err) {
      notifyError(err, t.couldNotOpenChat)
    } finally {
      setLoading(false)
    }
  }
  return (
    <Pressable
      disabled={loading}
      onPress={() => void onPress()}
      style={({ pressed }) => ({
        minHeight: 48,
        borderRadius: secondary ? 12 : 6,
        borderWidth: secondary ? 2 : 0,
        borderColor: colors.border,
        backgroundColor: secondary ? colors.background : "#0891b2",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        opacity: loading ? 0.6 : pressed ? 0.85 : 1,
      })}
    >
      <MessageCircle size={16} color={secondary ? colors.foreground : "#ffffff"} />
      <AppText size={14} weight="semibold" color={secondary ? colors.foreground : "#ffffff"}>
        {loading ? t.openingChat : t.messageSeller}
      </AppText>
    </Pressable>
  )
}

export function DeliveryInfoAlert() {
  const { isDark } = useAppTheme()
  return (
    <View style={{ flexDirection: "row", gap: 12, borderRadius: 8, borderWidth: 1, borderColor: isDark ? "rgba(22,78,99,0.5)" : "rgba(165,243,252,0.8)", backgroundColor: isDark ? "rgba(8,51,68,0.3)" : "rgba(236,254,255,0.8)", padding: 16 }}>
      <Info size={16} color={isDark ? "#22d3ee" : "#0e7490"} style={{ marginTop: 2 }} />
      <AppText size={14} color={isDark ? "#e5e5e5" : "#262626"} style={{ flex: 1 }}>
        {t.deliveryDisclaimer}
      </AppText>
    </View>
  )
}

export function ReportSellerDialog({ sellerId, productId }: { sellerId: number; productId?: number }) {
  const { colors } = useAppTheme()
  const { isAuthenticated } = useAuth()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState<ReportReason | "">("")
  const [description, setDescription] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const close = () => {
    setOpen(false)
    setReason("")
    setDescription("")
    setFormError(null)
  }
  const submit = async () => {
    if (!isAuthenticated) {
      router.push({ pathname: "/login", params: { next: productId ? `/product/${productId}` : `/sellers/${sellerId}` } })
      return
    }
    if (!reason) {
      setFormError(t.selectReportReason)
      return
    }
    setSubmitting(true)
    try {
      await submitStoreReport({ reported_store_id: sellerId, reason, description: description.trim() || null })
      notifySuccess(t.reportSubmittedProfile)
      close()
    } catch (err) {
      notifyError(err, t.couldNotSubmitReport)
    } finally {
      setSubmitting(false)
    }
  }
  return (
    <>
      <Pressable onPress={() => setOpen(true)} style={{ height: 32, paddingHorizontal: 8, flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Flag size={14} color={colors.mutedForeground} />
        <AppText size={12} muted>
          {t.report}
        </AppText>
      </Pressable>
      <Dialog
        open={open}
        onClose={close}
        title={t.reportSellerTitle}
        description={t.reportSellerDesc}
        footer={
          <>
            <Button variant="destructive" label={submitting ? t.sending : t.submit} loading={submitting} onPress={() => void submit()} fullWidth />
            <Button variant="outline" label={t.cancel} onPress={close} fullWidth />
          </>
        }
      >
        <View>
          <FieldLabel>{t.reason}</FieldLabel>
          <OptionList value={reason} options={getReportReasonOptions()} onChange={(v) => setReason(v)} />
        </View>
        <View>
          <FieldLabel>{t.detailsOptional}</FieldLabel>
          <Input value={description} onChangeText={setDescription} placeholder={t.brieflyDescribe} multiline style={{ minHeight: 96, textAlignVertical: "top" }} />
        </View>
        {formError ? (
          <AppText size={14} color={colors.destructive}>
            {formError}
          </AppText>
        ) : null}
      </Dialog>
    </>
  )
}
