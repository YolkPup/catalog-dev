import { OllamaVisionProvider } from './OllamaVisionProvider'
import { OpenAIVisionProvider } from './OpenAIVisionProvider'

export function getVisionProvider() {
  console.log("VISION_PROVIDER ENV:", process.env.VISION_PROVIDER)

  if (process.env.VISION_PROVIDER === 'ollama') {
    console.log("USING OLLAMA PROVIDER")
    return new OllamaVisionProvider()
  }

  console.log("USING OPENAI PROVIDER")
  return new OpenAIVisionProvider()
}