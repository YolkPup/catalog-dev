import { OllamaOutfitProvider } from './OllamaOutfitProvider'
import { OpenAIOutfitProvider } from './OpenAIOutfitProvider'

const isDev = process.env.NODE_ENV === 'development'

export function getOutfitProvider() {
  if (isDev) console.log("OUTFIT_PROVIDER ENV:", process.env.OUTFIT_PROVIDER)

  if (process.env.OUTFIT_PROVIDER === 'openai') {
    if (isDev) console.log("USING OPENAI PROVIDER FOR OUTFITS")
    return new OpenAIOutfitProvider()
  }

  if (isDev) console.log("USING OLLAMA PROVIDER FOR OUTFITS")
  return new OllamaOutfitProvider()
}

export type { OutfitProvider } from './OutfitProvider'
export type { Outfit, OutfitItem } from './OutfitProvider'
export { OllamaOutfitProvider } from './OllamaOutfitProvider'
export { OpenAIOutfitProvider } from './OpenAIOutfitProvider'

