import { OllamaVisionProvider } from './OllamaVisionProvider'
import { OpenAIVisionProvider } from './OpenAIVisionProvider'

const isDev = process.env.NODE_ENV === 'development'

export function getVisionProvider() {
  if (isDev) console.log("VISION_PROVIDER ENV:", process.env.VISION_PROVIDER)

  if (process.env.VISION_PROVIDER === 'ollama') {
    if (isDev) console.log("USING OLLAMA PROVIDER")
    return new OllamaVisionProvider()
  }

  if (isDev) console.log("USING OPENAI PROVIDER")
  return new OpenAIVisionProvider()
}