// Capture phone-width screenshots of a list of routes.
// Usage: node scripts/capture.mjs <baseUrl> <outDir> <suffix> [route ...]
// Remote stock images (blocked in the sandbox) are replaced by local VITON-HD cloth images.
import { createRequire } from "node:module"
const { chromium } = createRequire(import.meta.url)("playwright")
import fs from "node:fs"
import path from "node:path"

const [baseUrl, outDir, suffix, ...routes] = process.argv.slice(2)
const clothDir = process.env.CLOTH_DIR || "/home/user/vtonchameleon-backend/seed_data/viton_hd_cloth/images"
const clothFiles = fs.existsSync(clothDir) ? fs.readdirSync(clothDir).sort() : []
const theme = process.env.THEME || "light"
const cookies = process.env.COOKIES ? JSON.parse(process.env.COOKIES) : []

function hash(s) {
  let h = 0
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h
}

fs.mkdirSync(outDir, { recursive: true })
const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
  colorScheme: theme,
  isMobile: true,
  hasTouch: true,
  locale: "ru-RU",
})
if (cookies.length) await context.addCookies(cookies)
// Pre-select a city (Bishkek) so the first-visit city picker does not cover the screen.
const city = process.env.CITY || JSON.stringify({ id: 1, name: "Бишкек", slug: "bishkek" })
await context.addInitScript((value) => {
  try {
    localStorage.setItem("vton_selected_city", value)
    document.cookie = `vton_selected_city=${encodeURIComponent(value)}; path=/`
  } catch {}
}, city)
// Optional preset localStorage (e.g. LS='{"theme":"dark","vton_translate_lang":"en"}') — same keys on site and app.
if (process.env.LS) {
  await context.addInitScript((raw) => {
    try {
      const values = JSON.parse(raw)
      for (const [k, v] of Object.entries(values)) localStorage.setItem(k, String(v))
      if (values.vton_translate_lang) document.cookie = `googtrans=/ru/${values.vton_translate_lang}; path=/`
    } catch {}
  }, process.env.LS)
}
await context.route(/images\.unsplash\.com|images\.pexels\.com/, async (route) => {
  if (!clothFiles.length) return route.abort()
  const file = clothFiles[hash(route.request().url()) % clothFiles.length]
  await route.fulfill({ path: path.join(clothDir, file), contentType: "image/jpeg" })
})
const page = await context.newPage()
if (process.env.LOGIN_EMAIL) {
  // Sign in through the UI (works for the website and the app's web build).
  await page.goto(baseUrl + "/login", { waitUntil: "networkidle", timeout: 45000 }).catch(() => {})
  await page.waitForTimeout(2000)
  const inputs = page.locator("input:visible")
  await inputs.nth(0).fill(process.env.LOGIN_EMAIL)
  await inputs.nth(1).fill(process.env.LOGIN_PASSWORD || "")
  await page.getByText(/^(Войти|Sign in)$/).last().click()
  await page.waitForTimeout(4000)
  console.log("logged in, now at", page.url())
}
for (const route of routes) {
  const name = route === "/" ? "home" : route.replace(/^\//, "").replace(/[/?=&]/g, "_")
  try {
    await page.goto(baseUrl + route, { waitUntil: "networkidle", timeout: 45000 })
  } catch {}
  await page.waitForTimeout(Number(process.env.WAIT_MS || 1500))
  // Optional: click a button by its text (e.g. CLICK_TEXT="Добавить шаблон"), then scroll a text into view.
  if (process.env.CLICK_TEXT) {
    await page.getByText(process.env.CLICK_TEXT, { exact: true }).last().click().catch((e) => console.log("click failed", e.message))
    await page.waitForTimeout(800)
  }
  if (process.env.SCROLL_TEXT) {
    await page.getByText(process.env.SCROLL_TEXT, { exact: true }).last().evaluate((el) => el.scrollIntoView({ block: "start" })).catch((e) => console.log("scroll failed", e.message))
    await page.waitForTimeout(800)
  }
  const frames = Number(process.env.FRAMES || 1)
  for (let i = 0; i < frames; i++) {
    if (i > 0) {
      // Scroll the page (website) or the largest scrollable element (React Native Web ScrollView).
      await page.evaluate((dy) => {
        const els = [...document.querySelectorAll("*")].filter(
          (el) => el.scrollHeight > el.clientHeight + 20 && /(auto|scroll)/.test(getComputedStyle(el).overflowY),
        )
        els.sort((a, b) => b.clientHeight - a.clientHeight)
        if (els[0] && els[0] !== document.documentElement && els[0] !== document.body) els[0].scrollBy(0, dy)
        else window.scrollBy(0, dy)
      }, 640)
      await page.waitForTimeout(700)
    }
    const file = path.join(outDir, `${name}${frames > 1 ? `-${i + 1}` : ""}.${suffix}.png`)
    await page.screenshot({ path: file })
    console.log("saved", file)
  }
}
await browser.close()
