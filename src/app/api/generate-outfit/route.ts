import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { getOutfitProvider, OutfitItem } from '../../../lib/outfit'
import { analyzeWardrobeForOccasion } from '../../../lib/outfit/guardrails'
import { runAIStylistAgent, runOutfitCriticAgent, runStyleMemoryAgent } from '../../../lib/outfit/agents'
import { rateLimit, getClientIP } from '../../../lib/rateLimit'
import { checkUsageLimit, incrementUsage } from '../../../lib/subscription'
import { requireApiUser } from '../../../lib/apiAuth'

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
    const auth = await requireApiUser(userId)
    if (auth.error) return auth.error
    const authenticatedUserId = auth.user.id

    if (!occasion) {
      return NextResponse.json(
        { error: 'Missing occasion' },
        { status: 400 }
      )
    }

    // Check subscription usage limit
    const usage = await checkUsageLimit(authenticatedUserId, 'generations')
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
      .eq('user_id', authenticatedUserId)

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

    // Fetch style memory signals. These power the Style Memory Agent without a new table.
    const [{ data: wornData }, { data: savedData }] = await Promise.all([
      supabase
        .from('worn_outfits')
        .select('top_id, bottom_id, shoes_id, occasion, created_at')
        .eq('user_id', authenticatedUserId)
        .order('created_at', { ascending: false })
        .limit(40),
      supabase
        .from('saved_outfits')
        .select('top_id, bottom_id, shoes_id, occasion, created_at')
        .eq('user_id', authenticatedUserId)
        .order('created_at', { ascending: false })
        .limit(40),
    ])

    const recentlyWornItemIds = new Set<string>()
    wornData?.filter(w => String(w.occasion || '').toLowerCase() === String(occasion).toLowerCase()).slice(0, 10).forEach(w => {
      if (w.top_id) recentlyWornItemIds.add(w.top_id)
      if (w.bottom_id) recentlyWornItemIds.add(w.bottom_id)
      if (w.shoes_id) recentlyWornItemIds.add(w.shoes_id)
    })

    const readiness = analyzeWardrobeForOccasion(wardrobeWithUrls as OutfitItem[], occasion)
    if (!readiness.ready) {
      return NextResponse.json({
        outfits: [],
        message: readiness.message,
        readiness,
      })
    }

    const styleMemory = runStyleMemoryAgent({
      wardrobe: wardrobeWithUrls as OutfitItem[],
      occasion,
      savedOutfits: savedData,
      wornOutfits: wornData,
      recentlyWornItemIds: Array.from(recentlyWornItemIds),
    })

    // Get the outfit provider. OpenAI is used when configured; agents validate and personalize the output.
    const outfitProvider = getOutfitProvider()

    const stylistRun = await runAIStylistAgent({
      provider: outfitProvider,
      wardrobe: wardrobeWithUrls as OutfitItem[],
      occasion,
      occasionDescription,
      recentlyWornItemIds: Array.from(recentlyWornItemIds),
      lockedItemId,
      memory: styleMemory,
    })

    const reviewed = runOutfitCriticAgent({
      wardrobe: wardrobeWithUrls as OutfitItem[],
      outfits: stylistRun.outfits || [],
      occasion,
      preferenceContext: stylistRun.enrichedContext,
      recentlyWornItemIds: Array.from(recentlyWornItemIds),
      lockedItemId,
      limit: 3,
      memory: styleMemory,
    })

    if (!reviewed.outfits || reviewed.outfits.length === 0) {
      return NextResponse.json({
        outfits: [],
        message: readiness.message || `No complete, occasion-safe outfits are ready for "${occasion}". Add or retag the missing pieces in Wardrobe.`,
        readiness,
        agents: reviewed.agents,
      })
    }

    // Increment usage on success
    await incrementUsage(authenticatedUserId, 'generations')

    return NextResponse.json({
      outfits: reviewed.outfits,
      agents: reviewed.agents,
      diagnostics: {
        readiness,
        rejectedCount: reviewed.rejected.length,
      },
    })

  } catch (error) {
    console.error("Outfit generation error:", error)
    return NextResponse.json(
      { error: 'Outfit generation failed' },
      { status: 500 }
    )
  }
}
