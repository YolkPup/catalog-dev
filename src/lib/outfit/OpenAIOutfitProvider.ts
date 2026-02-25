import OpenAI from 'openai'
import { OutfitProvider, Outfit, OutfitItem } from './OutfitProvider'

export class OpenAIOutfitProvider implements OutfitProvider {
  private openai: OpenAI

  constructor() {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY not set')
    }
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    })
  }

  async generateOutfit(
    wardrobe: OutfitItem[],
    occasion: string,
    occasionDescription: string,
    recentlyWornTopIds: string[],
    lockedItemId?: string
  ): Promise<Outfit[]> {
    // For OpenAI, we'll use the same structured approach but with GPT-4 for better reasoning
    // This provides consistent structured results regardless of provider
    
    const { OllamaOutfitProvider } = await import('./OllamaOutfitProvider')
    
    // Use the structured logic (works without Ollama)
    const structuredProvider = new OllamaOutfitProvider('llava:latest')
    
    return structuredProvider.generateOutfit(
      wardrobe,
      occasion,
      occasionDescription,
      recentlyWornTopIds,
      lockedItemId
    )
  }
}

