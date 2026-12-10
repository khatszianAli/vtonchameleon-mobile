// Render the native splash image (outline VTON) from the same glyph paths as the launch intro,
// so the OS splash and the first frame of the animation are identical.
// Usage: node scripts/make-splash.cjs   → assets/images/splash-vton.png
const fs = require("fs")
const path = require("path")
const { chromium } = require("playwright")

const root = path.resolve(__dirname, "..")
const src = fs.readFileSync(path.join(root, "src/components/motion/vton-glyphs.ts"), "utf8")
const width = Number(/width: (\d+)/.exec(src)[1])
const height = Number(/height: (\d+)/.exec(src)[1])
const d = /VTON_PATH = "([^"]+)"/.exec(src)[1]
const WORD_W = 260 // keep in sync with launch-intro.tsx
const OUTLINE_PT = 1.5
const WORD_H = Math.round((WORD_W * height) / width)
const STROKE = (OUTLINE_PT * width) / WORD_W
const SCALE = 4
const w = (WORD_W + OUTLINE_PT * 2) * SCALE
const h = (WORD_H + OUTLINE_PT * 2) * SCALE

;(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: Math.ceil(w) + 20, height: Math.ceil(h) + 20 } })
  await page.setContent(`<html><body style="margin:0;background:transparent">
    <svg id="s" width="${w}" height="${h}" viewBox="${-STROKE} ${-STROKE} ${width + STROKE * 2} ${height + STROKE * 2}" xmlns="http://www.w3.org/2000/svg">
      <path d="${d}" fill="none" stroke="rgba(255,255,255,0.38)" stroke-width="${STROKE}" stroke-linejoin="round"/>
    </svg></body></html>`)
  await page.locator("#s").screenshot({ path: path.join(root, "assets/images/splash-vton.png"), omitBackground: true })
  await browser.close()
  console.log("splash-vton.png", w, "x", h, "→ imageWidth", WORD_W + OUTLINE_PT * 2)
})()
