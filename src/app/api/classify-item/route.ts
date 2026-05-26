import { NextResponse } from 'next/server'
import { getVisionProvider } from '../../../lib/vision'
import { OpenAIVisionProvider } from '../../../lib/vision/OpenAIVisionProvider'
import { rateLimit, getClientIP } from '../../../lib/rateLimit'
import { checkUsageLimit, incrementUsage } from '../../../lib/subscription'

export async function POST(req: Request) {
  // Rate limit: 10 requests per minute per IP
  const ip = getClientIP(req)
  const limiter = rateLimit(`classify:${ip}`, { maxRequests: 10, windowMs: 60_000 })
  if (!limiter.success) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment.' },
      { status: 429 }
    )
  }

  try {
    const { imageUrl, userId } = await req.json()

    if (!imageUrl) {
      return NextResponse.json(
        { error: 'Missing image data - imageUrl is required' },
        { status: 400 }
      )
    }

    // Check subscription usage limit
    if (userId) {
      const usage = await checkUsageLimit(userId, 'classifications')
      if (!usage.allowed) {
        return NextResponse.json(
          {
            error: `Classification limit reached (${usage.limit}/month on ${usage.plan} plan). Upgrade for more.`,
            limitReached: true,
            plan: usage.plan,
          },
          { status: 403 }
        )
      }
    }

    const provider = getVisionProvider()

    try {
      const result = await provider.classify(imageUrl)
      // Increment usage on success
      if (userId) await incrementUsage(userId, 'classifications')
      return NextResponse.json(result)
    } catch (err) {
      console.log("PRIMARY PROVIDER FAILED — FALLING BACK", err)

      // Fallback to OpenAI (for production)
      try {
        const fallback = new OpenAIVisionProvider()
        const result = await fallback.classify(imageUrl)
        if (userId) await incrementUsage(userId, 'classifications')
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

