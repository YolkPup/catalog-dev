import OpenAI from 'openai'
import { OutfitProvider, Outfit, OutfitItem } from './OutfitProvider'
import { allowsOnePieceForOccasion, isItemSafeForOccasion, isOnePieceCandidate, normalizeOutfitRole } from './guardrails'

type StylingPreferences = {
  styles: string[]
  colorDirection: string
}

const NEUTRAL_COLORS = new Set([
  'black', 'white', 'grey', 'gray', 'beige', 'cream', 'ivory',
  'navy', 'brown', 'tan', 'khaki', 'olive', 'charcoal', 'denim',
])

const COLOR_DIRECTION_TERMS: Record<string, string[]> = {
  neutrals: ['black', 'white', 'grey', 'gray', 'beige', 'cream', 'ivory', 'navy', 'brown', 'tan', 'khaki', 'olive', 'charcoal', 'denim'],
  'earth tones': ['brown', 'tan', 'beige', 'khaki', 'olive', 'cream', 'ivory', 'rust', 'mustard', 'maroon', 'terracotta'],
  'dark colors': ['black', 'navy', 'charcoal', 'brown', 'maroon', 'burgundy', 'dark'],
  pastels: ['pastel', 'pink', 'lavender', 'peach', 'mint', 'light blue', 'cream', 'ivory'],
  'bright colors': ['red', 'yellow', 'orange', 'pink', 'purple', 'blue', 'green', 'teal', 'cyan', 'magenta', 'bright', 'neon', 'gold', 'silver'],
}

const STYLE_TERMS: Record<string, string[]> = {
  minimal: ['minimal', 'simple', 'clean', 'plain', 'solid', 'tailored', 'neutral'],
  classic: ['classic', 'timeless', 'shirt', 'trouser', 'chino', 'loafer', 'formal', 'business'],
  streetwear: ['street', 'oversized', 'hoodie', 'sweatshirt', 'sneaker', 'cargo', 'denim', 'graphic'],
  ethnic: ['ethnic', 'traditional', 'saree', 'sari', 'kurta', 'kurti', 'lehenga', 'anarkali'],
  formal: ['formal', 'business', 'professional', 'shirt', 'trouser', 'blazer', 'suit', 'loafer'],
  'bold colors': ['bold', 'bright', 'red', 'yellow', 'orange', 'pink', 'purple', 'teal', 'pattern'],
  'soft neutrals': ['soft', 'neutral', 'beige', 'cream', 'ivory', 'white', 'tan', 'grey', 'gray', 'pastel'],
  athleisure: ['athleisure', 'active', 'sporty', 'athletic', 'jogger', 'sneaker', 'track', 'gym'],
}

const OCCASION_TO_STYLE: Record<string, string[]> = {
  work: ['formal', 'business', 'professional'],
  business: ['formal', 'business', 'professional'],
  office: ['formal', 'business', 'professional'],
  interview: ['formal', 'business', 'professional'],
  formal: ['formal', 'elevated'],
  'formal event': ['formal', 'elevated'],
  wedding: ['formal', 'party', 'ethnic', 'elevated'],
  'date night': ['party', 'ethnic', 'elevated', 'formal'],
  party: ['party', 'ethnic', 'elevated'],
  'gym/active': ['sporty', 'athletic'],
  gym: ['sporty', 'athletic'],
  workout: ['sporty', 'athletic'],
  casual: ['casual', 'sporty'],
  vacation: ['casual', 'resort', 'comfortable'],
  ethnic: ['ethnic', 'traditional', 'elevated'],
}

function normalizeToken(value: string) {
  return value.trim().toLowerCase().replace(/[-_]+/g, ' ').replace(/\s+/g, ' ')
}

function itemText(item: OutfitItem) {
  return [
    item.type,
    item.subcategory,
    item.style,
    item.color,
    item.fit,
    item.material,
    item.pattern,
    item.details,
    (item as any).category,
  ].filter(Boolean).join(' ').toLowerCase()
}

function parseStylingPreferences(context: string): StylingPreferences {
  const stylesMatch = context.match(/Style preferences:\s*([^.]*)/i)
  const colorMatch = context.match(/Color preference:\s*([^.]*)/i)

  return {
    styles: stylesMatch?.[1]
      ? stylesMatch[1].split(',').map(normalizeToken).filter(Boolean)
      : [],
    colorDirection: colorMatch?.[1] ? normalizeToken(colorMatch[1]) : '',
  }
}

function colorMatchesPreference(item: OutfitItem, colorDirection: string) {
  if (!colorDirection || colorDirection === 'no preference') return false

  const color = (item.color || '').toLowerCase()
  const text = itemText(item)
  const terms = COLOR_DIRECTION_TERMS[colorDirection] || []

  if (terms.some(term => color.includes(term) || text.includes(term))) return true
  if (colorDirection === 'neutrals' || colorDirection === 'soft neutrals') {
    return color.split(/[,\s/]+/).some(part => NEUTRAL_COLORS.has(part))
  }

  return false
}

function styleMatchesPreference(item: OutfitItem, styles: string[]) {
  if (styles.length === 0) return false
  const text = itemText(item)

  return styles.some(style => {
    const terms = STYLE_TERMS[style] || [style]
    return terms.some(term => text.includes(term))
  })
}

function preferenceScore(item: OutfitItem, preferences: StylingPreferences) {
  let score = 0
  if (styleMatchesPreference(item, preferences.styles)) score += 2
  if (colorMatchesPreference(item, preferences.colorDirection)) score += 2
  return score
}

function preferenceReasons(item: OutfitItem, preferences: StylingPreferences) {
  const reasons = []
  if (styleMatchesPreference(item, preferences.styles)) reasons.push('style preference')
  if (colorMatchesPreference(item, preferences.colorDirection)) reasons.push('color direction')
  return reasons
}

function rankByPreferences<T extends OutfitItem>(items: T[], preferences: StylingPreferences) {
  return [...items].sort((a, b) => {
    const scoreDelta = preferenceScore(b, preferences) - preferenceScore(a, preferences)
    if (scoreDelta !== 0) return scoreDelta
    return (a.subcategory || a.type || '').localeCompare(b.subcategory || b.type || '')
  })
}

type NormalizedOutfitItem = OutfitItem & { normalizedType: string }

export class OpenAIOutfitProvider implements OutfitProvider {
  private openai: OpenAI

  constructor() {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY not set')
    }
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    })
  }

  async generateOutfit(
    wardrobe: OutfitItem[],
    occasion: string,
    occasionDescription: string,
    recentlyWornItemIds: string[],
    lockedItemId?: string
  ): Promise<Outfit[]> {
    console.log('[OUTFIT OPENAI] Generating outfits for:', occasion)
    console.log('[OUTFIT OPENAI] Total items in wardrobe:', wardrobe.length)

    const normalizedWardrobe: NormalizedOutfitItem[] = wardrobe.map(item => ({
      ...item,
      normalizedType: normalizeOutfitRole(item),
    }))

    const tops = normalizedWardrobe.filter(item => item.normalizedType === 'top' && !isOnePieceCandidate(item, occasion))
    const bottoms = normalizedWardrobe.filter(item => item.normalizedType === 'bottom')
    const mainPieces = normalizedWardrobe.filter(item => isOnePieceCandidate(item, occasion))
    const shoes = normalizedWardrobe.filter(item => item.normalizedType === 'shoes')
    const outerwear = normalizedWardrobe.filter(item => item.normalizedType === 'outerwear')
    const hasTopBottom = tops.length > 0 && bottoms.length > 0
    const hasOnePiece = allowsOnePieceForOccasion(occasion) && mainPieces.length > 0

    console.log(`[OUTFIT OPENAI] Typed: ${tops.length} tops, ${bottoms.length} bottoms, ${mainPieces.length} one-pieces, ${shoes.length} shoes`)

    if (!hasTopBottom && !hasOnePiece) {
      console.log('[OUTFIT OPENAI] No complete typed outfit structure')
      return []
    }

    return this.aiGenerateOutfits(
      tops,
      bottoms,
      mainPieces,
      shoes,
      outerwear,
      occasion,
      occasionDescription,
      recentlyWornItemIds,
      lockedItemId
    )
  }

  private async aiGenerateOutfits(
    tops: NormalizedOutfitItem[],
    bottoms: NormalizedOutfitItem[],
    mainPieces: NormalizedOutfitItem[],
    shoes: NormalizedOutfitItem[],
    outerwear: NormalizedOutfitItem[],
    occasion: string,
    occasionDescription: string,
    recentlyWornItemIds: string[],
    lockedItemId?: string
  ): Promise<Outfit[]> {
    const occasionLower = occasion.toLowerCase()
    const targetStyles = OCCASION_TO_STYLE[occasionLower] || ['casual']
    const preferences = parseStylingPreferences(occasionDescription || '')
    const onePieceAllowed = allowsOnePieceForOccasion(occasion)

    // Pre-filter items by occasion restrictions BEFORE sending to AI
    const safeTops = tops.filter(t => isItemSafeForOccasion(t, occasion))
    const safeBottoms = bottoms.filter(b => isItemSafeForOccasion(b, occasion))
    const safeMainPieces = onePieceAllowed
      ? mainPieces.filter(piece => isItemSafeForOccasion(piece, occasion))
      : []
    const safeShoes = shoes.filter(s => isItemSafeForOccasion(s, occasion))
    const safeOuterwear = outerwear.filter(o => isItemSafeForOccasion(o, occasion))
    const finalTops = rankByPreferences(safeTops, preferences)
    const finalBottoms = rankByPreferences(safeBottoms, preferences)
    const finalMainPieces = rankByPreferences(safeMainPieces, preferences)
    const finalShoes = rankByPreferences(safeShoes, preferences)
    const finalOuterwear = rankByPreferences(safeOuterwear, preferences)

    const hasTopBottom = finalTops.length > 0 && finalBottoms.length > 0
    const hasOnePiece = onePieceAllowed && finalMainPieces.length > 0
    
    if (!hasTopBottom && !hasOnePiece) {
      console.log('[OUTFIT OPENAI] No items left after strict occasion filter')
      return []
    }

    const wardrobeSummary: any = {
      shoes: finalShoes.map(s => ({ id: s.id, subcategory: s.subcategory, style: s.style, color: s.color, occasion: s.occasion, preferenceScore: preferenceScore(s, preferences), preferenceReasons: preferenceReasons(s, preferences) })),
      outerwear: finalOuterwear.map(o => ({ id: o.id, subcategory: o.subcategory, style: o.style, color: o.color, occasion: o.occasion, preferenceScore: preferenceScore(o, preferences), preferenceReasons: preferenceReasons(o, preferences) }))
    }
    if (hasTopBottom) {
      wardrobeSummary.tops = finalTops.map(t => ({ id: t.id, subcategory: t.subcategory, style: t.style, color: t.color, occasion: t.occasion, preferenceScore: preferenceScore(t, preferences), preferenceReasons: preferenceReasons(t, preferences) }))
      wardrobeSummary.bottoms = finalBottoms.map(b => ({ id: b.id, subcategory: b.subcategory, style: b.style, color: b.color, occasion: b.occasion, preferenceScore: preferenceScore(b, preferences), preferenceReasons: preferenceReasons(b, preferences) }))
    }
    if (hasOnePiece) {
      wardrobeSummary.mainPieces = finalMainPieces.map(piece => ({ id: piece.id, subcategory: piece.subcategory, style: piece.style, color: piece.color, occasion: piece.occasion, preferenceScore: preferenceScore(piece, preferences), preferenceReasons: preferenceReasons(piece, preferences) }))
    }

    const outfitRules = [
      hasTopBottom ? '- Structure option A: exactly one TOP and one BOTTOM' : '',
      hasOnePiece ? '- Structure option B: exactly one MAIN PIECE and no top or bottom' : '',
      onePieceAllowed ? '- MAIN PIECE means a complete one-piece item such as a dress, gown, jumpsuit, saree, lehenga, or anarkali' : '',
      !onePieceAllowed ? '- Do not use one-piece dresses/gowns for this occasion' : '',
    ].filter(Boolean).join('\n')
    const outfitFormat = `{\n  "structure": "top_bottom or one_piece",\n  "topId": "exact top id or null",\n  "bottomId": "exact bottom id or null",\n  "mainPieceId": "exact main piece id or null",\n  "shoesId": "item-id or null",\n  "reasoning": "why this works for ${occasion}"\n}`

    const prompt = `You are a fashion stylist AI. Generate 3 perfect outfit combinations.

OCCASION: ${occasion}
OCCASION CONTEXT: ${occasionDescription}
STYLE PREFERENCE: ${targetStyles.join(', ')}
USER STYLE PREFERENCES: ${preferences.styles.length > 0 ? preferences.styles.join(', ') : 'none'}
USER COLOR DIRECTION: ${preferences.colorDirection || 'none'}

IMPORTANT: All items below have been PRE-FILTERED for the "${occasion}" occasion. 
ONLY use items from this list. Every item here is tagged as suitable for "${occasion}".
Items are sorted by how well they match the user's style/color preferences. Higher preferenceScore means a better personal match.

USER'S WARDROBE (pre-filtered for ${occasion}):
${JSON.stringify(wardrobeSummary, null, 2)}

RULES:
${outfitRules}
- ONLY use item IDs from the wardrobe above
- NEVER use dresses, gowns, jumpsuits, rompers, accessories, or shoes as TOPS
- NEVER use tops, dresses, accessories, or shoes as BOTTOMS
- For one_piece looks, set topId and bottomId to null
- For top_bottom looks, set mainPieceId to null
- Match colors harmoniously
- Strongly prefer items with higher preferenceScore when creating looks
- If multiple valid outfits exist, choose the outfit that best matches USER STYLE PREFERENCES and USER COLOR DIRECTION
- Mention the matching style/color preference in reasoning when it influenced the outfit
- Try to use different items across the 3 outfits
- Avoid recently worn: ${JSON.stringify(recentlyWornItemIds)}
${lockedItemId ? `- Include this locked item in every outfit if it can form a valid outfit: ${lockedItemId}` : ''}

Return ONLY a valid JSON array wrapper containing exactly 3 outfits (or fewer if not enough items):

{
  "outfits": [
    ${outfitFormat}
  ]
}`

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        temperature: 0.7,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'You must return a valid JSON object with the key "outfits" containing an array of outfit combinations.' },
          { role: 'user', content: prompt }
        ]
      })

      const text = response.choices[0]?.message?.content
      if (!text) {
        console.log('[OUTFIT OPENAI] Missing completion content')
        return []
      }

      const data = JSON.parse(text)
      const suggestions = data.outfits || []

      // Convert to Outfit objects
      const usedMainIds = new Set<string>()
      const outfits: Outfit[] = []

      for (const s of suggestions.slice(0, 6)) { // check up to 6
        if (outfits.length >= 3) break

        const topId = s.topId ? String(s.topId) : ''
        const bottomId = s.bottomId ? String(s.bottomId) : ''
        const mainPieceId = s.mainPieceId || s.dressId ? String(s.mainPieceId || s.dressId) : ''
        const structure = String(s.structure || (mainPieceId ? 'one_piece' : 'top_bottom')).toLowerCase()
        const shoe = s.shoesId ? finalShoes.find(shoe => shoe.id === s.shoesId || shoe.id === String(s.shoesId)) : null

        if (structure.includes('one') || mainPieceId) {
          const mainPiece = finalMainPieces.find(piece => piece.id === mainPieceId)
          if (!mainPiece || usedMainIds.has(mainPiece.id)) continue

          usedMainIds.add(mainPiece.id)
          outfits.push({
            top: null,
            bottom: null,
            dress: mainPiece,
            shoes: shoe || null,
            outerwear: null,
            reasoning: s.reasoning || 'AI-generated outfit'
          })
          continue
        }

        const top = finalTops.find(t => t.id === topId)
        const bottom = finalBottoms.find(b => b.id === bottomId)

        if (!top || !bottom) continue
        if (usedMainIds.has(top.id) || usedMainIds.has(bottom.id)) continue

        usedMainIds.add(top.id)
        usedMainIds.add(bottom.id)
        outfits.push({
          top,
          bottom,
          dress: null,
          shoes: shoe || null,
          outerwear: null,
          reasoning: s.reasoning || 'AI-generated outfit'
        })
      }

      console.log('[OUTFIT OPENAI] Generated', outfits.length, 'unique outfits')
      return outfits

    } catch (err) {
      console.error('[OUTFIT OPENAI] generation error:', err)
      return []
    }
  }
}
