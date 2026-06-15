import { OpenAIVisionProvider } from './OpenAIVisionProvider'

const isDev = process.env.NODE_ENV === 'development'

export function getVisionProvider() {
  if (isDev) console.log("USING OPENAI VISION PROVIDER")
  return new OpenAIVisionProvider()
}
