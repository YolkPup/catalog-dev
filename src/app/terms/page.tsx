import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
    title: 'Terms of Service — Catalog',
    description: 'Terms and conditions for using Catalog.',
}

export default function TermsPage() {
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
                <h1 className="text-4xl font-black tracking-tight mb-2">Terms of Service</h1>
                <p className="text-sm text-gray-400 mb-10">Last updated: {new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</p>

                <div className="prose dark:prose-invert prose-gray max-w-none space-y-6 text-gray-600 dark:text-gray-300 text-[15px] leading-relaxed">
                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-8 mb-3">1. Acceptance of Terms</h2>
                        <p>By accessing and using Catalog (&quot;the Service&quot;), you agree to be bound by these Terms of Service. If you do not agree with any part of these terms, you may not use the Service.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-8 mb-3">2. Description of Service</h2>
                        <p>Catalog is an AI-powered wardrobe management platform that allows you to:</p>
                        <ul className="list-disc pl-6 space-y-1.5">
                            <li>Upload and digitize your clothing items.</li>
                            <li>Automatically classify items using AI vision technology.</li>
                            <li>Generate outfit suggestions based on occasion and wardrobe contents.</li>
                            <li>Save and manage your favourite outfits.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-8 mb-3">3. Subscription Plans</h2>
                        <p>Catalog offers Free, Pro (₹199/month), and Premium (₹399/month) plans. Paid subscriptions are billed monthly through Razorpay. You may cancel your subscription at any time from your profile settings.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-8 mb-3">4. User Content</h2>
                        <p>You retain ownership of all images and data you upload to Catalog. By uploading content, you grant us a limited license to process it for the purpose of providing our AI services. We do not sell or share your wardrobe images with third parties.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-8 mb-3">5. Acceptable Use</h2>
                        <p>You agree not to:</p>
                        <ul className="list-disc pl-6 space-y-1.5">
                            <li>Use the Service for any unlawful purpose.</li>
                            <li>Upload content that violates intellectual property rights.</li>
                            <li>Attempt to reverse-engineer or exploit the AI systems.</li>
                            <li>Circumvent usage limits or rate limiting mechanisms.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-8 mb-3">6. Limitation of Liability</h2>
                        <p>Catalog is provided &quot;as is&quot; without warranties of any kind. We are not responsible for the accuracy of AI-generated classifications or outfit suggestions. Use the Service at your own discretion.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-8 mb-3">7. Modifications</h2>
                        <p>We reserve the right to modify these terms at any time. Continued use of the Service after changes constitutes acceptance of the modified terms.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-8 mb-3">8. Contact</h2>
                        <p>For questions about these terms, contact us at <strong>support@catalog.app</strong>.</p>
                    </section>
                </div>
            </div>
        </div>
    )
}
