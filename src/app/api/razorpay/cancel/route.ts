import { NextResponse } from 'next/server'
import { getRazorpay } from '../../../../lib/razorpay'
import { createClient } from '@supabase/supabase-js'
import { rateLimit, getClientIP } from '../../../../lib/rateLimit'
import { requireApiUser } from '../../../../lib/apiAuth'

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(req: Request) {
    // Rate limit: 5 requests per minute per IP
    const ip = getClientIP(req)
    const limiter = rateLimit(`razorpay-cancel:${ip}`, { maxRequests: 5, windowMs: 60_000 })
    if (!limiter.success) {
        return NextResponse.json(
            { error: 'Too many requests. Please wait a moment.' },
            { status: 429 }
        )
    }

    try {
        const { userId } = await req.json()
        const auth = await requireApiUser(userId)
        if (auth.error) return auth.error
        const authenticatedUserId = auth.user.id

        // Get the user's Razorpay subscription ID
        const { data: sub } = await supabase
            .from('subscriptions')
            .select('razorpay_subscription_id')
            .eq('user_id', authenticatedUserId)
            .single()

        if (!sub?.razorpay_subscription_id) {
            return NextResponse.json({ error: 'No active subscription found' }, { status: 404 })
        }

        // Cancel the subscription at end of current billing cycle
        await getRazorpay().subscriptions.cancel(sub.razorpay_subscription_id, false)

        // Update Supabase
        await supabase
            .from('subscriptions')
            .update({
                plan: 'free',
                status: 'canceled',
                razorpay_subscription_id: null,
            })
            .eq('user_id', authenticatedUserId)

        console.log(`❌ Subscription cancelled by user: ${authenticatedUserId}`)

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Cancel subscription error:', error)
        return NextResponse.json(
            { error: 'Failed to cancel subscription' },
            { status: 500 }
        )
    }
}
