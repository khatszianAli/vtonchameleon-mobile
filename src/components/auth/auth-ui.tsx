import { router, type Href } from "expo-router"
import { Check, Moon, Sparkles, Sun, X } from "lucide-react-native"
import type { ReactNode } from "react"
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, View, type TextInputProps } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { FadeInView } from "@/components/motion/fade-in"
import { LanguageSwitcher } from "@/components/layout/language-switcher"
import { Input } from "@/components/ui/input"
import { AppText } from "@/components/ui/text"
import { passwordStrengthChecks } from "@/lib/auth/password-policy"
import { t } from "@/lib/i18n/strings"
import { useAppTheme } from "@/theme/theme-provider"

/** AUTH_PAGE_BG + AuthPageShell (theme toggle + language on top-right) + AUTH_CARD. */
export function AuthShell({ children }: { children: ReactNode }) {
  const { colors, preference, cycle } = useAppTheme()
  const insets = useSafeAreaInsets()
  const Icon = preference === "light" ? Sun : preference === "system" ? Sparkles : Moon
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: colors.authPageBg }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingHorizontal: 16, paddingTop: insets.top + 56, paddingBottom: insets.bottom + 32 }} keyboardShouldPersistTaps="handled">
        <FadeInView
          rise
          style={{
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.authCardBorder,
            backgroundColor: colors.authCard,
            padding: 32,
            shadowColor: "#000",
            shadowOpacity: 0.05,
            shadowRadius: 2,
            shadowOffset: { width: 0, height: 1 },
            elevation: 1,
          }}
        >
          {children}
        </FadeInView>
      </ScrollView>
      <View style={{ position: "absolute", top: insets.top + 12, right: 16, flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Pressable onPress={cycle} accessibilityLabel={t.themeToggleAria} style={{ padding: 8 }}>
          <Icon size={18} color={colors.mutedForeground} strokeWidth={1.5} />
        </Pressable>
        <LanguageSwitcher compact />
      </View>
    </KeyboardAvoidingView>
  )
}

export function AuthBrand() {
  const { colors } = useAppTheme()
  return (
    <Pressable onPress={() => router.navigate("/")} accessibilityLabel={t.brandHomeAria}>
      <AppText size={12} weight="semibold" color={colors.cyan800} style={{ letterSpacing: 2.4, textTransform: "uppercase" }}>
        VTON
      </AppText>
    </Pressable>
  )
}

export function AuthTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  const { colors } = useAppTheme()
  return (
    <View style={{ marginTop: 16 }}>
      <AppText size={24} weight="bold" color={colors.neutral900}>
        {title}
      </AppText>
      {subtitle ? (
        <AppText size={14} color={colors.neutral500} style={{ marginTop: 4 }}>
          {subtitle}
        </AppText>
      ) : null}
    </View>
  )
}

export function AuthNotice({ tone = "info", children }: { tone?: "info" | "success" | "error"; children: ReactNode }) {
  const { isDark } = useAppTheme()
  const palette = {
    info: isDark ? ["rgba(8,51,68,0.5)", "#67e8f9"] : ["#ecfeff", "#155e75"],
    success: isDark ? ["rgba(2,44,34,0.5)", "#6ee7b7"] : ["#ecfdf5", "#065f46"],
    error: isDark ? ["rgba(69,10,10,0.4)", "#fca5a5"] : ["#fef2f2", "#b91c1c"],
  }[tone]
  return (
    <View style={{ marginTop: 12, borderRadius: 8, backgroundColor: palette[0], paddingHorizontal: 12, paddingVertical: 8 }}>
      <AppText size={tone === "error" ? 14 : 12} color={palette[1]}>
        {children}
      </AppText>
    </View>
  )
}

export function AuthField({ label, ...props }: TextInputProps & { label: string }) {
  const { colors } = useAppTheme()
  return (
    <View>
      <AppText size={14} weight="medium" color={colors.neutral700}>
        {label}
      </AppText>
      <Input {...props} style={{ marginTop: 4 }} autoCapitalize={props.autoCapitalize ?? "none"} />
    </View>
  )
}

export function AuthSwitchRow({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  const { colors, isDark } = useAppTheme()
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: isDark ? "#404040" : "#e5e5e5",
        backgroundColor: isDark ? "rgba(38,38,38,0.5)" : "rgba(250,250,250,0.7)",
        paddingHorizontal: 12,
        paddingVertical: 10,
      }}
    >
      <AppText size={14} color={colors.neutral700} style={{ flex: 1 }}>
        {label}
      </AppText>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: "#0891b2", false: isDark ? "#3f3f46" : "#e5e5e5" }} thumbColor="#ffffff" />
    </View>
  )
}

export function AuthPrimaryButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const { colors } = useAppTheme()
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => ({ borderRadius: 8, backgroundColor: colors.authButton, paddingVertical: 11, alignItems: "center", opacity: disabled ? 0.6 : pressed ? 0.9 : 1 })}
    >
      <AppText size={14} weight="semibold" color={colors.authButtonText}>
        {label}
      </AppText>
    </Pressable>
  )
}

export function AuthLink({ label, href, onPress, size = 16 }: { label: string; href?: string; onPress?: () => void; size?: number }) {
  const { colors } = useAppTheme()
  return (
    <AppText size={size} weight="semibold" color={colors.authLink} onPress={onPress ?? (() => href && router.push(href as Href))}>
      {label}
    </AppText>
  )
}

export function PasswordRequirements({ password }: { password: string }) {
  const checks = passwordStrengthChecks(password)
  const row = (met: boolean, label: string) => (
    <View key={label} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      {met ? <Check size={14} color="#059669" /> : <X size={14} color="#a3a3a3" />}
      <AppText size={12} color={met ? "#059669" : "#737373"}>
        {label}
      </AppText>
    </View>
  )
  if (!password) return null
  return (
    <View style={{ marginTop: 8, gap: 4 }}>
      {row(checks.minLength, t.passwordReqMinLength)}
      {row(checks.digit, t.passwordReqDigit)}
      {row(checks.uppercase, t.passwordReqUppercase)}
      {row(checks.symbol, t.passwordReqSymbol)}
    </View>
  )
}

/** 6-slot one-time code input (shadcn InputOTP). */
export function OtpInput({ value, onChange, onComplete }: { value: string; onChange: (v: string) => void; onComplete?: () => void }) {
  const { colors } = useAppTheme()
  return (
    <View style={{ alignItems: "center" }}>
      <View style={{ flexDirection: "row" }}>
        {Array.from({ length: 6 }, (_, i) => {
          const active = i === Math.min(value.length, 5)
          return (
            <View
              key={i}
              style={{
                width: 40,
                height: 40,
                borderWidth: 1,
                borderLeftWidth: i === 0 ? 1 : 0,
                borderColor: active ? colors.ring : colors.inputBorder,
                borderTopLeftRadius: i === 0 ? 6 : 0,
                borderBottomLeftRadius: i === 0 ? 6 : 0,
                borderTopRightRadius: i === 5 ? 6 : 0,
                borderBottomRightRadius: i === 5 ? 6 : 0,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: colors.authCard,
              }}
            >
              <AppText size={14} weight="medium">
                {value[i] ?? ""}
              </AppText>
            </View>
          )
        })}
      </View>
      <Input
        value={value}
        onChangeText={(v) => {
          const next = v.replace(/\D/g, "").slice(0, 6)
          onChange(next)
          if (next.length === 6) onComplete?.()
        }}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={6}
        autoFocus
        style={{ position: "absolute", width: 240, height: 40, opacity: 0.02 }}
      />
    </View>
  )
}
