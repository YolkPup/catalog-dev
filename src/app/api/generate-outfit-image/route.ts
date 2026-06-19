import { NextResponse } from 'next/server'
import OpenAI from 'openai'
import { rateLimit, getClientIP } from '../../../lib/rateLimit'
import { canUseAIImages, incrementUsage } from '../../../lib/subscription'
import { requireApiUser } from '../../../lib/apiAuth'

type OutfitPiece = {
  subcategory?: string
  style?: string
  color?: string
  pattern?: string
  material?: string
}

function describePiece(label: string, piece: OutfitPiece | null | undefined) {
  if (!piece) return null
  const fields = [
    piece.color,
    piece.pattern,
    piece.material,
    piece.style,
    piece.subcategory,
  ].filter(Boolean)
  return `${label}: ${fields.join(' ')}`
}

export async function POST(req: Request) {
  const ip = getClientIP(req)
  const limiter = rateLimit(`outfit-image:${ip}`, { maxRequests: 1, windowMs: 60_000 })
  if (!limiter.success) {
    return NextResponse.json(
      { error: 'Too many image requests. Please wait a moment.' },
      { status: 429 }
    )
  }

  try {
    const { userId, occasion, outfit, gender } = await req.json()
    const auth = await requireApiUser(userId)
    if (auth.error) return auth.error
    const authenticatedUserId = auth.user.id

    if (!occasion || !outfit) {
      return NextResponse.json(
        { error: 'Missing occasion or outfit.' },
        { status: 400 }
      )
    }

    const imageAccess = await canUseAIImages(authenticatedUserId)
    if (!imageAccess.allowed) {
      const error = imageAccess.limit === 0
        ? `AI outfit images are available on paid plans. Current plan: ${imageAccess.plan}.`
        : `AI outfit image limit reached (${imageAccess.limit}/month on ${imageAccess.plan} plan).`

      return NextResponse.json(
        {
          error,
          upgradeRequired: imageAccess.limit === 0,
          limitReached: imageAccess.limit > 0,
          plan: imageAccess.plan,
        },
        { status: 403 }
      )
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: 'OPENAI_API_KEY not configured.' },
        { status: 500 }
      )
    }

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

    const pieces = [
      describePiece('Top', outfit.top),
      describePiece('Bottom', outfit.bottom),
      describePiece('Shoes', outfit.shoes),
      describePiece('Outerwear', outfit.outerwear),
    ].filter(Boolean)

    if (pieces.length === 0) {
      return NextResponse.json(
        { error: 'No outfit pieces available to render.' },
        { status: 400 }
      )
    }

    const prompt = [
      'Create a polished fashion lookbook illustration.',
      `Occasion: ${occasion}.`,
      `Gender presentation: ${gender || 'unspecified'}.`,
      'Full-body standing pose, neutral studio background, clean editorial composition.',
      'Outfit pieces:',
      pieces.map((p) => `- ${p}`).join('\n'),
      'Do not add unrelated garments. Keep accessories subtle and occasion-appropriate.',
    ].join('\n')

    const model = process.env.OUTFIT_IMAGE_MODEL || 'gpt-image-1'
    const image = await openai.images.generate({
      model,
      prompt,
      size: '1024x1536',
      quality: 'medium',
      output_format: 'png',
    })

    const b64 = image.data?.[0]?.b64_json
    if (!b64) {
      return NextResponse.json(
        { error: 'Image generation returned no image data.' },
        { status: 502 }
      )
    }

    await incrementUsage(authenticatedUserId, 'ai_images')

    return NextResponse.json({
      imageDataUrl: `data:image/png;base64,${b64}`,
      model,
    })
  } catch (error) {
    console.error('Generate outfit image error:', error)
    return NextResponse.json(
      { error: 'Failed to generate outfit image.' },
      { status: 500 }
    )
  }
}
