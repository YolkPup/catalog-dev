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
        generations_per_month: 10,
        ai_images_per_month: 0,
        saved_outfits: 5,
        ai_images: false,
    },
    pro: {
        wardrobe_items: 200,
        classifications_per_month: 100,
        generations_per_month: 100,
        ai_images_per_month: 25,
        saved_outfits: 50,
        ai_images: true,
    },
    premium: {
        wardrobe_items: -1, // unlimited
        classifications_per_month: 500,
        generations_per_month: 300,
        ai_images_per_month: 100,
        saved_outfits: -1, // unlimited
        ai_images: true,
    },
} as const

export type TierName = keyof typeof TIER_LIMITS

type SubscriptionRow = {
    plan?: TierName
    status?: string
    classifications_used?: number
    generations_used?: number
    ai_images_used?: number
    usage_reset_at?: string
}

async function getOrCreateSubscription(userId: string): Promise<SubscriptionRow> {
    let { data: sub } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', userId)
        .single()

    if (!sub) {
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

    return (sub || { plan: 'free' }) as SubscriptionRow
}

/**
 * Check if a user is within their usage limit for a feature.
 */
export async function checkUsageLimit(
    userId: string,
    feature: 'classifications' | 'generations' | 'ai_images'
): Promise<{ allowed: boolean; remaining: number; limit: number; plan: string }> {
    const sub = await getOrCreateSubscription(userId)

    // Check if usage needs to be reset (monthly cycle)
    if (sub) {
        const resetAt = new Date(sub.usage_reset_at || new Date().toISOString())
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

            await supabase
                .from('subscriptions')
                .update({ ai_images_used: 0 })
                .eq('user_id', userId)

            sub.classifications_used = 0
            sub.generations_used = 0
            sub.ai_images_used = 0
        }
    }

    const plan = (sub?.plan || 'free') as TierName
    const limits = TIER_LIMITS[plan]

    const usedKey = feature === 'classifications'
        ? 'classifications_used'
        : feature === 'generations'
            ? 'generations_used'
            : 'ai_images_used'
    const limitKey = feature === 'classifications'
        ? 'classifications_per_month'
        : feature === 'generations'
            ? 'generations_per_month'
            : 'ai_images_per_month'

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
    feature: 'classifications' | 'generations' | 'ai_images'
) {
    const column = feature === 'classifications'
        ? 'classifications_used'
        : feature === 'generations'
            ? 'generations_used'
            : 'ai_images_used'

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

/**
 * Check whether a user has access to AI image features.
 */
export async function canUseAIImages(
    userId: string
): Promise<{ allowed: boolean; plan: TierName; remaining: number; limit: number }> {
    const usage = await checkUsageLimit(userId, 'ai_images')
    const plan = usage.plan as TierName

    return {
        allowed: TIER_LIMITS[plan].ai_images && usage.allowed,
        plan,
        remaining: usage.remaining,
        limit: usage.limit,
    }
}
