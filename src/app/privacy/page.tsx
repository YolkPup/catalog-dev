import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
    title: 'Privacy Policy — Catalog',
    description: 'How Catalog handles your data and privacy.',
}

export default function PrivacyPage() {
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
                <h1 className="text-4xl font-black tracking-tight mb-2">Privacy Policy</h1>
                <p className="text-sm text-gray-400 mb-10">Last updated: {new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</p>

                <div className="prose dark:prose-invert prose-gray max-w-none space-y-6 text-gray-600 dark:text-gray-300 text-[15px] leading-relaxed">
                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-8 mb-3">1. Information We Collect</h2>
                        <p>When you use Catalog, we collect the following information:</p>
                        <ul className="list-disc pl-6 space-y-1.5">
                            <li><strong>Account Information:</strong> Email address, name, and profile details provided during signup.</li>
                            <li><strong>Wardrobe Data:</strong> Images of your clothing items and their AI-generated metadata (type, color, style, etc.).</li>
                            <li><strong>Usage Data:</strong> How you interact with the app, including outfit generations and classifications used.</li>
                            <li><strong>Payment Information:</strong> Subscription and billing data processed securely through Razorpay. We do not store your card details.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-8 mb-3">2. How We Use Your Information</h2>
                        <ul className="list-disc pl-6 space-y-1.5">
                            <li>To provide AI-powered wardrobe management and outfit generation services.</li>
                            <li>To process your subscription and payments.</li>
                            <li>To improve our AI models and service quality.</li>
                            <li>To communicate account-related updates and support.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-8 mb-3">3. Third-Party Services</h2>
                        <p>We use the following third-party services:</p>
                        <ul className="list-disc pl-6 space-y-1.5">
                            <li><strong>Supabase:</strong> For authentication, database, and file storage.</li>
                            <li><strong>OpenAI:</strong> For AI classification and outfit generation. Your clothing images may be processed by OpenAI&apos;s vision API.</li>
                            <li><strong>Razorpay:</strong> For secure payment processing.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-8 mb-3">4. Data Security</h2>
                        <p>We implement industry-standard security measures including encrypted connections (HTTPS), secure authentication, and row-level security on our database to ensure your data is protected.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-8 mb-3">5. Your Rights</h2>
                        <p>You have the right to:</p>
                        <ul className="list-disc pl-6 space-y-1.5">
                            <li>Access, update, or delete your personal data.</li>
                            <li>Delete your account and all associated data at any time.</li>
                            <li>Export your wardrobe data.</li>
                            <li>Opt out of non-essential communications.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-8 mb-3">6. Contact Us</h2>
                        <p>For any privacy-related questions or concerns, please contact us at <strong>support@catalog.app</strong>.</p>
                    </section>
                </div>
            </div>
        </div>
    )
}
