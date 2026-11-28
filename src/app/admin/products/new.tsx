import { router } from "expo-router"
import { useState } from "react"

import { PageTitle } from "@/components/layout/dashboard-screen"
import { ProductForm } from "@/components/seller/product-form"
import { SellerShell } from "@/components/seller/seller-shell"
import { createProduct } from "@/lib/api/products"
import { t } from "@/lib/i18n/strings"
import { notifyAdminError, notifySuccess } from "@/lib/notifications"

export default function NewProductScreen() {
  const [submitting, setSubmitting] = useState(false)
  return (
    <SellerShell>
      <PageTitle title={t.addNewProduct} subtitle={t.productFormDesc} />
      <ProductForm
        submitting={submitting}
        onSubmit={async (form) => {
          setSubmitting(true)
          try {
            await createProduct(form)
            notifySuccess(t.productCreated)
            router.replace("/admin/products")
          } catch (err) {
            notifyAdminError(err, t.createFailed)
          } finally {
            setSubmitting(false)
          }
        }}
      />
    </SellerShell>
  )
}
