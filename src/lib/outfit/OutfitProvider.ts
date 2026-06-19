export interface OutfitItem {
  id: string
  type: string
  subcategory: string
  style: string
  color: string
  season: string
  pattern: string
  image_url: string
  signedUrl?: string
  occasion?: string   // casual | formal | sporty | business | etc.
  fit?: string
  material?: string
  details?: string
}

export interface Outfit {
  top: OutfitItem | null
  bottom: OutfitItem | null
  dress: OutfitItem | null
  shoes: OutfitItem | null
  outerwear: OutfitItem | null
  reasoning: string
  styleNote?: string
  agentBadges?: string[]
  agentReview?: {
    score: number
    reviewedBy: string
    checks: string[]
  }
}

export interface OutfitProvider {
  generateOutfit(
    wardrobe: OutfitItem[],
    occasion: string,
    occasionDescription: string,
    recentlyWornTopIds: string[],
    lockedItemId?: string
  ): Promise<Outfit[]>
}
