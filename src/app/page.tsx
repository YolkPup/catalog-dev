import Link from 'next/link'

export default function LandingPage() {
    return (
        <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F19] text-gray-900 dark:text-white overflow-x-hidden">
            {/* ========== NAVBAR ========== */}
            <nav className="fixed top-0 w-full z-50 bg-white/80 dark:bg-[#0B0F19]/80 backdrop-blur-xl border-b border-gray-200 dark:border-white/5">
                <div className="max-w-6xl mx-auto flex items-center justify-between px-6 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/20">
                            <span className="material-symbols-outlined text-[18px]">checkroom</span>
                        </div>
                        <span className="text-lg font-bold tracking-tight">CATALOG</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <Link
                            href="/login"
                            className="px-5 py-2.5 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
                        >
                            Sign In
                        </Link>
                        <Link
                            href="/onboarding-start"
                            className="px-5 py-2.5 text-sm font-bold text-white bg-primary hover:bg-blue-700 rounded-xl shadow-lg shadow-primary/25 transition-all"
                        >
                            Get Started
                        </Link>
                    </div>
                </div>
            </nav>

            {/* ========== HERO ========== */}
            <section className="relative pt-32 pb-20 px-6 overflow-hidden">
                {/* Background effects */}
                <div className="absolute inset-0 bg-gradient-to-b from-blue-50/50 via-transparent to-transparent dark:from-blue-950/20" />
                <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[800px] h-[600px] rounded-full bg-gradient-to-br from-blue-500/10 to-indigo-500/10 blur-[100px] pointer-events-none" />
                <div className="absolute top-40 -right-20 w-72 h-72 rounded-full bg-primary/5 blur-[80px] animate-pulse pointer-events-none" />
                <div className="absolute top-60 -left-20 w-64 h-64 rounded-full bg-indigo-500/5 blur-[70px] animate-pulse pointer-events-none" style={{ animationDelay: '2s' }} />

                <div className="relative z-10 max-w-4xl mx-auto text-center">
                    {/* Badge */}
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 dark:bg-primary/20 border border-primary/20 mb-8">
                        <span className="material-symbols-outlined text-primary text-sm">auto_awesome</span>
                        <span className="text-xs font-bold text-primary uppercase tracking-widest">AI-Powered Wardrobe</span>
                    </div>

                    <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black leading-[1.1] tracking-tight mb-6">
                        Your closet,{' '}
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-indigo-500 to-violet-500">
                            reimagined
                        </span>
                    </h1>

                    <p className="text-lg sm:text-xl text-gray-500 dark:text-gray-400 max-w-2xl mx-auto mb-10 leading-relaxed">
                        Catalog uses AI to organize your wardrobe, classify every piece,
                        and generate perfect outfits for any occasion — in seconds.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <Link
                            href="/onboarding-start"
                            className="group flex items-center gap-2 px-8 py-4 text-lg font-bold text-white bg-primary hover:bg-blue-700 rounded-2xl shadow-xl shadow-primary/25 transition-all hover:shadow-primary/40 hover:-translate-y-0.5"
                        >
                            Start for Free
                            <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">arrow_forward</span>
                        </Link>
                        <Link
                            href="/login"
                            className="flex items-center gap-2 px-8 py-4 text-lg font-semibold text-gray-600 dark:text-gray-300 bg-white dark:bg-white/5 hover:bg-gray-50 dark:hover:bg-white/10 rounded-2xl border border-gray-200 dark:border-white/10 transition-all"
                        >
                            <span className="material-symbols-outlined text-xl">login</span>
                            Sign In
                        </Link>
                    </div>
                </div>
            </section>

            {/* ========== FEATURES ========== */}
            <section className="py-24 px-6">
                <div className="max-w-6xl mx-auto">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-4">
                            Everything you need to{' '}
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-indigo-500">dress smarter</span>
                        </h2>
                        <p className="text-gray-500 dark:text-gray-400 max-w-lg mx-auto">
                            Powered by AI, designed for working professionals who value their time.
                        </p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-6">
                        {/* Feature 1 */}
                        <div className="group relative bg-white dark:bg-[#131B2F] rounded-3xl p-8 border border-gray-200 dark:border-white/5 shadow-sm hover:shadow-xl hover:shadow-blue-500/5 transition-all hover:-translate-y-1 overflow-hidden">
                            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                            <div className="relative z-10">
                                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-500/10 text-blue-500 mb-6 group-hover:scale-110 transition-transform">
                                    <span className="material-symbols-outlined text-3xl">photo_camera</span>
                                </div>
                                <h3 className="text-xl font-bold mb-3">AI Classification</h3>
                                <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
                                    Snap a photo or upload an image. AI instantly identifies the type, color, season, material, and occasion.
                                </p>
                            </div>
                        </div>

                        {/* Feature 2 */}
                        <div className="group relative bg-white dark:bg-[#131B2F] rounded-3xl p-8 border border-gray-200 dark:border-white/5 shadow-sm hover:shadow-xl hover:shadow-indigo-500/5 transition-all hover:-translate-y-1 overflow-hidden">
                            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                            <div className="relative z-10">
                                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-500 mb-6 group-hover:scale-110 transition-transform">
                                    <span className="material-symbols-outlined text-3xl">auto_fix_high</span>
                                </div>
                                <h3 className="text-xl font-bold mb-3">Outfit Generator</h3>
                                <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
                                    Tell it the occasion — work, date, gym — and AI curates complete outfits from your actual wardrobe.
                                </p>
                            </div>
                        </div>

                        {/* Feature 3 */}
                        <div className="group relative bg-white dark:bg-[#131B2F] rounded-3xl p-8 border border-gray-200 dark:border-white/5 shadow-sm hover:shadow-xl hover:shadow-violet-500/5 transition-all hover:-translate-y-1 overflow-hidden">
                            <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                            <div className="relative z-10">
                                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 dark:bg-violet-500/10 text-violet-500 mb-6 group-hover:scale-110 transition-transform">
                                    <span className="material-symbols-outlined text-3xl">checkroom</span>
                                </div>
                                <h3 className="text-xl font-bold mb-3">Digital Wardrobe</h3>
                                <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
                                    Your entire closet, digitized. Filter by category, color, season, or favourites — always know what you own.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ========== HOW IT WORKS ========== */}
            <section className="py-24 px-6 bg-gray-50/50 dark:bg-white/[0.02]">
                <div className="max-w-5xl mx-auto">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-4">
                            Get dressed in <span className="text-primary">3 steps</span>
                        </h2>
                    </div>

                    <div className="grid md:grid-cols-3 gap-8">
                        {[
                            { step: '01', icon: 'add_a_photo', title: 'Upload', desc: 'Take a photo or pick from your gallery. AI handles the rest.' },
                            { step: '02', icon: 'auto_awesome', title: 'Generate', desc: 'Pick an occasion and get curated outfit suggestions instantly.' },
                            { step: '03', icon: 'bookmark', title: 'Save & Wear', desc: 'Save your favourite looks and build a rotation you love.' },
                        ].map((item) => (
                            <div key={item.step} className="text-center">
                                <div className="relative mx-auto mb-6">
                                    <div className="flex h-20 w-20 mx-auto items-center justify-center rounded-3xl bg-white dark:bg-[#131B2F] border border-gray-200 dark:border-white/10 shadow-lg">
                                        <span className="material-symbols-outlined text-primary text-4xl">{item.icon}</span>
                                    </div>
                                    <span className="absolute -top-2 -right-2 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white text-xs font-bold shadow-lg shadow-primary/30">
                                        {item.step}
                                    </span>
                                </div>
                                <h3 className="text-lg font-bold mb-2">{item.title}</h3>
                                <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed max-w-xs mx-auto">{item.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ========== CTA ========== */}
            <section className="py-24 px-6">
                <div className="max-w-3xl mx-auto text-center">
                    <div className="bg-gradient-to-br from-[#0f172a] via-[#1e3a5f] to-[#144bb8] rounded-[2.5rem] px-8 sm:px-16 py-16 relative overflow-hidden">
                        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay" />
                        <div className="absolute -top-20 -right-10 w-64 h-64 rounded-full bg-indigo-500/20 blur-[60px] animate-pulse" />
                        <div className="absolute top-20 -left-20 w-56 h-56 rounded-full bg-blue-500/20 blur-[50px] animate-pulse" style={{ animationDelay: '2s' }} />

                        <div className="relative z-10">
                            <h2 className="text-3xl sm:text-4xl font-black text-white mb-4 tracking-tight">
                                Ready to transform your mornings?
                            </h2>
                            <p className="text-white/60 mb-8 max-w-md mx-auto">
                                Join professionals who spend less time deciding what to wear and more time doing what matters.
                            </p>
                            <Link
                                href="/onboarding-start"
                                className="inline-flex items-center gap-2 px-8 py-4 text-lg font-bold text-[#0f172a] bg-white hover:bg-gray-100 rounded-2xl shadow-xl transition-all hover:-translate-y-0.5"
                            >
                                Get Started — It&apos;s Free
                                <span className="material-symbols-outlined">arrow_forward</span>
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* ========== FOOTER ========== */}
            <footer className="border-t border-gray-200 dark:border-white/5 py-8 px-6">
                <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white">
                            <span className="material-symbols-outlined text-[14px]">checkroom</span>
                        </div>
                        <span className="text-sm font-bold tracking-tight">CATALOG</span>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-gray-400">
                        <Link href="/privacy" className="hover:text-gray-600 dark:hover:text-gray-200 transition-colors">Privacy</Link>
                        <Link href="/terms" className="hover:text-gray-600 dark:hover:text-gray-200 transition-colors">Terms</Link>
                        <Link href="/refund" className="hover:text-gray-600 dark:hover:text-gray-200 transition-colors">Refund Policy</Link>
                        <span>&copy; {new Date().getFullYear()} Catalog</span>
                    </div>
                </div>
            </footer>
        </div>
    )
}
