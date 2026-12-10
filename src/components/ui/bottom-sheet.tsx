import type { ReactNode } from "react"
import { ScrollView, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { MotionModal } from "@/components/motion/motion-modal"
import { AppText } from "@/components/ui/text"
import { useColors } from "@/theme/theme-provider"

/** shadcn Sheet side="bottom" equivalent. */
export function BottomSheet({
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
  children: ReactNode
  footer?: ReactNode
}) {
  const colors = useColors()
  const insets = useSafeAreaInsets()
  return (
    <MotionModal
      open={open}
      onClose={onClose}
      variant="sheet"
      panelStyle={{ maxHeight: "88%", backgroundColor: colors.background, borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingBottom: insets.bottom }}
    >
        <View style={{ alignItems: "center", paddingTop: 8 }}>
          <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border }} />
        </View>
          {title || description ? (
            <View style={{ borderBottomWidth: 1, borderBottomColor: colors.border, paddingHorizontal: 16, paddingVertical: 16, gap: 4 }}>
              {title ? (
                <AppText size={16} weight="semibold">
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
          <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {footer ? <View style={{ flexDirection: "row", gap: 8, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.card, paddingHorizontal: 16, paddingVertical: 12 }}>{footer}</View> : null}
    </MotionModal>
  )
}
