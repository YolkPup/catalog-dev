/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Add targeted HuggingFace dataset rows to an existing Catalog test account.
 */

const fs = require('fs')
const path = require('path')
const { createClient } = require('@supabase/supabase-js')
const { createBrowserClient } = require('@supabase/ssr')

loadEnvFile(path.join(__dirname, '..', '.env.local'))

const SUPABASE_URL = mustEnv('NEXT_PUBLIC_SUPABASE_URL')
const SUPABASE_ANON_KEY = mustEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY')
const SUPABASE_SERVICE_KEY = mustEnv('SUPABASE_SERVICE_ROLE_KEY')

const DATASET = 'ghoumrassi/clothes_sample'
const STORAGE_BUCKET = 'wardrobe'
const DEFAULT_API_URL = 'http://localhost:3000/api/classify-item'
const DEFAULT_USER_ID = '8546b3b6-73e5-408a-93f4-a3fef2c29660'
const DEFAULT_EMAIL = 'dataset-tester-1779735022967@catalog-test.com'
const DEFAULT_PASSWORD = 'TestCatalog2026!'

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return
  fs.readFileSync(filePath, 'utf8').split(/\r?\n/).forEach(line => {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) return
    const eq = trimmed.indexOf('=')
    if (eq === -1) return
    const key = trimmed.slice(0, eq).trim()
    let value = trimmed.slice(eq + 1).trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    if (!process.env[key]) process.env[key] = value
  })
}

function mustEnv(name) {
  if (!process.env[name]) throw new Error(`Missing required environment variable: ${name}`)
  return process.env[name]
}

function getArg(name, fallback) {
  const idx = process.argv.indexOf(`--${name}`)
  if (idx === -1) return fallback
  return process.argv[idx + 1] ?? fallback
}

const API_URL = getArg('api-url', process.env.CLASSIFY_API_URL || DEFAULT_API_URL)
const USER_ID = getArg('user-id', DEFAULT_USER_ID)
const EMAIL = getArg('email', DEFAULT_EMAIL)
const PASSWORD = getArg('password', DEFAULT_PASSWORD)
const DELAY_MS = Number(getArg('delay-ms', 6500))

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)
let authCookieHeader = ''

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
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
    email: EMAIL,
    password: PASSWORD,
  })

  if (error) throw new Error(`Sign-in failed: ${error.message}`)

  return Array.from(cookieJar.entries())
    .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
    .join('; ')
}

async function fetchAllRows() {
  const rows = []
  let totalRows = Infinity
  let offset = 0

  while (offset < totalRows) {
    const url = new URL('https://datasets-server.huggingface.co/rows')
    url.searchParams.set('dataset', DATASET)
    url.searchParams.set('config', 'default')
    url.searchParams.set('split', 'train')
    url.searchParams.set('offset', String(offset))
    url.searchParams.set('length', '100')

    const response = await fetch(url.toString())
    if (!response.ok) throw new Error(`HuggingFace rows failed: ${response.status} ${await response.text()}`)
    const data = await response.json()

    totalRows = data.num_rows_total
    rows.push(...(data.rows || []))
    offset += 100
  }

  return rows
}

function uniqueByText(rows) {
  const seen = new Set()
  return rows.filter(entry => {
    const text = entry.row?.text || ''
    if (!entry.row?.image?.src || seen.has(text)) return false
    seen.add(text)
    return true
  })
}

function pickRows(rows) {
  const normalized = uniqueByText(rows)

  const bottomPattern = /\b(jeans?|trousers?|pants?|shorts?|skirts?|leggings?|joggers?|chinos?|culottes?|palazzos?)\b/i
  const watchPattern = /\b(watch|watches|wristwatch|chronograph)\b/i
  const formalTraditionalPattern = /\b(saree|sari|lehenga|kurta|kurti|sherwani|blazer|suit|tuxedo|formal shirt|dress shirt|oxford shirt|button-down|ethnic|traditional)\b/i

  const bottoms = normalized.filter(entry => bottomPattern.test(entry.row.text)).slice(0, 20)
  const watches = normalized.filter(entry => watchPattern.test(entry.row.text)).slice(0, 10)

  const selectedKeys = new Set([...bottoms, ...watches].map(entry => entry.row.text))
  const formalTraditional = normalized
    .filter(entry => formalTraditionalPattern.test(entry.row.text))
    .filter(entry => !selectedKeys.has(entry.row.text))
    .slice(0, 20)

  return [
    ...bottoms.map(entry => ({ group: 'bottoms', entry })),
    ...watches.map(entry => ({ group: 'watches', entry })),
    ...formalTraditional.map(entry => ({ group: 'formal/traditional', entry })),
  ]
}

async function uploadDatasetImage(row, index) {
  const response = await fetch(row.image.src)
  if (!response.ok) throw new Error(`Image download failed: ${response.status} ${response.statusText}`)

  const contentType = response.headers.get('content-type') || 'image/jpeg'
  const bytes = Buffer.from(await response.arrayBuffer())
  const ext = extFromContentType(contentType)
  const storagePath = `${USER_ID}/dataset-targeted-${Date.now()}-${String(index + 1).padStart(3, '0')}.${ext}`

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, bytes, { contentType, upsert: false })

  if (uploadError) throw new Error(`Storage upload failed: ${uploadError.message}`)

  const { data: signedData, error: signedError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(storagePath, 3600)

  if (signedError || !signedData?.signedUrl) {
    throw new Error(`Signed URL failed: ${signedError?.message || 'missing signedUrl'}`)
  }

  return { storagePath, signedUrl: signedData.signedUrl }
}

async function classifyViaApi(imageUrl) {
  const response = await fetch(API_URL, {
    method: 'POST',
    redirect: 'manual',
    headers: {
      'content-type': 'application/json',
      cookie: authCookieHeader,
    },
    body: JSON.stringify({ imageUrl, userId: USER_ID }),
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
  if (!response.ok) throw new Error(`API classification failed (${response.status}): ${body.error || response.statusText}`)

  return normalizeClassification(body)
}

async function storeItem(storagePath, classification) {
  const { data, error } = await supabase
    .from('clothing_items')
    .insert({
      user_id: USER_ID,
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
  console.log(`Target account: ${EMAIL} (${USER_ID})`)
  authCookieHeader = await signInForApiCookies()

  const rows = await fetchAllRows()
  const selections = pickRows(rows)
  const counts = selections.reduce((acc, item) => {
    acc[item.group] = (acc[item.group] || 0) + 1
    return acc
  }, {})

  console.log(`Selected ${selections.length} rows: ${JSON.stringify(counts)}`)

  const results = []
  for (let i = 0; i < selections.length; i++) {
    const { group, entry } = selections[i]
    const text = entry.row.text
    process.stdout.write(`[${i + 1}/${selections.length}] ${group}: ${text.slice(0, 80)}... `)

    let upload
    try {
      upload = await uploadDatasetImage(entry.row, i)
      const classification = await classifyViaApi(upload.signedUrl)
      const itemId = await storeItem(upload.storagePath, classification)
      console.log(`stored ${classification.type}/${classification.subcategory} (${itemId})`)
      results.push({ group, text, stored: true, itemId, ...classification })
    } catch (error) {
      console.log(`FAILED: ${error.message}`)
      if (upload?.storagePath) await supabase.storage.from(STORAGE_BUCKET).remove([upload.storagePath])
      results.push({ group, text, stored: false, error: error.message })
    }

    if (i < selections.length - 1 && DELAY_MS > 0) await sleep(DELAY_MS)
  }

  const { count } = await supabase
    .from('clothing_items')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', USER_ID)

  const storedCounts = results.filter(result => result.stored).reduce((acc, item) => {
    acc[item.group] = (acc[item.group] || 0) + 1
    return acc
  }, {})

  console.log('\nSummary')
  console.log(`Stored: ${results.filter(result => result.stored).length}/${results.length}`)
  console.log(`Stored by group: ${JSON.stringify(storedCounts)}`)
  console.log(`Wardrobe rows now: ${count}`)
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
