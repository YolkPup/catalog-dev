import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { getOutfitProvider, OutfitItem } from '../../../lib/outfit'
import { polishOutfitsForOccasion } from '../../../lib/outfit/guardrails'
import { rateLimit, getClientIP } from '../../../lib/rateLimit'
import { checkUsageLimit, incrementUsage } from '../../../lib/subscription'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(req: Request) {
  // Rate limit: 2 requests per minute per IP
  const ip = getClientIP(req)
  const limiter = rateLimit(`outfit:${ip}`, { maxRequests: 2, windowMs: 60_000 })
  if (!limiter.success) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment.' },
      { status: 429 }
    )
  }

  try {
    const { userId, occasion, occasionDescription, lockedItemId } = await req.json()

    if (!userId || !occasion) {
      return NextResponse.json(
        { error: 'Missing userId or occasion' },
        { status: 400 }
      )
    }

    // Check subscription usage limit
    const usage = await checkUsageLimit(userId, 'generations')
    if (!usage.allowed) {
      return NextResponse.json(
        {
          error: `Outfit generation limit reached (${usage.limit}/month on ${usage.plan} plan). Upgrade for more.`,
          limitReached: true,
          plan: usage.plan,
        },
        { status: 403 }
      )
    }

    // Fetch user's wardrobe
    const { data: wardrobe, error: wardrobeError } = await supabase
      .from('clothing_items')
      .select('*')
      .eq('user_id', userId)

    if (wardrobeError) {
      console.error("Wardrobe fetch error:", wardrobeError)
      return NextResponse.json(
        { error: 'Failed to fetch wardrobe' },
        { status: 500 }
      )
    }

    if (!wardrobe || wardrobe.length === 0) {
      return NextResponse.json({
        outfits: [],
        message: "Your wardrobe is empty. Add some items first!"
      })
    }

    // Add signed URLs to each item
    const wardrobeWithUrls = await Promise.all(
      wardrobe.map(async (item) => {
        if (item.image_url) {
          const { data: signedData } = await supabase.storage
            .from('wardrobe')
            .createSignedUrl(item.image_url, 3600) // 1 hour

          return { ...item, signedUrl: signedData?.signedUrl || null }
        }
        return { ...item, signedUrl: null }
      })
    )

    // Fetch recently worn tops for the same occasion (to avoid repetition)
    const { data: wornData } = await supabase
      .from('worn_outfits')
      .select('top_id, bottom_id, shoes_id')
      .eq('user_id', userId)
      .eq('occasion', occasion)
      .order('created_at', { ascending: false })
      .limit(10)

    const recentlyWornItemIds = new Set<string>()
    wornData?.forEach(w => {
      if (w.top_id) recentlyWornItemIds.add(w.top_id)
      if (w.bottom_id) recentlyWornItemIds.add(w.bottom_id)
      if (w.shoes_id) recentlyWornItemIds.add(w.shoes_id)
    })

    console.log("RECENTLY WORN FOR", occasion, ":", Array.from(recentlyWornItemIds))

    // Get the outfit provider. OpenAI is used when configured; guardrails validate the AI output.
    const outfitProvider = getOutfitProvider()

    // Generate outfits using AI
    const outfits = await outfitProvider.generateOutfit(
      wardrobeWithUrls as OutfitItem[],
      occasion,
      occasionDescription, // Pass the detailed description
      Array.from(recentlyWornItemIds),
      lockedItemId
    )

    const polished = polishOutfitsForOccasion({
      wardrobe: wardrobeWithUrls as OutfitItem[],
      outfits: outfits || [],
      occasion,
      recentlyWornItemIds: Array.from(recentlyWornItemIds),
      lockedItemId,
      limit: 3,
      allowFallbackCandidates: false,
    })

    if (!polished.outfits || polished.outfits.length === 0) {
      return NextResponse.json({
        outfits: [],
        message: `No complete, occasion-safe outfits are ready for "${occasion}". Add or retag the missing pieces in Wardrobe.`
      })
    }

    // Increment usage on success
    await incrementUsage(userId, 'generations')

    return NextResponse.json({
      outfits: polished.outfits
    })

  } catch (error) {
    console.error("Outfit generation error:", error)
    return NextResponse.json(
      { error: 'Outfit generation failed' },
      { status: 500 }
    )
  }
}
