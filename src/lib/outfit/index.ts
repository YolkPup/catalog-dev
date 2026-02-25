import { OllamaOutfitProvider } from './OllamaOutfitProvider'
import { OpenAIOutfitProvider } from './OpenAIOutfitProvider'

export function getOutfitProvider() {
  console.log("OUTFIT_PROVIDER ENV:", process.env.OUTFIT_PROVIDER)

  if (process.env.OUTFIT_PROVIDER === 'openai') {
    console.log("USING OPENAI PROVIDER FOR OUTFITS")
    return new OpenAIOutfitProvider()
  }

  console.log("USING OLLAMA PROVIDER FOR OUTFITS")
  return new OllamaOutfitProvider()
}

export type { OutfitProvider } from './OutfitProvider'
export type { Outfit, OutfitItem } from './OutfitProvider'
export { OllamaOutfitProvider } from './OllamaOutfitProvider'
export { OpenAIOutfitProvider } from './OpenAIOutfitProvider'

