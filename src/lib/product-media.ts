import type { ImagesByColor } from "@/lib/product-images"
import { DEFAULT_COLOR_KEY, colorNamesFromMap, imagesForColor } from "@/lib/product-images"
import { normalizeAssetPath } from "@/lib/media-url"
import { resolveCatalogMediaUrl } from "@/lib/catalog-media-url"

export type ProductColorMediaMeta = {
  try_on_hidden?: boolean
  video_covers?: Record<string, string>
  video_hls?: Record<string, string>
}

export type ProductMediaMetaByColor = Record<string, ProductColorMediaMeta>

const VIDEO_EXTENSIONS = [".mp4", ".webm", ".mov", ".m4v"]

export function isVideoUrl(url: string): boolean {
  const path = url.split("?")[0]?.toLowerCase() ?? ""
  return VIDEO_EXTENSIONS.some((ext) => path.endsWith(ext))
}

export function mediaKindFromUrl(url: string): "image" | "video" {
  return isVideoUrl(url) ? "video" : "image"
}

export function videoCoversForColor(
  meta: ProductMediaMetaByColor | undefined,
  colorName: string,
): Record<string, string> {
  if (!meta) return {}
  const name = colorName.trim() || DEFAULT_COLOR_KEY
  const merged: Record<string, string> = {}
  const keys = new Set<string>([name, DEFAULT_COLOR_KEY, ...Object.keys(meta)])
  for (const key of keys) {
    const covers = meta[key]?.video_covers
    if (!covers) continue
    Object.assign(merged, covers)
  }
  return merged
}

export function videoCoverForUrl(
  videoUrl: string,
  options: {
    mediaMeta?: ProductMediaMetaByColor
    colorName?: string
  },
): string | undefined {
  const target = normalizeAssetPath(videoUrl)
  if (!target) return undefined
  const covers = videoCoversForColor(
    options.mediaMeta,
    options.colorName?.trim() || DEFAULT_COLOR_KEY,
  )
  for (const [key, value] of Object.entries(covers)) {
    if (normalizeAssetPath(key) === target && value.trim()) {
      return value.trim()
    }
  }
  return undefined
}

export function videoHlsForColor(
  meta: ProductMediaMetaByColor | undefined,
  colorName: string,
): Record<string, string> {
  if (!meta) return {}
  const name = colorName.trim() || DEFAULT_COLOR_KEY
  const merged: Record<string, string> = {}
  const keys = new Set<string>([name, DEFAULT_COLOR_KEY, ...Object.keys(meta)])
  for (const key of keys) {
    const streams = meta[key]?.video_hls
    if (!streams) continue
    Object.assign(merged, streams)
  }
  return merged
}

/** Default HLS manifest path for a gallery video (`{stem}/hls/index.m3u8`). */
export function hlsManifestFromVideoUrl(videoUrl: string): string | undefined {
  const path = videoUrl.split("?")[0] ?? ""
  for (const ext of VIDEO_EXTENSIONS) {
    if (path.toLowerCase().endsWith(ext)) {
      return `${path.slice(0, -ext.length)}/hls/index.m3u8`
    }
  }
  return undefined
}

export function videoHlsForUrl(
  videoUrl: string,
  options: {
    mediaMeta?: ProductMediaMetaByColor
    colorName?: string
  },
): string | undefined {
  const target = normalizeAssetPath(videoUrl)
  if (!target) return undefined
  const streams = videoHlsForColor(
    options.mediaMeta,
    options.colorName?.trim() || DEFAULT_COLOR_KEY,
  )
  for (const [key, value] of Object.entries(streams)) {
    if (normalizeAssetPath(key) === target && value.trim()) {
      return value.trim()
    }
  }
  return undefined
}

/** Resolve the poster image for a specific gallery video. */
export function videoPosterForUrl(
  videoUrl: string,
  options: {
    galleryUrls: string[]
    mediaMeta?: ProductMediaMetaByColor
    colorName?: string
  },
): string | undefined {
  const custom = videoCoverForUrl(videoUrl, {
    mediaMeta: options.mediaMeta,
    colorName: options.colorName,
  })
  if (custom) return custom

  const still = galleryPosterUrl(
    options.galleryUrls.filter((url) => url !== videoUrl),
  )
  if (still) return still

  return videoPosterFromUrl(videoUrl)
}

/** JPEG poster generated on upload: ``video.mp4`` → ``video.poster.jpg``. */
export function videoPosterFromUrl(videoUrl: string): string | undefined {
  if (!isVideoUrl(videoUrl)) return undefined
  const path = videoUrl.split("?")[0] ?? ""
  if (!path) return undefined
  return path.replace(/\.(mp4|webm|mov|m4v)$/i, ".poster.jpg")
}

/** First still image or generated video poster for storefront previews. */
export function galleryPosterUrl(urls: string[]): string | undefined {
  const still = urls.find((url) => url.trim() && !isVideoUrl(url))
  if (still) return still
  for (const url of urls) {
    if (!isVideoUrl(url)) continue
    const generated = videoPosterFromUrl(url)
    if (generated) return generated
  }
  return undefined
}

export function galleryHasVideo(urls: string[]): boolean {
  return urls.some((url) => isVideoUrl(url))
}

export const PRODUCT_PLACEHOLDER_IMAGE = "/images/product-1.jpg"

/**
 * Catalog grid thumbnail: storefront-visible still or video poster.
 * Respects try_on_hidden and custom video_covers; never returns a raw video URL.
 */
export function storefrontGridCoverForColor(
  map: ImagesByColor,
  colorName: string,
  meta?: ProductMediaMetaByColor,
): string {
  const allUrls = imagesForColor(map, colorName)

  for (const url of allUrls) {
    if (!isVideoUrl(url)) continue
    const custom = videoCoverForUrl(url, { mediaMeta: meta, colorName })
    if (custom && !isVideoUrl(custom)) return resolveCatalogMediaUrl(custom)
  }

  const catalog = catalogImagesForColor(map, colorName, meta)

  const still = catalog.find((url) => url.trim() && !isVideoUrl(url))
  if (still) return resolveCatalogMediaUrl(still)

  if (allUrls.length >= 2 && !isTryOnHiddenForColor(meta, colorName)) {
    const tryOn = allUrls[0]?.trim() ?? ""
    if (tryOn && !isVideoUrl(tryOn)) {
      const bareVideosOnly =
        catalog.length > 0 && catalog.every((url) => isVideoUrl(url))
      if (bareVideosOnly) {
        const hasCustomCover = catalog.some(
          (url) =>
            isVideoUrl(url) &&
            videoCoverForUrl(url, { mediaMeta: meta, colorName }),
        )
        if (!hasCustomCover) {
          return resolveCatalogMediaUrl(tryOn)
        }
      }
    }
  }

  for (const url of catalog) {
    if (!isVideoUrl(url)) continue
    const poster = videoPosterForUrl(url, {
      galleryUrls: catalog,
      mediaMeta: meta,
      colorName,
    })
    if (poster) return resolveCatalogMediaUrl(poster)
  }

  return ""
}

export type CatalogThumbnailOptions = {
  mediaMeta?: ProductMediaMetaByColor
  colorName?: string
}

/** Safe still URL for product cards in grids, search, chat, etc. */
export function catalogThumbnailSrc(
  image: string,
  galleryUrls: string[],
  fallback: string = PRODUCT_PLACEHOLDER_IMAGE,
  options?: CatalogThumbnailOptions,
): string {
  const trimmed = image.trim()
  if (trimmed && !isVideoUrl(trimmed)) {
    return resolveCatalogMediaUrl(trimmed)
  }

  const poster = galleryPosterUrl(galleryUrls)
  if (poster) return resolveCatalogMediaUrl(poster)

  for (const url of galleryUrls) {
    if (!isVideoUrl(url)) continue
    const videoPoster = videoPosterForUrl(url, {
      galleryUrls,
      mediaMeta: options?.mediaMeta,
      colorName: options?.colorName,
    })
    if (videoPoster) return resolveCatalogMediaUrl(videoPoster)
  }

  if (image.trim() && isVideoUrl(image)) {
    const fromMeta = videoPosterForUrl(image, {
      galleryUrls,
      mediaMeta: options?.mediaMeta,
      colorName: options?.colorName,
    })
    if (fromMeta) return resolveCatalogMediaUrl(fromMeta)
    const generated = videoPosterFromUrl(image)
    if (generated) return resolveCatalogMediaUrl(generated)
  }
  if (image.trim() && !isVideoUrl(image)) return resolveCatalogMediaUrl(image)
  return fallback
}

export function isTryOnHiddenForColor(
  meta: ProductMediaMetaByColor | undefined,
  colorName: string,
): boolean {
  if (!meta) return false
  const name = colorName.trim() || DEFAULT_COLOR_KEY
  return Boolean(meta[name]?.try_on_hidden ?? meta[DEFAULT_COLOR_KEY]?.try_on_hidden)
}

/**
 * Images used for catalog cards: skip try-on flat-lay at index 0 when the
 * listing has a separate gallery (2+ URLs). PDP may still show try-on when
 * it is not hidden in seller settings.
 */
export function catalogImagesForColor(
  map: ImagesByColor,
  colorName: string,
  meta?: ProductMediaMetaByColor,
): string[] {
  const urls = imagesForColor(map, colorName)
  if (!urls.length) return []
  if (urls.length === 1) return urls
  if (isTryOnHiddenForColor(meta, colorName)) {
    return urls.slice(1)
  }
  const first = urls[0]?.trim() ?? ""
  if (!first || isVideoUrl(first)) return urls
  return urls.slice(1)
}

/** Storefront gallery: skip hidden try-on (index 0), keep videos. */
export function storefrontImagesForColor(
  map: ImagesByColor,
  colorName: string,
  meta?: ProductMediaMetaByColor,
): string[] {
  const urls = imagesForColor(map, colorName)
  if (!urls.length) return []
  if (isTryOnHiddenForColor(meta, colorName)) {
    return urls.length > 1 ? urls.slice(1) : []
  }
  return urls
}

/**
 * Still image for VTON garment input.
 * Always prefers the try-on flat-lay at index 0 when it is a photo, even if
 * hidden from the storefront. Never returns a video URL or video poster.
 */
export function tryOnGarmentImageForColor(
  map: ImagesByColor,
  colorName: string,
): string {
  const urls = imagesForColor(map, colorName)
  if (!urls.length) return ""

  const tryOnSlot = urls[0]?.trim() ?? ""
  if (tryOnSlot && !isVideoUrl(tryOnSlot)) {
    return tryOnSlot
  }

  for (const url of urls) {
    const trimmed = url.trim()
    if (trimmed && !isVideoUrl(trimmed)) {
      return trimmed
    }
  }
  return ""
}

export function tryOnGarmentImageForProduct(
  product: {
    imagesByColor?: ImagesByColor
    colors?: Array<{ name?: string }>
  },
  colorName?: string,
): string {
  const map = product.imagesByColor
  if (!map || Object.keys(map).length === 0) return ""
  const resolvedColor =
    colorName?.trim() ||
    product.colors?.[0]?.name?.trim() ||
    colorNamesFromMap(map)[0] ||
    DEFAULT_COLOR_KEY
  return tryOnGarmentImageForColor(map, resolvedColor)
}

export function storefrontCoverForColor(
  map: ImagesByColor,
  colorName: string,
  meta?: ProductMediaMetaByColor,
): string {
  const cover = storefrontGridCoverForColor(map, colorName, meta)
  if (cover) return cover
  return imagesForColor(map, colorName)[0] ?? ""
}

export function parseMediaMetaByColor(raw: unknown): ProductMediaMetaByColor {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {}
  const result: ProductMediaMetaByColor = {}
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const name = key.trim() || DEFAULT_COLOR_KEY
    if (value && typeof value === "object" && !Array.isArray(value)) {
      const flags = value as Record<string, unknown>
      const entry: ProductColorMediaMeta = {}
      if (flags.try_on_hidden === true) {
        entry.try_on_hidden = true
      }
      if (flags.video_covers && typeof flags.video_covers === "object") {
        const covers: Record<string, string> = {}
        for (const [videoUrl, coverUrl] of Object.entries(
          flags.video_covers as Record<string, unknown>,
        )) {
          const video = String(videoUrl).trim()
          const cover = String(coverUrl ?? "").trim()
          if (video && cover) covers[video] = cover
        }
        if (Object.keys(covers).length > 0) {
          entry.video_covers = covers
        }
      }
      if (flags.video_hls && typeof flags.video_hls === "object") {
        const streams: Record<string, string> = {}
        for (const [videoUrl, manifestUrl] of Object.entries(
          flags.video_hls as Record<string, unknown>,
        )) {
          const video = String(videoUrl).trim()
          const manifest = String(manifestUrl ?? "").trim()
          if (video && manifest) streams[video] = manifest
        }
        if (Object.keys(streams).length > 0) {
          entry.video_hls = streams
        }
      }
      if (Object.keys(entry).length > 0) {
        result[name] = entry
      }
    }
  }
  return result
}

export function serializeMediaMetaByColor(
  blocks: Array<{
    colorName: string
    tryOnHidden: boolean
    galleryItems?: Array<{
      type: string
      video?: { kind: string; url?: string }
      cover?: { kind: string; url?: string } | null
    }>
  }>,
): ProductMediaMetaByColor {
  const result: ProductMediaMetaByColor = {}
  for (const block of blocks) {
    const name = block.colorName.trim() || DEFAULT_COLOR_KEY
    const entry: ProductColorMediaMeta = {}
    if (block.tryOnHidden) {
      entry.try_on_hidden = true
    }
    const covers: Record<string, string> = {}
    for (const item of block.galleryItems ?? []) {
      if (item.type !== "video" || item.video?.kind !== "url") continue
      const videoUrl = item.video.url?.trim()
      const coverUrl = item.cover?.kind === "url" ? item.cover.url?.trim() : ""
      if (videoUrl && coverUrl) {
        covers[videoUrl] = coverUrl
      }
    }
    if (Object.keys(covers).length > 0) {
      entry.video_covers = covers
    }
    if (Object.keys(entry).length > 0) {
      result[name] = entry
    }
  }
  return result
}
