import Razorpay from 'razorpay'
import crypto from 'crypto'
import { createClient } from '@supabase/supabase-js'

// Lazy-initialize Razorpay to avoid build-time errors when env vars aren't set
let _razorpay: InstanceType<typeof Razorpay> | null = null
export function getRazorpay(): InstanceType<typeof Razorpay> {
    if (!_razorpay) {
        _razorpay = new Razorpay({
            key_id: process.env.RAZORPAY_KEY_ID!,
            key_secret: process.env.RAZORPAY_KEY_SECRET!,
        })
    }
    return _razorpay
}

// Server-side Supabase client (service role for admin ops)
const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
)

/**
 * Map plan type to Razorpay plan ID from environment.
 */
export function getRazorpayPlanId(planType: 'pro' | 'premium'): string {
    if (planType === 'premium') {
        return process.env.RAZORPAY_PREMIUM_PLAN_ID!
    }
    return process.env.RAZORPAY_PRO_PLAN_ID!
}

/**
 * Map Razorpay plan ID back to plan name.
 */
export function getPlanFromPlanId(planId: string): 'pro' | 'premium' {
    if (planId === process.env.RAZORPAY_PREMIUM_PLAN_ID) return 'premium'
    return 'pro'
}

/**
 * Verify Razorpay payment signature.
 */
export function verifySignature(
    subscriptionId: string,
    paymentId: string,
    signature: string
): boolean {
    const generatedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
        .update(`${paymentId}|${subscriptionId}`)
        .digest('hex')
    return generatedSignature === signature
}

/**
 * Verify Razorpay webhook signature.
 */
export function verifyWebhookSignature(body: string, signature: string): boolean {
    const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET!)
        .update(body)
        .digest('hex')
    return expectedSignature === signature
}

/**
 * Get a user's subscription from Supabase.
 */
export async function getUserSubscription(userId: string) {
    const { data, error } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', userId)
        .single()

    if (error || !data) {
        return {
            plan: 'free' as const,
            status: 'active' as const,
            classifications_used: 0,
            generations_used: 0,
        }
    }

    return data
}
