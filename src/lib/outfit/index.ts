import { OpenAIOutfitProvider } from './OpenAIOutfitProvider'

const isDev = process.env.NODE_ENV === 'development'

export function getOutfitProvider() {
  const hasOpenAIKey = Boolean(process.env.OPENAI_API_KEY)

  if (isDev) {
    console.log("OUTFIT_ENGINE:", hasOpenAIKey ? 'openai' : 'missing-openai-key')
  }

  if (!hasOpenAIKey) {
    throw new Error('OPENAI_API_KEY is required for outfit generation')
  }

  if (isDev) console.log("USING OPENAI PROVIDER FOR OUTFITS")
  return new OpenAIOutfitProvider()
}

export type { OutfitProvider } from './OutfitProvider'
export type { Outfit, OutfitItem } from './OutfitProvider'
export { OpenAIOutfitProvider } from './OpenAIOutfitProvider'
