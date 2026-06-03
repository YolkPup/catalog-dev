/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require('playwright')
const path = require('path')

async function main() {
  const EMAIL = process.env.TEST_EMAIL || 'dataset-tester-1779735022967@catalog-test.com'
  const PASSWORD = process.env.TEST_PASSWORD || 'TestCatalog2026!'
  const BASE = process.env.BASE_URL || 'http://localhost:3000'

  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1512, height: 982 } })
  const page = await context.newPage()
  const events = []
  const requests = []

  page.on('response', async (res) => {
    const url = res.url()
    if (
      url.includes('/rest/v1/saved_outfits') ||
      url.includes('/rest/v1/worn_outfits') ||
      url.includes('/api/generate-outfit')
    ) {
      let body = ''
      try {
        body = await res.text()
      } catch (_) {
        body = ''
      }
      events.push({
        url,
        status: res.status(),
        body: body.slice(0, 300),
      })
    }
  })
  page.on('request', (req) => {
    const url = req.url()
    if (url.includes('/rest/v1/saved_outfits') || url.includes('/rest/v1/worn_outfits')) {
      requests.push({
        method: req.method(),
        url,
        body: (req.postData() || '').slice(0, 300),
      })
    }
  })

  await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded', timeout: 120000 })
  await page.locator('input[type="email"]').first().fill(EMAIL)
  await page.locator('input[type="password"]').first().fill(PASSWORD)
  await page.getByRole('button', { name: /^Sign In\b/i }).first().click()
  await page.waitForURL(/\/dashboard/, { timeout: 120000 })
  await page.waitForTimeout(1200)

  await page.getByRole('button', { name: /Stylist/i }).first().click()
  await page.waitForTimeout(900)
  await page.getByRole('button', { name: /Casual/i }).first().click()
  await page.getByRole('button', { name: /Generate Outfits/i }).first().click()
  await page.waitForFunction(
    () => document.body.innerText.includes('Outfit 1') || document.body.innerText.includes('No suitable items'),
    { timeout: 60000 }
  )
  await page.waitForTimeout(1000)
  const outfitHeadingCount = await page.locator('text=Outfit 1').count()
  const saveCount = await page.getByRole('button', { name: /^Save$/i }).count()
  const wearCount = await page.getByRole('button', { name: /Wear Today/i }).count()

  const saveBtn = page.getByRole('button', { name: /\bSave\b/i }).first()
  if (await saveBtn.count()) {
    await saveBtn.click()
    await page.waitForTimeout(2500)
  }

  const wearBtn = page.getByRole('button', { name: /Wear Today/i }).first()
  if (await wearBtn.count()) {
    await wearBtn.click()
    await page.waitForTimeout(2500)
  }

  const text = await page.locator('body').innerText()
  const shot = path.join(process.cwd(), 'test-artifacts', 'test-save-wear-state.png')
  await page.screenshot({ path: shot, fullPage: true })
  const messages = text
    .split('\n')
    .filter((t) => /saved|worn|error|failed/i.test(t))
    .slice(0, 12)

  console.log(JSON.stringify({
    url: page.url(),
    hasOccasionPrompt: text.includes("What") && text.includes("occasion"),
    hasGenerateOutfits: text.includes('Generate Outfits'),
    screenshot: shot,
    outfitHeadingCount,
    saveCount,
    wearCount,
    messages,
    requests,
    events
  }, null, 2))

  await context.close()
  await browser.close()
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
