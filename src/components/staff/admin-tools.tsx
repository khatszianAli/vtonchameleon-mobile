import { useQuery } from "@tanstack/react-query"
import { Image } from "expo-image"
import { router, type Href } from "expo-router"
import { Check, ChevronDown, ExternalLink, Pencil, Plus, Search, Square, SquareCheck, Trash2, X } from "lucide-react-native"
import { useEffect, useMemo, useState, type ReactNode } from "react"
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native"

import { Button } from "@/components/ui/button"
import { Dialog, FieldLabel, OptionList } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/misc"
import { AppText } from "@/components/ui/text"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { adminActionLabel, formatAdminDate, formatAuditPayload } from "@/lib/admin-labels"
import {
  fetchAdminAuditLog,
  fetchAdminProducts,
  fetchAdminSystemErrors,
  fetchStaffAccounts,
  patchStaffRole,
  type AdminStaffMember,
} from "@/lib/api/admin"
import {
  approveAdminCollectionRequest,
  createAdminCollection,
  deleteAdminCollection,
  fetchAdminCollectionRequests,
  fetchAdminCollections,
  patchAdminCollection,
  rejectAdminCollectionRequest,
  type StorefrontCollectionAdminRecord,
  type StorefrontCollectionRequestRecord,
} from "@/lib/api/admin-collections"
import { resolveAssetUrl } from "@/lib/api/http"
import { deleteProduct } from "@/lib/api/products"
import type { UserRole } from "@/lib/auth/roles"
import { confirmAction } from "@/lib/confirm"
import { formatProductPrice } from "@/lib/currency"
import { t } from "@/lib/i18n/strings"
import { notifyAdminError, notifySuccess } from "@/lib/notifications"
import { useAppTheme } from "@/theme/theme-provider"

const PAGE_SIZE = 20

/* ------------------------------------------------------------------ shared */

function Card({ children, onPress, padding = 16 }: { children: ReactNode; onPress?: () => void; padding?: number }) {
  const { colors } = useAppTheme()
  const style = { borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding, gap: 8 } as const
  return onPress ? (
    <Pressable onPress={onPress} style={style}>
      {children}
    </Pressable>
  ) : (
    <View style={style}>{children}</View>
  )
}

function Muted({ children, size = 14 }: { children: ReactNode; size?: number }) {
  return (
    <AppText size={size} muted>
      {children}
    </AppText>
  )
}

/** Site AdminPagination: "Showing a–b of n" + Previous / Next. */
function Pagination({ total, limit, offset, onChange, disabled }: { total: number; limit: number; offset: number; onChange: (offset: number) => void; disabled?: boolean }) {
  if (total <= limit) return null
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
      <Muted>{t.adminPaginationShowing(offset + 1, Math.min(offset + limit, total), total)}</Muted>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Button size="sm" variant="outline" label={t.adminAuditPrev} disabled={disabled || offset === 0} onPress={() => onChange(Math.max(0, offset - limit))} />
        <Button size="sm" variant="outline" label={t.adminAuditNext} disabled={disabled || offset + limit >= total} onPress={() => onChange(offset + limit)} />
      </View>
    </View>
  )
}

function ChipRow<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const { colors } = useAppTheme()
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            style={{ minHeight: 32, paddingHorizontal: 12, borderRadius: 6, justifyContent: "center", borderWidth: 1, borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.primary : "transparent" }}
          >
            <AppText size={13} color={active ? colors.primaryForeground : colors.foreground}>
              {o.label}
            </AppText>
          </Pressable>
        )
      })}
    </View>
  )
}

/** Site panel heading (h1 text-2xl) with its description right under it. */
export function PanelHeading({ title, description }: { title: string; description?: string }) {
  return (
    <View style={{ marginBottom: 4 }}>
      <AppText size={24} weight="semibold">
        {title}
      </AppText>
      {description ? (
        <AppText size={14} muted style={{ marginTop: 4 }}>
          {description}
        </AppText>
      ) : null}
    </View>
  )
}

/** Select-like trigger (site shadcn Select) opening an option list. */
function SelectField<T extends string>({ value, options, onChange, title }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; title: string }) {
  const { colors } = useAppTheme()
  const [open, setOpen] = useState(false)
  const current = options.find((o) => o.value === value)?.label ?? ""
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={title}
        style={{ width: 220, height: 36, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderRadius: 6, borderWidth: 1, borderColor: colors.inputBorder, backgroundColor: colors.card, paddingHorizontal: 12 }}
      >
        <AppText size={14} numberOfLines={1} style={{ flex: 1 }}>
          {current}
        </AppText>
        <ChevronDown size={16} color={colors.mutedForeground} />
      </Pressable>
      <Dialog open={open} onClose={() => setOpen(false)} title={title}>
        <OptionList
          value={value}
          options={options}
          onChange={(v) => {
            onChange(v)
            setOpen(false)
          }}
        />
      </Dialog>
    </>
  )
}

function SearchField({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const { colors } = useAppTheme()
  return (
    <View style={{ justifyContent: "center" }}>
      <View style={{ position: "absolute", left: 12, zIndex: 1 }} pointerEvents="none">
        <Search size={16} color={colors.mutedForeground} />
      </View>
      <Input value={value} onChangeText={onChange} placeholder={placeholder} accessibilityLabel={placeholder} autoCapitalize="none" style={{ paddingLeft: 36 }} />
    </View>
  )
}

/* ------------------------------------------------------------ system errors */

/** Port of SystemErrorsAdminPanel (table rows become expandable cards). */
export function SystemErrorsPanel() {
  const { colors } = useAppTheme()
  const [offset, setOffset] = useState(0)
  const [expanded, setExpanded] = useState<number | null>(null)
  const query = useQuery({ queryKey: ["admin-system-errors", offset], queryFn: () => fetchAdminSystemErrors({ limit: PAGE_SIZE, offset }) })
  useEffect(() => {
    if (query.error) notifyAdminError(query.error, t.failedLoad)
  }, [query.error])
  const items = query.data?.items ?? []
  return (
    <View style={{ gap: 16 }}>
      <Muted>{t.adminSystemErrorsDesc}</Muted>
      {query.isLoading ? (
        <Card>
          <Muted>{t.loading}</Muted>
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <Muted>{t.adminSystemErrorsEmpty}</Muted>
        </Card>
      ) : (
        items.map((item) => {
          const open = expanded === item.id
          return (
            <Card key={item.id} onPress={() => setExpanded(open ? null : item.id)}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                <Muted size={12}>{formatAdminDate(item.created_at)}</Muted>
                <Badge label={String(item.status_code)} color={item.status_code >= 500 ? "#fff" : undefined} bg={item.status_code >= 500 ? colors.destructive : undefined} />
              </View>
              <AppText size={14} weight="medium" numberOfLines={open ? undefined : 2}>
                {item.message}
              </AppText>
              <AppText size={12} style={{ fontFamily: "monospace" }} numberOfLines={open ? undefined : 1}>
                {item.method} {item.path}
              </AppText>
              <Muted size={12}>
                {t.adminSystemErrorCode}: {item.error_code ?? "—"}
              </Muted>
              {open ? (
                <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8 }}>
                  <AppText size={12} weight="semibold">
                    {t.adminSystemErrorUser}
                  </AppText>
                  <Muted size={12}>{item.user_id != null ? `#${item.user_id}` : "—"}</Muted>
                  <AppText size={12} weight="semibold">
                    {t.adminSystemErrorTraceback}
                  </AppText>
                  <View style={{ borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background, padding: 12 }}>
                    <AppText size={11} muted style={{ fontFamily: "monospace", lineHeight: 16 }} selectable>
                      {item.traceback?.trim() || "—"}
                    </AppText>
                  </View>
                </View>
              ) : null}
            </Card>
          )
        })
      )}
      <Pagination total={query.data?.total ?? 0} limit={PAGE_SIZE} offset={offset} onChange={setOffset} disabled={query.isFetching} />
    </View>
  )
}

/* ---------------------------------------------------------------- audit log */

const AUDIT_ACTIONS = ["user.moderation_update", "user.subscription_update", "user.warn", "report.status_update"] as const

/** Port of AdminAuditLogPanel. */
export function AuditLogPanel() {
  const { colors } = useAppTheme()
  const [action, setAction] = useState<string>("all")
  const [offset, setOffset] = useState(0)
  const query = useQuery({
    queryKey: ["admin-audit", action, offset],
    queryFn: () => fetchAdminAuditLog({ action: action === "all" ? undefined : action, limit: PAGE_SIZE, offset }),
  })
  const items = query.data?.items ?? []
  return (
    <View style={{ gap: 12 }}>
      <SelectField
        title={t.adminAuditAction}
        value={action}
        options={[{ value: "all", label: t.all }, ...AUDIT_ACTIONS.map((a) => ({ value: a as string, label: adminActionLabel(a) }))]}
        onChange={(v) => {
          setAction(v)
          setOffset(0)
        }}
      />
      {query.error ? (
        <Card>
          <AppText size={14} color={colors.destructive}>
            {query.error instanceof Error ? query.error.message : t.failedLoad}
          </AppText>
          <Button size="sm" variant="outline" label={t.retry} onPress={() => void query.refetch()} />
        </Card>
      ) : null}
      {query.isLoading ? (
        <Muted>{t.loading}</Muted>
      ) : items.length === 0 ? (
        <Card>
          <Muted>{t.adminAuditEmpty}</Muted>
        </Card>
      ) : (
        items.map((item) => (
          <Card key={item.id}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
              <AppText size={14} weight="medium" style={{ flex: 1 }}>
                {adminActionLabel(item.action)}
              </AppText>
              <Muted size={12}>{formatAdminDate(item.created_at, { dateStyle: "medium", timeStyle: "short" })}</Muted>
            </View>
            <Muted size={13}>
              {t.adminAuditAdmin}: {item.admin_name?.trim() || item.admin_email || "—"} · {item.target_type} #{item.target_id}
            </Muted>
            <AppText size={13}>{formatAuditPayload(item.action, item.payload)}</AppText>
          </Card>
        ))
      )}
      <Pagination total={query.data?.total ?? 0} limit={PAGE_SIZE} offset={offset} onChange={setOffset} disabled={query.isFetching} />
    </View>
  )
}

/* -------------------------------------------------------------------- staff */

function staffRoleLabel(role: UserRole): string {
  if (role === "MODERATOR") return t.staffRoleModerator
  if (role === "ADMIN") return t.staffRoleAdmin
  if (role === "SUPER_ADMIN") return t.staffRoleSuperAdmin
  return role
}

/** Port of StaffManagementPanel (super admin only). */
export function StaffPanel() {
  const [pending, setPending] = useState<Record<number, UserRole>>({})
  const query = useQuery({ queryKey: ["admin-staff"], queryFn: fetchStaffAccounts })
  useEffect(() => {
    if (query.error) notifyAdminError(query.error, t.couldNotLoadProfile)
  }, [query.error])
  const save = async (member: AdminStaffMember) => {
    const next = pending[member.id] ?? member.role
    if (next === member.role || next === "SUPER_ADMIN") return
    try {
      await patchStaffRole(member.id, next)
      notifySuccess(t.staffRoleUpdated)
      await query.refetch()
    } catch (err) {
      notifyAdminError(err, t.couldNotSave)
    }
  }
  const roleOptions: { value: UserRole; label: string }[] = [
    { value: "MODERATOR", label: t.staffRoleModerator },
    { value: "ADMIN", label: t.staffRoleAdmin },
    { value: "BUYER", label: t.roleBuyer },
    { value: "SELLER", label: t.seller },
  ]
  return (
    <View style={{ gap: 12 }}>
      <PanelHeading title={t.staffManagementTitle} description={t.staffManagementSubtitle} />
      {query.isLoading ? <Muted>{t.loading}</Muted> : null}
      {(query.data ?? []).map((member) => (
        <Card key={member.id}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <AppText size={14} weight="medium" style={{ flex: 1 }}>
              #{member.id} · {member.name || "—"}
            </AppText>
            <Badge label={staffRoleLabel(member.role)} />
          </View>
          <Muted size={13}>{member.email}</Muted>
          <Muted size={12}>
            {t.tableDate}: {formatAdminDate(member.created_at)}
          </Muted>
          {member.role === "SUPER_ADMIN" ? (
            <Muted size={12}>{t.superAdminAccessOnly}</Muted>
          ) : (
            <View style={{ gap: 8 }}>
              <ChipRow value={pending[member.id] ?? member.role} options={roleOptions} onChange={(v) => setPending((prev) => ({ ...prev, [member.id]: v }))} />
              <View style={{ alignSelf: "flex-start" }}>
                <Button size="sm" label={t.save} disabled={(pending[member.id] ?? member.role) === member.role} onPress={() => void save(member)} />
              </View>
            </View>
          )}
        </Card>
      ))}
    </View>
  )
}

/* ------------------------------------------------------------------ catalog */

const CATALOG_PAGE_SIZE = 50

/** Port of PlatformCatalogPanel — every store's products; edit opens /admin/catalog/[id]. */
export function PlatformCatalogPanel() {
  const { colors } = useAppTheme()
  const [search, setSearch] = useState("")
  const debounced = useDebouncedValue(search.trim(), 300)
  const [offset, setOffset] = useState(0)
  useEffect(() => setOffset(0), [debounced])
  const query = useQuery({
    queryKey: ["admin-catalog", debounced, offset],
    queryFn: () => fetchAdminProducts(debounced || undefined, { limit: CATALOG_PAGE_SIZE, offset }),
  })
  useEffect(() => {
    if (query.error) notifyAdminError(query.error, t.failedLoadProducts)
  }, [query.error])
  const remove = async (id: number) => {
    if (!(await confirmAction(t.confirmDeleteProduct))) return
    try {
      await deleteProduct(id)
      notifySuccess(t.productDeleted)
      await query.refetch()
    } catch (err) {
      notifyAdminError(err, t.deleteFailed)
    }
  }
  const items = query.data?.items ?? []
  return (
    <View style={{ gap: 16 }}>
      <Muted>{t.productsAllStoresDesc}</Muted>
      <SearchField value={search} onChange={setSearch} placeholder={t.searchProductsAdmin} />
      {query.isLoading ? (
        <Muted>{t.loading}</Muted>
      ) : items.length === 0 ? (
        <Card>
          <Muted>{debounced ? t.noMatchingProducts : t.noProductsYetAddFirst}</Muted>
        </Card>
      ) : (
        items.map((p) => {
          const thumb = p.image_url?.trim() ? resolveAssetUrl(p.image_url.trim()) : ""
          return (
            <Card key={p.id} padding={12}>
              <View style={{ flexDirection: "row", gap: 12 }}>
                {thumb ? (
                  <Image source={{ uri: thumb }} style={{ width: 48, height: 48, borderRadius: 6 }} contentFit="cover" />
                ) : (
                  <View style={{ width: 48, height: 48, borderRadius: 6, backgroundColor: colors.muted }} />
                )}
                <View style={{ flex: 1, minWidth: 0 }}>
                  <AppText size={14} weight="medium" numberOfLines={1}>
                    {p.name}
                  </AppText>
                  <AppText size={12} muted numberOfLines={2}>
                    {p.description}
                  </AppText>
                </View>
              </View>
              <Muted size={12}>
                {t.tableStore}: {p.seller.shop_name?.trim() || "—"} · {p.seller.name || "—"} ({p.seller.email})
              </Muted>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <AppText size={13} style={{ flex: 1 }}>
                  {formatProductPrice(Number(p.price), p.currency)} · {t.tableStock}: {p.stock} · <AppText size={13} muted>{p.category}</AppText>
                </AppText>
                <Pressable accessibilityLabel={t.edit} onPress={() => router.push(`/admin/catalog/${p.id}` as Href)} style={{ padding: 8 }}>
                  <Pencil size={16} color={colors.foreground} />
                </Pressable>
                <Pressable accessibilityLabel={t.delete} onPress={() => void remove(p.id)} style={{ padding: 8 }}>
                  <Trash2 size={16} color={colors.destructive} />
                </Pressable>
              </View>
            </Card>
          )
        })
      )}
      <Pagination total={query.data?.total ?? 0} limit={CATALOG_PAGE_SIZE} offset={offset} onChange={setOffset} disabled={query.isFetching} />
    </View>
  )
}

/* -------------------------------------------------------------- collections */

function slotName(slot: string) {
  return slot === "hero" ? t.sellerCollectionSlotSpotlight : slot === "featured" ? t.sellerCollectionSlotFeatured : slot
}

/**
 * Port of StorefrontCollectionsPanel. The tariff-related parts (storefront limits per tier,
 * minimum tier of a collection) are left out of the app — they stay on the website.
 */
export function StorefrontCollectionsPanel() {
  const { colors } = useAppTheme()
  const [editing, setEditing] = useState<StorefrontCollectionAdminRecord | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [rejecting, setRejecting] = useState<StorefrontCollectionRequestRecord | null>(null)
  const [rejectNotes, setRejectNotes] = useState("")
  const query = useQuery({
    queryKey: ["admin-collections"],
    queryFn: async () => {
      const [rows, pending] = await Promise.all([fetchAdminCollections(), fetchAdminCollectionRequests("pending")])
      return { rows, pending }
    },
  })
  useEffect(() => {
    if (query.error) notifyAdminError(query.error, t.adminCollectionsLoadError)
  }, [query.error])
  const reload = () => query.refetch()
  const remove = async (row: StorefrontCollectionAdminRecord) => {
    if (!(await confirmAction(t.adminCollectionDeleteConfirm(row.title)))) return
    try {
      await deleteAdminCollection(row.id)
      notifySuccess(t.adminCollectionDeleted)
      await reload()
    } catch (err) {
      notifyAdminError(err, t.adminCollectionDeleteError)
    }
  }
  const approve = async (request: StorefrontCollectionRequestRecord) => {
    try {
      await approveAdminCollectionRequest(request.id)
      notifySuccess(t.adminCollectionRequestApproved)
      await reload()
    } catch (err) {
      notifyAdminError(err, t.adminCollectionRequestActionError)
    }
  }
  const reject = async () => {
    if (!rejecting) return
    try {
      await rejectAdminCollectionRequest(rejecting.id, rejectNotes.trim() || undefined)
      notifySuccess(t.adminCollectionRequestRejected)
      setRejecting(null)
      setRejectNotes("")
      await reload()
    } catch (err) {
      notifyAdminError(err, t.adminCollectionRequestActionError)
    }
  }
  const rows = query.data?.rows ?? []
  const requests = query.data?.pending ?? []
  return (
    <View style={{ gap: 24 }}>
      <View style={{ gap: 12 }}>
        <PanelHeading title={t.adminCollectionsTitle} description={t.adminCollectionsDesc} />
        <View style={{ alignSelf: "flex-start" }}>
          <Button
            label={t.adminCollectionCreateTitle}
            leftIcon={<Plus size={16} color={colors.primaryForeground} />}
            onPress={() => {
              setEditing(null)
              setFormOpen(true)
            }}
          />
        </View>
      </View>

      {requests.length > 0 ? (
        <Card>
          <AppText size={16} weight="semibold">
            {t.adminCollectionRequestsTitle}
          </AppText>
          <Muted>{t.adminCollectionRequestsAutoHint}</Muted>
          {requests.map((request) => (
            <View key={request.id} style={{ gap: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 12 }}>
              <AppText size={14} weight="medium">
                {request.title}
              </AppText>
              <Muted size={13}>
                {slotName(request.slot)} · seller #{request.seller_id} · {request.product_ids.length} {t.adminCollectionProductsCount}
              </Muted>
              {request.description ? <Muted size={13}>{request.description}</Muted> : null}
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button size="sm" label={t.adminCollectionApprove} leftIcon={<Check size={16} color={colors.primaryForeground} />} onPress={() => void approve(request)} />
                <Button size="sm" variant="outline" label={t.adminCollectionReject} leftIcon={<X size={16} color={colors.foreground} />} onPress={() => setRejecting(request)} />
              </View>
            </View>
          ))}
        </Card>
      ) : null}

      {query.isLoading ? (
        <Muted>{t.loading}</Muted>
      ) : rows.length === 0 ? (
        <Card>
          <Muted>{t.adminCollectionsEmpty}</Muted>
        </Card>
      ) : (
        <View style={{ gap: 10 }}>
          {rows.map((row) => (
            <Card key={row.id}>
              <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <AppText size={14} weight="medium">
                    {row.title}
                  </AppText>
                  <Muted size={12}>/{row.slug}</Muted>
                </View>
                <Badge label={row.is_active ? t.yes : t.no} />
              </View>
              <Muted size={13}>
                {t.adminCollectionSlot}: {slotName(row.slot)} · {t.adminCollectionSellerId}: {row.seller_id ?? "—"} · {t.adminCollectionProductsCount}: {row.product_ids.length}
              </Muted>
              <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 4 }}>
                <Pressable accessibilityLabel={t.view} onPress={() => router.push(`/collections/${row.slug}` as Href)} style={{ padding: 8 }}>
                  <ExternalLink size={16} color={colors.foreground} />
                </Pressable>
                <Pressable
                  accessibilityLabel={t.edit}
                  onPress={() => {
                    setEditing(row)
                    setFormOpen(true)
                  }}
                  style={{ padding: 8 }}
                >
                  <Pencil size={16} color={colors.foreground} />
                </Pressable>
                <Pressable accessibilityLabel={t.delete} onPress={() => void remove(row)} style={{ padding: 8 }}>
                  <Trash2 size={16} color={colors.destructive} />
                </Pressable>
              </View>
            </Card>
          ))}
        </View>
      )}

      <CollectionFormDialog open={formOpen} editing={editing} onClose={() => setFormOpen(false)} onSaved={() => void reload()} />

      <Dialog
        open={rejecting != null}
        onClose={() => setRejecting(null)}
        title={t.adminCollectionReject}
        description={t.adminCollectionRejectPrompt}
        footer={
          <>
            <Button label={t.adminCollectionReject} variant="destructive" onPress={() => void reject()} />
            <Button label={t.cancel} variant="outline" onPress={() => setRejecting(null)} />
          </>
        }
      >
        <Input value={rejectNotes} onChangeText={setRejectNotes} multiline style={{ minHeight: 80, textAlignVertical: "top" }} />
      </Dialog>
    </View>
  )
}

function Checkbox({ checked, label, onToggle }: { checked: boolean; label: string; onToggle: () => void }) {
  const { colors } = useAppTheme()
  const Icon = checked ? SquareCheck : Square
  return (
    <Pressable onPress={onToggle} style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 }}>
      <Icon size={18} color={checked ? colors.primary : colors.mutedForeground} />
      <AppText size={14} numberOfLines={1} style={{ flexShrink: 1 }}>
        {label}
      </AppText>
    </Pressable>
  )
}

/** Port of StorefrontCollectionFormDialog (without the tariff "minimum tier" field). */
function CollectionFormDialog({ open, editing, onClose, onSaved }: { open: boolean; editing: StorefrontCollectionAdminRecord | null; onClose: () => void; onSaved: () => void }) {
  const { colors } = useAppTheme()
  const [slug, setSlug] = useState("")
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [sellerId, setSellerId] = useState("")
  const [slot, setSlot] = useState<"hero" | "featured">("featured")
  const [sortOrder, setSortOrder] = useState("0")
  const [sponsored, setSponsored] = useState(false)
  const [active, setActive] = useState(true)
  const [selected, setSelected] = useState<number[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setSlug(editing?.slug ?? "")
    setTitle(editing?.title ?? "")
    setDescription(editing?.description ?? "")
    setSellerId(editing?.seller_id != null ? String(editing.seller_id) : "")
    setSlot(editing?.slot === "hero" ? "hero" : "featured")
    setSortOrder(String(editing?.sort_order ?? 0))
    setSponsored(Boolean(editing?.is_sponsored))
    setActive(editing ? editing.is_active : true)
    setSelected(editing?.product_ids ?? [])
  }, [open, editing])

  const parsedSellerId = useMemo(() => {
    const n = Number(sellerId)
    return Number.isFinite(n) && n > 0 ? n : null
  }, [sellerId])
  const products = useQuery({
    queryKey: ["admin-collection-products"],
    enabled: open,
    queryFn: () => fetchAdminProducts(undefined, { limit: 200, offset: 0 }),
  })
  const options = (products.data?.items ?? []).filter((p) => (parsedSellerId ? p.seller_id === parsedSellerId : true))

  const save = async () => {
    setSaving(true)
    const common = {
      title: title.trim(),
      description: description.trim(),
      seller_id: parsedSellerId,
      slot,
      sort_order: Number(sortOrder) || 0,
      is_sponsored: sponsored,
      is_active: active,
      product_ids: selected,
    }
    try {
      if (editing) {
        // min_tier is not sent, so the value set on the website is kept.
        await patchAdminCollection(editing.id, common)
        notifySuccess(t.adminCollectionUpdated)
      } else {
        await createAdminCollection({ ...common, slug: slug.trim(), min_tier: null })
        notifySuccess(t.adminCollectionCreated)
      }
      onSaved()
      onClose()
    } catch (err) {
      notifyAdminError(err, t.adminCollectionSaveError)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={editing ? t.adminCollectionEditTitle : t.adminCollectionCreateTitle}
      footer={
        <>
          <Button label={saving ? t.saving : t.save} disabled={saving || !title.trim()} onPress={() => void save()} />
          <Button label={t.cancel} variant="outline" disabled={saving} onPress={onClose} />
        </>
      }
    >
      {!editing ? (
        <View>
          <FieldLabel>{t.adminCollectionSlug}</FieldLabel>
          <Input value={slug} onChangeText={setSlug} placeholder="winter-edit" autoCapitalize="none" />
        </View>
      ) : null}
      <View>
        <FieldLabel>{t.adminCollectionTitle}</FieldLabel>
        <Input value={title} onChangeText={setTitle} />
      </View>
      <View>
        <FieldLabel>{t.adminCollectionDescription}</FieldLabel>
        <Input value={description} onChangeText={setDescription} multiline style={{ minHeight: 72, textAlignVertical: "top" }} />
      </View>
      <View>
        <FieldLabel>{t.adminCollectionSellerId}</FieldLabel>
        <Input value={sellerId} onChangeText={setSellerId} keyboardType="number-pad" />
      </View>
      <View>
        <FieldLabel>{t.adminCollectionSlot}</FieldLabel>
        <ChipRow
          value={slot}
          options={[
            { value: "hero", label: slotName("hero") },
            { value: "featured", label: slotName("featured") },
          ]}
          onChange={setSlot}
        />
      </View>
      <View>
        <FieldLabel>{t.adminCollectionSortOrder}</FieldLabel>
        <Input value={sortOrder} onChangeText={setSortOrder} keyboardType="number-pad" />
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16 }}>
        <Checkbox checked={sponsored} label={t.adminCollectionSponsored} onToggle={() => setSponsored((v) => !v)} />
        <Checkbox checked={active} label={t.adminCollectionActive} onToggle={() => setActive((v) => !v)} />
      </View>
      <View>
        <FieldLabel>{t.adminCollectionProducts}</FieldLabel>
        <ScrollView nestedScrollEnabled style={{ borderRadius: 8, borderWidth: 1, borderColor: colors.border, maxHeight: 220 }} contentContainerStyle={{ padding: 12 }}>
          {products.isLoading ? (
            <ActivityIndicator />
          ) : options.length === 0 ? (
            <Muted>{t.adminCollectionNoProducts}</Muted>
          ) : (
            options.map((p) => (
              <Checkbox
                key={p.id}
                checked={selected.includes(p.id)}
                label={p.name}
                onToggle={() => setSelected((cur) => (cur.includes(p.id) ? cur.filter((id) => id !== p.id) : [...cur, p.id]))}
              />
            ))
          )}
        </ScrollView>
      </View>
    </Dialog>
  )
}
