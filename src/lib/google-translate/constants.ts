/** Source language — matches hardcoded Russian UI strings in the codebase. */
export const PAGE_LANGUAGE = "ru"

/** Default language shown to users when no preference is stored. */
export const DEFAULT_ACTIVE_LANGUAGE = "ru"

export const STORAGE_KEY = "vton_translate_lang"

export interface TranslateLanguage {
  code: string
  label: string
  nativeLabel: string
}

/** Curated list — must match Google Translate `includedLanguages` codes. */
export const TRANSLATE_LANGUAGES: TranslateLanguage[] = [
  { code: "ru", label: "Russian", nativeLabel: "Русский" },
  { code: "en", label: "English", nativeLabel: "English" },
  { code: "es", label: "Spanish", nativeLabel: "Español" },
  { code: "zh-CN", label: "Chinese", nativeLabel: "中文" },
  { code: "fr", label: "French", nativeLabel: "Français" },
  { code: "de", label: "German", nativeLabel: "Deutsch" },
  { code: "ar", label: "Arabic", nativeLabel: "العربية" },
  { code: "tr", label: "Turkish", nativeLabel: "Türkçe" },
  { code: "ja", label: "Japanese", nativeLabel: "日本語" },
  { code: "ko", label: "Korean", nativeLabel: "한국어" },
  { code: "pt", label: "Portuguese", nativeLabel: "Português" },
  { code: "it", label: "Italian", nativeLabel: "Italiano" },
  { code: "pl", label: "Polish", nativeLabel: "Polski" },
  { code: "uk", label: "Ukrainian", nativeLabel: "Українська" },
  { code: "hi", label: "Hindi", nativeLabel: "हिन्दी" },
  { code: "nl", label: "Dutch", nativeLabel: "Nederlands" },
  { code: "sv", label: "Swedish", nativeLabel: "Svenska" },
  { code: "he", label: "Hebrew", nativeLabel: "עברית" },
  { code: "th", label: "Thai", nativeLabel: "ไทย" },
  { code: "vi", label: "Vietnamese", nativeLabel: "Tiếng Việt" },
]

export const INCLUDED_LANGUAGES = TRANSLATE_LANGUAGES.map((l) => l.code).join(",")
