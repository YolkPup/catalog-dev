import { NextResponse } from 'next/server'
import { verifySignature } from '../../../../lib/razorpay'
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
    const limiter = rateLimit(`razorpay-verify:${ip}`, { maxRequests: 5, windowMs: 60_000 })
    if (!limiter.success) {
        return NextResponse.json(
            { error: 'Too many requests. Please wait a moment.' },
            { status: 429 }
        )
    }

    try {
        const {
            razorpay_payment_id,
            razorpay_subscription_id,
            razorpay_signature,
            userId,
            planType,
        } = await req.json()
        const auth = await requireApiUser(userId)
        if (auth.error) return auth.error
        const authenticatedUserId = auth.user.id

        if (!razorpay_payment_id || !razorpay_subscription_id || !razorpay_signature || !userId || !planType) {
            return NextResponse.json(
                { error: 'Missing required fields' },
                { status: 400 }
            )
        }

        // Verify the payment signature
        const isValid = verifySignature(
            razorpay_subscription_id,
            razorpay_payment_id,
            razorpay_signature
        )

        if (!isValid) {
            console.error('Razorpay signature verification failed')
            return NextResponse.json(
                { error: 'Invalid payment signature' },
                { status: 400 }
            )
        }

        // Update subscription in Supabase
        await supabase.from('subscriptions').upsert({
            user_id: authenticatedUserId,
            razorpay_subscription_id,
            razorpay_payment_id,
            plan: planType,
            status: 'active',
            classifications_used: 0,
            generations_used: 0,
            usage_reset_at: new Date().toISOString(),
        }, { onConflict: 'user_id' })

        console.log(`✅ Subscription verified: ${authenticatedUserId} → ${planType}`)

        return NextResponse.json({ success: true, plan: planType })
    } catch (error) {
        console.error('Razorpay verification error:', error)
        return NextResponse.json(
            { error: 'Verification failed' },
            { status: 500 }
        )
    }
}
