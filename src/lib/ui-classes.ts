/** Obsidian Neon — shared Tailwind class groups. */

export const AUTH_PAGE_BG =
  "relative flex min-h-screen items-center justify-center bg-neutral-50 px-4 dark:bg-background"

export const AUTH_CARD =
  "w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm dark:border-neutral-800 dark:bg-neutral-900"

export const AUTH_INPUT =
  "mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm text-neutral-900 outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/30 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-cyan-500 dark:focus:ring-cyan-500/30"

export const AUTH_BTN_PRIMARY =
  "w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:opacity-60 dark:bg-cyan-600 dark:text-zinc-950 dark:hover:bg-cyan-500 dark:hover:neon-glow-strong"

export const AUTH_LINK =
  "font-semibold text-cyan-700 hover:underline dark:text-cyan-400"

export const AUTH_LOGO =
  "text-xs font-semibold uppercase tracking-widest text-cyan-800 dark:text-cyan-400 neon-glow"

export const SETTINGS_CARD =
  "rounded-xl border border-neutral-200 bg-gradient-to-br from-neutral-50/90 to-card p-6 shadow-sm dark:border-neutral-800 dark:from-neutral-900/80 dark:to-neutral-900"

export const SETTINGS_SECTION_TITLE =
  "flex items-center gap-2 text-cyan-800 dark:text-cyan-400"

export const SETTINGS_DELIVERY_ROW =
  "flex flex-row items-start justify-between gap-4 rounded-lg border border-neutral-200 bg-neutral-50/90 p-4 dark:border-neutral-700 dark:bg-neutral-900/60"

export const SEARCH_EMPTY_STATE =
  "rounded-xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center dark:border-neutral-800 dark:bg-neutral-900"

export const NAV_LINK =
  "text-neutral-700 transition-colors hover:text-cyan-700 dark:text-neutral-300 dark:hover:text-cyan-400"

/** "For you" — red in light, cyan neon in dark */
export const NAV_LINK_FOR_YOU =
  "text-red-500 transition-colors hover:text-red-600 dark:text-cyan-400 dark:hover:text-cyan-300"

export const NAV_LINK_FOR_YOU_ACTIVE =
  "text-red-600 dark:text-cyan-400 neon-glow"

export const FITTING_ROOM_GRADIENT =
  "bg-gradient-to-r from-cyan-600 via-primary to-cyan-800 bg-clip-text text-transparent dark:from-cyan-400 dark:via-cyan-300 dark:to-cyan-500"

export const CITY_PICKER_TRIGGER =
  "group h-9 gap-1.5 rounded-full px-3 font-medium text-foreground transition-colors hover:bg-cyan-600/10 hover:text-cyan-800 dark:hover:bg-cyan-950/40 dark:hover:text-cyan-400"

export const CITY_PICKER_ICON =
  "h-4 w-4 shrink-0 text-neutral-600 transition-colors group-hover:text-cyan-700 dark:text-cyan-400 dark:neon-glow"

export const CITY_TAG =
  "border border-neutral-200 bg-neutral-100 px-3 py-1.5 text-neutral-800 rounded-full dark:border-cyan-950 dark:bg-zinc-900/50 dark:text-cyan-400"

export const PRODUCT_TAG_CHIP =
  "rounded border border-gray-200 bg-gray-100 px-2 py-1 text-sm text-gray-800 cursor-pointer transition-opacity hover:opacity-80 dark:border-cyan-950 dark:bg-zinc-900 dark:text-cyan-400"

export const NEON_BADGE =
  "inline-flex items-center gap-1.5 rounded-full bg-neutral-900 px-3 py-1.5 text-neutral-600 dark:bg-zinc-900/40 dark:text-cyan-400 neon-glow"

export const CHAT_EMPTY_ICON_WRAP =
  "flex h-24 w-24 items-center justify-center rounded-full border border-neutral-200 bg-neutral-100 dark:border-cyan-800 dark:bg-neutral-900"

export const CHAT_EMPTY_ICON =
  "h-12 w-12 text-neutral-400 dark:text-cyan-600"

export const CHAT_SENDER_NAME =
  "font-semibold text-neutral-900 dark:text-white"

export const TRANSLATOR_ICON =
  "text-neutral-500 dark:text-neutral-600"

/** Full-width page shell with mobile bottom-nav clearance. */
export const PAGE_MAIN =
  "w-full min-w-0 min-h-[100dvh] bg-background pb-[calc(4rem+env(safe-area-inset-bottom,0px))] lg:pb-8"

/** Centered content column — always spans available width on phones. */
export const PAGE_CONTAINER =
  "mx-auto w-full min-w-0 max-w-7xl px-3 sm:px-4 lg:px-8"
