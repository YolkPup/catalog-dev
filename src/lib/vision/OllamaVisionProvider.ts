import { VisionProvider, VisionResult } from './VisionProvider'
import sharp from 'sharp'

export class OllamaVisionProvider implements VisionProvider {

  async classify(imageUrl: string): Promise<VisionResult> {
    console.log("OLLAMA CLASSIFIER RUNNING")
    console.time("LLAVA_INFERENCE")

    // ================================
    // 1️⃣ Fetch and Convert Image to JPEG
    // ================================
    const imageRes = await fetch(imageUrl)

    if (!imageRes.ok) {
      throw new Error("Failed to fetch image from signed URL")
    }

    const arrayBuffer = await imageRes.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Convert to JPEG using sharp
    // This ensures compatibility regardless of input format
    let jpegBuffer: Buffer
    try {
      jpegBuffer = await sharp(buffer)
        .jpeg({ quality: 85 })
        .toBuffer()
    } catch (err) {
      throw new Error("Failed to convert image to JPEG format")
    }

    console.log(`Image converted to JPEG: ${buffer.byteLength} bytes -> ${jpegBuffer.byteLength} bytes`)

    // Prevent huge images from crashing local model
    if (jpegBuffer.byteLength > 1000000) {
      // Resize if too large
      jpegBuffer = await sharp(jpegBuffer)
        .resize(1024, 1024, { fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 80 })
        .toBuffer()
      console.log(`Image resized: now ${jpegBuffer.byteLength} bytes`)
    }

    const base64Image = jpegBuffer.toString('base64')

    // ================================
    // 2️⃣ Extract dominant color hint using sharp stats
    // ================================
    let colorHint = ''
    try {
      const stats = await sharp(jpegBuffer).stats()
      const r = Math.round(stats.channels[0].mean)
      const g = Math.round(stats.channels[1].mean)
      const b = Math.round(stats.channels[2].mean)
      // Determine dominant channel hint
      if (g > r && g > b && g - r > 15) colorHint = `Image RGB average suggests GREEN-dominant tones (R:${r} G:${g} B:${b}). `
      else if (r > g && r > b && r - g > 15) colorHint = `Image RGB average suggests RED/WARM-dominant tones (R:${r} G:${g} B:${b}). `
      else if (b > r && b > g && b - g > 15) colorHint = `Image RGB average suggests BLUE-dominant tones (R:${r} G:${g} B:${b}). `
      else if (r > 180 && g > 180 && b > 180) colorHint = `Image RGB average suggests LIGHT/WHITE tones (R:${r} G:${g} B:${b}). `
      else if (r < 60 && g < 60 && b < 60) colorHint = `Image RGB average suggests VERY DARK/BLACK tones (R:${r} G:${g} B:${b}). `
      else colorHint = `Image RGB average: R:${r} G:${g} B:${b}. `
      console.log(`[COLOR HINT] ${colorHint}`)
    } catch (e) {
      console.log('[COLOR HINT] Could not extract color stats')
    }

    // ================================
    // 3️⃣ Call Ollama with llava using /api/generate
    // ================================
    const response = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llava:latest',
        prompt: `You are a strict clothing classification AI.

Analyze the clothing item in this image thoroughly. Provide detailed, accurate tags.

Return ONLY valid JSON.
No explanation.
No markdown.
No extra text.

The JSON must EXACTLY match this schema:

{
  "multipleItems": true/false,
  "detectedItems": [
    {
      "type": "top | bottom | sweaters | shoes | dress | accessory",
      "subcategory": "specific garment name",
      "style": "casual | formal | business | professional | sporty | athletic | party | ethnic | bohemian | vintage | streetwear | minimalist",
      "color": "dominant color",
      "season": "summer | winter | spring | autumn | all-season | transitional",
      "pattern": "solid | striped | plaid | floral | geometric | abstract | paisley | polka-dot | camouflage | tie-dye | embroidered | textured",
      "gender": "male | female | unisex | gender-neutral",
      "fit": "slim | skinny | regular | relaxed | loose | oversized | baggy | tailored | semi-fitted",
      "material": "cotton | silk | linen | wool | cashmere | denim | leather | suede | polyester | nylon | velvet | satin | corduroy | blend | canvas",
      "neckline": "round | v-neck | scoop-neck | collared | button-down | henley | halter | boat-neck | cowl | high-neck | hooded",
      "sleeveLength": "sleeveless | cap-sleeve | short-sleeve | 3/4-sleeve | long-sleeve | extra-long-sleeve | raglan",
      "details": "distressed | washed | faded | printed | embroidered | sequined | beaded | patched | ripped | acid-wash | stone-wash | pleated | ruffled | layered | asymmetrical",
      "bbox": { "x": 0.1, "y": 0.2, "width": 0.4, "height": 0.5 }
    }
  ],
  "type": "top | bottom | sweaters | shoes | dress | accessory",
  "subcategory": "specific item name like 'crew-neck t-shirt', 'slim-fit jeans', 'leather Chelsea boots', 'pullover hoodie', 'cable-knit sweater'",
  "style": "casual | formal | business | professional | sporty | athletic | party | ethnic | bohemian | vintage | streetwear | minimalist",
  "color": "the ACTUAL dominant color of the clothing fabric - see COLOR RULES below",
  "season": "summer | winter | spring | autumn | all-season | transitional",
  "pattern": "solid | striped | plaid | floral | geometric | abstract | paisley | polka-dot | camouflage | tie-dye | embroidered | textured",
  "gender": "male | female | unisex | gender-neutral",
  "fit": "slim | skinny | regular | relaxed | loose | oversized | baggy | tailored | semi-fitted",
  "material": "cotton | silk | linen | wool | cashmere | denim | leather | suede | polyester | nylon | velvet | satin | corduroy | blend | canvas",
  "neckline": "round | v-neck | scoop-neck | collared | button-down | henley | halter | boat-neck | cowl | high-neck | hooded",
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

COLOR RULES - CRITICALLY IMPORTANT:
${colorHint}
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
- Be specific with color names: "emerald green", "forest green", "olive green", "dark red", "maroon", etc.
- DO NOT default to "navy blue" — only say navy blue if the fabric is genuinely a dark blue.

OCCASION RULES - USE EXACT NAMES:
- Gym clothes, athletic wear, sporty items → "Gym/Active"
- Dress shirts, blazers, trousers → "Work,Interview"
- T-shirts, jeans, casual wear → "Casual"
- Cocktail dresses, suits → "Formal Event,Party"
- Sarees, lehengas, ethnic wear → "Formal Event,Party,Date Night"
- An item can have MULTIPLE occasions, separated by commas
- Use ONLY these names: Work, Casual, Date Night, Formal Event, Gym/Active, Party, Vacation, Interview

TYPE RULES:
- Hoodies, sweaters, cardigans, pullovers, sweatshirts, knit tops → type "sweaters"
- Regular shirts, t-shirts, blouses, polos, tank tops → type "top"
- Jeans, trousers, shorts, skirts, pants → type "bottom"
- Sneakers, boots, sandals, heels → type "shoes"
- Formal dresses, gowns, jumpsuits, sarees, lehengas, kurtis → type "dress"
- Watches, bags, belts, scarves, jewelry, hats → type "accessory"

Be as specific as possible in subcategory.
Consider the overall look and details to determine the most appropriate tags.

Return ONLY JSON.`,
        images: [base64Image],
        stream: false,
        options: {
          temperature: 0
        }
      })
    })

    const data = await response.json()

    if (data.error) {
      console.error("OLLAMA ERROR:", data.error)
      throw new Error(data.error)
    }

    const text = data.response

    if (!text) {
      throw new Error("Empty response from Ollama")
    }

    console.log("RAW OLLAMA RESPONSE:", text)

    // ================================
    // 3️⃣ Extract JSON Safely
    // ================================
    const match = text.match(/\{[\s\S]*\}/)

    if (!match) {
      throw new Error("No JSON returned from Ollama")
    }

    let parsed: VisionResult

    try {
      parsed = JSON.parse(match[0])
    } catch (err) {
      console.error("JSON PARSE ERROR:", match[0])
      throw new Error("Invalid JSON returned from Ollama")
    }
    console.timeEnd("LLAVA_INFERENCE")

    // ================================
    // 4️⃣ Validate Required Fields
    // ================================
    return {
      multipleItems: Boolean(parsed.multipleItems),
      detectedItems: Array.isArray(parsed.detectedItems) ? parsed.detectedItems : [],
      type: parsed.type || "top",
      subcategory: parsed.subcategory || "unknown",
      style: parsed.style || "casual",
      color: parsed.color || "unknown",
      season: parsed.season || "all-season",
      pattern: parsed.pattern || "solid",
      gender: parsed.gender || "unisex",
      fit: parsed.fit || "regular",
      material: parsed.material || "cotton",
      neckline: parsed.neckline || "round",
      sleeveLength: parsed.sleeveLength || "short-sleeve",
      occasion: parsed.occasion || "casual",
      details: parsed.details || "solid"
    }
  }
}
