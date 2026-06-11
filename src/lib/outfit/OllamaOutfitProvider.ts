
import { OutfitProvider, Outfit, OutfitItem } from './OutfitProvider'

// ============================================
// STYLE MAPPING - OCCASION TO APPROPRIATE STYLES
// ============================================
export const OCCASION_TO_STYLE: Record<string, string[]> = {
  'work': ['formal', 'business', 'professional'],
  'business': ['formal', 'business', 'professional'],
  'office': ['formal', 'business', 'professional'],
  'interview': ['formal', 'business', 'professional'],
  'formal': ['formal', 'dressy'],
  'formal event': ['formal', 'dressy'],
  'wedding': ['formal', 'party', 'ethnic', 'dressy'],
  'gala': ['formal', 'dressy'],
  'date night': ['party', 'ethnic', 'dressy', 'formal'],
  'date': ['party', 'ethnic', 'casual', 'dressy'],
  'party': ['party', 'ethnic', 'dressy'],
  'birthday': ['party', 'ethnic', 'dressy'],
  'gym': ['sporty', 'athletic'],
  'workout': ['sporty', 'athletic'],
  'fitness': ['sporty', 'athletic'],
  'running': ['sporty', 'athletic'],
  'casual': ['casual', 'sporty'],
  'home': ['casual', 'lounge'],
  'lounge': ['casual', 'lounge'],
  'travel': ['casual', 'sporty', 'comfortable'],
  'vacation': ['casual', 'resort', 'comfortable'],
  'beach': ['casual', 'resort'],
}

// ============================================
// SUB-CATEGORY RESTRICTIONS - WHAT NOT TO WEAR
// ============================================
const OCCASION_RESTRICTIONS: Record<string, {
  excludeSubcategories?: string[],
  excludeStyles?: string[],
  requireSubcategories?: string[]
}> = {
  'interview': {
    excludeSubcategories: ['sweatpant', 'jogger', 'shorts', 'hoodie', 'sweatshirt', 'tshirt', 't-shirt', 'gym', 'athletic', 'sporty'],
    excludeStyles: ['casual', 'sporty', 'lounge', 'athletic'],
    requireSubcategories: ['shirt', 'blouse', 'pant', 'trouser', 'slack', 'suit', 'dress']
  },
  'work': {
    excludeSubcategories: ['sweatpant', 'jogger', 'shorts', 'hoodie', 'sweatshirt', 'gym', 'athletic', 'sporty'],
    excludeStyles: ['sporty', 'lounge', 'athletic']
  },
  'office': {
    excludeSubcategories: ['sweatpant', 'jogger', 'shorts', 'hoodie', 'sweatshirt', 'gym', 'athletic', 'sporty'],
    excludeStyles: ['sporty', 'lounge', 'athletic']
  },
  'formal': {
    excludeSubcategories: ['sweatpant', 'jogger', 'shorts', 'hoodie', 'sweatshirt', 'tshirt', 'gym', 'athletic', 'jean', 'sporty'],
    excludeStyles: ['casual', 'sporty', 'lounge', 'athletic']
  },
  'formal event': {
    excludeSubcategories: ['sweatpant', 'jogger', 'shorts', 'hoodie', 'sweatshirt', 'tshirt', 'gym', 'athletic', 'jean', 'sporty'],
    excludeStyles: ['casual', 'sporty', 'lounge', 'athletic']
  },
  'wedding': {
    excludeSubcategories: ['sweatpant', 'jogger', 'shorts', 'hoodie', 'sweatshirt', 'gym', 'athletic', 'jean', 'sporty'],
    excludeStyles: ['sporty', 'lounge', 'athletic']
  },
  'gala': {
    excludeSubcategories: ['sweatpant', 'jogger', 'shorts', 'hoodie', 'sweatshirt', 'tshirt', 'gym', 'athletic', 'jean', 'sporty'],
    excludeStyles: ['casual', 'sporty', 'lounge', 'athletic']
  },
  'gym': {
    excludeStyles: ['formal', 'business', 'dressy', 'ethnic']
  },
  'workout': {
    excludeStyles: ['formal', 'business', 'dressy', 'ethnic']
  },
  'fitness': {
    excludeStyles: ['formal', 'business', 'dressy', 'ethnic']
  },
  'casual': {
    excludeSubcategories: ['gym', 'athletic', 'sporty', 'sweatpant', 'jogger', 'track'],
    excludeStyles: ['athletic', 'sporty']
  },
  'date night': {
    excludeSubcategories: ['sweatpant', 'jogger', 'gym', 'athletic', 'shorts', 'sporty'],
    excludeStyles: ['sporty', 'lounge', 'athletic']
  },
  'party': {
    excludeSubcategories: ['sweatpant', 'jogger', 'gym', 'athletic', 'sporty'],
    excludeStyles: ['lounge']
  }
}

// ============================================
// OCCASION COMPATIBILITY - WHICH ITEM OCCASIONS ARE OK FOR WHICH OUTFIT OCCASION
// ============================================
const OCCASION_COMPATIBILITY: Record<string, string[]> = {
  'work': ['formal', 'business', 'professional', 'everyday', 'work'],
  'office': ['formal', 'business', 'professional', 'everyday', 'work'],
  'interview': ['formal', 'business', 'professional', 'interview'],
  'formal': ['formal', 'wedding', 'party', 'date-night', 'formal event'],
  'formal event': ['formal', 'wedding', 'party', 'date-night', 'formal event'],
  'date night': ['date-night', 'party', 'formal', 'casual', 'date night'],
  'casual': ['casual', 'everyday', 'lounge', 'travel', 'festival'],
  'gym/active': ['gym', 'workout', 'sporty', 'gym/active'],
  'gym': ['gym', 'workout', 'sporty', 'gym/active'],
  'workout': ['gym', 'workout', 'sporty', 'gym/active'],
  'party': ['party', 'date-night', 'festival', 'formal'],
  'vacation': ['casual', 'beach', 'travel', 'everyday', 'festival', 'vacation'],
  'home': ['casual', 'lounge', 'everyday'],
}

const USER_SELECTED_OCCASIONS = new Set([
  'work',
  'casual',
  'date night',
  'formal event',
  'ethnic',
  'gym/active',
  'party',
  'vacation',
  'interview',
])

function normalizeOccasionTag(value: string): string {
  return value.trim().toLowerCase().replace(/[-_]+/g, ' ').replace(/\s+/g, ' ')
}

// Check if item is appropriate for occasion
export function isItemAllowedForOccasion(item: OutfitItem, occasion: string): { allowed: boolean, reason: string } {
  const occasionLower = normalizeOccasionTag(occasion)
  const subcategory = (item.subcategory || '').toLowerCase()
  const style = (item.style || '').toLowerCase()
  const type = (item.type || '').toLowerCase()
  const itemOccasion = (item.occasion || '').toLowerCase()

  // 1. Check item's occasion tag(s)
  if (itemOccasion) {
    // User-tagged items have comma-separated occasion names (e.g., "Work,Casual,Date Night")
    const itemOccasions = itemOccasion.split(',').map(o => normalizeOccasionTag(o)).filter(Boolean)

    // New launch behavior: user-selected occasion tags are strict.
    // If an item has occasion metadata, it must include the selected occasion exactly.
    if (itemOccasions.includes(occasionLower)) {
      return { allowed: true, reason: 'User-tagged for this occasion' }
    }

    const hasUserSelectedTag = itemOccasions.some(o => USER_SELECTED_OCCASIONS.has(o))
    if (hasUserSelectedTag || USER_SELECTED_OCCASIONS.has(occasionLower)) {
      return { allowed: false, reason: `Tagged for [${itemOccasions.join(', ')}], not '${occasion}'` }
    }

    // Fall back only for old AI-only occasion labels on non-launch occasions.
    const compatibleOccasions = OCCASION_COMPATIBILITY[occasionLower]
    if (compatibleOccasions) {
      const anyCompatible = itemOccasions.some(o => compatibleOccasions.map(normalizeOccasionTag).includes(o))
      if (!anyCompatible) {
        return { allowed: false, reason: `Item occasion '${itemOccasion}' not compatible with '${occasion}'` }
      }
    }
  } else if (USER_SELECTED_OCCASIONS.has(occasionLower) && occasionLower !== 'casual') {
    return { allowed: false, reason: `Missing '${occasion}' occasion tag` }
  }

  // 2. Check subcategory and style restrictions (only for non-user-tagged items)
  const restriction = OCCASION_RESTRICTIONS[occasionLower]
  if (!restriction) return { allowed: true, reason: '' }

  // Check exclude subcategories
  if (restriction.excludeSubcategories) {
    for (const exclude of restriction.excludeSubcategories) {
      if (subcategory.includes(exclude) || type.includes(exclude)) {
        return { allowed: false, reason: `Excluded subcategory: ${exclude}` }
      }
    }
  }

  // Check exclude styles
  if (restriction.excludeStyles) {
    for (const exclude of restriction.excludeStyles) {
      if (style.includes(exclude)) {
        return { allowed: false, reason: `Excluded style: ${exclude}` }
      }
    }
  }

  // Check require subcategories (if specified, item MUST match one)
  if (restriction.requireSubcategories && restriction.requireSubcategories.length > 0) {
    let matches = false
    for (const required of restriction.requireSubcategories) {
      if (subcategory.includes(required) || type.includes(required)) {
        matches = true
        break
      }
    }
    if (!matches) {
      return { allowed: false, reason: `Does not match required subcategories` }
    }
  }

  return { allowed: true, reason: '' }
}

// ============================================
// COLOR HANDLING
// ============================================
const NEUTRAL_COLORS = new Set([
  'black', 'white', 'grey', 'gray', 'beige', 'navy', 'brown',
  'cream', 'tan', 'khaki', 'olive', 'charcoal', 'ivory', 'sand', 'denim'
])

const BOLD_COLORS = new Set([
  'red', 'blue', 'green', 'yellow', 'orange', 'purple', 'pink',
  'maroon', 'teal', 'burgundy', 'mustard', 'coral', 'cyan', 'magenta',
  'bright', 'neon', 'gold', 'silver'
])

function normalizeType(type: string): string {
  if (!type) return 'unknown'
  const t = type.toLowerCase().trim()
  if (t === 'dress' || t.includes('dress') || t.includes('gown') || t.includes('jumpsuit') ||
    t.includes('romper') || t.includes('saree') || t.includes('sari') ||
    t.includes('lehenga') || t.includes('anarkali') || t.includes('kurti')) {
    return 'dress'
  }
  if (t === 'sweaters' || t.includes('sweater') || t.includes('hoodie') ||
    t.includes('cardigan') || t.includes('pullover') || t.includes('sweatshirt')) {
    return 'top'
  }
  if (t.includes('top') || t.includes('shirt') || t.includes('blouse') ||
    t.includes('t-shirt') || t.includes('tshirt') ||
    t.includes('jacket') || t.includes('coat') ||
    t.includes('tank') || t.includes('polo')) {
    return 'top'
  }
  if (t.includes('bottom') || t.includes('pant') || t.includes('jean') ||
    t.includes('trouser') || t.includes('short') || t.includes('skirt') ||
    t.includes('cargo') || t.includes('jogger') || t.includes('sweatpant')) {
    return 'bottom'
  }
  if (t.includes('shoe') || t.includes('sneaker') || t.includes('boot') ||
    t.includes('heel') || t.includes('sandal') || t.includes('loafer') ||
    t.includes('flip')) {
    return 'shoes'
  }
  if (t.includes('outer') || t.includes('jacket') || t.includes('coat') ||
    t.includes('blazer')) {
    return 'outerwear'
  }
  return t // Return as-is if can't determine
}

function isNeutral(color: string): boolean {
  if (!color) return true
  return NEUTRAL_COLORS.has(color.toLowerCase())
}

function isBold(color: string): boolean {
  if (!color) return false
  return BOLD_COLORS.has(color.toLowerCase())
}

function colorsMatch(color1: string, color2: string): boolean {
  if (!color1 || !color2) return true
  const c1 = color1.toLowerCase()
  const c2 = color2.toLowerCase()
  if (c1 === c2) return true
  if (NEUTRAL_COLORS.has(c1) || NEUTRAL_COLORS.has(c2)) return true
  return false
}

// ============================================
// MAIN OUTFIT PROVIDER - USING REAL AI
// ============================================
export class OllamaOutfitProvider implements OutfitProvider {
  private model: string
  protected allowAlgorithmicFallback = true

  constructor(model: string = 'llava:latest') {
    this.model = model
  }

  async generateOutfit(
    wardrobe: OutfitItem[],
    occasion: string,
    occasionDescription: string,
    recentlyWornTopIds: string[],
    lockedItemId?: string
  ): Promise<Outfit[]> {
    console.log('[OUTFIT] Generating outfits for:', occasion)
    console.log('[OUTFIT] Context description:', occasionDescription)
    console.log('[OUTFIT] Total items in wardrobe:', wardrobe.length)

    // Normalize all items by type
    const normalizedWardrobe = wardrobe.map(item => ({
      ...item,
      normalizedType: normalizeType(item.type || item.subcategory || '')
    }))

    // Filter by normalized type
    const tops = normalizedWardrobe.filter(item => item.normalizedType === 'top')
    const bottoms = normalizedWardrobe.filter(item => item.normalizedType === 'bottom')
    const shoes = normalizedWardrobe.filter(item => item.normalizedType === 'shoes')
    const outerwear = normalizedWardrobe.filter(item => item.normalizedType === 'outerwear')
    const dresses = normalizedWardrobe.filter(item => item.normalizedType === 'dress')

    console.log(`[OUTFIT] Filtered: ${tops.length} tops, ${bottoms.length} bottoms, ${shoes.length} shoes, ${dresses.length} dresses`)

    // If there is no complete main outfit structure, try fallback type detection.
    if ((tops.length === 0 || bottoms.length === 0) && dresses.length === 0) {
      if (!this.allowAlgorithmicFallback) {
        console.log('[OUTFIT] No complete typed outfit structure for AI generation')
        return []
      }
      console.log('[OUTFIT] Trying fallback type detection...')
      return this.fallbackTypeDetection(wardrobe, occasion, occasionDescription, recentlyWornTopIds)
    }

    // Use AI to generate smart outfit suggestions
    try {
      const outfits = await this.aiGenerateOutfits(
        normalizedWardrobe,
        tops,
        bottoms,
        shoes,
        outerwear,
        dresses,
        occasion,
        occasionDescription,
        recentlyWornTopIds,
        lockedItemId
      )

      if (outfits.length > 0) {
        return outfits
      }
    } catch (err) {
      console.error('[OUTFIT] AI generation failed:', err)
    }

    if (!this.allowAlgorithmicFallback) {
      console.log('[OUTFIT] AI returned no valid outfits and algorithmic fallback is disabled')
      return []
    }

    // Fallback to algorithmic matching
    console.log('[OUTFIT] Using algorithmic matching...')
    return this.algorithmicMatch(tops, bottoms, shoes, outerwear, dresses, occasion, occasionDescription, recentlyWornTopIds)
  }

  // ============================================
  // AI-POWERED OUTFIT GENERATION
  // ============================================
  protected async aiGenerateOutfits(
    wardrobe: (OutfitItem & { normalizedType: string })[],
    tops: (OutfitItem & { normalizedType: string })[],
    bottoms: (OutfitItem & { normalizedType: string })[],
    shoes: (OutfitItem & { normalizedType: string })[],
    outerwear: (OutfitItem & { normalizedType: string })[],
    dresses: (OutfitItem & { normalizedType: string })[],
    occasion: string,
    occasionDescription: string,
    recentlyWornTopIds: string[],
    lockedItemId?: string
  ): Promise<Outfit[]> {
    const occasionLower = occasion.toLowerCase()
    const targetStyles = OCCASION_TO_STYLE[occasionLower] || ['casual']

    // Pre-filter items by occasion restrictions BEFORE sending to AI
    const safeTops = tops.filter(t => {
      const check = isItemAllowedForOccasion(t, occasion)
      if (!check.allowed) console.log(`[OUTFIT] AI-filter rejected top "${t.subcategory}" (occasion: ${t.occasion}): ${check.reason}`)
      return check.allowed
    })
    const safeBottoms = bottoms.filter(b => {
      const check = isItemAllowedForOccasion(b, occasion)
      if (!check.allowed) console.log(`[OUTFIT] AI-filter rejected bottom "${b.subcategory}" (occasion: ${b.occasion}): ${check.reason}`)
      return check.allowed
    })
    const safeShoes = shoes.filter(s => isItemAllowedForOccasion(s, occasion).allowed)
    const safeOuterwear = outerwear.filter(o => isItemAllowedForOccasion(o, occasion).allowed)
    const safeDresses = dresses.filter(d => {
      const check = isItemAllowedForOccasion(d, occasion)
      if (!check.allowed) console.log(`[OUTFIT] AI-filter rejected dress "${d.subcategory}" (occasion: ${d.occasion}): ${check.reason}`)
      return check.allowed
    })

    // STRICT: No fallback — only use filtered items
    const finalTops = safeTops
    const finalBottoms = safeBottoms
    const finalShoes = safeShoes
    const finalOuterwear = safeOuterwear
    const finalDresses = safeDresses

    console.log(`[OUTFIT] AI pre-filter: ${finalTops.length}/${tops.length} tops, ${finalBottoms.length}/${bottoms.length} bottoms, ${finalDresses.length}/${dresses.length} dresses for ${occasion}`)

    // If no items left after filtering, return empty
    const hasTopBottom = finalTops.length > 0 && finalBottoms.length > 0
    const hasDresses = finalDresses.length > 0
    if (!hasTopBottom && !hasDresses) {
      console.log('[OUTFIT] No items left after strict occasion filter')
      return []
    }

    // Prepare wardrobe summary for AI (only occasion-appropriate items)
    const wardrobeSummary: any = {
      shoes: finalShoes.map(s => ({ id: s.id, subcategory: s.subcategory, style: s.style, color: s.color, occasion: s.occasion })),
      outerwear: finalOuterwear.map(o => ({ id: o.id, subcategory: o.subcategory, style: o.style, color: o.color, occasion: o.occasion }))
    }
    if (hasTopBottom) {
      wardrobeSummary.tops = finalTops.map(t => ({ id: t.id, subcategory: t.subcategory, style: t.style, color: t.color, occasion: t.occasion }))
      wardrobeSummary.bottoms = finalBottoms.map(b => ({ id: b.id, subcategory: b.subcategory, style: b.style, color: b.color, occasion: b.occasion }))
    }
    if (hasDresses) {
      wardrobeSummary.dresses = finalDresses.map(d => ({ id: d.id, subcategory: d.subcategory, style: d.style, color: d.color, occasion: d.occasion }))
    }

    // Build outfit format rules based on available items
    let outfitRules = ''
    let outfitFormat = ''
    if (hasTopBottom && hasDresses) {
      outfitRules = `- Each outfit can EITHER have a "topId" + "bottomId" OR a "dressId" (NOT both)
- Dresses are full outfits by themselves — pair with shoes only
- Mix dress-based and top+bottom outfits for variety`
      outfitFormat = `{
    "topId": "item-id or null (use for top+bottom outfits)",
    "bottomId": "item-id or null (use for top+bottom outfits)",
    "dressId": "item-id or null (use for dress outfits)",
    "shoesId": "item-id or null",
    "reasoning": "why this works for ${occasion}"
  }`
    } else if (hasDresses) {
      outfitRules = `- Each outfit should use a DRESS as the main piece
- Dresses are full outfits by themselves — pair with shoes only
- Set topId and bottomId to null for dress outfits`
      outfitFormat = `{
    "topId": null,
    "bottomId": null,
    "dressId": "exact-item-id-from-wardrobe",
    "shoesId": "item-id or null",
    "reasoning": "why this works for ${occasion}"
  }`
    } else {
      outfitRules = `- Each outfit MUST have exactly one TOP and one BOTTOM`
      outfitFormat = `{
    "topId": "exact-item-id-from-wardrobe",
    "bottomId": "exact-item-id-from-wardrobe",
    "shoesId": "item-id or null",
    "reasoning": "why this works for ${occasion}"
  }`
    }

    const prompt = `You are a fashion stylist AI. Generate 3 perfect outfit combinations.

OCCASION: ${occasion}
OCCASION CONTEXT: ${occasionDescription}
STYLE PREFERENCE: ${targetStyles.join(', ')}

IMPORTANT: All items below have been PRE-FILTERED for the "${occasion}" occasion. 
ONLY use items from this list. Every item here is tagged as suitable for "${occasion}".

USER'S WARDROBE (pre-filtered for ${occasion}):
${JSON.stringify(wardrobeSummary, null, 2)}

RULES:
${outfitRules}
- ONLY use item IDs from the wardrobe above
- Match colors harmoniously
- Try to use different items across the 3 outfits
- Avoid recently worn: ${JSON.stringify(recentlyWornTopIds)}

Return ONLY a valid JSON array with exactly 3 outfits (or fewer if not enough items):

[
  ${outfitFormat}
]`

    try {
      const response = await fetch('http://localhost:11434/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.model,
          prompt: prompt,
          stream: false,
          options: { temperature: 0.7 }
        })
      })

      const data = await response.json()

      if (data.error) {
        console.error('[OUTFIT] Ollama error:', data.error)
        return []
      }

      const text = data.response
      if (!text) return []

      // Extract JSON
      const match = text.match(/\[[\s\S]*\]/)
      if (!match) {
        console.log('[OUTFIT] No JSON in AI response:', text.substring(0, 200))
        return []
      }

      const suggestions = JSON.parse(match[0])

      // Convert to Outfit objects, ensuring no repeated items
      const usedTopIds = new Set<string>()
      const usedBottomIds = new Set<string>()
      const usedDressIds = new Set<string>()
      const outfits: Outfit[] = []

      for (const s of suggestions.slice(0, 6)) { // Check up to 6 suggestions to find 3 unique
        if (outfits.length >= 3) break

        // Check if this is a dress-based outfit
        if (s.dressId) {
          const dress = finalDresses.find(d => d.id === s.dressId) || finalDresses.find(d => d.id === s.dressId?.toString())
          if (!dress) {
            console.log('[OUTFIT] Missing dress - dressId:', s.dressId)
            continue
          }
          if (usedDressIds.has(dress.id)) {
            console.log('[OUTFIT] Skipping duplicate dress:', dress.subcategory)
            continue
          }
          const shoe = s.shoesId ? (finalShoes.find(shoe => shoe.id === s.shoesId) || finalShoes.find(shoe => shoe.id === s.shoesId?.toString())) : null
          usedDressIds.add(dress.id)
          outfits.push({
            top: null,
            bottom: null,
            dress,
            shoes: shoe || null,
            outerwear: null,
            reasoning: s.reasoning || 'AI-generated dress outfit'
          })
        } else {
          // Top+bottom outfit
          const top = finalTops.find(t => t.id === s.topId) || finalTops.find(t => t.id === s.topId?.toString())
          const bottom = finalBottoms.find(b => b.id === s.bottomId) || finalBottoms.find(b => b.id === s.bottomId?.toString())
          const shoe = s.shoesId ? (finalShoes.find(shoe => shoe.id === s.shoesId) || finalShoes.find(shoe => shoe.id === s.shoesId?.toString())) : null

          if (!top || !bottom) {
            console.log('[OUTFIT] Missing item - topId:', s.topId, 'bottomId:', s.bottomId)
            continue
          }

          // Skip if top or bottom already used in another outfit
          if (usedTopIds.has(top.id) || usedBottomIds.has(bottom.id)) {
            console.log('[OUTFIT] Skipping duplicate - top:', top.subcategory, 'bottom:', bottom.subcategory)
            continue
          }

          usedTopIds.add(top.id)
          usedBottomIds.add(bottom.id)
          outfits.push({
            top,
            bottom,
            dress: null,
            shoes: shoe || null,
            outerwear: null,
            reasoning: s.reasoning || 'AI-generated outfit'
          })
        }
      }

      console.log('[OUTFIT] AI generated', outfits.length, 'unique outfits')
      return outfits

    } catch (err) {
      console.error('[OUTFIT] AI generation error:', err)
      return []
    }
  }

  // ============================================
  // FALLBACK TYPE DETECTION
  // ============================================
  protected fallbackTypeDetection(
    wardrobe: OutfitItem[],
    occasion: string,
    occasionDescription: string,
    recentlyWornTopIds: string[]
  ): Outfit[] {
    // Use subcategory to detect type
    const tops = wardrobe.filter(item => {
      const sub = (item.subcategory || '').toLowerCase()
      return sub.includes('shirt') || sub.includes('top') || sub.includes('blouse') ||
        sub.includes('t-shirt') || sub.includes('sweater') || sub.includes('hoodie') ||
        sub.includes('jacket') || sub.includes('coat') || sub.includes('sweatshirt')
    })

    const bottoms = wardrobe.filter(item => {
      const sub = (item.subcategory || '').toLowerCase()
      return sub.includes('pant') || sub.includes('jean') || sub.includes('trouser') ||
        sub.includes('short') || sub.includes('skirt') || sub.includes('cargo')
    })

    const shoes = wardrobe.filter(item => {
      const sub = (item.subcategory || '').toLowerCase()
      return sub.includes('shoe') || sub.includes('sneaker') || sub.includes('boot') ||
        sub.includes('heel') || sub.includes('sandal')
    })

    const outerwear = wardrobe.filter(item => {
      const type = (item.type || '').toLowerCase()
      return type.includes('outer') || type.includes('jacket') || type.includes('coat') ||
        type.includes('blazer')
    })

    const dresses = wardrobe.filter(item => {
      const sub = (item.subcategory || '').toLowerCase()
      const type = (item.type || '').toLowerCase()
      return type === 'dress' || sub.includes('dress') || sub.includes('gown') ||
        sub.includes('jumpsuit') || sub.includes('romper') || sub.includes('saree') ||
        sub.includes('lehenga') || sub.includes('anarkali')
    })

    console.log(`[OUTFIT] Fallback: ${tops.length} tops, ${bottoms.length} bottoms, ${dresses.length} dresses`)

    return this.algorithmicMatch(tops, bottoms, shoes, outerwear, dresses, occasion, occasionDescription, recentlyWornTopIds)
  }

  // ============================================
  // ALGORITHMIC MATCHING
  // ============================================
  protected algorithmicMatch(
    tops: OutfitItem[],
    bottoms: OutfitItem[],
    shoes: OutfitItem[],
    outerwear: OutfitItem[],
    dresses: OutfitItem[],
    occasion: string,
    occasionDescription: string,
    recentlyWornTopIds: string[]
  ): Outfit[] {
    const occasionLower = occasion.toLowerCase()
    const targetStyles = OCCASION_TO_STYLE[occasionLower] || ['casual']

    // Filter items based on occasion restrictions
    const allowedTops = tops.filter(t => {
      const check = isItemAllowedForOccasion(t, occasion)
      if (!check.allowed) {
        console.log(`[OUTFIT] Filtered out top ${t.subcategory}: ${check.reason}`)
      }
      return check.allowed
    })

    const allowedBottoms = bottoms.filter(b => {
      const check = isItemAllowedForOccasion(b, occasion)
      if (!check.allowed) {
        console.log(`[OUTFIT] Filtered out bottom ${b.subcategory}: ${check.reason}`)
      }
      return check.allowed
    })

    const allowedDresses = dresses.filter(d => {
      const check = isItemAllowedForOccasion(d, occasion)
      if (!check.allowed) {
        console.log(`[OUTFIT] Filtered out dress ${d.subcategory}: ${check.reason}`)
      }
      return check.allowed
    })

    // STRICT: Use allowed items only, no fallback
    let availableTops = allowedTops
    let availableBottoms = allowedBottoms

    // Filter recently worn (only from allowed items)
    const nonRecentTops = availableTops.filter(t => !recentlyWornTopIds.includes(t.id))
    if (nonRecentTops.length > 0) {
      availableTops = nonRecentTops
    }

    const hasTopBottom = availableBottoms.length > 0 && availableTops.length > 0
    const hasDresses = allowedDresses.length > 0

    if (!hasTopBottom && !hasDresses) {
      console.log('[OUTFIT] No items left after strict occasion filter in algorithmic matching')
      return []
    }

    console.log(`[OUTFIT] After restrictions: ${availableTops.length} tops, ${availableBottoms.length} bottoms, ${allowedDresses.length} dresses`)

    const outfits: Outfit[] = []
    const usedTops = new Set<string>()
    const usedBottoms = new Set<string>()
    const usedDresses = new Set<string>()

    // Generate top+bottom outfits
    if (hasTopBottom) {
      for (let i = 0; i < Math.min(3, availableTops.length); i++) {
        if (outfits.length >= 3) break
        const top = availableTops[i]
        if (!top || usedTops.has(top.id)) continue

        const topColor = top.color?.toLowerCase() || 'black'
        const topStyle = top.style?.toLowerCase() || 'casual'
        const isTopNeutral = isNeutral(topColor)

        // Find compatible bottom from FILTERED list
        let compatibleBottoms = availableBottoms.filter(b => {
          if (usedBottoms.has(b.id)) return false

          const bColor = b.color?.toLowerCase() || 'black'

          // Color harmony
          if (!colorsMatch(topColor, bColor)) return false

          // If top is bold, bottom should be neutral
          if (!isTopNeutral && !isNeutral(bColor)) return false

          return true
        })

        // If no color-compatible, try any filtered bottom
        if (compatibleBottoms.length === 0) {
          compatibleBottoms = availableBottoms.filter(b => !usedBottoms.has(b.id))
        }

        if (compatibleBottoms.length === 0) continue

        const bottom = compatibleBottoms[Math.floor(Math.random() * compatibleBottoms.length)]
        usedTops.add(top.id)
        usedBottoms.add(bottom.id)

        // Find shoes
        const matchingShoes = shoes.length > 0 ? shoes[Math.floor(Math.random() * shoes.length)] : null

        // Generate reasoning
        let reasoning = `${topStyle} ${top.subcategory || 'top'} with ${bottom.subcategory || 'bottom'}`
        if (occasionDescription) {
          reasoning += `. ${occasionDescription}`
        } else if (targetStyles.includes('formal')) {
          reasoning += '. Perfect for professional settings'
        } else if (targetStyles.includes('party')) {
          reasoning += '. Great for special occasions'
        } else {
          reasoning += '. Casual and comfortable'
        }

        outfits.push({
          top,
          bottom,
          dress: null,
          shoes: matchingShoes,
          outerwear: null,
          reasoning
        })
      }
    }

    // Generate dress-based outfits (fill remaining slots up to 3)
    if (hasDresses) {
      for (let i = 0; i < allowedDresses.length && outfits.length < 3; i++) {
        const dress = allowedDresses[i]
        if (!dress || usedDresses.has(dress.id)) continue
        usedDresses.add(dress.id)

        const matchingShoes = shoes.length > 0 ? shoes[Math.floor(Math.random() * shoes.length)] : null

        let reasoning = `${dress.style || 'elegant'} ${dress.subcategory || 'dress'}`
        if (occasionDescription) {
          reasoning += `. ${occasionDescription}`
        } else if (targetStyles.includes('formal')) {
          reasoning += '. A stunning choice for formal settings'
        } else if (targetStyles.includes('party')) {
          reasoning += '. Perfect for making an entrance'
        } else {
          reasoning += '. Effortlessly stylish'
        }

        outfits.push({
          top: null,
          bottom: null,
          dress,
          shoes: matchingShoes,
          outerwear: null,
          reasoning
        })
      }
    }

    return outfits
  }
}
