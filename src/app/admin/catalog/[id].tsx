import { useQuery, useQueryClient } from "@tanstack/react-query"
import { router, useLocalSearchParams } from "expo-router"
import { useState } from "react"
import { ActivityIndicator } from "react-native"

import { PageTitle } from "@/components/layout/dashboard-screen"
import { ProductForm } from "@/components/seller/product-form"
import { AdminShell } from "@/components/staff/admin-overview"
import { AppText } from "@/components/ui/text"
import { fetchProduct, updateProduct } from "@/lib/api/products"
import { t } from "@/lib/i18n/strings"
import { notifyAdminError, notifySuccess } from "@/lib/notifications"

/** /admin/catalog/[id] — platform admin edits any store's product (site ProductFormDialog). */
export default function AdminCatalogEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const productId = Number.parseInt(id ?? "", 10)
  const queryClient = useQueryClient()
  const [submitting, setSubmitting] = useState(false)
  const query = useQuery({ queryKey: ["admin-catalog-product", productId], enabled: Number.isFinite(productId), queryFn: () => fetchProduct(productId) })
  return (
    <AdminShell require="admin">
      <PageTitle title={t.editProduct} subtitle={t.productFormDesc} />
      {query.isLoading ? <ActivityIndicator /> : null}
      {!query.isLoading && !query.data ? (
        <AppText size={14} muted>
          {t.productNotFound}
        </AppText>
      ) : null}
      {query.data ? (
        <ProductForm
          product={query.data}
          submitting={submitting}
          onSubmit={async (form) => {
            setSubmitting(true)
            try {
              await updateProduct(productId, form)
              notifySuccess(t.productUpdated)
              await queryClient.invalidateQueries({ queryKey: ["admin-catalog"] })
              router.replace("/admin/catalog")
            } catch (err) {
              notifyAdminError(err, t.updateFailed)
            } finally {
              setSubmitting(false)
            }
          }}
        />
      ) : null}
    </AdminShell>
  )
}
