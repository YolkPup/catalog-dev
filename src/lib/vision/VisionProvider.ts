export interface VisionResult {
  personDetected?: boolean
  mainItemBbox?: {
    x: number
    y: number
    width: number
    height: number
  }
  multipleItems?: boolean
  detectedItems?: Array<{
    type?: string
    category?: string
    subcategory?: string
    color?: string
    style?: string
    season?: string
    pattern?: string
    gender?: string
    fit?: string
    material?: string
    neckline?: string
    sleeveLength?: string
    details?: string
    bbox?: {
      x: number
      y: number
      width: number
      height: number
    }
  }>
  type: string
  category?: string
  subcategory: string
  style: string
  color: string
  season: string
  pattern: string
  gender: string
  // Additional descriptive tags for better AI understanding
  fit: string  // slim | regular | loose | relaxed | oversized
  material: string  // cotton | silk | denim | leather | polyester | wool | linen | blend
  neckline: string  // round | v-neck | collared | henley | halter | boat-neck
  sleeveLength: string  // sleeveless | short | 3/4 | long | extra-long
  occasion: string  // casual | formal | business | party | sporty | lounge | beach | athletic
  details: string  // embroidered | sequined | distressed | washed | printed | solid
}

export interface VisionProvider {
  classify(imageUrl: string): Promise<VisionResult>
}
