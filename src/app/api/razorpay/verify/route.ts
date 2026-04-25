import { NextResponse } from 'next/server'
import { verifySignature } from '../../../../lib/razorpay'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(req: Request) {
    try {
        const {
            razorpay_payment_id,
            razorpay_subscription_id,
            razorpay_signature,
            userId,
            planType,
        } = await req.json()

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
            user_id: userId,
            razorpay_subscription_id,
            razorpay_payment_id,
            plan: planType,
            status: 'active',
            classifications_used: 0,
            generations_used: 0,
            usage_reset_at: new Date().toISOString(),
        }, { onConflict: 'user_id' })

        console.log(`✅ Subscription verified: ${userId} → ${planType}`)

        return NextResponse.json({ success: true, plan: planType })
    } catch (error) {
        console.error('Razorpay verification error:', error)
        return NextResponse.json(
            { error: 'Verification failed' },
            { status: 500 }
        )
    }
}
