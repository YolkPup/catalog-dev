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
    // 2️⃣ Call Ollama with llava using /api/generate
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
  "type": "top | bottom | sweaters | shoes | dress | accessory",
  "subcategory": "specific item name like 'crew-neck t-shirt', 'slim-fit jeans', 'leather Chelsea boots', 'pullover hoodie', 'cable-knit sweater'",
  "style": "casual | formal | business | professional | sporty | athletic | party | ethnic | bohemian | vintage | streetwear | minimalist",
  "color": "primary visible color - be specific: navy blue, burgundy, olive green, charcoal grey, ivory white, camel",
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
