import { Outfit, OutfitItem } from './OutfitProvider'

type ValidationResult = {
  valid: boolean
  score: number
  reasons: string[]
}

type OutfitRole = 'top' | 'bottom' | 'dress' | 'shoes' | 'outerwear' | 'accessory' | 'unknown'

type OccasionTemplate = {
  name: string
  required: Array<'top' | 'bottom'>
  shoes: 'required-if-available' | 'optional'
  avoidDressAsTop: boolean
  preferFormalStructure: boolean
  allowOnePiece: boolean
}

export type WardrobeReadiness = {
  ready: boolean
  message: string
  counts: {
    tops: number
    bottoms: number
    shoes: number
    dresses: number
    onePieces: number
  }
  missing: string[]
}

type GuardrailOptions = {
  wardrobe: OutfitItem[]
  outfits: Outfit[]
  occasion: string
  preferenceContext?: string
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
const CASUAL_BLOCKS = ['swim', 'beach', 'gym', 'athletic', 'sport', 'track']
const ONE_PIECE_TERMS = [
  'gown',
  'jumpsuit',
  'romper',
  'saree',
  'sari',
  'lehenga',
  'anarkali',
  'salwar suit',
  'ethnic set',
  'traditional set',
]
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
const COLOR_DIRECTION_TERMS: Record<string, string[]> = {
  neutrals: ['black', 'white', 'grey', 'gray', 'beige', 'cream', 'ivory', 'navy', 'brown', 'tan', 'khaki', 'olive', 'charcoal', 'denim'],
  'earth tones': ['brown', 'tan', 'beige', 'khaki', 'olive', 'cream', 'ivory', 'rust', 'mustard', 'maroon', 'terracotta'],
  'dark colors': ['black', 'navy', 'charcoal', 'brown', 'maroon', 'burgundy', 'dark'],
  pastels: ['pastel', 'pink', 'lavender', 'peach', 'mint', 'light blue', 'cream', 'ivory'],
  'bright colors': ['red', 'yellow', 'orange', 'pink', 'purple', 'blue', 'green', 'teal', 'cyan', 'magenta', 'bright', 'neon', 'gold', 'silver'],
}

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

function hasOnePieceText(text: string) {
  return (
    /\bdress\b/.test(text) &&
    !/\bdress\s+(shoe|shoes|boot|boots|sandal|sandals|heel|heels|loafer|loafers|sneaker|sneakers)\b/.test(text)
  ) || ONE_PIECE_TERMS.some(term => text.includes(term))
}

export function normalizeOutfitRole(item?: OutfitItem | null): OutfitRole {
  if (!item) return 'unknown'

  const value = categoryText(item)
  if (value.includes('trench coat') || value.includes('overcoat') || value.includes('long coat') || value.includes('winter coat')) return 'outerwear'

  const explicit = [(item as any).category, item.type].filter(Boolean).join(' ').toLowerCase()
  if (explicit.includes('shoe')) return 'shoes'
  if (explicit.includes('dress')) return 'dress'
  if (explicit.includes('bottom')) return 'bottom'
  if (explicit.includes('top') || explicit.includes('sweater') || explicit.includes('ethnic')) return 'top'
  if (explicit.includes('outer')) return 'outerwear'
  if (explicit.includes('accessory') || explicit.includes('accessories')) return 'accessory'

  if (!value) return 'unknown'
  if (value.includes('shoe') || value.includes('sneaker') || value.includes('boot') || value.includes('heel') || value.includes('sandal') || value.includes('loafer')) return 'shoes'
  if (hasOnePieceText(value)) return 'dress'
  if (value.includes('saree') || value.includes('sari') || value.includes('lehenga') || value.includes('anarkali')) return 'top'
  if (value.includes('pant') || value.includes('trouser') || value.includes('jean') || value.includes('bottom') || value.includes('short') || value.includes('skirt') || value.includes('jogger')) return 'bottom'
  if (value.includes('outer') || value.includes('jacket') || value.includes('coat') || value.includes('blazer')) return 'outerwear'
  if (value.includes('watch') || value.includes('belt') || value.includes('necklace') || value.includes('accessory') || value.includes('bag')) return 'accessory'
  if (value.includes('shirt') || value.includes('top') || value.includes('tee') || value.includes('t-shirt') || value.includes('blouse') || value.includes('hoodie') || value.includes('sweater') || value.includes('sweatshirt') || value.includes('polo') || value.includes('kurti') || value.includes('kurta')) return 'top'
  return 'unknown'
}

function getOccasionTemplate(occasion: string): OccasionTemplate {
  const target = normalizeOccasion(occasion)
  const base: OccasionTemplate = {
    name: target,
    required: ['top', 'bottom'],
    shoes: 'optional',
    avoidDressAsTop: true,
    preferFormalStructure: false,
    allowOnePiece: false,
  }

  if (target === 'work' || target === 'interview') {
    return { ...base, shoes: 'required-if-available', preferFormalStructure: true }
  }

  if (target === 'formal event' || target === 'party' || target === 'date night') {
    return { ...base, shoes: 'required-if-available', allowOnePiece: true }
  }

  if (target === 'gym/active') {
    return { ...base, shoes: 'required-if-available' }
  }

  if (target === 'ethnic' || target === 'vacation' || target === 'casual') {
    return { ...base, allowOnePiece: true }
  }

  return base
}

export function allowsOnePieceForOccasion(occasion: string) {
  return getOccasionTemplate(occasion).allowOnePiece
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

function normalizePreference(value: string) {
  return value.trim().toLowerCase().replace(/[-_]+/g, ' ').replace(/\s+/g, ' ')
}

function parsePreferenceContext(context = '') {
  const stylesMatch = context.match(/Style preferences:\s*([^.]*)/i)
  const colorMatch = context.match(/Color preference:\s*([^.]*)/i)
  return {
    styles: stylesMatch?.[1]
      ? stylesMatch[1].split(',').map(normalizePreference).filter(Boolean)
      : [],
    colorDirection: colorMatch?.[1] ? normalizePreference(colorMatch[1]) : '',
  }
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

function itemMatchesStylePreference(item: OutfitItem, styles: string[]) {
  if (styles.length === 0) return false
  const text = textOf(item)
  return styles.some(style => {
    const terms = STYLE_TERMS[style] || [style]
    return terms.some(term => text.includes(term))
  })
}

function itemMatchesColorPreference(item: OutfitItem, colorDirection: string) {
  if (!colorDirection || colorDirection === 'no preference') return false
  const color = (item.color || '').toLowerCase()
  const text = textOf(item)
  const terms = COLOR_DIRECTION_TERMS[colorDirection] || []
  return terms.some(term => color.includes(term) || text.includes(term))
}

function outfitPreferenceBonus(outfit: Outfit, preferenceContext?: string) {
  const preferences = parsePreferenceContext(preferenceContext)
  if (preferences.styles.length === 0 && !preferences.colorDirection) return 0

  return outfitItems(outfit).reduce((score, item) => {
    let next = score
    if (itemMatchesStylePreference(item, preferences.styles)) next += 5
    if (itemMatchesColorPreference(item, preferences.colorDirection)) next += 5
    return next
  }, 0)
}

function hasBlockedText(item: OutfitItem, blocked: string[]) {
  const text = textOf(item)
  return blocked.some(term => text.includes(term))
}

function isMixedGarmentForSlot(item: OutfitItem, slot: 'top' | 'bottom') {
  const text = textOf(item)
  const mixedSetTerms = [
    'jacket and trouser',
    'jacket and trousers',
    'blazer and trouser',
    'blazer and trousers',
    'shirt and pant',
    'shirt and pants',
    'top and bottom',
    'co-ord',
    'coord set',
    'matching set',
    'two piece',
    'two-piece',
  ]

  if (mixedSetTerms.some(term => text.includes(term))) return true

  if (slot === 'bottom') {
    return ['jacket', 'blazer', 'coat', 'shirt', 'blouse', 'top'].some(term => text.includes(term))
  }

  return ['trouser', 'trousers', 'pant', 'pants', 'jean', 'skirt', 'shorts'].some(term => text.includes(term))
}

export function isOnePieceCandidate(item: OutfitItem, occasion?: string) {
  const role = normalizeOutfitRole(item)
  if (role === 'shoes' || role === 'accessory' || role === 'bottom' || role === 'outerwear') return false
  if (role === 'dress') return true

  const text = textOf(item)
  if (hasOnePieceText(text)) return true

  const target = occasion ? normalizeOccasion(occasion) : ''
  if (target === 'ethnic') {
    return ['saree', 'sari', 'lehenga', 'anarkali', 'salwar suit', 'ethnic set', 'traditional set'].some(term => text.includes(term))
  }

  return false
}

export function isItemSafeForOccasion(item: OutfitItem, occasion: string) {
  const target = occasion.toLowerCase()
  if (!occasionMatches(item, occasion)) return false

  if (FORMAL_OCCASIONS.has(target) && hasBlockedText(item, CASUAL_BLOCKS_FOR_FORMAL)) return false
  if (ACTIVE_OCCASIONS.has(target) && hasBlockedText(item, FORMAL_BLOCKS_FOR_ACTIVE)) return false
  if (target === 'casual' && hasBlockedText(item, CASUAL_BLOCKS)) return false
  if (target === 'ethnic') {
    const text = textOf(item)
    const taggedEthnic = occasionTags(item).includes('ethnic')
    const naturallyEthnic = ['saree', 'sari', 'lehenga', 'kurti', 'kurta', 'anarkali', 'ethnic', 'traditional'].some(term => text.includes(term))
    return taggedEthnic || naturallyEthnic || normalizeOutfitRole(item) === 'shoes'
  }

  return true
}

export function analyzeWardrobeForOccasion(wardrobe: OutfitItem[], occasion: string): WardrobeReadiness {
  const safeItems = wardrobe.filter(item => isItemSafeForOccasion(item, occasion))
  const template = getOccasionTemplate(occasion)
  const counts = {
    tops: safeItems.filter(item => normalizeOutfitRole(item) === 'top' && !isOnePieceCandidate(item, occasion)).length,
    bottoms: safeItems.filter(item => normalizeOutfitRole(item) === 'bottom').length,
    shoes: safeItems.filter(item => normalizeOutfitRole(item) === 'shoes').length,
    dresses: safeItems.filter(item => normalizeOutfitRole(item) === 'dress').length,
    onePieces: safeItems.filter(item => isOnePieceCandidate(item, occasion)).length,
  }
  const missing: string[] = []
  const hasTopBottom = counts.tops > 0 && counts.bottoms > 0
  const hasOnePiece = template.allowOnePiece && counts.onePieces > 0
  const ready = hasTopBottom || hasOnePiece

  if (!ready) {
    if (template.required.includes('top') && counts.tops === 0) missing.push('one top tagged for this occasion')
    if (template.required.includes('bottom') && counts.bottoms === 0) missing.push('one bottom tagged for this occasion')
    if (template.allowOnePiece && counts.onePieces === 0) missing.push('one complete main piece tagged for this occasion')
  }

  return {
    ready,
    counts,
    missing,
    message: ready
      ? hasTopBottom
        ? `${counts.tops} tops and ${counts.bottoms} bottoms are ready for ${occasion}.`
        : `${counts.onePieces} complete main piece${counts.onePieces === 1 ? '' : 's'} ready for ${occasion}.`
      : template.allowOnePiece
        ? `Add or retag a top + bottom pair, or one complete main piece, before generating ${occasion.toLowerCase()} outfits.`
        : `Add or retag ${missing.join(' and ')} before generating ${occasion.toLowerCase()} outfits.`,
  }
}

function outfitItems(outfit: Outfit) {
  return [outfit.top, outfit.bottom, outfit.dress, outfit.shoes, outfit.outerwear].filter(Boolean) as OutfitItem[]
}

function signature(outfit: Outfit) {
  return outfitItems(outfit).map(item => item.id).sort().join('|')
}

function mainItemIds(outfit: Outfit) {
  return [outfit.dress?.id, outfit.top?.id, outfit.bottom?.id].filter(Boolean) as string[]
}

function itemDisplayKey(item?: OutfitItem | null) {
  if (!item) return ''
  return [
    item.color,
    item.subcategory || item.type,
  ].filter(Boolean).join(' ').toLowerCase().replace(/\s+/g, ' ').trim()
}

function mainDisplaySignature(outfit: Outfit) {
  return [itemDisplayKey(outfit.dress), itemDisplayKey(outfit.top), itemDisplayKey(outfit.bottom)].filter(Boolean).join('|')
}

function itemName(item?: OutfitItem | null, fallback = 'item') {
  const value = item?.subcategory || item?.type || fallback
  return value.charAt(0).toUpperCase() + value.slice(1)
}

function buildReliableReasoning(outfit: Outfit, occasion: string) {
  if (outfit.dress && !outfit.top && !outfit.bottom) {
    const main = itemName(outfit.dress, 'main piece')
    const shoes = outfit.shoes ? itemName(outfit.shoes, 'shoes') : ''
    const colors = outfitItems(outfit).map(item => item.color).filter(Boolean).slice(0, 3).join(', ')

    return [
      `${main} creates a complete ${occasion.toLowerCase()} look using a wardrobe piece suited to the occasion.`,
      colors ? `The ${colors} palette keeps the outfit visually balanced.` : '',
      shoes ? `The footwear finishes the look cleanly.` : '',
    ].filter(Boolean).join(' ')
  }

  const top = itemName(outfit.top, 'top')
  const bottom = itemName(outfit.bottom, 'bottom')
  const shoes = outfit.shoes ? itemName(outfit.shoes, 'shoes') : ''
  const colors = outfitItems(outfit).map(item => item.color).filter(Boolean).slice(0, 3).join(', ')

  return [
    `${top} with ${bottom} creates a complete ${occasion.toLowerCase()} outfit using pieces from your wardrobe.`,
    colors ? `The ${colors} palette keeps the look visually balanced.` : '',
    shoes ? `The footwear completes the outfit.` : '',
  ].filter(Boolean).join(' ')
}

function structurePriority(outfit: Outfit, occasion: string) {
  const target = normalizeOccasion(occasion)
  if ((target === 'work' || target === 'interview') && outfit.top && outfit.bottom) return 30
  if (target === 'ethnic' && outfit.dress && !outfit.top && !outfit.bottom) return 24
  if ((target === 'party' || target === 'date night' || target === 'formal event') && outfit.dress && !outfit.top && !outfit.bottom) return 8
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
  const target = normalizeOccasion(occasion)
  const template = getOccasionTemplate(occasion)
  const safeShoes = availableSafeShoes(wardrobe, occasion)

  if (items.length === 0) reasons.push('No outfit items selected.')
  if (uniqueIds.size !== ids.length) reasons.push('Same item used more than once.')
  if (items.some(item => !wardrobeIds.has(item.id))) reasons.push('Outfit contains an item outside the wardrobe.')
  if (!hasItem(outfit, lockedItemId)) reasons.push('Locked item was not included.')

  const hasTop = Boolean(outfit.top)
  const hasBottom = Boolean(outfit.bottom)
  const hasDress = Boolean(outfit.dress)
  const hasTopBottom = hasTop && hasBottom && !hasDress
  const hasOnePiece = hasDress && !hasTop && !hasBottom

  if (hasDress && !template.allowOnePiece) reasons.push('Single-piece outfits are not allowed for this occasion.')
  if (hasDress && (hasTop || hasBottom)) reasons.push('One-piece outfits should not include a separate top or bottom.')
  if (!hasTopBottom && !(template.allowOnePiece && hasOnePiece)) {
    reasons.push(template.allowOnePiece
      ? 'Outfit needs one top and one bottom, or one complete main piece.'
      : 'Outfit needs one top and one bottom.')
  }

  if (outfit.dress && !isOnePieceCandidate(outfit.dress, occasion)) reasons.push('Main piece slot is not a complete one-piece item.')
  if (outfit.top && (normalizeOutfitRole(outfit.top) !== 'top' || isOnePieceCandidate(outfit.top, occasion))) reasons.push('Top slot contains the wrong item type.')
  if (outfit.bottom && normalizeOutfitRole(outfit.bottom) !== 'bottom') reasons.push('Bottom slot contains the wrong item type.')
  if (outfit.shoes && normalizeOutfitRole(outfit.shoes) !== 'shoes') reasons.push('Shoe slot contains the wrong item type.')
  if (template.avoidDressAsTop && outfit.top && normalizeOutfitRole(outfit.top) === 'dress') reasons.push('Dress was placed in the top slot.')
  if (outfit.top && isMixedGarmentForSlot(outfit.top, 'top')) reasons.push('Top slot contains a mixed garment or set.')
  if (outfit.bottom && isMixedGarmentForSlot(outfit.bottom, 'bottom')) reasons.push('Bottom slot contains a mixed garment or set.')

  const unsafeItems = items.filter(item => !isItemSafeForOccasion(item, occasion))
  if (unsafeItems.length > 0) reasons.push('One or more items are not suitable for the selected occasion.')

  if ((template.shoes === 'required-if-available' || FORMAL_OCCASIONS.has(target) || EVENING_OCCASIONS.has(target)) && safeShoes.length > 0 && !outfit.shoes) {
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

function colorHarmonyScore(top: OutfitItem, bottom: OutfitItem) {
  const topColor = (top.color || '').toLowerCase()
  const bottomColor = (bottom.color || '').toLowerCase()
  if (!topColor || !bottomColor) return 8
  if (topColor === bottomColor) return 10
  if (isNeutral(topColor) || isNeutral(bottomColor)) return 18
  return -12
}

function itemOccasionStrength(item: OutfitItem, occasion: string) {
  const target = normalizeOccasion(occasion)
  const tags = occasionTags(item)
  if (tags.includes(target)) return 16
  if (tags.length === 0 && target === 'casual') return 6
  return 0
}

function itemPolishScore(item: OutfitItem, occasion: string) {
  const target = normalizeOccasion(occasion)
  const text = textOf(item)
  let score = itemOccasionStrength(item, occasion)

  if ((target === 'work' || target === 'interview') && ['formal', 'business', 'professional', 'shirt', 'trouser', 'tailored', 'loafer', 'blazer'].some(term => text.includes(term))) {
    score += 10
  }

  if ((target === 'party' || target === 'date night' || target === 'formal event') && ['party', 'formal', 'silk', 'satin', 'heel', 'gold', 'black'].some(term => text.includes(term))) {
    score += 8
  }

  if (target === 'gym/active' && ['gym', 'active', 'athletic', 'sport', 'track', 'sneaker'].some(term => text.includes(term))) {
    score += 12
  }

  return score
}

function createFallbackCandidates(wardrobe: OutfitItem[], occasion: string, recentlyWornItemIds: string[] = [], lockedItemId?: string) {
  const safeItems = wardrobe.filter(item => isItemSafeForOccasion(item, occasion))
  const template = getOccasionTemplate(occasion)
  const tops = safeItems
    .filter(item => normalizeOutfitRole(item) === 'top' && !isOnePieceCandidate(item, occasion))
    .sort((a, b) => itemPolishScore(b, occasion) - itemPolishScore(a, occasion))
  const bottoms = safeItems
    .filter(item => normalizeOutfitRole(item) === 'bottom')
    .sort((a, b) => itemPolishScore(b, occasion) - itemPolishScore(a, occasion))
  const shoes = safeItems
    .filter(item => normalizeOutfitRole(item) === 'shoes')
    .sort((a, b) => itemPolishScore(b, occasion) - itemPolishScore(a, occasion))
  const onePieces = safeItems
    .filter(item => isOnePieceCandidate(item, occasion))
    .sort((a, b) => itemPolishScore(b, occasion) - itemPolishScore(a, occasion))
  const candidates: Array<{ outfit: Outfit; score: number }> = []
  const recent = new Set(recentlyWornItemIds)

  tops.slice(0, 18).forEach((top, topIndex) => {
    bottoms.slice(0, 18).forEach((bottom, bottomIndex) => {
      if (top.id === bottom.id) return
      const colorScore = colorHarmonyScore(top, bottom)
      if (colorScore < 0) return

      const shoe = shoes[(topIndex + bottomIndex) % Math.max(shoes.length, 1)] || null
      let score = 100 + colorScore + itemPolishScore(top, occasion) + itemPolishScore(bottom, occasion)
      if (shoe) score += 10 + itemPolishScore(shoe, occasion)
      if (recent.has(top.id)) score -= 18
      if (recent.has(bottom.id)) score -= 18
      if (shoe && recent.has(shoe.id)) score -= 8

      candidates.push({ outfit: {
        top,
        bottom,
        dress: null,
        shoes: shoe,
        outerwear: null,
        reasoning: `${top.subcategory || 'This top'} and ${bottom.subcategory || 'this bottom'} create a complete ${occasion.toLowerCase()} outfit with a balanced color palette.`,
      }, score })
    })
  })

  if (template.allowOnePiece) {
    onePieces.slice(0, 18).forEach((piece, pieceIndex) => {
      const shoe = shoes[pieceIndex % Math.max(shoes.length, 1)] || null
      let score = 108 + itemPolishScore(piece, occasion)
      if (shoe) score += 8 + itemPolishScore(shoe, occasion)
      if (recent.has(piece.id)) score -= 18
      if (shoe && recent.has(shoe.id)) score -= 8

      candidates.push({ outfit: {
        top: null,
        bottom: null,
        dress: piece,
        shoes: shoe,
        outerwear: null,
        reasoning: `${piece.subcategory || 'This main piece'} creates a complete ${occasion.toLowerCase()} look from your wardrobe.`,
      }, score })
    })
  }

  return candidates
    .filter(candidate => hasItem(candidate.outfit, lockedItemId) || !lockedItemId)
    .sort((a, b) => b.score - a.score)
    .map(candidate => candidate.outfit)
}

export function polishOutfitsForOccasion({
  wardrobe,
  outfits,
  occasion,
  preferenceContext,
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
  const usedMainItemDisplayKeys = new Set<string>()
  const usedMainDisplaySignatures = new Set<string>()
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
  for (const item of accepted.sort((a, b) => (
    b.score + structurePriority(b.outfit, occasion) + outfitPreferenceBonus(b.outfit, preferenceContext)
  ) - (
    a.score + structurePriority(a.outfit, occasion) + outfitPreferenceBonus(a.outfit, preferenceContext)
  ))) {
    if (selected.length >= limit) break

    const mainIds = mainItemIds(item.outfit)
    const repeatsMainItem = mainIds.some(id => usedMainItemIds.has(id))
    const mainPieceDisplayKeys = [itemDisplayKey(item.outfit.dress), itemDisplayKey(item.outfit.top), itemDisplayKey(item.outfit.bottom)].filter(Boolean)
    const repeatsMainItemDisplay = mainPieceDisplayKeys.some(key => usedMainItemDisplayKeys.has(key))
    const displayKey = mainDisplaySignature(item.outfit)
    const repeatsDisplay = Boolean(displayKey && usedMainDisplaySignatures.has(displayKey))
    if (repeatsMainItem) {
      rejected.push({
        signature: signature(item.outfit),
        reasons: ['Main garment already used in another generated outfit.'],
      })
      continue
    }
    if (repeatsMainItemDisplay) {
      rejected.push({
        signature: signature(item.outfit),
        reasons: ['A visually similar main garment already appears in another generated outfit.'],
      })
      continue
    }
    if (repeatsDisplay) {
      rejected.push({
        signature: signature(item.outfit),
        reasons: ['Outfit looks too similar to another generated outfit.'],
      })
      continue
    }

    selected.push({
      ...item.outfit,
      reasoning: buildReliableReasoning(item.outfit, occasion),
    })
    mainIds.forEach(id => usedMainItemIds.add(id))
    mainPieceDisplayKeys.forEach(key => usedMainItemDisplayKeys.add(key))
    if (displayKey) usedMainDisplaySignatures.add(displayKey)
  }

  return {
    outfits: selected,
    rejected,
  }
}
