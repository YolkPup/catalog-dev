import { Outfit, OutfitItem } from './OutfitProvider'

type ValidationResult = {
  valid: boolean
  score: number
  reasons: string[]
}

type GuardrailOptions = {
  wardrobe: OutfitItem[]
  outfits: Outfit[]
  occasion: string
  recentlyWornItemIds?: string[]
  lockedItemId?: string
  limit?: number
  allowFallbackCandidates?: boolean
}

const USER_OCCASIONS = new Set([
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

const NEUTRALS = new Set([
  'black',
  'white',
  'grey',
  'gray',
  'beige',
  'cream',
  'ivory',
  'navy',
  'brown',
  'tan',
  'khaki',
  'olive',
  'charcoal',
  'denim',
  'silver',
  'gold',
])

const FORMAL_OCCASIONS = new Set(['work', 'interview', 'formal event', 'formal', 'wedding'])
const EVENING_OCCASIONS = new Set(['party', 'date night'])
const ACTIVE_OCCASIONS = new Set(['gym/active', 'gym', 'workout', 'fitness'])

const CASUAL_BLOCKS_FOR_FORMAL = [
  'sweatpant',
  'jogger',
  'shorts',
  'hoodie',
  'sweatshirt',
  't-shirt',
  'tshirt',
  'gym',
  'athletic',
  'sport',
  'track',
  'flip',
  'slipper',
]

const FORMAL_BLOCKS_FOR_ACTIVE = [
  'formal',
  'business',
  'blazer',
  'suit',
  'dress shoe',
  'heel',
  'saree',
  'lehenga',
  'gown',
]

function textOf(item?: OutfitItem | null) {
  if (!item) return ''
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

function categoryText(item?: OutfitItem | null) {
  if (!item) return ''
  return [item.type, item.subcategory, (item as any).category].filter(Boolean).join(' ').toLowerCase()
}

export function normalizeOutfitRole(item?: OutfitItem | null): 'top' | 'bottom' | 'dress' | 'shoes' | 'outerwear' | 'accessory' | 'unknown' {
  const value = categoryText(item)
  if (!value) return 'unknown'
  if (value.includes('shoe') || value.includes('sneaker') || value.includes('boot') || value.includes('heel') || value.includes('sandal') || value.includes('loafer')) return 'shoes'
  if (value.includes('saree') || value.includes('sari') || value.includes('lehenga') || value.includes('anarkali') || value.includes('gown') || value.includes('dress') || value.includes('jumpsuit')) return 'dress'
  if (value.includes('pant') || value.includes('trouser') || value.includes('jean') || value.includes('bottom') || value.includes('short') || value.includes('skirt') || value.includes('jogger')) return 'bottom'
  if (value.includes('outer') || value.includes('jacket') || value.includes('coat') || value.includes('blazer')) return 'outerwear'
  if (value.includes('watch') || value.includes('belt') || value.includes('necklace') || value.includes('accessory') || value.includes('bag')) return 'accessory'
  if (value.includes('shirt') || value.includes('top') || value.includes('tee') || value.includes('t-shirt') || value.includes('blouse') || value.includes('hoodie') || value.includes('sweater') || value.includes('sweatshirt') || value.includes('polo') || value.includes('kurti') || value.includes('kurta')) return 'top'
  return 'unknown'
}

function occasionTags(item: OutfitItem) {
  return (item.occasion || '')
    .split(',')
    .map(tag => normalizeOccasion(tag))
    .filter(Boolean)
}

function normalizeOccasion(value: string) {
  return value.trim().toLowerCase().replace(/[-_]+/g, ' ').replace(/\s+/g, ' ')
}

function hasUserOccasionTags(item: OutfitItem) {
  return occasionTags(item).some(tag => USER_OCCASIONS.has(tag))
}

function occasionMatches(item: OutfitItem, occasion: string) {
  const target = normalizeOccasion(occasion)
  const tags = occasionTags(item)
  if (hasUserOccasionTags(item)) return tags.includes(target)
  if (tags.length === 0) return target === 'casual'
  if (tags.includes(target)) return true

  if (USER_OCCASIONS.has(target)) return false

  return false
}

function isNeutral(color?: string | null) {
  if (!color) return true
  return color
    .toLowerCase()
    .split(/[,\s/]+/)
    .some(part => NEUTRALS.has(part))
}

function hasBlockedText(item: OutfitItem, blocked: string[]) {
  const text = textOf(item)
  return blocked.some(term => text.includes(term))
}

function isItemSafeForOccasion(item: OutfitItem, occasion: string) {
  const target = occasion.toLowerCase()
  if (!occasionMatches(item, occasion)) return false

  if (FORMAL_OCCASIONS.has(target) && hasBlockedText(item, CASUAL_BLOCKS_FOR_FORMAL)) return false
  if (ACTIVE_OCCASIONS.has(target) && hasBlockedText(item, FORMAL_BLOCKS_FOR_ACTIVE)) return false
  if (target === 'ethnic') {
    const text = textOf(item)
    const taggedEthnic = occasionTags(item).includes('ethnic')
    const naturallyEthnic = ['saree', 'sari', 'lehenga', 'kurti', 'kurta', 'anarkali', 'ethnic', 'traditional'].some(term => text.includes(term))
    return taggedEthnic || naturallyEthnic || normalizeOutfitRole(item) === 'shoes'
  }

  return true
}

function outfitItems(outfit: Outfit) {
  return [outfit.top, outfit.bottom, outfit.dress, outfit.shoes, outfit.outerwear].filter(Boolean) as OutfitItem[]
}

function signature(outfit: Outfit) {
  return outfitItems(outfit).map(item => item.id).sort().join('|')
}

function mainItemIds(outfit: Outfit) {
  if (outfit.dress?.id) return [outfit.dress.id]
  return [outfit.top?.id, outfit.bottom?.id].filter(Boolean) as string[]
}

function isDressOutfit(outfit: Outfit) {
  return Boolean(outfit.dress)
}

function structurePriority(outfit: Outfit, occasion: string) {
  const target = normalizeOccasion(occasion)
  if ((target === 'work' || target === 'interview') && !isDressOutfit(outfit)) return 20
  if ((target === 'work' || target === 'interview') && isDressOutfit(outfit)) return 0
  return 0
}

function hasItem(outfit: Outfit, id?: string) {
  if (!id) return true
  return outfitItems(outfit).some(item => item.id === id)
}

function availableSafeShoes(wardrobe: OutfitItem[], occasion: string) {
  return wardrobe.filter(item => normalizeOutfitRole(item) === 'shoes' && isItemSafeForOccasion(item, occasion))
}

export function validateOutfit(outfit: Outfit, wardrobe: OutfitItem[], occasion: string, recentlyWornItemIds: string[] = [], lockedItemId?: string): ValidationResult {
  const reasons: string[] = []
  let score = 100
  const wardrobeIds = new Set(wardrobe.map(item => item.id))
  const items = outfitItems(outfit)
  const ids = items.map(item => item.id)
  const uniqueIds = new Set(ids)
  const target = occasion.toLowerCase()
  const safeShoes = availableSafeShoes(wardrobe, occasion)

  if (items.length === 0) reasons.push('No outfit items selected.')
  if (uniqueIds.size !== ids.length) reasons.push('Same item used more than once.')
  if (items.some(item => !wardrobeIds.has(item.id))) reasons.push('Outfit contains an item outside the wardrobe.')
  if (!hasItem(outfit, lockedItemId)) reasons.push('Locked item was not included.')

  const hasDress = Boolean(outfit.dress)
  const hasTop = Boolean(outfit.top)
  const hasBottom = Boolean(outfit.bottom)

  if (hasDress && (hasTop || hasBottom)) reasons.push('Dress outfit cannot include a separate top or bottom.')
  if (!hasDress && (!hasTop || !hasBottom)) reasons.push('Outfit needs either a dress or one top and one bottom.')

  if (outfit.top && normalizeOutfitRole(outfit.top) !== 'top') reasons.push('Top slot contains the wrong item type.')
  if (outfit.bottom && normalizeOutfitRole(outfit.bottom) !== 'bottom') reasons.push('Bottom slot contains the wrong item type.')
  if (outfit.dress && normalizeOutfitRole(outfit.dress) !== 'dress') reasons.push('Dress slot contains the wrong item type.')
  if (outfit.shoes && normalizeOutfitRole(outfit.shoes) !== 'shoes') reasons.push('Shoe slot contains the wrong item type.')

  const unsafeItems = items.filter(item => !isItemSafeForOccasion(item, occasion))
  if (unsafeItems.length > 0) reasons.push('One or more items are not suitable for the selected occasion.')

  if ((FORMAL_OCCASIONS.has(target) || EVENING_OCCASIONS.has(target)) && safeShoes.length > 0 && !outfit.shoes) {
    score -= 14
    reasons.push('A polished occasion should include shoes when suitable shoes are available.')
  }

  if (recentlyWornItemIds.some(id => ids.includes(id))) score -= 8

  const colors = items.map(item => item.color).filter(Boolean) as string[]
  const nonNeutralColors = colors.filter(color => !isNeutral(color))
  if (nonNeutralColors.length > 2) score -= 16
  if (nonNeutralColors.length > 0 && !colors.some(color => isNeutral(color))) score -= 10

  if (FORMAL_OCCASIONS.has(target) && items.some(item => hasBlockedText(item, CASUAL_BLOCKS_FOR_FORMAL))) {
    reasons.push('Casual or activewear item used for a formal occasion.')
  }

  if (ACTIVE_OCCASIONS.has(target) && items.some(item => hasBlockedText(item, FORMAL_BLOCKS_FOR_ACTIVE))) {
    reasons.push('Formal item used for an active occasion.')
  }

  return {
    valid: reasons.length === 0 && score >= 70,
    score,
    reasons,
  }
}

function createFallbackCandidates(wardrobe: OutfitItem[], occasion: string, recentlyWornItemIds: string[] = [], lockedItemId?: string) {
  const safeItems = wardrobe.filter(item => isItemSafeForOccasion(item, occasion))
  const tops = safeItems.filter(item => normalizeOutfitRole(item) === 'top')
  const bottoms = safeItems.filter(item => normalizeOutfitRole(item) === 'bottom')
  const dresses = safeItems.filter(item => normalizeOutfitRole(item) === 'dress')
  const shoes = safeItems.filter(item => normalizeOutfitRole(item) === 'shoes')
  const candidates: Outfit[] = []

  dresses.slice(0, 8).forEach((dress, index) => {
    candidates.push({
      top: null,
      bottom: null,
      dress,
      shoes: shoes[index % Math.max(shoes.length, 1)] || null,
      outerwear: null,
      reasoning: `${dress.subcategory || 'This dress'} is suitable for ${occasion.toLowerCase()} and keeps the outfit structure clean.`,
    })
  })

  tops.slice(0, 8).forEach((top, topIndex) => {
    bottoms.slice(0, 8).forEach((bottom, bottomIndex) => {
      if (top.id === bottom.id) return
      const colorsWork = isNeutral(top.color) || isNeutral(bottom.color) || (top.color || '').toLowerCase() === (bottom.color || '').toLowerCase()
      if (!colorsWork) return

      candidates.push({
        top,
        bottom,
        dress: null,
        shoes: shoes[(topIndex + bottomIndex) % Math.max(shoes.length, 1)] || null,
        outerwear: null,
        reasoning: `${top.subcategory || 'This top'} and ${bottom.subcategory || 'this bottom'} create a complete ${occasion.toLowerCase()} outfit with a balanced color palette.`,
      })
    })
  })

  return candidates.filter(candidate => hasItem(candidate, lockedItemId) || !lockedItemId)
}

export function polishOutfitsForOccasion({
  wardrobe,
  outfits,
  occasion,
  recentlyWornItemIds = [],
  lockedItemId,
  limit = 3,
  allowFallbackCandidates = true,
}: GuardrailOptions) {
  const fallbackCandidates = allowFallbackCandidates
    ? createFallbackCandidates(wardrobe, occasion, recentlyWornItemIds, lockedItemId)
    : []
  const allCandidates = [...outfits, ...fallbackCandidates]
  const seen = new Set<string>()
  const usedMainItemIds = new Set<string>()
  const rejected: Array<{ signature: string; reasons: string[] }> = []
  const accepted: Array<{ outfit: Outfit; score: number }> = []

  for (const outfit of allCandidates) {
    const key = signature(outfit)
    if (!key || seen.has(key)) continue
    seen.add(key)

    const result = validateOutfit(outfit, wardrobe, occasion, recentlyWornItemIds, lockedItemId)
    if (!result.valid) {
      rejected.push({ signature: key, reasons: result.reasons })
      continue
    }
    accepted.push({ outfit, score: result.score })
  }

  const selected: Outfit[] = []
  const target = normalizeOccasion(occasion)
  const hasTopBottomCandidate = accepted.some(item => !isDressOutfit(item.outfit))
  const maxDressOutfits = hasTopBottomCandidate && (target === 'work' || target === 'interview') ? 1 : limit
  let selectedDressCount = 0

  for (const item of accepted.sort((a, b) => (b.score + structurePriority(b.outfit, occasion)) - (a.score + structurePriority(a.outfit, occasion)))) {
    if (selected.length >= limit) break

    const mainIds = mainItemIds(item.outfit)
    const repeatsMainItem = mainIds.some(id => usedMainItemIds.has(id))
    if (repeatsMainItem) {
      rejected.push({
        signature: signature(item.outfit),
        reasons: ['Main garment already used in another generated outfit.'],
      })
      continue
    }

    if (isDressOutfit(item.outfit) && selectedDressCount >= maxDressOutfits) {
      rejected.push({
        signature: signature(item.outfit),
        reasons: ['Dress outfit limit reached for this occasion.'],
      })
      continue
    }

    selected.push(item.outfit)
    if (isDressOutfit(item.outfit)) selectedDressCount += 1
    mainIds.forEach(id => usedMainItemIds.add(id))
  }

  return {
    outfits: selected,
    rejected,
  }
}
