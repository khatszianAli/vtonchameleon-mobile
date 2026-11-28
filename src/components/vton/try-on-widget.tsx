import { Image } from "expo-image"
import { router, useLocalSearchParams } from "expo-router"
import { Camera, CheckCircle, ChevronRight, Info, RotateCcw, ShieldCheck, Sparkles, User } from "lucide-react-native"
import { useCallback, useEffect, useRef, useState } from "react"
import { ActivityIndicator, Pressable, View } from "react-native"

import { Button } from "@/components/ui/button"
import { AppText } from "@/components/ui/text"
import { SelfieUploadDialog } from "@/components/vton/selfie-picker"
import { useAuth } from "@/context/auth-provider"
import { useVton } from "@/context/vton-provider"
import { resolveAssetUrl } from "@/lib/api/http"
import { t } from "@/lib/i18n/strings"
import { TRY_ON_TASK_QUERY } from "@/lib/product-routes"
import type { GarmentCategory } from "@/lib/types/vton"
import { DEFAULT_TRY_ON_SIZE } from "@/lib/vton/default-try-on-size"
import { extractGarmentCategory } from "@/lib/vton/garment-utils"
import { useAppTheme } from "@/theme/theme-provider"

export function TryOnSavePreference() {
  const { colors, isDark } = useAppTheme()
  const { saveTryOnToHistory, setSaveTryOnToHistory, photoProcessingConsent, setPhotoProcessingConsent } = useVton()
  const consentBorder = photoProcessingConsent ? "rgba(16,185,129,0.7)" : isDark ? "rgba(252,211,77,0.8)" : "#d97706"
  const consentBg = photoProcessingConsent ? "rgba(16,185,129,0.1)" : isDark ? "rgba(69,26,3,0.3)" : "#fffbeb"
  const consentFg = photoProcessingConsent ? colors.foreground : isDark ? "#fffbeb" : "#451a03"
  const radio = (value: boolean, label: string) => (
    <Pressable onPress={() => setSaveTryOnToHistory(value)} style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
      <View style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 1, borderColor: colors.primary, alignItems: "center", justifyContent: "center", marginTop: 2 }}>
        {saveTryOnToHistory === value ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary }} /> : null}
      </View>
      <AppText size={14} style={{ flex: 1 }}>
        {label}
      </AppText>
    </Pressable>
  )
  return (
    <View style={{ borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: isDark ? "rgba(39,39,42,0.6)" : "rgba(255,255,255,0.6)", padding: 12, marginBottom: 16 }}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: photoProcessingConsent }}
        onPress={() => setPhotoProcessingConsent(!photoProcessingConsent)}
        style={{ flexDirection: "row", alignItems: "flex-start", gap: 12, borderRadius: 8, borderWidth: 2, borderColor: consentBorder, backgroundColor: consentBg, padding: 12 }}
      >
        <View
          style={{
            width: 24,
            height: 24,
            borderRadius: 6,
            borderWidth: 2,
            borderColor: photoProcessingConsent ? "#047857" : isDark ? "#fde68a" : "#78350f",
            backgroundColor: photoProcessingConsent ? "#059669" : isDark ? "#0a0a0a" : "#ffffff",
            alignItems: "center",
            justifyContent: "center",
            marginTop: 2,
          }}
        >
          {photoProcessingConsent ? <AppText size={14} weight="bold" color="#fff">✓</AppText> : null}
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <ShieldCheck size={16} color={consentFg} />
            <AppText size={14} weight="bold" color={consentFg} style={{ flex: 1 }}>
              {t.tryOnPhotoConsentTitle}
            </AppText>
          </View>
          <AppText size={12} color={consentFg} style={{ marginTop: 4, opacity: 0.8 }}>
            {t.tryOnPhotoConsentLabel}
          </AppText>
        </View>
      </Pressable>
      <AppText size={12} weight="semibold" style={{ marginTop: 12 }}>
        {t.tryOnSavePreferenceTitle}
      </AppText>
      <AppText size={11} muted style={{ marginTop: 4 }}>
        {t.tryOnSavePreferenceHint}
      </AppText>
      <View style={{ marginTop: 12, gap: 10 }}>
        {radio(false, t.tryOnSavePreferenceNo)}
        {radio(true, t.tryOnSavePreferenceYes)}
      </View>
    </View>
  )
}

const USER_TIP_KEYS = [
  "tryOnPhotoGuideTipFullBody",
  "tryOnPhotoGuideTipStanding",
  "tryOnPhotoGuideTipOnePerson",
  "tryOnPhotoGuideTipLighting",
  "tryOnPhotoGuideTipBackground",
  "tryOnPhotoGuideTipSharp",
  "tryOnPhotoGuideTipFitted",
] as const

export function TryOnPhotoGuide({ showGarmentNote = true }: { showGarmentNote?: boolean }) {
  const { colors } = useAppTheme()
  return (
    <View style={{ marginTop: 12, borderRadius: 8, borderWidth: 1, borderColor: "rgba(8,145,178,0.2)", backgroundColor: "rgba(8,145,178,0.05)", padding: 16, flexDirection: "row", gap: 12 }}>
      <Info size={16} color={colors.primary} style={{ marginTop: 2 }} />
      <View style={{ flex: 1 }}>
        <AppText size={14} weight="medium">
          {t.tryOnPhotoGuideTitle}
        </AppText>
        <AppText size={14} muted style={{ marginTop: 4 }}>
          {t.tryOnPhotoGuideIntro}
        </AppText>
        <View style={{ marginTop: 8, gap: 6 }}>
          {USER_TIP_KEYS.map((key) => (
            <View key={key} style={{ flexDirection: "row", gap: 8, alignItems: "flex-start" }}>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary, marginTop: 8 }} />
              <AppText size={14} muted style={{ flex: 1 }}>
                {t[key]}
              </AppText>
            </View>
          ))}
        </View>
        {showGarmentNote ? (
          <AppText size={14} muted style={{ marginTop: 10 }}>
            {t.tryOnPhotoGuideGarmentNote}
          </AppText>
        ) : null}
      </View>
    </View>
  )
}

export function MagicShimmerLoader({ title = t.creatingYourLook, subtitle = t.tryOnCloudProcessingHint }: { title?: string; subtitle?: string }) {
  const { colors } = useAppTheme()
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(8,145,178,0.06)", padding: 16, gap: 12 }}>
      <ActivityIndicator color={colors.primary} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Sparkles size={20} color={colors.primary} />
        <AppText size={14} weight="semibold">
          {title}
        </AppText>
      </View>
      <AppText size={12} muted align="center">
        {subtitle}
      </AppText>
    </View>
  )
}

function DemoBeforeAfter({ beforeUrl, afterUrl }: { beforeUrl: string; afterUrl: string }) {
  const tag = (label: string, right: boolean, bg: string) => (
    <View style={{ position: "absolute", top: 8, [right ? "right" : "left"]: 8, borderRadius: 6, backgroundColor: bg, paddingHorizontal: 8, paddingVertical: 4 }}>
      <AppText size={10} weight="bold" color="#fff" style={{ textTransform: "uppercase", letterSpacing: 1 }}>
        {label}
      </AppText>
    </View>
  )
  return (
    <View style={{ flex: 1, flexDirection: "row" }}>
      <View style={{ flex: 1, borderRightWidth: 1, borderRightColor: "rgba(255,255,255,0.2)" }}>
        <Image source={{ uri: beforeUrl }} style={{ flex: 1 }} contentFit="cover" />
        {tag(t.before, false, "rgba(0,0,0,0.55)")}
      </View>
      <View style={{ flex: 1 }}>
        <Image source={{ uri: afterUrl }} style={{ flex: 1 }} contentFit="cover" />
        {tag(`${t.after} · AI`, true, "#0891b2")}
      </View>
    </View>
  )
}

export interface TryOnWidgetProps {
  productImage: string
  productName: string
  garmentCategory?: GarmentCategory
  colorName?: string
  productId?: number
  isDemoTryOn?: boolean
  hideSavePreference?: boolean
  onTryOnStart?: () => void
  onTryOnSuccess?: () => void
}

/** Virtual fitting room card (site TryOnWidget). */
export function TryOnWidget({
  productImage,
  productName,
  garmentCategory,
  colorName,
  productId,
  isDemoTryOn = false,
  hideSavePreference = false,
  onTryOnStart,
  onTryOnSuccess,
}: TryOnWidgetProps) {
  const { colors } = useAppTheme()
  const params = useLocalSearchParams<Record<string, string>>()
  const { isAuthenticated } = useAuth()
  const [selfieOpen, setSelfieOpen] = useState(false)
  const {
    humanSelfie,
    isProcessing,
    tryOnResultUrl,
    tryOnDemoResult,
    getCompletedTryOnResult,
    isTryOnProcessingForProduct,
    isRestoringTryOnResult,
    getTryOnRestoreError,
    restoreTryOnResult,
    runTryOn,
    resetTryOnResult,
    requireSelfie,
  } = useVton()
  const taskId = params[TRY_ON_TASK_QUERY]?.trim() || null
  const resolvedCategory = extractGarmentCategory(null, garmentCategory)
  const productResult = productId ? getCompletedTryOnResult(productId) : null
  const productIsProcessing = isTryOnProcessingForProduct(productId)
  const productIsRestoring = productId ? isRestoringTryOnResult(productId) : false
  const restoreError = productId ? getTryOnRestoreError(productId) : null

  useEffect(() => {
    if (!productId || !taskId) return
    void restoreTryOnResult({ taskId, productId, size: DEFAULT_TRY_ON_SIZE, category: resolvedCategory, colorName })
  }, [colorName, productId, resolvedCategory, restoreTryOnResult, taskId])

  const handleStartTryOn = useCallback(async () => {
    if (!isAuthenticated) {
      router.push({ pathname: "/login", params: { next: productId ? `/product/${productId}` : "/dressing-room" } })
      return
    }
    onTryOnStart?.()
    if (isDemoTryOn) {
      await runTryOn({ garmentImageUrl: productImage, garmentName: productName, size: DEFAULT_TRY_ON_SIZE, category: resolvedCategory, productId, colorName, demoMode: true })
      return
    }
    if (!requireSelfie()) {
      setSelfieOpen(true)
      return
    }
    await runTryOn({ garmentImageUrl: productImage, garmentName: productName, size: DEFAULT_TRY_ON_SIZE, category: resolvedCategory, productId, colorName })
  }, [isAuthenticated, isDemoTryOn, onTryOnStart, productId, requireSelfie, runTryOn, productImage, productName, resolvedCategory, colorName])

  const handleReset = useCallback(() => {
    resetTryOnResult(productId)
    if (productId && taskId) router.setParams({ [TRY_ON_TASK_QUERY]: undefined } as never)
  }, [productId, resetTryOnResult, taskId])

  const resultUrl = productId ? productResult?.resultUrl : tryOnResultUrl
  const displayResult = resultUrl ? resolveAssetUrl(resultUrl) : null
  const displayDemo = tryOnDemoResult?.productId === (productId ?? null) ? tryOnDemoResult : null
  const showLoader = productIsProcessing || productIsRestoring

  const successLogged = useRef(false)
  useEffect(() => {
    if (!onTryOnSuccess) return
    if (!displayResult && !displayDemo) {
      successLogged.current = false
      return
    }
    if (successLogged.current) return
    successLogged.current = true
    onTryOnSuccess()
  }, [displayResult, displayDemo, onTryOnSuccess])

  const resetButton = (
    <Pressable
      onPress={handleReset}
      style={{ height: 40, borderRadius: 6, backgroundColor: colors.secondary, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}
    >
      <RotateCcw size={16} color={colors.secondaryForeground} />
      <AppText size={14} weight="semibold" color={colors.secondaryForeground}>
        {t.tryAgain}
      </AppText>
    </Pressable>
  )

  return (
    <View style={{ borderRadius: 8, borderWidth: 2, borderColor: "rgba(8,145,178,0.2)", backgroundColor: "rgba(8,145,178,0.05)", padding: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" }}>
          <Sparkles size={20} color={colors.primaryForeground} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText size={14} weight="bold">
            {t.virtualFittingRoom}
          </AppText>
          <AppText size={12} muted>
            {t.tryOnPowered}
            {isDemoTryOn ? t.demoMode : ""}
          </AppText>
        </View>
      </View>
      {!isDemoTryOn && !hideSavePreference ? <TryOnSavePreference /> : null}
      <View style={{ aspectRatio: 3 / 4, width: "100%", borderRadius: 8, overflow: "hidden", backgroundColor: "#ffffff" }}>
        {showLoader ? (
          <MagicShimmerLoader />
        ) : displayDemo ? (
          <View style={{ flex: 1 }}>
            <DemoBeforeAfter beforeUrl={displayDemo.beforeUrl} afterUrl={displayDemo.afterUrl} />
            <View style={{ position: "absolute", left: 12, right: 12, bottom: 12 }}>{resetButton}</View>
          </View>
        ) : displayResult ? (
          <View style={{ flex: 1 }}>
            <Image source={{ uri: displayResult }} style={{ flex: 1 }} contentFit="cover" accessibilityLabel={t.virtualTryOnResultAlt} />
            <View style={{ position: "absolute", left: 12, top: 12, flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 999, backgroundColor: colors.primary, paddingHorizontal: 12, paddingVertical: 6 }}>
              <CheckCircle size={16} color={colors.primaryForeground} />
              <AppText size={12} weight="bold" color={colors.primaryForeground}>
                {t.lookReady}
              </AppText>
            </View>
            <View style={{ position: "absolute", left: 12, right: 12, bottom: 12 }}>{resetButton}</View>
          </View>
        ) : restoreError ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 16, padding: 24 }}>
            <View style={{ borderRadius: 8, borderWidth: 1, borderColor: "#fcd34d", backgroundColor: "#fffbeb", padding: 16 }}>
              <AppText size={14} color="#451a03">
                {restoreError}
              </AppText>
            </View>
            <Button
              label={t.tryAgain}
              disabled={isProcessing}
              leftIcon={<Sparkles size={16} color={colors.primaryForeground} />}
              onPress={() => {
                handleReset()
                void handleStartTryOn()
              }}
            />
          </View>
        ) : isDemoTryOn ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 16, padding: 24 }}>
            <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: "rgba(6,182,212,0.15)", alignItems: "center", justifyContent: "center" }}>
              <Sparkles size={28} color="#0e7490" />
            </View>
            <View style={{ alignItems: "center" }}>
              <AppText size={14} weight="semibold" align="center">
                {t.grantDemoTryOn}
              </AppText>
              <AppText size={12} muted align="center" style={{ marginTop: 4 }}>
                {t.grantDemoHint}
              </AppText>
            </View>
            <Button size="lg" label={t.runDemoTryOn} leftIcon={<Sparkles size={16} color={colors.primaryForeground} />} onPress={() => void handleStartTryOn()} />
          </View>
        ) : humanSelfie ? (
          <View style={{ flex: 1 }}>
            <Image source={{ uri: humanSelfie.previewUrl }} style={{ flex: 1, opacity: 0.9 }} contentFit="cover" accessibilityLabel={t.yourPhoto} />
            <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: 16, gap: 12, alignItems: "center" }}>
              <Button size="lg" fullWidth label={t.generateTryOn} disabled={isProcessing} leftIcon={<Sparkles size={16} color={colors.primaryForeground} />} onPress={() => void handleStartTryOn()} />
              <Pressable onPress={() => setSelfieOpen(true)} style={{ padding: 6, borderRadius: 6, backgroundColor: "rgba(246,245,241,0.85)" }}>
                <AppText size={12} muted>
                  {t.changePhoto}
                </AppText>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 16, padding: 24 }}>
            <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.muted, alignItems: "center", justifyContent: "center" }}>
              <User size={28} color={colors.mutedForeground} />
            </View>
            <View style={{ alignItems: "center" }}>
              <AppText size={14} weight="semibold" align="center">
                {t.uploadFullBodyPhoto}
              </AppText>
              <AppText size={12} muted align="center" style={{ marginTop: 4 }}>
                {t.savedAcrossPages}
              </AppText>
            </View>
            <Button label={t.choosePhoto} leftIcon={<Camera size={16} color={colors.primaryForeground} />} onPress={() => setSelfieOpen(true)} />
          </View>
        )}
      </View>
      {(humanSelfie || isDemoTryOn) && !showLoader && !displayResult && !displayDemo && !restoreError ? (
        <Button style={{ marginTop: 12 }} fullWidth label={t.startTryOn} disabled={isProcessing} leftIcon={<Sparkles size={16} color={colors.primaryForeground} />} onPress={() => void handleStartTryOn()} />
      ) : null}
      {productId != null && productId > 0 ? (
        <Pressable
          onPress={() => router.push(`/product/${productId}`)}
          style={{ marginTop: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, borderRadius: 8, borderWidth: 1, borderColor: "rgba(8,145,178,0.25)", backgroundColor: "rgba(8,145,178,0.05)", paddingVertical: 10 }}
        >
          <AppText size={14} weight="semibold" color={colors.primary}>
            {t.viewProductPage}
          </AppText>
          <ChevronRight size={16} color={colors.primary} />
        </Pressable>
      ) : null}
      {!showLoader && !displayResult && !displayDemo && !isDemoTryOn && !restoreError ? <TryOnPhotoGuide /> : null}
      <SelfieUploadDialog open={selfieOpen} onClose={() => setSelfieOpen(false)} onUploaded={() => void handleStartTryOn()} />
    </View>
  )
}

