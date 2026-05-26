/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')

const EMAIL = process.env.TEST_EMAIL || 'dataset-tester-1779735022967@catalog-test.com'
const PASSWORD = process.env.TEST_PASSWORD || 'TestCatalog2026!'
const BASE_URL = process.env.BASE_URL || 'http://localhost:3001'
const OUTPUT_DIR = path.join(process.cwd(), 'test-artifacts')

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true })
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1512, height: 982 } })
  const page = await context.newPage()

  await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded', timeout: 120000 })
  await page.locator('input[type="email"]').first().fill(EMAIL)
  await page.locator('input[type="password"]').first().fill(PASSWORD)
  await page.getByRole('button', { name: /^Sign In\b/i }).first().click()
  await page.waitForURL(/\/dashboard/, { timeout: 120000 })
  await page.waitForTimeout(2500)

  const stylistButtons = page.locator('button', { hasText: 'Stylist' })
  const count = await stylistButtons.count()
  console.log('stylist button count', count)
  if (count > 0) {
    await stylistButtons.first().click()
    await page.waitForTimeout(2000)
  }

  const bodyText = await page.locator('body').innerText()
  const shot = path.join(OUTPUT_DIR, 'debug-generate-open.png')
  await page.screenshot({ path: shot, fullPage: true })

  console.log('URL:', page.url())
  console.log('HAS_CASUAL:', bodyText.includes('Casual'))
  console.log('HAS_OCCASION_TEXT:', bodyText.includes("What") && bodyText.includes('occasion'))
  console.log('HAS_GENERATE_OUTFITS:', bodyText.includes('Generate Outfits'))
  console.log('SCREENSHOT:', shot)

  await context.close()
  await browser.close()
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
