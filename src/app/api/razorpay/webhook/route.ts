import { NextResponse } from 'next/server'
import { verifyWebhookSignature, getPlanFromPlanId } from '../../../../lib/razorpay'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(req: Request) {
    const body = await req.text()
    const signature = req.headers.get('x-razorpay-signature')

    if (!signature) {
        return NextResponse.json({ error: 'Missing signature' }, { status: 400 })
    }

    // Verify webhook signature
    const isValid = verifyWebhookSignature(body, signature)
    if (!isValid) {
        console.error('Razorpay webhook signature verification failed')
        return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
    }

    const event = JSON.parse(body)
    const eventType = event.event

    try {
        const payload = event.payload?.subscription?.entity

        if (!payload) {
            console.log('Webhook event without subscription payload:', eventType)
            return NextResponse.json({ received: true })
        }

        const subscriptionId = payload.id
        const userId = payload.notes?.supabase_user_id
        const planId = payload.plan_id

        if (!userId) {
            console.log('Webhook: No supabase_user_id in notes, skipping')
            return NextResponse.json({ received: true })
        }

        switch (eventType) {
            case 'subscription.activated': {
                const plan = getPlanFromPlanId(planId)
                await supabase.from('subscriptions').upsert({
                    user_id: userId,
                    razorpay_subscription_id: subscriptionId,
                    plan,
                    status: 'active',
                    classifications_used: 0,
                    generations_used: 0,
                    usage_reset_at: new Date().toISOString(),
                }, { onConflict: 'user_id' })

                console.log(`✅ Webhook: Subscription activated: ${userId} → ${plan}`)
                break
            }

            case 'subscription.charged': {
                // New billing cycle — reset usage counters
                const plan = getPlanFromPlanId(planId)
                await supabase
                    .from('subscriptions')
                    .update({
                        plan,
                        status: 'active',
                        classifications_used: 0,
                        generations_used: 0,
                        usage_reset_at: new Date().toISOString(),
                    })
                    .eq('user_id', userId)

                console.log(`🔄 Webhook: Subscription charged (renewed): ${userId} → ${plan}`)
                break
            }

            case 'subscription.cancelled': {
                await supabase
                    .from('subscriptions')
                    .update({
                        plan: 'free',
                        status: 'canceled',
                        razorpay_subscription_id: null,
                    })
                    .eq('user_id', userId)

                console.log(`❌ Webhook: Subscription cancelled: ${userId} → free`)
                break
            }

            case 'subscription.halted':
            case 'subscription.pending': {
                await supabase
                    .from('subscriptions')
                    .update({
                        status: 'inactive',
                    })
                    .eq('user_id', userId)

                console.log(`⚠️ Webhook: Subscription ${eventType}: ${userId}`)
                break
            }

            default:
                console.log(`Webhook: Unhandled event type: ${eventType}`)
        }
    } catch (error) {
        console.error('Webhook processing error:', error)
        return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 })
    }

    return NextResponse.json({ received: true })
}
