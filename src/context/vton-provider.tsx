import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { router } from "expo-router"
import { notifySuccess, notifyError, notifyUserMessage } from "@/lib/notifications"
import { toast } from "@/components/ui/toast"
import type { UploadFile } from "@/lib/upload-file"
import {
  createTryOnJob,
  getTryOnStatus,
  pollTryOnUntilDone,
  TryOnApiError,
  urlToFile,
} from "@/lib/api/tryon"
import { shouldUseCatalogGarmentResolution } from "@/lib/vton/tryon-form-data"
import { saveTryOnHistory } from "@/lib/api/tryon-history"
import {
  extractGarmentCategory,
  extractGarmentImageUrl,
} from "@/lib/vton/garment-utils"
import {
  clearStoredSelfie,
  fileToStoredSelfie,
  loadGarmentCategory,
  loadSelectedProductId,
  loadStoredSelfie,
  saveGarmentCategory,
  saveSelectedProductId,
  saveStoredSelfie,
  storedSelfieToHuman,
} from "@/lib/storage/selfie-storage"
import type {
  CompletedTryOnResult,
  GarmentCategory,
  GarmentSize,
  HumanSelfie,
  Product,
} from "@/lib/types/vton"
import { DEFAULT_GARMENT_CATEGORY } from "@/lib/types/vton"
import { t } from "@/lib/i18n/strings"
import {
  getDemoTryOnAssets,
  runDemoTryOnMock,
} from "@/lib/vton/demo-tryon"
import { openProductTryOn } from "@/lib/vton/try-on-navigation"
import { ensureUploadableSelfie, prepareSelfieFile } from "@/lib/vton/prepare-selfie"
import { classifyBuyerTryOnError } from "@/lib/vton/tryon-error-policy"
import {
  clearAllTryOnTasks,
  clearTryOnTask,
  loadTryOnTask,
  saveTryOnTask,
} from "@/lib/storage/tryon-task-storage"
import {
  clearCompletedResult,
  setCompletedResult,
  type CompletedResultsByProductId,
} from "@/lib/vton/completed-results"
import { isTechnicalApiError } from "@/lib/api/api-error"

/**
 * The API fails try-on jobs with short Russian texts written for buyers ("закончились кредиты
 * сервиса", "сервис перегружен", ...). Show those instead of the generic error so people (and
 * support) can tell what happened; anything that looks technical still gets the generic text.
 */
function serverTryOnMessage(message: string | undefined): string | null {
  const text = message?.trim() ?? ""
  if (!text || text.length > 200) return null
  if (!/[А-Яа-яЁё]/.test(text)) return null
  if (isTechnicalApiError(new Error(text))) return null
  return text
}

interface VtonContextValue {
  humanSelfie: HumanSelfie | null
  selectedProduct: Product | null
  selectedProductId: number | null
  isHydrated: boolean
  isProcessing: boolean
  activeTryOnProductId: number | null
  tryOnResultUrl: string | null
  tryOnDemoResult: { beforeUrl: string; afterUrl: string; productId: number | null } | null
  completedResultsByProductId: CompletedResultsByProductId
  activeTaskId: string | null
  selectedCategory: GarmentCategory
  setSelectedCategory: (category: GarmentCategory) => void
  setSelectedProduct: (product: Product) => void
  setSelectedProductById: (id: number) => void
  setHumanSelfieFromFile: (file: UploadFile) => Promise<void>
  clearHumanSelfie: () => void
  runTryOn: (params: {
    garmentImageUrl: string
    garmentName: string
    size: GarmentSize
    category?: GarmentCategory
    productId?: number | null
    colorName?: string
    /** Grant demo: mock 2s inference + before/after (no GPU). */
    demoMode?: boolean
    /** Override wardrobe save preference for this run. */
    saveToHistory?: boolean
  }) => Promise<void>
  getCompletedTryOnResult: (productId: number) => CompletedTryOnResult | null
  isTryOnProcessingForProduct: (productId?: number) => boolean
  isRestoringTryOnResult: (productId: number) => boolean
  getTryOnRestoreError: (productId: number) => string | null
  restoreTryOnResult: (params: {
    taskId: string
    productId: number
    size: GarmentSize
    category: GarmentCategory
    colorName?: string | null
  }) => Promise<void>
  resetTryOnResult: (productId?: number) => void
  requireSelfie: () => boolean
  /** Whether completed try-ons are saved to wardrobe/history (default: false). */
  saveTryOnToHistory: boolean
  setSaveTryOnToHistory: (value: boolean) => void
  /** Required consent for ephemeral try-on photo processing. */
  photoProcessingConsent: boolean
  setPhotoProcessingConsent: (value: boolean) => void
}

const VtonContext = createContext<VtonContextValue | null>(null)

export function VtonProvider({ children }: { children: ReactNode }) {
  const [humanSelfie, setHumanSelfie] = useState<HumanSelfie | null>(null)
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null)
  const [isHydrated, setIsHydrated] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [activeTryOnProductId, setActiveTryOnProductId] = useState<number | null>(null)
  const [tryOnResultUrl, setTryOnResultUrl] = useState<string | null>(null)
  const [tryOnDemoResult, setTryOnDemoResult] = useState<{
    beforeUrl: string
    afterUrl: string
    productId: number | null
  } | null>(null)
  const [completedResultsByProductId, setCompletedResultsByProductId] =
    useState<CompletedResultsByProductId>({})
  const [restoringTasksByProductId, setRestoringTasksByProductId] = useState<
    Record<number, string>
  >({})
  const [restoreErrorsByProductId, setRestoreErrorsByProductId] = useState<
    Record<number, string>
  >({})
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategoryState] = useState<GarmentCategory>(
    DEFAULT_GARMENT_CATEGORY,
  )
  const tryOnInFlightRef = useRef(false)
  const lastTryOnAtRef = useRef(0)
  const saveTryOnToHistoryRef = useRef(false)
  const restoringTaskIdsRef = useRef(new Set<string>())

  const [saveTryOnToHistory, setSaveTryOnToHistoryState] = useState(false)
  const [photoProcessingConsent, setPhotoProcessingConsentState] = useState(false)

  const [selectedProduct, setSelectedProductState] = useState<Product | null>(null)

  const setSaveTryOnToHistory = useCallback((value: boolean) => {
    saveTryOnToHistoryRef.current = value
    setSaveTryOnToHistoryState(value)
  }, [])

  const setPhotoProcessingConsent = useCallback((value: boolean) => {
    setPhotoProcessingConsentState(value)
  }, [])

  useEffect(() => {
    saveTryOnToHistoryRef.current = saveTryOnToHistory
  }, [saveTryOnToHistory])

  useEffect(() => {
    let cancelled = false

    async function hydrate() {
      const stored = loadStoredSelfie()
      const productId = loadSelectedProductId()

      if (productId) setSelectedProductId(productId)

      const storedCategory = loadGarmentCategory()
      if (
        storedCategory === "tops" ||
        storedCategory === "bottoms" ||
        storedCategory === "one-pieces"
      ) {
        setSelectedCategoryState(storedCategory)
      }

      if (stored) {
        try {
          const human = await storedSelfieToHuman(stored)
          if (!cancelled) setHumanSelfie(human)
        } catch {
          clearStoredSelfie()
        }
      }

      if (!cancelled) setIsHydrated(true)
    }

    hydrate()
    return () => {
      cancelled = true
    }
  }, [])

  const setSelectedProduct = useCallback((product: Product) => {
    setSelectedProductId(product.id)
    setSelectedProductState(product)
    saveSelectedProductId(product.id)
  }, [])

  const setSelectedProductById = useCallback((id: number) => {
    setSelectedProductId(id)
    setSelectedProductState(null)
    saveSelectedProductId(id)
  }, [])

  const setSelectedCategory = useCallback((category: GarmentCategory) => {
    setSelectedCategoryState(category)
    saveGarmentCategory(category)
  }, [])

  const setHumanSelfieFromFile = useCallback(async (file: UploadFile) => {
    // Full-size phone photos are too large for the upload; store and send a resized JPEG.
    const prepared = await prepareSelfieFile(file)
    const stored = await fileToStoredSelfie(prepared)
    saveStoredSelfie(stored)
    const human = await storedSelfieToHuman(stored)
    setHumanSelfie(human)
    notifySuccess(`${t.photoSavedTitle}\n${t.photoSavedDesc}`)
  }, [])

  const clearHumanSelfie = useCallback(() => {
    clearStoredSelfie()
    setHumanSelfie(null)
    setTryOnResultUrl(null)
    setTryOnDemoResult(null)
    setCompletedResultsByProductId({})
    setRestoringTasksByProductId({})
    setRestoreErrorsByProductId({})
    setActiveTaskId(null)
    setActiveTryOnProductId(null)
    clearAllTryOnTasks()
  }, [])

  const resetTryOnResult = useCallback((productId?: number) => {
    if (productId != null) {
      setCompletedResultsByProductId((current) =>
        clearCompletedResult(current, productId),
      )
      setTryOnDemoResult((current) =>
        current?.productId === productId ? null : current,
      )
      setRestoreErrorsByProductId((current) => {
        const next = { ...current }
        delete next[productId]
        return next
      })
      clearTryOnTask(productId)
      return
    }
    setTryOnResultUrl(null)
    setTryOnDemoResult((current) => (current?.productId == null ? null : current))
    setActiveTaskId(null)
  }, [])

  const getCompletedTryOnResult = useCallback(
    (productId: number) => completedResultsByProductId[productId] ?? null,
    [completedResultsByProductId],
  )

  const isTryOnProcessingForProduct = useCallback(
    (productId?: number) =>
      isProcessing && (productId == null
        ? activeTryOnProductId == null
        : activeTryOnProductId === productId),
    [activeTryOnProductId, isProcessing],
  )

  const isRestoringTryOnResult = useCallback(
    (productId: number) => restoringTasksByProductId[productId] != null,
    [restoringTasksByProductId],
  )

  const getTryOnRestoreError = useCallback(
    (productId: number) => restoreErrorsByProductId[productId] ?? null,
    [restoreErrorsByProductId],
  )

  const requireSelfie = useCallback(() => {
    return humanSelfie !== null
  }, [humanSelfie])

  const notifyTryOnReady = useCallback(
    (productId: number | null, taskId: string | null, title: string, description: string) => {
      if (!productId) {
        notifySuccess(`${title}\n${description}`)
        return
      }
      toast(`${title}\n${description}`, "success", {
        label: t.viewTryOnResult,
        onPress: () => openProductTryOn(productId, taskId ?? undefined),
      })
    },
    [],
  )

  const restoreTryOnResult = useCallback(
    async (params: {
      taskId: string
      productId: number
      size: GarmentSize
      category: GarmentCategory
      colorName?: string | null
    }) => {
      const existing = completedResultsByProductId[params.productId]
      if (existing?.taskId === params.taskId) return
      if (restoringTaskIdsRef.current.has(params.taskId)) return

      restoringTaskIdsRef.current.add(params.taskId)
      setRestoringTasksByProductId((current) => ({
        ...current,
        [params.productId]: params.taskId,
      }))
      setRestoreErrorsByProductId((current) => {
        const next = { ...current }
        delete next[params.productId]
        return next
      })

      const stored = loadTryOnTask(params.productId)
      const metadata = stored?.taskId === params.taskId ? stored : params

      try {
        let status = await getTryOnStatus(params.taskId)
        if (status.product_id !== params.productId) {
          setRestoreErrorsByProductId((current) => ({
            ...current,
            [params.productId]: t.tryOnResultProductMismatch,
          }))
          return
        }
        if (status.status === "processing") {
          status = await pollTryOnUntilDone(params.taskId)
          if (status.product_id !== params.productId) {
            setRestoreErrorsByProductId((current) => ({
              ...current,
              [params.productId]: t.tryOnResultProductMismatch,
            }))
            return
          }
        }
        if (status.status === "failed" || !status.result_url) {
          setRestoreErrorsByProductId((current) => ({
            ...current,
            [params.productId]: t.tryOnResultRestoreFailed,
          }))
          return
        }

        const completedAt = Date.now()
        const result: CompletedTryOnResult = {
          taskId: params.taskId,
          productId: params.productId,
          resultUrl: status.result_url,
          size: metadata.size,
          category: metadata.category,
          colorName: metadata.colorName,
          completedAt,
        }
        setCompletedResultsByProductId((current) =>
          setCompletedResult(current, result),
        )
        saveTryOnTask({
          taskId: result.taskId,
          productId: result.productId,
          size: result.size,
          category: result.category,
          colorName: result.colorName,
          createdAt: stored?.createdAt ?? completedAt,
          completedAt,
        })
      } catch (error) {
        if (error instanceof TryOnApiError && error.statusCode === 401) {
          router.push({ pathname: "/login", params: { next: `/product/${params.productId}` } })
          return
        }
        setRestoreErrorsByProductId((current) => ({
          ...current,
          [params.productId]:
            error instanceof TryOnApiError && error.statusCode === 404
              ? t.tryOnTemporaryResultUnavailable
              : t.tryOnResultRestoreFailed,
        }))
      } finally {
        restoringTaskIdsRef.current.delete(params.taskId)
        setRestoringTasksByProductId((current) => {
          if (current[params.productId] !== params.taskId) return current
          const next = { ...current }
          delete next[params.productId]
          return next
        })
      }
    },
    [completedResultsByProductId],
  )

  const runTryOn = useCallback(
    async (params: {
      garmentImageUrl: string
      garmentName: string
      size: GarmentSize
      category?: GarmentCategory
      productId?: number | null
      colorName?: string
      demoMode?: boolean
      saveToHistory?: boolean
    }) => {
      const category = extractGarmentCategory(
        selectedProduct,
        params.category ?? selectedCategory,
      )
      const productId = params.productId ?? selectedProduct?.id ?? selectedProductId

      if (params.demoMode) {
        setActiveTryOnProductId(productId)
        setIsProcessing(true)
        if (productId != null) {
          setCompletedResultsByProductId((current) =>
            clearCompletedResult(current, productId),
          )
          setTryOnDemoResult((current) =>
            current?.productId === productId ? null : current,
          )
        } else {
          setTryOnResultUrl(null)
          setTryOnDemoResult(null)
        }
        setActiveTaskId(null)
        try {
          const garmentImageUrl = extractGarmentImageUrl(
            selectedProduct,
            params.garmentImageUrl,
            params.colorName,
          )
          await runDemoTryOnMock()
          const assets = getDemoTryOnAssets(garmentImageUrl)
          setTryOnDemoResult({
            beforeUrl: assets.beforeUrl,
            afterUrl: assets.afterUrl,
            productId,
          })
          notifyTryOnReady(
            productId,
            null,
            t.demoTryOnComplete,
            t.demoTryOnCompleteDesc,
          )
        } catch (error) {
          notifyError(error)
        } finally {
          setIsProcessing(false)
          setActiveTryOnProductId(null)
        }
        return
      }

      if (!humanSelfie) {
        return
      }

      if (!photoProcessingConsent) {
        notifyUserMessage(t.tryOnPhotoConsentRequired)
        return
      }

      if (isProcessing || tryOnInFlightRef.current) {
        return
      }
      const now = Date.now()
      if (now - lastTryOnAtRef.current < 1500) {
        return
      }
      lastTryOnAtRef.current = now

      setIsProcessing(true)
      setActiveTryOnProductId(productId)
      tryOnInFlightRef.current = true
      if (productId != null) {
        setCompletedResultsByProductId((current) =>
          clearCompletedResult(current, productId),
        )
        setTryOnDemoResult((current) =>
          current?.productId === productId ? null : current,
        )
        clearTryOnTask(productId)
      } else {
        setTryOnResultUrl(null)
        setTryOnDemoResult(null)
      }
      setActiveTaskId(null)

      try {
        const usesCatalogGarment = shouldUseCatalogGarmentResolution(productId)
        const garmentFile = usesCatalogGarment
          ? null
          : await urlToFile(
              extractGarmentImageUrl(
                selectedProduct,
                params.garmentImageUrl,
                params.colorName,
              ),
              `${params.garmentName.replace(/\s+/g, "-").toLowerCase()}.jpg`,
            )

        const { task_id } = await createTryOnJob({
          humanImage: await ensureUploadableSelfie(humanSelfie.file),
          garmentImage: garmentFile,
          size: params.size,
          category,
          productId,
          colorName: params.colorName,
          archiveSelfieConsent: false,
        })

        setActiveTaskId(task_id)
        const taskCreatedAt = Date.now()
        if (productId != null) {
          saveTryOnTask({
            taskId: task_id,
            productId,
            size: params.size,
            category,
            colorName: params.colorName,
            createdAt: taskCreatedAt,
          })
        }

        const finalStatus = await pollTryOnUntilDone(task_id)

        if (finalStatus.status === "failed") {
          throw new TryOnApiError(
            finalStatus.error ?? t.genericTechnicalError,
            finalStatus.error ? 422 : 500,
          )
        }

        if (finalStatus.result_url) {
          const completedAt = Date.now()
          if (productId != null) {
            setCompletedResultsByProductId((current) =>
              setCompletedResult(current, {
                taskId: task_id,
                productId,
                resultUrl: finalStatus.result_url!,
                size: params.size,
                category,
                colorName: params.colorName,
                completedAt,
              }),
            )
            saveTryOnTask({
              taskId: task_id,
              productId,
              size: params.size,
              category,
              colorName: params.colorName,
              createdAt: taskCreatedAt,
              completedAt,
            })
          } else {
            setTryOnResultUrl(finalStatus.result_url)
          }
          const shouldSave =
            params.saveToHistory ?? saveTryOnToHistoryRef.current
          if (shouldSave) {
            try {
              await saveTryOnHistory({
                product_id: productId,
                result_image_url: finalStatus.result_url,
                size: params.size,
                category,
              })
            } catch {
              // Non-blocking: wardrobe save can fail without breaking UX
            }
          }
          notifyTryOnReady(
            productId,
            task_id,
            t.tryOnReadyTitle,
            t.lookReadyDesc,
          )
        }
      } catch (error) {
        if (error instanceof TryOnApiError && error.statusCode === 401) {
          router.push({ pathname: "/login", params: { next: "/dressing-room" } })
          return
        }
        if (error instanceof TryOnApiError) {
          const kind = classifyBuyerTryOnError(error)
          const message =
            kind === "availability"
              ? t.tryOnTemporarilyUnavailable
              : kind === "catalog-garment"
                ? t.tryOnProductPhotoUnavailable
              : kind === "human-photo"
                ? t.tryOnHumanPhotoInvalid
                : kind === "garment-photo"
                  ? t.tryOnGarmentPhotoInvalid
                  : kind === "photo"
                    ? t.tryOnPhotoInvalid
                    : kind === "photo-too-large"
                      ? t.tryOnPhotoTooLarge
                      : (serverTryOnMessage(error.message) ?? t.genericTechnicalError)
          notifyUserMessage(message)
          return
        }
        notifyError(error, t.genericTechnicalError)
      } finally {
        tryOnInFlightRef.current = false
        setIsProcessing(false)
        setActiveTryOnProductId(null)
      }
    },
    [humanSelfie, isProcessing, selectedCategory, selectedProductId, selectedProduct, notifyTryOnReady, photoProcessingConsent],
  )

  const value = useMemo(
    () => ({
      humanSelfie,
      selectedProduct,
      selectedProductId,
      isHydrated,
      isProcessing,
      activeTryOnProductId,
      tryOnResultUrl,
      tryOnDemoResult,
      completedResultsByProductId,
      activeTaskId,
      selectedCategory,
      setSelectedCategory,
      setSelectedProduct,
      setSelectedProductById,
      setHumanSelfieFromFile,
      clearHumanSelfie,
      runTryOn,
      getCompletedTryOnResult,
      isTryOnProcessingForProduct,
      isRestoringTryOnResult,
      getTryOnRestoreError,
      restoreTryOnResult,
      resetTryOnResult,
      requireSelfie,
      saveTryOnToHistory,
      setSaveTryOnToHistory,
      photoProcessingConsent,
      setPhotoProcessingConsent,
    }),
    [
      humanSelfie,
      selectedProduct,
      selectedProductId,
      isHydrated,
      isProcessing,
      activeTryOnProductId,
      tryOnResultUrl,
      tryOnDemoResult,
      completedResultsByProductId,
      activeTaskId,
      selectedCategory,
      setSelectedCategory,
      setSelectedProduct,
      setSelectedProductById,
      setHumanSelfieFromFile,
      clearHumanSelfie,
      runTryOn,
      getCompletedTryOnResult,
      isTryOnProcessingForProduct,
      isRestoringTryOnResult,
      getTryOnRestoreError,
      restoreTryOnResult,
      resetTryOnResult,
      requireSelfie,
      saveTryOnToHistory,
      setSaveTryOnToHistory,
      photoProcessingConsent,
      setPhotoProcessingConsent,
    ],
  )

  return <VtonContext.Provider value={value}>{children}</VtonContext.Provider>
}

export function useVton() {
  const ctx = useContext(VtonContext)
  if (!ctx) {
    throw new Error("useVton must be used within VtonProvider")
  }
  return ctx
}
