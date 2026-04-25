import { NextResponse } from 'next/server'
import { getRazorpay, getRazorpayPlanId } from '../../../../lib/razorpay'

export async function POST(req: Request) {
    try {
        const { planType, userId, email } = await req.json()

        if (!planType || !userId || !email) {
            return NextResponse.json(
                { error: 'Missing required fields' },
                { status: 400 }
            )
        }

        if (planType !== 'pro' && planType !== 'premium') {
            return NextResponse.json(
                { error: 'Invalid plan type' },
                { status: 400 }
            )
        }

        const planId = getRazorpayPlanId(planType)

        // Create a Razorpay subscription
        const subscription = await getRazorpay().subscriptions.create({
            plan_id: planId,
            total_count: 12, // 12 billing cycles max (1 year for monthly)
            quantity: 1,
            notes: {
                supabase_user_id: userId,
                email: email,
                plan_type: planType,
            },
        })

        return NextResponse.json({
            subscriptionId: subscription.id,
            planType,
        })
    } catch (error) {
        console.error('Razorpay create subscription error:', error)
        return NextResponse.json(
            { error: 'Failed to create subscription' },
            { status: 500 }
        )
    }
}
