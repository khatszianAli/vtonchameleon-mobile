import { X } from "lucide-react-native"
import type { ReactNode } from "react"
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from "react-native"

import { AppText } from "@/components/ui/text"
import { useColors } from "@/theme/theme-provider"
import { t } from "@/lib/i18n/strings"

/** shadcn Dialog equivalent: centered card with title, description, body and footer. */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title?: string
  description?: string
  children?: ReactNode
  footer?: ReactNode
}) {
  const colors = useColors()
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: colors.overlay, justifyContent: "center", padding: 16 }}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{ backgroundColor: colors.background, borderRadius: 12, borderWidth: 1, borderColor: colors.border, maxHeight: "90%", overflow: "hidden" }}
          >
            <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }} keyboardShouldPersistTaps="handled">
              {title || description ? (
                <View style={{ gap: 6, paddingRight: 24 }}>
                  {title ? (
                    <AppText size={18} weight="semibold">
                      {title}
                    </AppText>
                  ) : null}
                  {description ? (
                    <AppText size={14} muted>
                      {description}
                    </AppText>
                  ) : null}
                </View>
              ) : null}
              {children}
              {footer ? <View style={{ gap: 8 }}>{footer}</View> : null}
            </ScrollView>
            <Pressable onPress={onClose} accessibilityLabel={t.close} style={{ position: "absolute", right: 12, top: 12, padding: 6 }}>
              <X size={18} color={colors.mutedForeground} />
            </Pressable>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  )
}

/** Select replacement — a list of radio-like options. */
export function OptionList<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T | ""
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  const colors = useColors()
  return (
    <View style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 8, overflow: "hidden" }}>
      {options.map((opt, i) => {
        const active = opt.value === value
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              paddingHorizontal: 12,
              paddingVertical: 11,
              borderTopWidth: i === 0 ? 0 : 1,
              borderTopColor: colors.border,
              backgroundColor: active ? "rgba(8,145,178,0.08)" : colors.card,
            }}
          >
            <View style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 1, borderColor: active ? colors.primary : colors.inputBorder, alignItems: "center", justifyContent: "center" }}>
              {active ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary }} /> : null}
            </View>
            <AppText size={14} style={{ flex: 1 }}>
              {opt.label}
            </AppText>
          </Pressable>
        )
      })}
    </View>
  )
}

export function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <AppText size={14} weight="medium" style={{ marginBottom: 6 }}>
      {children}
    </AppText>
  )
}
