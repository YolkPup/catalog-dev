import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { getOutfitProvider, OutfitItem } from '../../../lib/outfit'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(req: Request) {
  try {
    const { userId, occasion, occasionDescription, lockedItemId } = await req.json()

    if (!userId || !occasion) {
      return NextResponse.json(
        { error: 'Missing userId or occasion' },
        { status: 400 }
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

    // Fetch recently worn tops
    const { data: wornData } = await supabase
      .from('worn_outfits')
      .select('top_id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(5)

    const recentlyWornTopIds = wornData?.map(w => w.top_id) || []
    console.log("RECENTLY WORN:", recentlyWornTopIds)

    // Get the outfit provider (Ollama or OpenAI based on env)
    const outfitProvider = getOutfitProvider()

    // Generate outfits using AI
    const outfits = await outfitProvider.generateOutfit(
      wardrobeWithUrls as OutfitItem[],
      occasion,
      occasionDescription, // Pass the detailed description
      recentlyWornTopIds,
      lockedItemId
    )

    if (!outfits || outfits.length === 0) {
      return NextResponse.json({
        outfits: [],
        message: `No suitable outfits found for ${occasion}. Try adding more items to your wardrobe!`
      })
    }

    return NextResponse.json({
      outfits: outfits.slice(0, 3)
    })

  } catch (error) {
    console.error("Outfit generation error:", error)
    return NextResponse.json(
      { error: 'Outfit generation failed' },
      { status: 500 }
    )
  }
}

