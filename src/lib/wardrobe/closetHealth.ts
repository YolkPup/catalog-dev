export type WardrobeItem = {
  id?: string
  type?: string | null
  category?: string | null
  subcategory?: string | null
  color?: string | null
  occasion?: string | null
  style?: string | null
}

export type OccasionHealth = {
  occasion: string
  score: number
  ready: boolean
  summary: string
  missing: string[]
}

export type ClosetGap = {
  title: string
  detail: string
  occasion?: string
  priority: 'high' | 'medium' | 'low'
}

export type ClosetHealth = {
  score: number
  label: string
  summary: string
  strengths: string[]
  gaps: ClosetGap[]
  occasions: OccasionHealth[]
}

const OCCASION_REQUIREMENTS: Record<string, string[]> = {
  Casual: ['top', 'bottom', 'shoes'],
  Work: ['top', 'bottom', 'shoes'],
  'Date Night': ['top', 'bottom', 'shoes'],
  'Formal Event': ['dress', 'shoes'],
  Ethnic: ['ethnic', 'shoes'],
  'Gym/Active': ['activewear', 'shoes'],
  Party: ['top', 'bottom', 'shoes'],
  Vacation: ['top', 'bottom', 'shoes'],
  Interview: ['top', 'bottom', 'shoes'],
}

const NEUTRAL_COLORS = new Set([
  'black',
  'white',
  'cream',
  'ivory',
  'beige',
  'tan',
  'brown',
  'grey',
  'gray',
  'charcoal',
  'navy',
  'denim',
])

const normalize = (value?: string | null) => (value || '').trim().toLowerCase()

const normalizeCategory = (item: WardrobeItem) => {
  const raw = normalize(item.category || item.type || item.subcategory)
  if (!raw) return 'other'
  if (raw.includes('shoe') || raw.includes('sneaker') || raw.includes('boot') || raw.includes('heel') || raw.includes('sandal')) return 'shoes'
  if (raw.includes('dress') || raw.includes('gown') || raw.includes('saree') || raw.includes('lehenga') || raw.includes('kurti')) return 'dress'
  if (raw.includes('ethnic') || raw.includes('traditional')) return 'ethnic'
  if (raw.includes('active') || raw.includes('gym') || raw.includes('workout') || raw.includes('sport')) return 'activewear'
  if (raw.includes('bottom') || raw.includes('pant') || raw.includes('trouser') || raw.includes('jean') || raw.includes('short') || raw.includes('skirt')) return 'bottom'
  if (raw.includes('sweater') || raw.includes('hoodie') || raw.includes('cardigan') || raw.includes('pullover')) return 'top'
  if (raw.includes('top') || raw.includes('shirt') || raw.includes('tee') || raw.includes('blouse') || raw.includes('polo')) return 'top'
  if (raw.includes('accessory') || raw.includes('watch') || raw.includes('belt') || raw.includes('bag') || raw.includes('jewel')) return 'accessory'
  return raw
}

const itemOccasions = (item: WardrobeItem) => {
  return normalize(item.occasion)
    .split(',')
    .map(part => part.trim())
    .filter(Boolean)
}

const itemMatchesOccasion = (item: WardrobeItem, occasion: string) => {
  const target = normalize(occasion)
  const occasions = itemOccasions(item)
  if (occasions.includes(target)) return true

  const style = normalize(item.style)
  if (target === 'casual' && style.includes('casual')) return true
  if (target === 'work' && (style.includes('business') || style.includes('professional') || style.includes('formal'))) return true
  if (target === 'interview' && (style.includes('business') || style.includes('professional') || style.includes('formal'))) return true
  if (target === 'formal event' && style.includes('formal')) return true
  if (target === 'party' && style.includes('party')) return true
  if (target === 'gym/active' && (style.includes('athletic') || style.includes('sport'))) return true
  if (target === 'ethnic' && style.includes('ethnic')) return true
  return occasions.length === 0 && target === 'casual'
}

const countByCategory = (items: WardrobeItem[]) => {
  return items.reduce<Record<string, number>>((acc, item) => {
    const category = normalizeCategory(item)
    acc[category] = (acc[category] || 0) + 1
    return acc
  }, {})
}

const hasMainOutfit = (counts: Record<string, number>) => {
  return (counts.top > 0 && counts.bottom > 0) || counts.dress > 0 || counts.ethnic > 0 || counts.activewear > 0
}

const scoreOccasion = (allItems: WardrobeItem[], occasion: string): OccasionHealth => {
  const matching = allItems.filter(item => itemMatchesOccasion(item, occasion))
  const counts = countByCategory(matching)
  const requirements = OCCASION_REQUIREMENTS[occasion]
  const missing = requirements.filter(category => {
    if (category === 'dress') return !hasMainOutfit(counts)
    if (category === 'ethnic') return counts.ethnic < 1 && counts.dress < 1
    if (category === 'activewear') return counts.activewear < 1 && !(counts.top > 0 && counts.bottom > 0)
    return !counts[category]
  })
  const matchedCount = Math.max(0, requirements.length - missing.length)
  const baseScore = Math.round((matchedCount / requirements.length) * 82)
  const varietyBonus = Math.min(18, matching.length * 3)
  const score = Math.min(100, baseScore + varietyBonus)
  const ready = missing.length === 0

  return {
    occasion,
    score,
    ready,
    missing: missing.map(labelForCategory),
    summary: ready
      ? `${matching.length} suitable pieces can support this occasion.`
      : `Add ${missing.map(labelForCategory).join(', ')} to make this occasion stronger.`,
  }
}

const labelForCategory = (category: string) => {
  const labels: Record<string, string> = {
    top: 'a top',
    bottom: 'a bottom',
    shoes: 'shoes',
    dress: 'a full outfit piece',
    ethnic: 'an ethnic piece',
    activewear: 'activewear',
  }
  return labels[category] || category
}

const getHealthLabel = (score: number) => {
  if (score >= 85) return 'Excellent'
  if (score >= 70) return 'Strong'
  if (score >= 50) return 'Building'
  if (score >= 30) return 'Needs focus'
  return 'Just started'
}

export function analyzeCloset(items: WardrobeItem[]): ClosetHealth {
  if (items.length === 0) {
    return {
      score: 0,
      label: 'Just started',
      summary: 'Add your first few pieces so Catalogg can understand what your wardrobe can do.',
      strengths: [],
      gaps: [{
        title: 'Add your first outfit base',
        detail: 'Start with one top, one bottom, and one pair of shoes.',
        priority: 'high',
      }],
      occasions: Object.keys(OCCASION_REQUIREMENTS).map(occasion => ({
        occasion,
        score: 0,
        ready: false,
        missing: OCCASION_REQUIREMENTS[occasion].map(labelForCategory),
        summary: 'Not enough wardrobe data yet.',
      })),
    }
  }

  const counts = countByCategory(items)
  const occasions = Object.keys(OCCASION_REQUIREMENTS).map(occasion => scoreOccasion(items, occasion))
  const categoryScore = Math.min(100, (
    Math.min(counts.top || 0, 4) * 8 +
    Math.min(counts.bottom || 0, 4) * 8 +
    Math.min(counts.shoes || 0, 3) * 9 +
    Math.min((counts.dress || 0) + (counts.ethnic || 0), 3) * 7 +
    Math.min(counts.accessory || 0, 3) * 3
  ))
  const occasionScore = Math.round(occasions.reduce((sum, item) => sum + item.score, 0) / occasions.length)
  const colors = items.map(item => normalize(item.color)).filter(Boolean)
  const neutralCount = colors.filter(color => NEUTRAL_COLORS.has(color) || Array.from(NEUTRAL_COLORS).some(n => color.includes(n))).length
  const colorScore = Math.min(100, Math.round((neutralCount / Math.max(colors.length, 1)) * 60) + Math.min(40, new Set(colors).size * 7))
  const score = Math.round((categoryScore * 0.38) + (occasionScore * 0.42) + (colorScore * 0.2))

  const gaps: ClosetGap[] = []
  if (!counts.top) gaps.push({ title: 'Add a versatile top', detail: 'A clean shirt, tee, or blouse unlocks basic outfit generation.', priority: 'high' })
  if (!counts.bottom) gaps.push({ title: 'Add a reliable bottom', detail: 'One trouser, jean, skirt, or pant will make more complete outfits possible.', priority: 'high' })
  if (!counts.shoes) gaps.push({ title: 'Add shoes', detail: 'Neutral shoes are required for most complete looks.', priority: 'high' })
  if (neutralCount < 2 && items.length >= 4) gaps.push({ title: 'Add neutral anchors', detail: 'Black, white, beige, denim, or navy pieces make outfit matching easier.', priority: 'medium' })

  occasions
    .filter(item => item.score < 60)
    .sort((a, b) => a.score - b.score)
    .slice(0, 3)
    .forEach(item => {
      gaps.push({
        title: `${item.occasion} is weak`,
        detail: item.summary,
        occasion: item.occasion,
        priority: item.score < 35 ? 'high' : 'medium',
      })
    })

  const strengths = occasions
    .filter(item => item.ready && item.score >= 70)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(item => `${item.occasion} looks ready`)

  if ((counts.top || 0) >= 2 && (counts.bottom || 0) >= 2) strengths.push('Good mix-and-match base')
  if (neutralCount >= 3) strengths.push('Useful neutral palette')

  return {
    score,
    label: getHealthLabel(score),
    summary: score >= 70
      ? 'Your wardrobe has a strong base for outfit generation.'
      : 'Your wardrobe is taking shape. A few targeted pieces will unlock better outfits.',
    strengths: Array.from(new Set(strengths)).slice(0, 4),
    gaps: gaps.slice(0, 5),
    occasions,
  }
}

export function getSmartGapForOccasion(items: WardrobeItem[], occasion: string) {
  const health = analyzeCloset(items)
  const occasionHealth = health.occasions.find(item => item.occasion === occasion)
  if (!occasionHealth) return health.gaps[0]?.detail
  if (occasionHealth.ready) return ''
  return occasionHealth.summary
}
