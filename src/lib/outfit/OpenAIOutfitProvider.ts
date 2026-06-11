import OpenAI from 'openai'
import { OutfitProvider, Outfit, OutfitItem } from './OutfitProvider'
import { OllamaOutfitProvider, OCCASION_TO_STYLE, isItemAllowedForOccasion } from './OllamaOutfitProvider'

export class OpenAIOutfitProvider extends OllamaOutfitProvider {
  private openai: OpenAI
  protected allowAlgorithmicFallback = false

  constructor() {
    super()
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY not set')
    }
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    })
  }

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
    const safeTops = tops.filter(t => isItemAllowedForOccasion(t, occasion).allowed)
    const safeBottoms = bottoms.filter(b => isItemAllowedForOccasion(b, occasion).allowed)
    const safeShoes = shoes.filter(s => isItemAllowedForOccasion(s, occasion).allowed)
    const safeOuterwear = outerwear.filter(o => isItemAllowedForOccasion(o, occasion).allowed)
    const safeDresses = dresses.filter(d => isItemAllowedForOccasion(d, occasion).allowed)

    const finalTops = safeTops
    const finalBottoms = safeBottoms
    const finalShoes = safeShoes
    const finalOuterwear = safeOuterwear
    const finalDresses = safeDresses

    const hasTopBottom = finalTops.length > 0 && finalBottoms.length > 0
    const hasDresses = finalDresses.length > 0
    
    if (!hasTopBottom && !hasDresses) {
      console.log('[OUTFIT OPENAI] No items left after strict occasion filter')
      return []
    }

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

    let outfitRules = ''
    let outfitFormat = ''
    if (hasTopBottom && hasDresses) {
      outfitRules = `- Each outfit can EITHER have a "topId" + "bottomId" OR a "dressId" (NOT both)\n- Dresses are full outfits by themselves — pair with shoes only\n- Mix dress-based and top+bottom outfits for variety`
      outfitFormat = `{\n  "topId": "item-id or null (use for top+bottom outfits)",\n  "bottomId": "item-id or null (use for top+bottom outfits)",\n  "dressId": "item-id or null (use for dress outfits)",\n  "shoesId": "item-id or null",\n  "reasoning": "why this works for ${occasion}"\n}`
    } else if (hasDresses) {
      outfitRules = `- Each outfit should use a DRESS as the main piece\n- Dresses are full outfits by themselves — pair with shoes only\n- Set topId and bottomId to null for dress outfits`
      outfitFormat = `{\n  "topId": null,\n  "bottomId": null,\n  "dressId": "exact-item-id-from-wardrobe",\n  "shoesId": "item-id or null",\n  "reasoning": "why this works for ${occasion}"\n}`
    } else {
      outfitRules = `- Each outfit MUST have exactly one TOP and one BOTTOM`
      outfitFormat = `{\n  "topId": "exact-item-id-from-wardrobe",\n  "bottomId": "exact-item-id-from-wardrobe",\n  "shoesId": "item-id or null",\n  "reasoning": "why this works for ${occasion}"\n}`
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
      const usedTopIds = new Set<string>()
      const usedBottomIds = new Set<string>()
      const usedDressIds = new Set<string>()
      const outfits: Outfit[] = []

      for (const s of suggestions.slice(0, 6)) { // check up to 6
        if (outfits.length >= 3) break

        if (s.dressId) {
          const dress = finalDresses.find(d => d.id === s.dressId || d.id === String(s.dressId))
          if (!dress) continue
          if (usedDressIds.has(dress.id)) continue
          
          const shoe = s.shoesId ? finalShoes.find(shoe => shoe.id === s.shoesId || shoe.id === String(s.shoesId)) : null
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
          const top = finalTops.find(t => t.id === s.topId || t.id === String(s.topId))
          const bottom = finalBottoms.find(b => b.id === s.bottomId || b.id === String(s.bottomId))
          const shoe = s.shoesId ? finalShoes.find(shoe => shoe.id === s.shoesId || shoe.id === String(s.shoesId)) : null

          if (!top || !bottom) continue
          if (usedTopIds.has(top.id) || usedBottomIds.has(bottom.id)) continue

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

      console.log('[OUTFIT OPENAI] Generated', outfits.length, 'unique outfits')
      return outfits

    } catch (err) {
      console.error('[OUTFIT OPENAI] generation error:', err)
      return []
    }
  }
}
