import OpenAI from 'openai'
import { VisionProvider, VisionResult } from './VisionProvider'

export class OpenAIVisionProvider implements VisionProvider {

  async classify(imageUrl: string): Promise<VisionResult> {

    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY not set')
    }

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    })

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0,
      response_format: { type: 'json_object' }, // forces JSON mode
      messages: [
        {
          role: 'system',
          content: 'Return only valid JSON. No explanation.'
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: `
Analyze this clothing item image thoroughly. Provide detailed, accurate tags.

Return STRICT JSON with these exact fields:

{
  "type": "top | bottom | sweaters | shoes | dress | accessory",
  "subcategory": "specific item name like 'crew-neck t-shirt', 'slim-fit jeans', 'leather Chelsea boots', 'pullover hoodie', 'cable-knit sweater', 'wool blazer', 'silk midi skirt'",
  "style": "casual | formal | business | professional | sporty | athletic | party | ethnic | bohemian | vintage | streetwear | minimalist",
  "color": "primary visible color - be specific: navy blue, burgundy, olive green, charcoal grey, ivory white, camel, etc.",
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

OCCASION RULES - USE EXACT NAMES:
- Gym clothes, athletic wear, sporty items → "Gym/Active"
- Dress shirts, blazers, trousers → "Work,Interview"
- T-shirts, jeans, casual wear → "Casual"
- Cocktail dresses, suits → "Formal Event,Party"
- An item can have MULTIPLE occasions, separated by commas
- Use ONLY these names: Work, Casual, Date Night, Formal Event, Gym/Active, Party, Vacation, Interview

TYPE RULES:
- Hoodies, sweaters, cardigans, pullovers, sweatshirts, knit tops → type "sweaters"
- Regular shirts, t-shirts, blouses, polos, tank tops → type "top"
- Jeans, trousers, shorts, skirts, pants → type "bottom"
- Sneakers, boots, sandals, heels → type "shoes"
- Formal dresses, gowns, jumpsuits → type "dress"
- Watches, bags, belts, scarves, jewelry, hats → type "accessory"

Be as specific as possible in subcategory. For example, instead of "shirt" say "oxford button-down shirt".
Consider the overall look and details to determine the most appropriate tags.
              `
            },
            {
              type: 'image_url',
              image_url: { url: imageUrl }
            }
          ]
        }
      ]
    })

    const content = response.choices[0]?.message?.content

    if (!content) {
      throw new Error('Empty response from OpenAI')
    }

    const result = JSON.parse(content) as VisionResult

    // Default values for all fields to ensure consistency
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
      occasion: result.occasion || 'casual',
      details: result.details || 'solid'
    }
  }
}
