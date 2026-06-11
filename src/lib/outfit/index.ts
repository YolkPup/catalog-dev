import { OllamaOutfitProvider } from './OllamaOutfitProvider'
import { OpenAIOutfitProvider } from './OpenAIOutfitProvider'

const isDev = process.env.NODE_ENV === 'development'

export function getOutfitProvider() {
  const configuredProvider = process.env.OUTFIT_PROVIDER?.toLowerCase()
  const hasOpenAIKey = Boolean(process.env.OPENAI_API_KEY)

  if (isDev) {
    console.log(
      "OUTFIT_PROVIDER ENV:",
      process.env.OUTFIT_PROVIDER || (hasOpenAIKey ? 'openai:auto' : 'ollama:auto')
    )
  }

  if (configuredProvider === 'ollama') {
    if (isDev) console.log("USING OLLAMA PROVIDER FOR OUTFITS")
    return new OllamaOutfitProvider()
  }

  if (configuredProvider === 'openai' || hasOpenAIKey) {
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
