import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
)

/**
 * Tier limits configuration.
 */
export const TIER_LIMITS = {
    free: {
        wardrobe_items: 50,
        classifications_per_month: 10,
        generations_per_month: 15,
        saved_outfits: 5,
        ai_images: false,
    },
    pro: {
        wardrobe_items: 200,
        classifications_per_month: 100,
        generations_per_month: 200,
        saved_outfits: 50,
        ai_images: true,
    },
    premium: {
        wardrobe_items: -1, // unlimited
        classifications_per_month: 500,
        generations_per_month: 500,
        saved_outfits: -1, // unlimited
        ai_images: true,
    },
} as const

export type TierName = keyof typeof TIER_LIMITS

/**
 * Check if a user is within their usage limit for a feature.
 */
export async function checkUsageLimit(
    userId: string,
    feature: 'classifications' | 'generations'
): Promise<{ allowed: boolean; remaining: number; limit: number; plan: string }> {
    // Get or create subscription
    let { data: sub } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', userId)
        .single()

    if (!sub) {
        // Create a default free subscription
        const { data: newSub } = await supabase
            .from('subscriptions')
            .upsert({
                user_id: userId,
                plan: 'free',
                status: 'active',
                classifications_used: 0,
                generations_used: 0,
                usage_reset_at: new Date().toISOString(),
            }, { onConflict: 'user_id' })
            .select()
            .single()
        sub = newSub
    }

    // Check if usage needs to be reset (monthly cycle)
    if (sub) {
        const resetAt = new Date(sub.usage_reset_at)
        const now = new Date()
        if (now.getTime() - resetAt.getTime() > 30 * 24 * 60 * 60 * 1000) {
            await supabase
                .from('subscriptions')
                .update({
                    classifications_used: 0,
                    generations_used: 0,
                    usage_reset_at: now.toISOString(),
                })
                .eq('user_id', userId)
            sub.classifications_used = 0
            sub.generations_used = 0
        }
    }

    const plan = (sub?.plan || 'free') as TierName
    const limits = TIER_LIMITS[plan]

    const usedKey = feature === 'classifications' ? 'classifications_used' : 'generations_used'
    const limitKey = feature === 'classifications' ? 'classifications_per_month' : 'generations_per_month'

    const used = sub?.[usedKey] || 0
    const limit = limits[limitKey]

    return {
        allowed: used < limit,
        remaining: Math.max(0, limit - used),
        limit,
        plan,
    }
}

/**
 * Increment usage counter after a successful operation.
 */
export async function incrementUsage(
    userId: string,
    feature: 'classifications' | 'generations'
) {
    const column = feature === 'classifications' ? 'classifications_used' : 'generations_used'

    const { data: sub } = await supabase
        .from('subscriptions')
        .select(column)
        .eq('user_id', userId)
        .single()

    const current = (sub as any)?.[column] || 0

    await supabase
        .from('subscriptions')
        .update({ [column]: current + 1 })
        .eq('user_id', userId)
}
