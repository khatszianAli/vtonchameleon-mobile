import type { ComponentRef, Ref } from "react"
import { TextInput, type TextInputProps } from "react-native"

import { FONT_FAMILY } from "@/components/ui/text"
import { useColors } from "@/theme/theme-provider"

/** Mirrors the site's AUTH_INPUT / shadcn Input styles. */
export function Input({
  style,
  invalid,
  ref,
  ...rest
}: TextInputProps & { invalid?: boolean; ref?: Ref<ComponentRef<typeof TextInput>> }) {
  const colors = useColors()
  return (
    <TextInput
      ref={ref}
      placeholderTextColor={colors.mutedForeground}
      {...rest}
      style={[
        {
          minHeight: 42,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: invalid ? colors.destructive : colors.inputBorder,
          backgroundColor: colors.authCard,
          paddingHorizontal: 12,
          paddingVertical: 10,
          fontSize: 14,
          fontFamily: FONT_FAMILY.normal,
          color: colors.foreground,
        },
        style,
      ]}
    />
  )
}
