/**
 * Dataset Test Script for Catalog App
 * 
 * This script:
 * 1. Creates a test user account in Supabase
 * 2. Fetches clothing images from the HuggingFace dataset
 * 3. Classifies them via OpenAI Vision (same logic as the app)
 * 4. Stores the results in Supabase
 * 5. Prints a comparison of AI vs ground truth
 */

const { createClient } = require('@supabase/supabase-js')
const OpenAI = require('openai').default

// --- Config from .env.local ---
const SUPABASE_URL = 'https://knciqbmhxfexvkodlzxi.supabase.co/'
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtuY2lxYm1oeGZleHZrb2RsenhpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MTIyMDIyMCwiZXhwIjoyMDg2Nzk2MjIwfQ.AjivEZ-rQkYHP_aaod3IVp2jb5XP-cXVN9fGvnPg9bI'
const OPENAI_API_KEY = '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'

const TEST_EMAIL = 'dataset-tester@catalog-test.com'
const TEST_PASSWORD = 'TestCatalog2026!'

const BATCH_SIZE = 100 // Number of images to test
const DATASET_OFFSET = 10 // Skip already-uploaded items

// --- Clients ---
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)
const openai = new OpenAI({ apiKey: OPENAI_API_KEY })

// --- Classification prompt (same as OpenAIVisionProvider.ts) ---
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
- Hoodies, sweaters, cardigans, pullovers, sweatshirts, knit tops → type "sweaters"
- Regular shirts, t-shirts, blouses, polos, tank tops → type "top"
- Jeans, trousers, shorts, skirts, pants → type "bottom"
- Sneakers, boots, sandals, heels → type "shoes"
- Formal dresses, gowns, jumpsuits, sarees, lehengas, kurtis → type "dress"
- Watches, bags, belts, scarves, jewelry, hats → type "accessory"

Be as specific as possible in subcategory.
`

async function classifyImage(imageUrl) {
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
          { type: 'image_url', image_url: { url: imageUrl, detail: 'low' } }
        ]
      }
    ]
  })

  const content = response.choices[0]?.message?.content
  if (!content) throw new Error('Empty response from OpenAI')

  const result = JSON.parse(content)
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
    usage: response.usage
  }
}

async function main() {
  console.log('=' .repeat(70))
  console.log('  CATALOG DATASET TEST - HuggingFace clothes_sample')
  console.log('=' .repeat(70))

  // Step 1: Create test user
  console.log('\n📧 Step 1: Creating test account...')
  let userId

  // Try to sign up
  const { data: signUpData, error: signUpError } = await supabase.auth.admin.createUser({
    email: TEST_EMAIL,
    password: TEST_PASSWORD,
    email_confirm: true,
  })

  if (signUpError) {
    if (signUpError.message.includes('already been registered') || signUpError.message.includes('already exists')) {
      console.log('   → User already exists, fetching existing user...')
      const { data: users } = await supabase.auth.admin.listUsers()
      const existingUser = users?.users?.find(u => u.email === TEST_EMAIL)
      if (existingUser) {
        userId = existingUser.id
        console.log(`   ✅ Found existing user: ${userId}`)
      } else {
        console.error('   ❌ Could not find existing user')
        return
      }
    } else {
      console.error('   ❌ Sign up failed:', signUpError.message)
      return
    }
  } else {
    userId = signUpData.user.id
    console.log(`   ✅ Created new user: ${userId}`)
    console.log(`   📧 Email: ${TEST_EMAIL}`)
    console.log(`   🔑 Password: ${TEST_PASSWORD}`)
  }

  // Ensure subscription row exists
  await supabase.from('subscriptions').upsert({
    user_id: userId,
    plan: 'free',
    status: 'active',
    classifications_used: 0,
    generations_used: 0,
    usage_reset_at: new Date().toISOString(),
  }, { onConflict: 'user_id' })
  console.log('   ✅ Subscription initialized (free plan)')

  // Step 2: Fetch dataset
  console.log('\n📦 Step 2: Fetching dataset from HuggingFace...')
  const datasetUrl = `https://datasets-server.huggingface.co/rows?dataset=ghoumrassi/clothes_sample&config=default&split=train&offset=${DATASET_OFFSET}&length=${BATCH_SIZE}`
  const response = await fetch(datasetUrl)
  const dataset = await response.json()
  const rows = dataset.rows

  console.log(`   ✅ Fetched ${rows.length} items from HuggingFace`)

  // Step 3: Classify & Store
  console.log('\n🤖 Step 3: Classifying items via OpenAI gpt-4o-mini (detail: low)...')
  console.log('-'.repeat(70))

  const results = []
  let totalInputTokens = 0
  let totalOutputTokens = 0

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i].row
    const imageUrl = row.image.src
    const groundTruth = row.text
    
    process.stdout.write(`   [${i + 1}/${rows.length}] Classifying... `)

    try {
      const classification = await classifyImage(imageUrl)
      totalInputTokens += classification.usage?.prompt_tokens || 0
      totalOutputTokens += classification.usage?.completion_tokens || 0

      // Store in Supabase
      const { data: inserted, error: insertError } = await supabase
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
          image_url: `dataset-test/item-${i}.jpg`, // placeholder for test items
          is_favourite: false,
        })
        .select('id')
        .single()

      const itemId = inserted?.id || 'N/A'
      if (insertError) {
        console.log(`⚠️ Classified but insert failed: ${insertError.message}`)
      } else {
        console.log(`✅ Stored (ID: ${itemId})`)
      }

      results.push({
        index: i,
        groundTruth,
        aiType: classification.type,
        aiSubcategory: classification.subcategory,
        aiColor: classification.color,
        aiStyle: classification.style,
        aiMaterial: classification.material,
        aiOccasion: classification.occasion,
        stored: !insertError,
      })
    } catch (err) {
      console.log(`❌ Failed: ${err.message}`)
      results.push({
        index: i,
        groundTruth,
        aiType: 'ERROR',
        aiSubcategory: err.message,
        aiColor: '-',
        aiStyle: '-',
        aiMaterial: '-',
        aiOccasion: '-',
        stored: false,
      })
    }
  }

  // Step 4: Print comparison table
  console.log('\n')
  console.log('=' .repeat(70))
  console.log('  CLASSIFICATION RESULTS')
  console.log('=' .repeat(70))
  console.log('')

  for (const r of results) {
    console.log(`  #${r.index + 1} │ Dataset: "${r.groundTruth}"`)
    console.log(`     │ AI Type: ${r.aiType} | Sub: ${r.aiSubcategory}`)
    console.log(`     │ Color: ${r.aiColor} | Style: ${r.aiStyle} | Material: ${r.aiMaterial}`)
    console.log(`     │ Occasion: ${r.aiOccasion}`)
    console.log(`     │ Stored: ${r.stored ? '✅' : '❌'}`)
    console.log('')
  }

  // Step 5: Cost summary
  const inputCost = (totalInputTokens / 1_000_000) * 0.15
  const outputCost = (totalOutputTokens / 1_000_000) * 0.60
  const totalCost = inputCost + outputCost

  console.log('=' .repeat(70))
  console.log('  COST SUMMARY')
  console.log('=' .repeat(70))
  console.log(`  Images Classified:  ${results.filter(r => r.aiType !== 'ERROR').length}/${rows.length}`)
  console.log(`  Input Tokens:       ${totalInputTokens.toLocaleString()}`)
  console.log(`  Output Tokens:      ${totalOutputTokens.toLocaleString()}`)
  console.log(`  Total Cost:         $${totalCost.toFixed(6)}`)
  console.log(`  Remaining Budget:   $${(5 - totalCost).toFixed(6)}`)
  console.log(`  Successfully Stored: ${results.filter(r => r.stored).length}/${rows.length}`)
  console.log('')
  console.log(`  🔑 Test Account: ${TEST_EMAIL} / ${TEST_PASSWORD}`)
  console.log('=' .repeat(70))
}

main().catch(console.error)
