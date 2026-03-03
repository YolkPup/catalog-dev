'use client'

import { supabase } from '../../../lib/supabase'
import { useEffect, useState, useMemo } from 'react'

interface HomeSectionProps {
    user: any
    items: any[]
    setActiveSection: (s: any) => void
    onAddItem: () => void
}

const STYLE_TIPS = [
    { tip: "Layer a structured blazer over a simple tee for instant polish.", icon: "dry_cleaning" },
    { tip: "Match your watch metal to your belt buckle for a cohesive look.", icon: "watch" },
    { tip: "Roll your sleeves to the mid-forearm — it's universally flattering.", icon: "front_hand" },
    { tip: "Monochrome outfits make you look taller and leaner.", icon: "straighten" },
    { tip: "When in doubt, a white sneaker goes with everything.", icon: "steps" },
    { tip: "Dark denim works for both casual and semi-formal settings.", icon: "star" },
    { tip: "Invest in quality basics — they're the backbone of every great outfit.", icon: "diamond" },
    { tip: "Tuck in your shirt to define your waistline and look sharper.", icon: "checkroom" },
]

const GREETINGS: Record<string, string> = {
    morning: "Good morning",
    afternoon: "Good afternoon",
    evening: "Good evening",
}

function getGreeting() {
    const hour = new Date().getHours()
    if (hour < 12) return GREETINGS.morning
    if (hour < 17) return GREETINGS.afternoon
    return GREETINGS.evening
}

export default function HomeSection({ user, items, setActiveSection, onAddItem }: HomeSectionProps) {
    const [profile, setProfile] = useState<any>(null)
    const [savedCount, setSavedCount] = useState(0)
    const [wornCount, setWornCount] = useState(0)

    useEffect(() => {
        const load = async () => {
            const { data: p } = await supabase.from('profiles').select('*').eq('id', user.id).single()
            if (p) setProfile(p)

            const { count: sc } = await supabase.from('saved_outfits').select('*', { count: 'exact', head: true }).eq('user_id', user.id)
            setSavedCount(sc || 0)

            const { count: wc } = await supabase.from('worn_outfits').select('*', { count: 'exact', head: true }).eq('user_id', user.id)
            setWornCount(wc || 0)
        }
        load()
    }, [user])

    const totalItems = items.length
    const favCount = items.filter(item => item.is_favourite).length
    const userName = profile?.name || user.email?.split('@')[0]

    // Random daily tip
    const todaysTip = useMemo(() => {
        const dayIndex = new Date().getDate() % STYLE_TIPS.length
        return STYLE_TIPS[dayIndex]
    }, [])

    // Category breakdown for wardrobe insight
    const categoryBreakdown = useMemo(() => {
        const cats: Record<string, number> = {}
        items.forEach(item => {
            const cat = (item.category || item.type || 'other').toLowerCase()
            cats[cat] = (cats[cat] || 0) + 1
        })
        return Object.entries(cats)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 4)
    }, [items])

    // Top colors
    const topColors = useMemo(() => {
        const colors: Record<string, number> = {}
        items.forEach(item => {
            if (item.color) {
                const c = item.color.toLowerCase()
                colors[c] = (colors[c] || 0) + 1
            }
        })
        return Object.entries(colors)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
    }, [items])

    // Favourite items for showcase
    const favouriteItems = items.filter(item => item.is_favourite).slice(0, 4)

    return (
        <div className="flex flex-col pb-4">
            {/* ========== GRADIENT HERO HEADER ========== */}
            <header className="relative overflow-hidden">
                {/* Background gradient */}
                <div className="absolute inset-0 bg-gradient-to-br from-[#0f172a] via-[#1e3a5f] to-[#144bb8]" />
                <div className="absolute inset-0 shimmer-bg" />

                {/* Decorative orbs */}
                <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-indigo-500/20 blur-3xl float-anim" />
                <div className="absolute bottom-0 -left-10 w-32 h-32 rounded-full bg-blue-400/15 blur-2xl float-anim-d1" />

                <div className="relative z-10 px-5 pt-6 pb-8">
                    {/* Top bar */}
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-3">
                            <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/15 backdrop-blur-md text-white font-bold text-lg ring-2 ring-white/20">
                                {profile?.name ? profile.name.charAt(0).toUpperCase() : user.email?.charAt(0).toUpperCase()}
                            </div>
                            <div>
                                <p className="text-white/60 text-xs font-medium">{getGreeting()}</p>
                                <h2 className="text-white text-lg font-bold leading-tight tracking-tight">{userName}</h2>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <button className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 backdrop-blur-md border border-white/10">
                                <span className="material-symbols-outlined text-white/80 text-xl">notifications</span>
                            </button>
                            <button
                                onClick={() => setActiveSection('profile')}
                                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 backdrop-blur-md border border-white/10"
                            >
                                <span className="material-symbols-outlined text-white/80 text-xl">settings</span>
                            </button>
                        </div>
                    </div>

                    {/* Hero title */}
                    <div className="mb-6">
                        <h1 className="text-white text-2xl font-extrabold tracking-tight leading-snug">
                            Your Style,<br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-300 via-indigo-300 to-pink-300">
                                Elevated by AI
                            </span>
                        </h1>
                    </div>

                    {/* Stats row */}
                    <div className="grid grid-cols-4 gap-2">
                        {[
                            { value: totalItems, label: 'Items', icon: 'checkroom', color: 'from-blue-500/20 to-blue-600/20' },
                            { value: favCount, label: 'Faves', icon: 'favorite', color: 'from-pink-500/20 to-rose-600/20' },
                            { value: savedCount, label: 'Outfits', icon: 'bookmark', color: 'from-indigo-500/20 to-purple-600/20' },
                            { value: wornCount, label: 'Worn', icon: 'history', color: 'from-emerald-500/20 to-teal-600/20' },
                        ].map((stat, i) => (
                            <div
                                key={stat.label}
                                className={`flex flex-col items-center gap-1 p-3 rounded-2xl bg-gradient-to-b ${stat.color} backdrop-blur-md border border-white/10 fade-up`}
                                style={{ animationDelay: `${i * 0.1}s` }}
                            >
                                <span className="material-symbols-outlined text-white/70 text-lg fill-icon">{stat.icon}</span>
                                <p className="text-white text-xl font-bold">{stat.value}</p>
                                <p className="text-white/50 text-[10px] font-semibold uppercase tracking-wider">{stat.label}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </header>

            {/* ========== QUICK ACTIONS ========== */}
            <section className="px-4 -mt-3">
                <div className="grid grid-cols-2 gap-3">
                    <button
                        onClick={onAddItem}
                        className="card-glow flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm border border-gray-100 active:scale-95 transition-transform"
                    >
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/25">
                            <span className="material-symbols-outlined text-[22px]">add_circle</span>
                        </div>
                        <div className="text-left">
                            <h3 className="text-sm font-bold">Add Item</h3>
                            <p className="text-[10px] text-gray-400 font-medium">Snap or upload</p>
                        </div>
                    </button>
                    <button
                        onClick={() => setActiveSection('generate')}
                        className="card-glow flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm border border-gray-100 active:scale-95 transition-transform"
                    >
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 text-white shadow-lg shadow-pink-500/25">
                            <span className="material-symbols-outlined text-[22px]">auto_fix_high</span>
                        </div>
                        <div className="text-left">
                            <h3 className="text-sm font-bold">Get Styled</h3>
                            <p className="text-[10px] text-gray-400 font-medium">AI suggestions</p>
                        </div>
                    </button>
                </div>
            </section>

            {/* ========== DAILY STYLE TIP ========== */}
            <section className="px-4 pt-6 fade-up fade-up-d1">
                <div className="gradient-border rounded-2xl bg-white p-4 overflow-hidden">
                    <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white float-anim">
                            <span className="material-symbols-outlined text-xl">{todaysTip.icon}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                                <h3 className="text-xs font-bold text-amber-600 uppercase tracking-wider">Daily Style Tip</h3>
                                <span className="text-[10px] text-gray-300">✦</span>
                            </div>
                            <p className="text-sm text-gray-600 leading-relaxed italic">&ldquo;{todaysTip.tip}&rdquo;</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* ========== WARDROBE INSIGHTS ========== */}
            {categoryBreakdown.length > 0 && (
                <section className="px-4 pt-6 fade-up fade-up-d2">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-base font-bold tracking-tight">Wardrobe Breakdown</h3>
                        <button onClick={() => setActiveSection('wardrobe')} className="text-primary text-xs font-bold">
                            View All →
                        </button>
                    </div>
                    <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm space-y-3">
                        {categoryBreakdown.map(([cat, count], i) => {
                            const percentage = Math.round((count / totalItems) * 100)
                            const colors = [
                                'from-blue-500 to-indigo-500',
                                'from-pink-500 to-rose-500',
                                'from-emerald-500 to-teal-500',
                                'from-amber-500 to-orange-500',
                            ]
                            return (
                                <div key={cat} className="flex items-center gap-3">
                                    <p className="text-xs font-semibold text-gray-500 w-20 capitalize truncate">{cat}</p>
                                    <div className="flex-1 h-2.5 rounded-full bg-gray-100 overflow-hidden">
                                        <div
                                            className={`h-full rounded-full bg-gradient-to-r ${colors[i % colors.length]} transition-all duration-1000`}
                                            style={{ width: `${percentage}%` }}
                                        />
                                    </div>
                                    <p className="text-xs font-bold text-gray-400 w-8 text-right">{count}</p>
                                </div>
                            )
                        })}
                    </div>
                </section>
            )}

            {/* ========== TOP COLORS ========== */}
            {topColors.length > 0 && (
                <section className="px-4 pt-6 fade-up fade-up-d3">
                    <h3 className="text-base font-bold tracking-tight mb-3">Your Color Palette</h3>
                    <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                        {topColors.map(([color, count]) => (
                            <div
                                key={color}
                                className="card-glow flex flex-col items-center gap-2 shrink-0 bg-white rounded-2xl p-3 px-5 border border-gray-100 shadow-sm"
                            >
                                <div
                                    className="w-8 h-8 rounded-full border-2 border-white shadow-md"
                                    style={{ backgroundColor: getColorHex(color) }}
                                />
                                <p className="text-[11px] font-bold capitalize">{color}</p>
                                <p className="text-[10px] text-gray-400 font-medium">{count} items</p>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* ========== FAVOURITE SHOWCASE ========== */}
            {favouriteItems.length > 0 && (
                <section className="px-4 pt-6">
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-red-400 text-lg fill-icon">favorite</span>
                            <h3 className="text-base font-bold tracking-tight">Your Favourites</h3>
                        </div>
                        <button onClick={() => setActiveSection('wardrobe')} className="text-primary text-xs font-bold">
                            See All →
                        </button>
                    </div>
                    <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                        {favouriteItems.map((item) => (
                            <div key={item.id} className="min-w-[120px] flex flex-col gap-2 shrink-0">
                                <div className="h-[150px] w-full rounded-2xl bg-white overflow-hidden border border-gray-100 shadow-sm relative group">
                                    {item.signedUrl ? (
                                        <img className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" src={item.signedUrl} alt={item.subcategory || 'item'} />
                                    ) : (
                                        <div className="h-full w-full flex items-center justify-center bg-gray-100">
                                            <span className="material-symbols-outlined text-gray-300 text-4xl">image</span>
                                        </div>
                                    )}
                                    <div className="absolute top-2 right-2">
                                        <span className="material-symbols-outlined text-red-400 text-lg fill-icon drop-shadow-md">favorite</span>
                                    </div>
                                </div>
                                <p className="text-xs font-semibold truncate capitalize px-1">{item.subcategory || item.category || item.type || 'Item'}</p>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* ========== EXPLORE MORE ========== */}
            <section className="px-4 pt-6 pb-2">
                <div className="grid grid-cols-2 gap-3">
                    <button
                        onClick={() => setActiveSection('saved')}
                        className="card-glow flex flex-col items-center gap-2 rounded-2xl bg-white p-5 border border-gray-100 shadow-sm active:scale-95 transition-transform"
                    >
                        <span className="material-symbols-outlined text-indigo-500 text-2xl">bookmark</span>
                        <p className="text-xs font-bold">Saved Outfits</p>
                        <p className="text-[10px] text-gray-400">{savedCount} sets</p>
                    </button>
                    <button
                        onClick={() => setActiveSection('saved')}
                        className="card-glow flex flex-col items-center gap-2 rounded-2xl bg-white p-5 border border-gray-100 shadow-sm active:scale-95 transition-transform"
                    >
                        <span className="material-symbols-outlined text-emerald-500 text-2xl">history</span>
                        <p className="text-xs font-bold">Outfit History</p>
                        <p className="text-[10px] text-gray-400">{wornCount} worn</p>
                    </button>
                </div>
            </section>

            {/* ========== EMPTY STATE ========== */}
            {items.length === 0 && (
                <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center mb-6 float-anim">
                        <span className="material-symbols-outlined text-white text-4xl">checkroom</span>
                    </div>
                    <h3 className="text-xl font-bold text-gray-700 mb-2">Your wardrobe awaits</h3>
                    <p className="text-gray-400 text-sm mb-6 max-w-[260px]">Add your first clothing item and let AI transform how you dress.</p>
                    <button
                        onClick={onAddItem}
                        className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-8 py-3.5 rounded-2xl font-bold shadow-lg shadow-blue-500/30 active:scale-95 transition-transform"
                    >
                        Add Your First Item
                    </button>
                </div>
            )}
        </div>
    )
}

/** Maps common color names to hex values for the palette display */
function getColorHex(colorName: string): string {
    const map: Record<string, string> = {
        black: '#1a1a1a', white: '#f5f5f5', red: '#ef4444', blue: '#3b82f6',
        navy: '#1e3a5f', green: '#22c55e', yellow: '#eab308', orange: '#f97316',
        pink: '#ec4899', purple: '#a855f7', brown: '#92400e', grey: '#9ca3af',
        gray: '#9ca3af', beige: '#d4c5a9', cream: '#fffdd0', maroon: '#800000',
        teal: '#14b8a6', olive: '#84cc16', tan: '#d2b48c', coral: '#ff7f7f',
        lavender: '#a78bfa', burgundy: '#800020', khaki: '#c3b091', silver: '#c0c0c0',
        gold: '#fbbf24', charcoal: '#374151', ivory: '#fffff0', indigo: '#6366f1',
        cyan: '#06b6d4', magenta: '#d946ef', peach: '#fcc89b',
        'light blue': '#93c5fd', 'dark blue': '#1e40af', 'dark green': '#166534',
        'light grey': '#d1d5db', 'light gray': '#d1d5db',
    }
    return map[colorName.toLowerCase()] || '#9ca3af'
}
