import { NextResponse } from 'next/server'
import { getVisionProvider } from '../../../lib/vision'
import { OpenAIVisionProvider } from '../../../lib/vision/OpenAIVisionProvider'

export async function POST(req: Request) {
  try {
    const { imageUrl } = await req.json()

    if (!imageUrl) {
      return NextResponse.json(
        { error: 'Missing image data - imageUrl is required' },
        { status: 400 }
      )
    }

    const provider = getVisionProvider()

    try {
      const result = await provider.classify(imageUrl)
      return NextResponse.json(result)
    } catch (err) {
      console.log("PRIMARY PROVIDER FAILED — FALLING BACK", err)

      // Fallback to OpenAI (for production)
      try {
        const fallback = new OpenAIVisionProvider()
        const result = await fallback.classify(imageUrl)
        return NextResponse.json(result)
      } catch (fallbackErr) {
        console.error("FALLBACK ALSO FAILED:", fallbackErr)
        return NextResponse.json(
          { error: 'Classification failed - both providers failed' },
          { status: 500 }
        )
      }
    }

  } catch (error) {
    console.error('Classification failed:', error)
    return NextResponse.json(
      { error: 'Classification failed' },
      { status: 500 }
    )
  }
}
