// Log in on the app web build and count API requests for 15s (catches request/render loops).
// Usage: node scripts/request-count.cjs <email>   (password Password1!, app on :8081, API on :8000)
const { chromium } = require("playwright")
;(async () => {
  const [email] = process.argv.slice(2)
  const browser = await chromium.launch()
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "ru-RU" })).newPage()
  await page.addInitScript(() => localStorage.setItem("vton_selected_city", JSON.stringify({ id: 1, name: "Бишкек", slug: "bishkek" })))
  page.on("pageerror", (e) => console.log("PAGEERROR", e.message.slice(0, 200)))
  page.on("console", (m) => { if (["error","warning"].includes(m.type())) console.log("CONSOLE", m.type(), m.text().slice(0, 160)) })
  await page.goto("http://localhost:8081/login", { waitUntil: "networkidle" })
  await page.waitForTimeout(1500)
  const counts = {}
  let counting = false
  page.on("request", (r) => {
    if (!counting) return
    const u = new URL(r.url())
    if (u.port !== "8000") return
    const k = r.method() + " " + u.pathname.replace(/\/\d+/g, "/:id")
    counts[k] = (counts[k] || 0) + 1
  })
  const inputs = page.locator("input:visible")
  await inputs.nth(0).fill(email)
  await inputs.nth(1).fill("Password1!")
  counting = true
  const t0 = Date.now()
  await page.getByText(/^Войти$/).last().click()
  await page.waitForTimeout(15000)
  console.log(email, "url:", page.url(), "requests in 15s:", Object.values(counts).reduce((a, b) => a + b, 0))
  for (const [k, v] of Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8)) console.log("  ", v, k)
  await browser.close()
})()
