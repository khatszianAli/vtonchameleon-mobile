import { useQuery } from "@tanstack/react-query"
import { router, useLocalSearchParams } from "expo-router"
import { useState } from "react"
import { ActivityIndicator } from "react-native"

import { PageTitle } from "@/components/layout/dashboard-screen"
import { ProductForm } from "@/components/seller/product-form"
import { SellerShell } from "@/components/seller/seller-shell"
import { AppText } from "@/components/ui/text"
import { fetchManageProducts, updateProduct } from "@/lib/api/products"
import { t } from "@/lib/i18n/strings"
import { notifyAdminError, notifySuccess } from "@/lib/notifications"

export default function EditProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const productId = Number.parseInt(id ?? "", 10)
  const [submitting, setSubmitting] = useState(false)
  const query = useQuery({ queryKey: ["manage-product", productId], queryFn: async () => (await fetchManageProducts()).find((p) => p.id === productId) ?? null })
  return (
    <SellerShell>
      <PageTitle title={t.editProduct} subtitle={t.productFormDesc} />
      {query.isLoading ? <ActivityIndicator /> : null}
      {!query.isLoading && !query.data ? <AppText size={14} muted>{t.productNotFound}</AppText> : null}
      {query.data ? (
        <ProductForm
          product={query.data}
          submitting={submitting}
          onSubmit={async (form) => {
            setSubmitting(true)
            try {
              await updateProduct(productId, form)
              notifySuccess(t.productUpdated)
              router.replace("/admin/products")
            } catch (err) {
              notifyAdminError(err, t.updateFailed)
            } finally {
              setSubmitting(false)
            }
          }}
        />
      ) : null}
    </SellerShell>
  )
}
