import { NextResponse } from 'next/server'
import { getVisionProvider } from '../../../lib/vision'
import { rateLimit, getClientIP } from '../../../lib/rateLimit'
import { checkUsageLimit, incrementUsage } from '../../../lib/subscription'
import type { VisionResult } from '../../../lib/vision/VisionProvider'
import { requireApiUser } from '../../../lib/apiAuth'

function normalizeClassification(result: VisionResult): VisionResult {
  return {
    ...result,
    detectedItems: Array.isArray(result.detectedItems) ? result.detectedItems : [],
  }
}

function classifyErrorMessage(error: unknown) {
  const err = error as { message?: string; status?: number; code?: string }
  const message = String(err?.message || '')

  if (err?.status === 401 || err?.code === 'invalid_api_key') {
    return 'AI classification is not configured correctly. Check the OpenAI API key.'
  }

  if (err?.status === 429) {
    return 'AI classification is temporarily rate limited. Please try again shortly.'
  }

  if (err?.code === 'invalid_image_format' || message.toLowerCase().includes('unsupported image')) {
    return 'Unsupported image format. Please upload a JPEG, PNG, or WebP image.'
  }

  return 'Classification failed. Please try another image.'
}

export async function POST(req: Request) {
  // Rate limit: 3 requests per minute per IP
  const ip = getClientIP(req)
  const limiter = rateLimit(`classify:${ip}`, { maxRequests: 3, windowMs: 60_000 })
  if (!limiter.success) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment.' },
      { status: 429 }
    )
  }

  try {
    const { imageUrl, userId } = await req.json()
    const auth = await requireApiUser(userId)
    if (auth.error) return auth.error
    const authenticatedUserId = auth.user.id

    if (!imageUrl) {
      return NextResponse.json(
        { error: 'Missing image data - imageUrl is required' },
        { status: 400 }
      )
    }

    // Check subscription usage limit
    if (authenticatedUserId) {
      const usage = await checkUsageLimit(authenticatedUserId, 'classifications')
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
      const result = normalizeClassification(await provider.classify(imageUrl))
      // Increment usage on success
      if (authenticatedUserId) await incrementUsage(authenticatedUserId, 'classifications')
      return NextResponse.json(result)
    } catch (err) {
      console.error("OPENAI CLASSIFICATION FAILED", err)
      return NextResponse.json(
        { error: classifyErrorMessage(err) },
        { status: 500 }
      )
    }

  } catch (error) {
    console.error('Classification failed:', error)
    return NextResponse.json(
      { error: 'Classification failed' },
      { status: 500 }
    )
  }
}
