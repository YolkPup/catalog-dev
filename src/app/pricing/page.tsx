'use client'

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../../lib/supabase'
import Link from 'next/link'
import Script from 'next/script'

declare global {
    interface Window {
        Razorpay: any
    }
}

const TIERS = [
    {
        name: 'Free',
        price: 0,
        planType: null as string | null,
        popular: false,
        features: [
            '50 wardrobe items',
            '10 AI classifications / month',
            '15 outfit generations / month',
            '5 saved outfits',
            'Item thumbnail display',
        ],
        limitations: [
            'No AI model visualization',
        ],
    },
    {
        name: 'Pro',
        price: 199,
        planType: 'pro',
        popular: true,
        features: [
            '200 wardrobe items',
            '100 AI classifications / month',
            '200 outfit generations / month',
            '50 saved outfits',
            'AI model visualization ✨',
        ],
        limitations: [],
    },
    {
        name: 'Premium',
        price: 399,
        planType: 'premium',
        popular: false,
        features: [
            'Unlimited wardrobe items',
            '500 AI classifications / month',
            '500 outfit generations / month',
            'Unlimited saved outfits',
            'AI model visualization ✨',
        ],
        limitations: [],
    },
]

export default function PricingPage() {
    const [user, setUser] = useState<any>(null)
    const [currentPlan, setCurrentPlan] = useState('free')
    const [loading, setLoading] = useState<string | null>(null)
    const [cancelLoading, setCancelLoading] = useState(false)

    useEffect(() => {
        const init = async () => {
            const { data: { user } } = await supabase.auth.getUser()
            setUser(user)
            if (user) {
                const { data } = await supabase
                    .from('subscriptions')
                    .select('plan')
                    .eq('user_id', user.id)
                    .single()
                if (data?.plan) setCurrentPlan(data.plan)
            }
        }
        init()
    }, [])

    const handleCheckout = useCallback(async (planType: string) => {
        if (!user) {
            window.location.href = '/signup'
            return
        }

        if (!window.Razorpay) {
            alert('Payment system is loading. Please try again.')
            return
        }

        setLoading(planType)

        try {
            // Step 1: Create subscription on backend
            const res = await fetch('/api/razorpay/create-subscription', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    planType,
                    userId: user.id,
                    email: user.email,
                }),
            })

            const data = await res.json()

            if (!data.subscriptionId) {
                alert('Failed to create subscription. Please try again.')
                setLoading(null)
                return
            }

            // Step 2: Open Razorpay Checkout
            const options = {
                key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
                subscription_id: data.subscriptionId,
                name: 'CATALOG',
                description: `${planType === 'pro' ? 'Pro' : 'Premium'} Plan — ₹${planType === 'pro' ? '199' : '399'}/month`,
                handler: async (response: any) => {
                    // Step 3: Verify payment on backend
                    try {
                        const verifyRes = await fetch('/api/razorpay/verify', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_subscription_id: response.razorpay_subscription_id,
                                razorpay_signature: response.razorpay_signature,
                                userId: user.id,
                                planType,
                            }),
                        })
                        const verifyData = await verifyRes.json()
                        if (verifyData.success) {
                            setCurrentPlan(planType)
                            window.location.href = '/dashboard?subscription=success'
                        } else {
                            alert('Payment verification failed. Contact support.')
                        }
                    } catch {
                        alert('Payment verification error. Contact support.')
                    }
                },
                prefill: {
                    email: user.email,
                },
                theme: {
                    color: '#3B82F6',
                },
                modal: {
                    ondismiss: () => {
                        setLoading(null)
                    },
                },
            }

            const rzp = new window.Razorpay(options)
            rzp.open()
        } catch {
            alert('Something went wrong. Please try again.')
        }

        setLoading(null)
    }, [user])

    const handleCancel = useCallback(async () => {
        if (!user) return
        if (!confirm('Are you sure you want to cancel your subscription? You will be reverted to the Free plan.')) return

        setCancelLoading(true)
        try {
            const res = await fetch('/api/razorpay/cancel', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: user.id }),
            })
            const data = await res.json()
            if (data.success) {
                setCurrentPlan('free')
                alert('Subscription cancelled successfully.')
            } else {
                alert('Failed to cancel subscription.')
            }
        } catch {
            alert('Something went wrong.')
        }
        setCancelLoading(false)
    }, [user])

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F19] text-gray-900 dark:text-white">
            {/* Load Razorpay Checkout Script */}
            <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

            {/* Navbar */}
            <nav className="sticky top-0 z-50 bg-white/80 dark:bg-[#0B0F19]/80 backdrop-blur-xl border-b border-gray-200 dark:border-white/5">
                <div className="max-w-6xl mx-auto flex items-center justify-between px-6 py-4">
                    <Link href="/" className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/20">
                            <span className="material-symbols-outlined text-[18px]">checkroom</span>
                        </div>
                        <span className="text-lg font-bold tracking-tight">CATALOG</span>
                    </Link>
                    <Link
                        href="/dashboard"
                        className="px-5 py-2.5 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
                    >
                        Dashboard →
                    </Link>
                </div>
            </nav>

            <div className="max-w-5xl mx-auto px-6 py-16">
                {/* Header */}
                <div className="text-center mb-16">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 dark:bg-primary/20 border border-primary/20 mb-6">
                        <span className="material-symbols-outlined text-primary text-sm">star</span>
                        <span className="text-xs font-bold text-primary uppercase tracking-widest">Pricing Plans</span>
                    </div>
                    <h1 className="text-4xl sm:text-5xl font-black tracking-tight mb-4">
                        Choose your <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-indigo-500">plan</span>
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 max-w-lg mx-auto">
                        Start free, upgrade when you need more. All plans include AI-powered wardrobe management.
                    </p>
                </div>

                {/* Tier Cards */}
                <div className="grid md:grid-cols-3 gap-6">
                    {TIERS.map((tier) => {
                        const isActive = currentPlan === tier.name.toLowerCase()
                        const isPaid = tier.price > 0

                        return (
                            <div
                                key={tier.name}
                                className={`relative group bg-white dark:bg-[#131B2F] rounded-3xl overflow-hidden border transition-all hover:-translate-y-1 ${tier.popular
                                        ? 'border-primary shadow-xl shadow-primary/10 ring-1 ring-primary/20'
                                        : 'border-gray-200 dark:border-white/5 shadow-sm hover:shadow-xl'
                                    }`}
                            >
                                {/* Popular badge */}
                                {tier.popular && (
                                    <div className="bg-gradient-to-r from-primary to-indigo-500 text-white text-xs font-bold text-center py-2 uppercase tracking-widest">
                                        Most Popular
                                    </div>
                                )}

                                <div className="p-8">
                                    <h3 className="text-xl font-bold mb-2">{tier.name}</h3>
                                    <div className="flex items-baseline gap-1 mb-6">
                                        <span className="text-4xl font-black">
                                            {tier.price === 0 ? 'Free' : `₹${tier.price}`}
                                        </span>
                                        {tier.price > 0 && (
                                            <span className="text-gray-400 text-sm font-medium">/month</span>
                                        )}
                                    </div>

                                    {/* Features */}
                                    <ul className="space-y-3 mb-8">
                                        {tier.features.map((feature) => (
                                            <li key={feature} className="flex items-start gap-3">
                                                <span className="material-symbols-outlined text-green-500 text-lg mt-0.5">check_circle</span>
                                                <span className="text-sm text-gray-600 dark:text-gray-300">{feature}</span>
                                            </li>
                                        ))}
                                        {tier.limitations.map((limitation) => (
                                            <li key={limitation} className="flex items-start gap-3">
                                                <span className="material-symbols-outlined text-gray-300 dark:text-gray-600 text-lg mt-0.5">remove_circle</span>
                                                <span className="text-sm text-gray-400">{limitation}</span>
                                            </li>
                                        ))}
                                    </ul>

                                    {/* Action button */}
                                    {isActive ? (
                                        <div className="space-y-3">
                                            <div className="w-full py-3 rounded-2xl bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400 font-bold text-center text-sm flex items-center justify-center gap-2">
                                                <span className="material-symbols-outlined text-lg">check</span>
                                                Current Plan
                                            </div>
                                            {isPaid && (
                                                <button
                                                    onClick={handleCancel}
                                                    disabled={cancelLoading}
                                                    className="w-full py-3 rounded-2xl bg-white dark:bg-white/5 border border-red-200 dark:border-red-500/20 text-red-500 font-semibold text-sm hover:bg-red-50 dark:hover:bg-red-500/10 transition-all disabled:opacity-50"
                                                >
                                                    {cancelLoading ? 'Cancelling...' : 'Cancel Subscription'}
                                                </button>
                                            )}
                                        </div>
                                    ) : isPaid ? (
                                        <button
                                            onClick={() => handleCheckout(tier.planType!)}
                                            disabled={loading === tier.planType}
                                            className={`w-full py-4 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${tier.popular
                                                    ? 'bg-primary hover:bg-blue-700 text-white shadow-lg shadow-primary/25'
                                                    : 'bg-gray-900 dark:bg-white hover:bg-gray-800 dark:hover:bg-gray-100 text-white dark:text-gray-900 shadow-lg'
                                                } disabled:opacity-50`}
                                        >
                                            {loading === tier.planType ? (
                                                <span className="pulse-soft">Processing...</span>
                                            ) : (
                                                <>Upgrade to {tier.name} <span className="material-symbols-outlined text-lg">arrow_forward</span></>
                                            )}
                                        </button>
                                    ) : (
                                        <div className="w-full py-3 rounded-2xl bg-gray-100 dark:bg-white/5 text-gray-500 dark:text-gray-400 font-semibold text-center text-sm">
                                            {user ? 'Your starting plan' : 'Free forever'}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>

                {/* FAQ / Note */}
                <div className="text-center mt-12 text-sm text-gray-400">
                    <p>All plans can be changed or canceled anytime. No contracts, no hidden fees.</p>
                    <p className="mt-2">Payments secured by Razorpay. Supports UPI, Cards, Net Banking & more.</p>
                </div>
            </div>
        </div>
    )
}
