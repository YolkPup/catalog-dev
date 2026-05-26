/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Dataset test script for Catalog.
 *
 * This script mirrors the app upload flow:
 * 1. Creates a fresh Supabase test user account
 * 2. Samples rows from ghoumrassi/clothes_sample on HuggingFace
 * 3. Downloads and uploads the real images into Supabase Storage
 * 4. Calls the app's /api/classify-item route by default
 * 5. Stores the classified wardrobe rows in clothing_items
 */

const fs = require('fs')
const path = require('path')
const { createClient } = require('@supabase/supabase-js')
const { createBrowserClient } = require('@supabase/ssr')
const OpenAI = require('openai').default

loadEnvFile(path.join(__dirname, '..', '.env.local'))

const SUPABASE_URL = mustEnv('NEXT_PUBLIC_SUPABASE_URL')
const SUPABASE_ANON_KEY = mustEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY')
const SUPABASE_SERVICE_KEY = mustEnv('SUPABASE_SERVICE_ROLE_KEY')
const OPENAI_API_KEY = process.env.OPENAI_API_KEY

const DATASET = 'ghoumrassi/clothes_sample'
const DATASET_CONFIG = 'default'
const DATASET_SPLIT = 'train'
const STORAGE_BUCKET = 'wardrobe'

const DEFAULT_LIMIT = 110
const DEFAULT_API_URL = 'http://localhost:3000/api/classify-item'
const DEFAULT_DELAY_MS = 6500

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return

  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue

    const eq = trimmed.indexOf('=')
    if (eq === -1) continue

    const key = trimmed.slice(0, eq).trim()
    let value = trimmed.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }

    if (!process.env[key]) process.env[key] = value
  }
}

function mustEnv(name) {
  if (!process.env[name]) throw new Error(`Missing required environment variable: ${name}`)
  return process.env[name]
}

function getArg(name, fallback) {
  const idx = process.argv.indexOf(`--${name}`)
  if (idx === -1) return fallback
  const value = process.argv[idx + 1]
  if (value === undefined) return fallback
  return value
}

const LIMIT = Number(getArg('limit', DEFAULT_LIMIT))
const FETCH_MULTIPLIER = Number(getArg('fetch-multiplier', 4))
const DATASET_OFFSET = Number(getArg('offset', 0))
const API_URL = getArg('api-url', process.env.CLASSIFY_API_URL || DEFAULT_API_URL)
const DELAY_MS = Number(getArg('delay-ms', DEFAULT_DELAY_MS))
const USE_API = String(getArg('use-api', 'true')).toLowerCase() !== 'false'
const TEST_EMAIL = getArg('email', `dataset-tester-${Date.now()}@catalog-test.com`)
const TEST_PASSWORD = getArg('password', 'TestCatalog2026!')
const TEST_PLAN = getArg('plan', 'premium')
const CLEAN_EXISTING = String(getArg('clean', 'false')).toLowerCase() === 'true'

if (LIMIT < 100 || LIMIT > 120) {
  console.warn(`Requested ${LIMIT} images. The user asked for 100-120, so consider --limit 100..120.`)
}

if (!USE_API && !OPENAI_API_KEY) {
  throw new Error('OPENAI_API_KEY is required when --use-api false')
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)
const openai = OPENAI_API_KEY ? new OpenAI({ apiKey: OPENAI_API_KEY }) : null
let authCookieHeader = ''

const CLASSIFY_PROMPT = `
Analyze this clothing item image thoroughly. Provide detailed, accurate tags.

Return STRICT JSON with these exact fields:

{
  "type": "top | bottom | sweaters | shoes | dress | accessory",
  "subcategory": "specific item name like 'crew-neck t-shirt', 'slim-fit jeans', 'leather Chelsea boots', 'pullover hoodie', 'cable-knit sweater', 'wool blazer', 'silk midi skirt'",
  "style": "casual | formal | business | professional | sporty | athletic | party | ethnic | bohemian | vintage | streetwear | minimalist",
  "color": "the ACTUAL dominant color of the clothing fabric",
  "season": "summer | winter | spring | autumn | all-season | transitional",
  "pattern": "solid | striped | plaid | floral | geometric | abstract | paisley | polka-dot | camouflage | tie-dye | embroidered | textured",
  "gender": "male | female | unisex | gender-neutral",
  "fit": "slim | skinny | regular | relaxed | loose | oversized | baggy | tailored | semi-fitted",
  "material": "cotton | silk | linen | wool | cashmere | denim | leather | suede | polyester | nylon | velvet | satin | chiffon | corduroy | spandex | blend | canvas",
  "neckline": "round | v-neck | scoop-neck | collared | button-down | henley | halter | boat-neck | cowl | sweetheart | high-neck | hooded",
  "sleeveLength": "sleeveless | cap-sleeve | short-sleeve | 3/4-sleeve | long-sleeve | extra-long-sleeve | raglan",
  "occasion": "comma-separated list from EXACTLY these options: Work, Casual, Date Night, Formal Event, Gym/Active, Party, Vacation, Interview",
  "details": "distressed | washed | faded | printed | embroidered | sequined | beaded | patched | ripped | acid-wash | stone-wash | pleated | ruffled | layered | asymmetrical"
}

TYPE RULES:
- Hoodies, sweaters, cardigans, pullovers, sweatshirts, knit tops -> type "sweaters"
- Regular shirts, t-shirts, blouses, polos, tank tops -> type "top"
- Jeans, trousers, shorts, skirts, pants -> type "bottom"
- Sneakers, boots, sandals, heels -> type "shoes"
- Formal dresses, gowns, jumpsuits, sarees, lehengas, kurtis -> type "dress"
- Watches, bags, belts, scarves, jewelry, hats -> type "accessory"

Be as specific as possible in subcategory.
`

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}

function extFromContentType(contentType) {
  if (contentType.includes('png')) return 'png'
  if (contentType.includes('webp')) return 'webp'
  if (contentType.includes('gif')) return 'gif'
  return 'jpg'
}

function normalizeClassification(result) {
  return {
    type: result.type || 'top',
    subcategory: result.subcategory || 'unknown',
    style: result.style || 'casual',
    color: result.color || 'unknown',
    season: result.season || 'all-season',
    pattern: result.pattern || 'solid',
    gender: result.gender || 'unisex',
    fit: result.fit || 'regular',
    material: result.material || 'cotton',
    neckline: result.neckline || 'round',
    sleeveLength: result.sleeveLength || 'short-sleeve',
    occasion: result.occasion || 'Casual',
    details: result.details || 'solid',
  }
}

async function createTestUser() {
  const { data, error } = await supabase.auth.admin.createUser({
    email: TEST_EMAIL,
    password: TEST_PASSWORD,
    email_confirm: true,
    user_metadata: { name: 'Dataset Tester' },
  })

  if (error) throw new Error(`Create user failed: ${error.message}`)

  const userId = data.user.id

  await supabase.from('profiles').upsert({
    id: userId,
    email: TEST_EMAIL,
    name: 'Dataset Tester',
  }, { onConflict: 'id' })

  const { error: subscriptionError } = await supabase.from('subscriptions').upsert({
    user_id: userId,
    plan: TEST_PLAN,
    status: 'active',
    classifications_used: 0,
    generations_used: 0,
    usage_reset_at: new Date().toISOString(),
  }, { onConflict: 'user_id' })

  return { userId, subscriptionError }
}

async function signInForApiCookies() {
  const cookieJar = new Map()
  const browserSupabase = createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return Array.from(cookieJar.entries()).map(([name, value]) => ({ name, value }))
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => cookieJar.set(name, value))
      },
    },
  })

  const { error } = await browserSupabase.auth.signInWithPassword({
    email: TEST_EMAIL,
    password: TEST_PASSWORD,
  })

  if (error) throw new Error(`Test user sign-in failed: ${error.message}`)

  return Array.from(cookieJar.entries())
    .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
    .join('; ')
}

async function cleanupUser(userId) {
  if (!CLEAN_EXISTING) return

  const { data: items } = await supabase
    .from('clothing_items')
    .select('id,image_url')
    .eq('user_id', userId)

  const paths = (items || []).map(item => item.image_url).filter(Boolean)
  if (paths.length) await supabase.storage.from(STORAGE_BUCKET).remove(paths)

  await supabase.from('clothing_items').delete().eq('user_id', userId)
}

async function fetchDatasetRows() {
  const targetPoolSize = Math.max(LIMIT * FETCH_MULTIPLIER, LIMIT)
  const pageSize = 100
  const rows = []
  let totalRows = Infinity
  let offset = DATASET_OFFSET

  while (rows.length < targetPoolSize && offset < totalRows) {
    const url = new URL('https://datasets-server.huggingface.co/rows')
    url.searchParams.set('dataset', DATASET)
    url.searchParams.set('config', DATASET_CONFIG)
    url.searchParams.set('split', DATASET_SPLIT)
    url.searchParams.set('offset', String(offset))
    url.searchParams.set('length', String(pageSize))

    const response = await fetch(url.toString())
    if (!response.ok) {
      const body = await response.text().catch(() => '')
      throw new Error(`HuggingFace fetch failed: ${response.status} ${response.statusText} ${body}`)
    }

    const data = await response.json()
    totalRows = data.num_rows_total || totalRows
    rows.push(...(data.rows || []))
    offset += pageSize
  }

  const sampledRows = shuffle(rows)
    .filter(entry => entry.row?.image?.src)
    .slice(0, LIMIT)

  if (sampledRows.length < LIMIT) {
    throw new Error(`Only found ${sampledRows.length} usable rows, expected ${LIMIT}`)
  }

  return sampledRows
}

async function uploadDatasetImage(userId, row, index) {
  const sourceUrl = row.row.image.src
  const response = await fetch(sourceUrl)
  if (!response.ok) throw new Error(`Image download failed: ${response.status} ${response.statusText}`)

  const contentType = response.headers.get('content-type') || 'image/jpeg'
  const bytes = Buffer.from(await response.arrayBuffer())
  const ext = extFromContentType(contentType)
  const storagePath = `${userId}/dataset-test-${Date.now()}-${String(index + 1).padStart(3, '0')}.${ext}`

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, bytes, {
      contentType,
      upsert: false,
    })

  if (uploadError) throw new Error(`Storage upload failed: ${uploadError.message}`)

  const { data: signedData, error: signedError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(storagePath, 3600)

  if (signedError || !signedData?.signedUrl) {
    throw new Error(`Signed URL failed: ${signedError?.message || 'missing signedUrl'}`)
  }

  return { storagePath, signedUrl: signedData.signedUrl, byteLength: bytes.byteLength }
}

async function classifyViaApi(imageUrl, userId) {
  const response = await fetch(API_URL, {
    method: 'POST',
    redirect: 'manual',
    headers: {
      'content-type': 'application/json',
      cookie: authCookieHeader,
    },
    body: JSON.stringify({ imageUrl, userId }),
  })

  const contentType = response.headers.get('content-type') || ''
  if (response.status >= 300 && response.status < 400) {
    throw new Error(`API redirected to ${response.headers.get('location') || 'unknown location'}`)
  }
  if (!contentType.includes('application/json')) {
    const text = await response.text().catch(() => '')
    throw new Error(`API returned non-JSON ${response.status}: ${text.slice(0, 120)}`)
  }

  const body = await response.json()
  if (!response.ok) {
    throw new Error(`API classification failed (${response.status}): ${body.error || response.statusText}`)
  }

  return { classification: normalizeClassification(body), usage: null }
}

async function classifyDirect(imageUrl) {
  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: 'Return only valid JSON. No explanation.' },
      {
        role: 'user',
        content: [
          { type: 'text', text: CLASSIFY_PROMPT },
          { type: 'image_url', image_url: { url: imageUrl, detail: 'low' } },
        ],
      },
    ],
  })

  const content = response.choices[0]?.message?.content
  if (!content) throw new Error('Empty response from OpenAI')

  return {
    classification: normalizeClassification(JSON.parse(content)),
    usage: response.usage,
  }
}

async function storeItem(userId, storagePath, classification) {
  const { data, error } = await supabase
    .from('clothing_items')
    .insert({
      user_id: userId,
      type: classification.type,
      subcategory: classification.subcategory,
      style: classification.style,
      color: classification.color,
      season: classification.season,
      pattern: classification.pattern,
      gender: classification.gender,
      fit: classification.fit,
      material: classification.material,
      neckline: classification.neckline,
      sleeve_length: classification.sleeveLength,
      occasion: classification.occasion,
      details: classification.details,
      image_url: storagePath,
      is_favourite: false,
    })
    .select('id')
    .single()

  if (error) throw new Error(`DB insert failed: ${error.message}`)
  return data.id
}

async function main() {
  console.log('='.repeat(72))
  console.log('CATALOG DATASET TEST - HuggingFace clothes_sample')
  console.log('='.repeat(72))
  console.log(`Mode: ${USE_API ? `app API (${API_URL})` : 'direct OpenAI'}`)
  console.log(`Limit: ${LIMIT}`)
  console.log(`Test account: ${TEST_EMAIL}`)

  console.log('\nStep 1: Creating test account...')
  const { userId, subscriptionError } = await createTestUser()
  await cleanupUser(userId)
  console.log(`Created user: ${userId}`)
  if (subscriptionError) {
    console.log(`Subscription setup skipped: ${subscriptionError.message}`)
  } else {
    console.log(`Subscription: ${TEST_PLAN}, usage reset to 0`)
  }
  authCookieHeader = await signInForApiCookies()
  console.log('Authenticated test user for API route')

  console.log('\nStep 2: Fetching and sampling dataset rows...')
  const rows = await fetchDatasetRows()
  console.log(`Sampled ${rows.length} rows from ${DATASET}`)

  console.log('\nStep 3: Uploading, classifying, and storing wardrobe items...')
  console.log('-'.repeat(72))

  const results = []
  let totalInputTokens = 0
  let totalOutputTokens = 0

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    const groundTruth = row.row.text || row.row.label || ''
    process.stdout.write(`[${String(i + 1).padStart(3, ' ')}/${rows.length}] `)

    let upload
    try {
      upload = await uploadDatasetImage(userId, row, i)
      process.stdout.write(`uploaded ${(upload.byteLength / 1024).toFixed(0)}KB, `)

      const classifyResult = USE_API
        ? await classifyViaApi(upload.signedUrl, userId)
        : await classifyDirect(upload.signedUrl)

      const classification = classifyResult.classification
      totalInputTokens += classifyResult.usage?.prompt_tokens || 0
      totalOutputTokens += classifyResult.usage?.completion_tokens || 0

      const itemId = await storeItem(userId, upload.storagePath, classification)
      console.log(`classified ${classification.type}/${classification.subcategory}, stored ${itemId}`)

      results.push({
        index: i,
        groundTruth,
        storagePath: upload.storagePath,
        itemId,
        stored: true,
        ...classification,
      })
    } catch (error) {
      console.log(`FAILED: ${error.message}`)
      if (upload?.storagePath) {
        await supabase.storage.from(STORAGE_BUCKET).remove([upload.storagePath])
      }
      results.push({
        index: i,
        groundTruth,
        stored: false,
        error: error.message,
      })
    }

    if (USE_API && i < rows.length - 1 && DELAY_MS > 0) await sleep(DELAY_MS)
  }

  const { count } = await supabase
    .from('clothing_items')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)

  const { data: subscription, error: subscriptionReadError } = await supabase
    .from('subscriptions')
    .select('plan,classifications_used,generations_used')
    .eq('user_id', userId)
    .single()

  console.log('\n' + '='.repeat(72))
  console.log('RESULTS')
  console.log('='.repeat(72))

  for (const result of results.slice(0, 20)) {
    if (result.stored) {
      console.log(`#${result.index + 1}: ${result.type} | ${result.subcategory} | ${result.color} | ${result.occasion}`)
    } else {
      console.log(`#${result.index + 1}: ERROR | ${result.error}`)
    }
  }
  if (results.length > 20) console.log(`... ${results.length - 20} more rows omitted from preview`)

  const ok = results.filter(result => result.stored).length
  const failed = results.length - ok
  console.log('\nSummary')
  console.log(`Images requested: ${LIMIT}`)
  console.log(`Images classified and stored: ${ok}`)
  console.log(`Failures: ${failed}`)
  console.log(`Wardrobe rows for user: ${count}`)
  if (subscriptionReadError) {
    console.log(`Subscription usage: unavailable (${subscriptionReadError.message})`)
  } else {
    console.log(`Subscription usage: ${subscription?.classifications_used ?? 'n/a'} classifications used on ${subscription?.plan ?? 'n/a'} plan`)
  }

  if (!USE_API) {
    const inputCost = (totalInputTokens / 1_000_000) * 0.15
    const outputCost = (totalOutputTokens / 1_000_000) * 0.60
    console.log(`OpenAI tokens: ${totalInputTokens.toLocaleString()} in / ${totalOutputTokens.toLocaleString()} out`)
    console.log(`Estimated direct-mode cost: $${(inputCost + outputCost).toFixed(6)}`)
  }

  console.log(`Login: ${TEST_EMAIL} / ${TEST_PASSWORD}`)
  console.log('='.repeat(72))
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
