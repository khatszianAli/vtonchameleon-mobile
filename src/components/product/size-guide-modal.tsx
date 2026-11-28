import { View } from "react-native"

import { Dialog } from "@/components/ui/dialog"
import { AppText } from "@/components/ui/text"
import { t } from "@/lib/i18n/strings"
import {
  referenceTableForProduct,
  referenceTableTitle,
  sellerMeasurementsFromProduct,
  type ProductSizeGuideData,
} from "@/lib/sizes/size-guide-reference"
import { useColors } from "@/theme/theme-provider"

/** Same content (incl. the English copy) as the website SizeGuideModal. */
export function SizeGuideModal({ open, onClose, product }: { open: boolean; onClose: () => void; product: ProductSizeGuideData }) {
  const colors = useColors()
  const measurements = sellerMeasurementsFromProduct(product)
  const hasCustomText = Boolean(product.isCustomSize && product.customSizeText?.trim())
  const hasSellerBlock = hasCustomText || measurements.length > 0
  const rows = referenceTableForProduct(product.garmentCategory, product.shopCategory ?? "")
  const cell = (text: string, opts?: { bold?: boolean; small?: boolean; muted?: boolean; flex?: number }) => (
    <AppText size={opts?.small ? 12 : 14} weight={opts?.bold ? "semibold" : "normal"} muted={opts?.muted} style={{ flex: opts?.flex ?? 1, paddingHorizontal: 10, paddingVertical: 8 }}>
      {text}
    </AppText>
  )
  return (
    <Dialog open={open} onClose={onClose} title={t.sizeGuide} description="Seller measurements and a reference chart to help you choose confidently.">
      {hasSellerBlock ? (
        <View style={{ borderRadius: 12, borderWidth: 1, borderColor: "rgba(8,145,178,0.25)", backgroundColor: "rgba(8,145,178,0.05)", padding: 16, gap: 8 }}>
          <AppText size={14} weight="bold">
            Measurements for this item from the seller
          </AppText>
          {hasCustomText ? (
            <View style={{ borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background, paddingHorizontal: 12, paddingVertical: 10 }}>
              <AppText size={14} weight="semibold">
                {product.customSizeText}
              </AppText>
            </View>
          ) : null}
          {product.listingSize && !product.isCustomSize ? (
            <AppText size={14} muted>
              Listed size: <AppText size={14} weight="semibold">{product.listingSize}</AppText>
            </AppText>
          ) : null}
          {measurements.map((item) => (
            <View key={item.label} style={{ borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, paddingHorizontal: 12, paddingVertical: 8 }}>
              <AppText size={12} muted>
                {item.label}
              </AppText>
              <AppText size={16} weight="bold">
                {item.value}
                {item.unit ? ` ${item.unit}` : ""}
              </AppText>
            </View>
          ))}
        </View>
      ) : (
        <View style={{ borderRadius: 8, borderWidth: 1, borderStyle: "dashed", borderColor: colors.border, paddingHorizontal: 16, paddingVertical: 24 }}>
          <AppText size={14} muted align="center">
            The seller has not provided exact measurements. Use the reference chart below.
          </AppText>
        </View>
      )}
      <View style={{ gap: 12 }}>
        <AppText size={14} weight="bold">
          {referenceTableTitle(product.garmentCategory, product.shopCategory ?? "")}
        </AppText>
        <View style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.border, overflow: "hidden" }}>
          <View style={{ flexDirection: "row", backgroundColor: colors.muted, borderBottomWidth: 1, borderBottomColor: colors.border }}>
            {cell("SIZE", { bold: true, small: true, muted: true })}
            {cell("RU", { bold: true, small: true, muted: true })}
            {cell("INT", { bold: true, small: true, muted: true })}
            {cell("GUIDE", { bold: true, small: true, muted: true, flex: 1.6 })}
          </View>
          {rows.map((row, index) => (
            <View
              key={row.size}
              style={{
                flexDirection: "row",
                backgroundColor: product.listingSize === row.size && !product.isCustomSize ? "rgba(8,145,178,0.05)" : index % 2 === 0 ? colors.card : colors.background,
                borderTopWidth: index === 0 ? 0 : 1,
                borderTopColor: colors.border,
              }}
            >
              {cell(row.size, { bold: true })}
              {cell(row.ru)}
              {cell(row.intl)}
              {cell(row.cmRange, { small: true, muted: true, flex: 1.6 })}
            </View>
          ))}
        </View>
        <AppText size={12} muted>
          Reference values are approximate. Compare with the seller&apos;s measurements and listing description — there is no single labeling standard on the marketplace.
        </AppText>
      </View>
    </Dialog>
  )
}
