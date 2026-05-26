import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
    title: 'Refund & Cancellation Policy — Catalog',
    description: 'Refund and cancellation policy for Catalog subscriptions.',
}

export default function RefundPage() {
    return (
        <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F19] text-gray-900 dark:text-white">
            <nav className="sticky top-0 z-50 bg-white/80 dark:bg-[#0B0F19]/80 backdrop-blur-xl border-b border-gray-200 dark:border-white/5">
                <div className="max-w-4xl mx-auto flex items-center justify-between px-6 py-4">
                    <Link href="/" className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/20">
                            <span className="material-symbols-outlined text-[18px]">checkroom</span>
                        </div>
                        <span className="text-lg font-bold tracking-tight">CATALOG</span>
                    </Link>
                    <Link href="/" className="text-sm font-semibold text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors">← Back</Link>
                </div>
            </nav>

            <div className="max-w-3xl mx-auto px-6 py-16">
                <h1 className="text-4xl font-black tracking-tight mb-2">Refund & Cancellation Policy</h1>
                <p className="text-sm text-gray-400 mb-10">Last updated: {new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</p>

                <div className="prose dark:prose-invert prose-gray max-w-none space-y-6 text-gray-600 dark:text-gray-300 text-[15px] leading-relaxed">
                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-8 mb-3">1. Cancellation</h2>
                        <ul className="list-disc pl-6 space-y-1.5">
                            <li>You can cancel your subscription at any time from your <strong>Profile Settings</strong> or the <strong>Pricing</strong> page.</li>
                            <li>Upon cancellation, your account will be reverted to the Free plan immediately.</li>
                            <li>You will retain access to your uploaded wardrobe data on the Free plan (subject to Free tier limits).</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-8 mb-3">2. Refunds</h2>
                        <ul className="list-disc pl-6 space-y-1.5">
                            <li>Subscription fees are <strong>non-refundable</strong> for the current billing period.</li>
                            <li>If you experience a technical issue that prevents you from using paid features, please contact us within 7 days of payment for a review.</li>
                            <li>Refunds, if approved, will be processed within 5–10 business days to the original payment method.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-8 mb-3">3. Plan Changes</h2>
                        <ul className="list-disc pl-6 space-y-1.5">
                            <li>You can upgrade from Free to Pro or Premium at any time.</li>
                            <li>To downgrade, cancel your current plan and resubscribe to the lower tier.</li>
                            <li>Usage limits reset at the start of each billing cycle.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-8 mb-3">4. Free Plan</h2>
                        <p>The Free plan is available indefinitely at no cost. It includes 50 wardrobe items, 10 AI classifications, and 15 outfit generations per month. No payment information is required.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-8 mb-3">5. Contact</h2>
                        <p>For refund requests or billing questions, email us at <strong>support@catalog.app</strong>.</p>
                    </section>
                </div>
            </div>
        </div>
    )
}
