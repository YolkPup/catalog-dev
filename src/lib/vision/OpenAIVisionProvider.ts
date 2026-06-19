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
  "personDetected": true/false,
  "mainItemBbox": { "x": 0.1, "y": 0.2, "width": 0.4, "height": 0.5 },
  "multipleItems": true/false,
  "detectedItems": [
    {
      "type": "top | bottom | sweaters | shoes | dress | ethnic | accessory",
      "subcategory": "specific garment name",
      "style": "casual | formal | business | professional | sporty | athletic | party | ethnic | bohemian | vintage | streetwear | minimalist",
      "color": "dominant color",
      "season": "summer | winter | spring | autumn | all-season | transitional",
      "pattern": "solid | striped | plaid | floral | geometric | abstract | paisley | polka-dot | camouflage | tie-dye | embroidered | textured",
      "gender": "male | female | unisex | gender-neutral",
      "fit": "slim | skinny | regular | relaxed | loose | oversized | baggy | tailored | semi-fitted",
      "material": "cotton | silk | linen | wool | cashmere | denim | leather | suede | polyester | nylon | velvet | satin | chiffon | corduroy | spandex | blend | canvas",
      "neckline": "round | v-neck | scoop-neck | collared | button-down | henley | halter | boat-neck | cowl | sweetheart | high-neck | hooded",
      "sleeveLength": "sleeveless | cap-sleeve | short-sleeve | 3/4-sleeve | long-sleeve | extra-long-sleeve | raglan",
      "details": "distressed | washed | faded | printed | embroidered | sequined | beaded | patched | ripped | acid-wash | stone-wash | pleated | ruffled | layered | asymmetrical",
      "bbox": { "x": 0.1, "y": 0.2, "width": 0.4, "height": 0.5 }
    }
  ],
  "type": "top | bottom | sweaters | shoes | dress | ethnic | accessory",
  "subcategory": "specific item name like 'crew-neck t-shirt', 'slim-fit jeans', 'leather Chelsea boots', 'pullover hoodie', 'cable-knit sweater', 'wool blazer', 'silk midi skirt'",
  "style": "casual | formal | business | professional | sporty | athletic | party | ethnic | bohemian | vintage | streetwear | minimalist",
  "color": "the ACTUAL dominant color of the clothing fabric - see COLOR RULES below",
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

MULTI-ITEM RULES:
- If the image clearly contains more than one separate wardrobe item, set "multipleItems": true.
- Examples: a shirt and pant together, a full outfit laid flat, a model wearing top + bottom, shoes plus pants, multiple garments in one frame.
- Fill "detectedItems" with each visible item you can identify.
- For every detected item, include the same detailed fields as the main item plus a "bbox".
- "bbox" is a normalized bounding box around that garment only, relative to the full image: x, y, width, height are numbers from 0 to 1.
- Make each bbox tight around the garment, not the full person or whole outfit. If uncertain, approximate.
- Still choose the most visually dominant garment for the main fields, but mark multipleItems true.
- If the image contains one garment only, set "multipleItems": false and detectedItems to [].

PERSON/MODEL RULES:
- If a human body, face, hand, mannequin, model, or person is visible, set "personDetected": true.
- If no person/model/mannequin is visible, set "personDetected": false.
- Always return "mainItemBbox" around the dominant wardrobe item only, even when multipleItems is false.
- "mainItemBbox" must be tight around the clothing item, not the whole person.
- For a model wearing one long garment, return personDetected true, multipleItems false, and mainItemBbox around the garment only.
- For a model wearing a top and bottom, return personDetected true, multipleItems true, and bboxes for each garment.

COLOR RULES - CRITICALLY IMPORTANT:
- Look at the ACTUAL pixels of the main fabric. Do NOT guess or default to "navy blue".
- CAREFULLY distinguish between these commonly confused colors:
  * Dark green / emerald / forest green / hunter green / bottle green (GREEN tones)
  * Navy blue / royal blue / cobalt / steel blue (BLUE tones)
  * Black / charcoal / dark grey (NEUTRAL dark tones)
  * Maroon / burgundy / wine / dark red (RED tones)
  * Dark brown / chocolate / espresso (BROWN tones)
  * Dark purple / plum / eggplant (PURPLE tones)
- If the garment has warm undertones or yellowish-green hues, it is GREEN not blue.
- If the garment is truly dark and hard to distinguish, say "black" rather than "navy blue".
- Multi-colored items: use the color that covers the LARGEST area of the clothing.
- Be specific: "emerald green", "forest green", "olive green", "dark red", "maroon", etc.
- DO NOT default to "navy blue" — only say navy blue if the fabric is genuinely a dark blue.

OCCASION RULES - USE EXACT NAMES:
- Gym clothes, athletic wear, sporty items → "Gym/Active"
- Formal shirts, blazers, trousers → "Work,Interview"
- T-shirts, jeans, casual wear → "Casual"
- Cocktail outfits, gowns, suits → "Formal Event,Party"
- Sarees, lehengas, kurtas, kurtis, ethnic wear → "Formal Event,Party,Date Night"
- An item can have MULTIPLE occasions, separated by commas
- Use ONLY these names: Work, Casual, Date Night, Formal Event, Gym/Active, Party, Vacation, Interview

TYPE RULES:
- Hoodies, sweaters, cardigans, pullovers, sweatshirts, knit tops → type "sweaters"
- Regular shirts, t-shirts, blouses, polos, tank tops → type "top"
- Jeans, trousers, shorts, skirts, pants → type "bottom"
- Sneakers, boots, sandals, heels → type "shoes"
- Sarees, lehengas, kurtas, kurtis, anarkalis, traditional wear → type "ethnic"
- Dresses, gowns, jumpsuits, rompers, and one-piece western garments → type "dress"
- Watches, bags, belts, scarves, jewelry, hats → type "accessory"

Be as specific as possible in subcategory. For example, instead of "shirt" say "oxford button-down shirt".
Consider the overall look and details to determine the most appropriate tags.
              `
            },
            {
              type: 'image_url',
              image_url: {
                url: imageUrl,
                detail: 'low'
              }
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
      personDetected: Boolean(result.personDetected),
      mainItemBbox: result.mainItemBbox,
      multipleItems: Boolean(result.multipleItems),
      detectedItems: Array.isArray(result.detectedItems) ? result.detectedItems : [],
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
