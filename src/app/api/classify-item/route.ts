import { NextResponse } from 'next/server'
import { getVisionProvider } from '../../../lib/vision'
import { rateLimit, getClientIP } from '../../../lib/rateLimit'
import { checkUsageLimit, incrementUsage } from '../../../lib/subscription'
import type { VisionResult } from '../../../lib/vision/VisionProvider'

function normalizeNoDressType(type?: string | null, subcategory?: string | null) {
  const text = `${type || ''} ${subcategory || ''}`.toLowerCase()
  if (!text.includes('dress') && !text.includes('gown') && !text.includes('jumpsuit') && !text.includes('romper')) {
    return type || 'top'
  }
  if (['saree', 'sari', 'lehenga', 'kurti', 'kurta', 'anarkali', 'ethnic', 'traditional'].some(term => text.includes(term))) {
    return 'ethnic'
  }
  return 'top'
}

function normalizeClassification(result: VisionResult): VisionResult {
  const detectedItems = Array.isArray(result.detectedItems)
    ? result.detectedItems.map(item => ({
      ...item,
      type: normalizeNoDressType(item.type, item.subcategory),
    }))
    : []

  return {
    ...result,
    type: normalizeNoDressType(result.type, result.subcategory),
    detectedItems,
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
      const result = normalizeClassification(await provider.classify(imageUrl))
      // Increment usage on success
      if (userId) await incrementUsage(userId, 'classifications')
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
