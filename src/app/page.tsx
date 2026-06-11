import Link from 'next/link'

const FEATURES = [
    {
        icon: 'photo_camera',
        title: 'Classify every piece',
        body: 'Upload once and Catalogg records category, color, season, occasion, and practical styling metadata.',
    },
    {
        icon: 'auto_fix_high',
        title: 'Generate wearable looks',
        body: 'Pick an occasion and get outfit combinations from the wardrobe you actually own.',
    },
    {
        icon: 'bookmark',
        title: 'Build your rotation',
        body: 'Save looks, track what you wore, and make your closet easier to use every week.',
    },
]

const MOCK_ITEMS = [
    { name: 'Ivory Linen Shirt', type: 'Top', tone: 'bg-[#f3eee7]' },
    { name: 'Tailored Navy Trouser', type: 'Bottom', tone: 'bg-[#1f2937]' },
    { name: 'Tan Leather Loafer', type: 'Shoes', tone: 'bg-[#a56c43]' },
]

const PREVIEW_STATS = [
    { label: 'Match', value: '92%' },
    { label: 'Formality', value: 'Smart' },
    { label: 'Palette', value: 'Neutral' },
]

export default function LandingPage() {
    return (
        <div
            className="isolate min-h-screen overflow-x-hidden bg-[#f7f4ef] text-[#171412]"
            style={{ colorScheme: 'light' }}
        >
            <nav className="fixed top-0 z-50 w-full border-b border-[#e7ddd3] bg-[#fffaf4]">
                <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
                    <Link href="/" className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#14110f] text-[#fffaf4] shadow-sm">
                            <span className="material-symbols-outlined text-[18px]">checkroom</span>
                        </div>
                        <div>
                            <span className="block text-base font-extrabold tracking-tight">Catalogg</span>
                            <span className="block text-[10px] font-bold uppercase tracking-[0.22em] text-[#8a7d70]">AI Wardrobe</span>
                        </div>
                    </Link>
                    <div className="flex items-center gap-2">
                        <Link
                            href="/login"
                            className="px-4 py-2.5 text-sm font-bold text-[#5f564e] transition-colors hover:text-[#171412]"
                        >
                            Sign In
                        </Link>
                        <Link
                            href="/onboarding-start"
                            className="bg-[#14110f] text-[#fffaf4] shadow-[0_16px_32px_rgba(20,17,15,0.18)] hover:bg-[#2b241f] rounded-xl px-5 py-2.5 text-sm font-extrabold transition-colors"
                        >
                            Start Free
                        </Link>
                    </div>
                </div>
            </nav>

            <main>
                <section className="relative min-h-[92vh] px-5 pb-10 pt-28">
                    <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[0.92fr_1.08fr]">
                        <div className="max-w-2xl">
                            <div className="border border-[#d9c4a1] bg-[#fffaf4] text-[#7a513b] mb-6 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold uppercase tracking-[0.18em]">
                                <span className="material-symbols-outlined text-[16px]">verified</span>
                                Soft-launch ready wardrobe intelligence
                            </div>
                            <h1 className="max-w-3xl text-5xl font-black leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
                                Your closet, finally working like a stylist.
                            </h1>
                            <p className="mt-6 max-w-xl text-base font-medium leading-8 text-[#675d54] sm:text-lg">
                                Catalogg turns your real wardrobe into a searchable, outfit-ready system. Add items, let AI classify them, and get dressed with more confidence.
                            </p>
                            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                                <Link
                                    href="/onboarding-start"
                                    className="bg-[#14110f] text-[#fffaf4] shadow-[0_16px_32px_rgba(20,17,15,0.18)] hover:bg-[#2b241f] inline-flex items-center justify-center gap-2 rounded-2xl px-7 py-4 text-base font-extrabold transition-colors"
                                >
                                    Build my wardrobe
                                    <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
                                </Link>
                                <Link
                                    href="/login"
                                    className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#ded3c7] bg-white px-7 py-4 text-base font-extrabold text-[#332b25] transition-colors hover:bg-[#fffaf4]"
                                >
                                    <span className="material-symbols-outlined text-[20px]">login</span>
                                    I already have an account
                                </Link>
                            </div>
                            <div className="mt-8 grid max-w-lg grid-cols-3 gap-3 text-center">
                                {[
                                    ['AI', 'classification'],
                                    ['Occasion', 'styling'],
                                    ['PWA', 'installable'],
                                ].map(([value, label]) => (
                                    <div key={label} className="rounded-2xl border border-[#e7ddd3] bg-white px-3 py-4">
                                        <p className="text-lg font-black">{value}</p>
                                        <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#8a7d70]">{label}</p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="relative mx-auto w-full max-w-[560px]">
                            <div className="border border-[#e7ddd3] bg-[#fffaf4] shadow-[0_24px_80px_rgba(53,40,30,0.08)] rounded-[2rem] p-4 sm:p-5">
                                <div className="overflow-hidden rounded-[1.5rem] border border-[#e5dbd0] bg-[#fbf7f1]">
                                    <div className="flex items-center justify-between border-b border-[#e5dbd0] bg-white px-4 py-3">
                                        <div>
                                            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#8a7d70]">Today&apos;s edit</p>
                                            <h2 className="text-lg font-black">Work Dinner</h2>
                                        </div>
                                        <span className="rounded-full bg-[#14110f] px-3 py-1.5 text-xs font-extrabold text-[#fffaf4]">Ready</span>
                                    </div>
                                    <div className="grid gap-4 p-4 sm:grid-cols-[0.86fr_1fr]">
                                        <div className="relative min-h-[360px] overflow-hidden rounded-[1.25rem] border border-[#ded3c7] bg-[linear-gradient(180deg,#eee7de_0%,#f9f4ed_60%,#d9cec2_100%)] p-4">
                                            <div className="rounded-2xl border border-[#eadfd4] bg-white p-4 shadow-[0_18px_45px_rgba(53,40,30,0.08)]">
                                                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#8a7d70]">Outfit Board</p>
                                                <div className="mt-4 space-y-3">
                                                    {MOCK_ITEMS.map((item) => (
                                                        <div key={item.name} className="flex items-center gap-3 rounded-xl border border-[#eadfd4] bg-[#fffaf4] p-3">
                                                            <div className={`h-10 w-10 rounded-lg border border-black/5 ${item.tone}`} />
                                                            <div className="min-w-0">
                                                                <p className="truncate text-xs font-extrabold text-[#332b25]">{item.name}</p>
                                                                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8a7d70]">{item.type}</p>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                            <div className="mt-4 grid grid-cols-3 gap-2">
                                                {PREVIEW_STATS.map((stat) => (
                                                    <div key={stat.label} className="rounded-2xl border border-[#eadfd4] bg-white px-3 py-4 text-center">
                                                        <p className="text-sm font-black text-[#332b25]">{stat.value}</p>
                                                        <p className="mt-1 text-[9px] font-black uppercase tracking-[0.14em] text-[#8a7d70]">{stat.label}</p>
                                                    </div>
                                                ))}
                                            </div>
                                            <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-[#eadfd4] bg-[#fffaf4] p-4">
                                                <div className="mb-3 h-2 rounded-full bg-[#14110f]" />
                                                <div className="h-2 w-2/3 rounded-full bg-[#cbb8a4]" />
                                            </div>
                                            <div className="absolute left-4 top-4 rounded-full bg-white px-3 py-1.5 text-xs font-extrabold text-[#332b25] shadow-sm">
                                                Look 01
                                            </div>
                                        </div>
                                        <div className="flex flex-col justify-between gap-4">
                                            <div className="space-y-3">
                                                {MOCK_ITEMS.map((item) => (
                                                    <div key={item.name} className="flex items-center gap-3 rounded-2xl border border-[#eadfd4] bg-white p-3">
                                                        <div className={`h-12 w-12 rounded-xl border border-black/5 ${item.tone}`} />
                                                        <div className="min-w-0">
                                                            <p className="truncate text-sm font-extrabold">{item.name}</p>
                                                            <p className="text-xs font-semibold text-[#8a7d70]">{item.type}</p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                            <div className="rounded-2xl bg-[#f4ece3] p-4">
                                                <p className="text-sm font-bold leading-6 text-[#5b5048]">
                                                    Clean contrast, warm leather, and tailored proportions. Polished without feeling overdressed.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="px-5 py-16">
                    <div className="mx-auto max-w-6xl">
                        <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                            <div>
                                <p className="text-xs font-black uppercase tracking-[0.22em] text-[#9a6b43]">Core workflow</p>
                                <h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Quiet power for everyday dressing.</h2>
                            </div>
                            <p className="max-w-md text-sm font-medium leading-6 text-[#756b63]">
                                Built for fast repeated use, not a one-time demo. The app stays focused on your closet and your next outfit.
                            </p>
                        </div>

                        <div className="grid gap-4 md:grid-cols-3">
                            {FEATURES.map((feature) => (
                                <div key={feature.title} className="border border-[#e7ddd3] bg-white shadow-[0_16px_45px_rgba(53,40,30,0.08)] rounded-2xl p-6">
                                    <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-[#f2e8dc] text-[#7a513b]">
                                        <span className="material-symbols-outlined text-[22px]">{feature.icon}</span>
                                    </div>
                                    <h3 className="text-lg font-black">{feature.title}</h3>
                                    <p className="mt-3 text-sm font-medium leading-6 text-[#756b63]">{feature.body}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="px-5 pb-20 pt-8">
                    <div className="mx-auto max-w-4xl rounded-[2rem] bg-[#14110f] px-6 py-12 text-center text-[#fffaf4] sm:px-12">
                        <p className="text-xs font-black uppercase tracking-[0.22em] text-[#d5b780]">Launch plan</p>
                        <h2 className="mx-auto mt-3 max-w-2xl text-3xl font-black tracking-tight sm:text-4xl">
                            Start with the web app. Install it like an app. Learn from real wardrobes.
                        </h2>
                        <p className="mx-auto mt-4 max-w-xl text-sm font-medium leading-7 text-[#c8bfb5]">
                            Catalogg is built as an installable web experience first, so you can launch sooner and iterate before native app stores.
                        </p>
                        <Link
                            href="/onboarding-start"
                            className="mt-8 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#fffaf4] px-7 py-4 text-base font-extrabold text-[#14110f] transition-colors hover:bg-white"
                        >
                            Start styling
                            <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
                        </Link>
                    </div>
                </section>
            </main>

            <footer className="border-t border-[#e7ddd3] px-5 py-8">
                <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-sm sm:flex-row">
                    <div className="flex items-center gap-2 font-extrabold">
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#14110f] text-[#fffaf4]">
                            <span className="material-symbols-outlined text-[14px]">checkroom</span>
                        </div>
                        Catalogg
                    </div>
                    <div className="flex items-center gap-4 text-xs font-bold text-[#8a7d70]">
                        <Link href="/privacy" className="hover:text-[#171412]">Privacy</Link>
                        <Link href="/terms" className="hover:text-[#171412]">Terms</Link>
                        <Link href="/refund" className="hover:text-[#171412]">Refund</Link>
                        <span>&copy; 2026 Catalogg</span>
                    </div>
                </div>
            </footer>
        </div>
    )
}
