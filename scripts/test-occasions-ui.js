/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')

const EMAIL = process.env.TEST_EMAIL || 'dataset-tester-1779735022967@catalog-test.com'
const PASSWORD = process.env.TEST_PASSWORD || 'TestCatalog2026!'
const BASE_URL = process.env.BASE_URL || 'http://localhost:3001'
const OUTPUT_DIR = path.join(process.cwd(), 'test-artifacts')
const OCCASIONS = ['Casual', 'Work', 'Date Night', 'Formal Event', 'Gym/Active', 'Party', 'Vacation', 'Interview']

function sanitize(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

async function ensureGenerateView(page) {
  // Return from results view if needed.
  const backButton = page.locator('button').filter({ has: page.locator('span.material-symbols-outlined', { hasText: 'arrow_back' }) }).first()
  if (await backButton.isVisible({ timeout: 1000 }).catch(() => false)) {
    await backButton.click()
    await page.waitForTimeout(500)
  }

  // Move to Generate section if not already there.
  const generateCta = page.getByRole('button', { name: /Generate Outfits/i })
  if (!(await generateCta.isVisible({ timeout: 1500 }).catch(() => false))) {
    const generateNav = page.locator('button', { hasText: 'Stylist' }).first()
    if (await generateNav.isVisible({ timeout: 1500 }).catch(() => false)) {
      await generateNav.click()
      await page.waitForTimeout(1200)
    }
  }
}

async function testOccasion(page, occasion) {
  await ensureGenerateView(page)

  const occasionButton = page.locator('button', { hasText: occasion }).first()
  await occasionButton.waitFor({ timeout: 15000 })
  await occasionButton.click()

  const generateButton = page.getByRole('button', { name: /Generate Outfits/i })
  await generateButton.click()

  // Wait for loading state to settle (or timeout if generation hangs).
  await page.waitForTimeout(1200)
  const settled = await page.waitForFunction(
    () => !document.body.innerText.includes('AI is styling your outfit...'),
    null,
    { timeout: 120000 }
  ).then(() => true).catch(() => false)

  const screenshotPath = path.join(OUTPUT_DIR, `occasion-${sanitize(occasion)}.png`)
  await page.screenshot({ path: screenshotPath, fullPage: true })

  const text = await page.locator('body').innerText()
  const stillLoading = text.includes('AI is styling your outfit...')
  const hasEmpty = /No suitable items|Generation failed|Network error|wardrobe is empty/i.test(text)
  const lookMatches = text.match(/Look #/g) || []

  return {
    occasion,
    screenshotPath,
    looksShown: lookMatches.length,
    status: hasEmpty
      ? 'no_outfits_or_error'
      : (lookMatches.length > 0
        ? 'outfits_generated'
        : (stillLoading || !settled ? 'loading_timeout' : 'unknown')),
  }
}

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true })
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1512, height: 982 } })
  const page = await context.newPage()

  const results = []
  try {
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded', timeout: 120000 })
    await page.locator('input[type="email"]').first().fill(EMAIL)
    await page.locator('input[type="password"]').first().fill(PASSWORD)
    await page.getByRole('button', { name: /^Sign In\b/i }).first().click()
    await page.waitForTimeout(2500)
    await page.waitForURL(/\/dashboard|\/onboarding/, { timeout: 120000 })
    if (/\/onboarding/.test(page.url())) {
      throw new Error(`Landed on onboarding (${page.url()}) instead of dashboard; finish onboarding for this account first.`)
    }
    await page.waitForTimeout(2000)

    for (const occasion of OCCASIONS) {
      const result = await testOccasion(page, occasion)
      results.push(result)
      console.log(`${occasion}: ${result.status}, looks=${result.looksShown}, screenshot=${result.screenshotPath}`)
    }
  } finally {
    const summaryPath = path.join(OUTPUT_DIR, 'occasion-test-summary.json')
    fs.writeFileSync(summaryPath, JSON.stringify({ baseUrl: BASE_URL, email: EMAIL, results }, null, 2))
    await context.close()
    await browser.close()
    console.log(`Summary: ${summaryPath}`)
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
