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
        <div className="flex flex-col pb-6 bg-slate-50 dark:bg-[#0B0F19] min-h-screen text-slate-800 dark:text-slate-200">
            {/* ========== PREMIUM HERO HEADER ========== */}
            <header className="relative overflow-hidden rounded-b-[2.5rem] shadow-[0_20px_40px_-15px_rgba(20,75,184,0.3)] mb-6">
                {/* Background gradient with mesh effect */}
                <div className="absolute inset-0 bg-white dark:bg-[#020817]" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-indigo-900/40 via-[#020817] to-[#020817]" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,_var(--tw-gradient-stops))] from-blue-900/40 via-transparent to-transparent" />

                {/* Decorative animated orbs for premium feel */}
                <div className="absolute -top-20 -right-10 w-64 h-64 rounded-full bg-indigo-500/20 blur-[60px] animate-pulse" style={{ animationDuration: '4s' }} />
                <div className="absolute top-20 -left-20 w-56 h-56 rounded-full bg-blue-500/20 blur-[50px] animate-pulse" style={{ animationDuration: '6s' }} />
                <div className="absolute bottom-[-10%] right-[10%] w-48 h-48 rounded-full bg-pink-500/10 blur-[40px] float-anim" />

                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay" />

                <div className="relative z-10 px-6 pt-8 pb-10">
                    {/* Top bar with glassmorphism */}
                    <div className="flex items-center justify-between mb-8">
                        <div className="flex items-center gap-3 bg-slate-100 dark:bg-white/5 backdrop-blur-xl rounded-full pr-4 p-1 border border-slate-300 dark:border-white/10 shadow-lg">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-blue-500 to-indigo-500 text-white font-bold text-lg shadow-inner">
                                {profile?.name ? profile.name.charAt(0).toUpperCase() : user.email?.charAt(0).toUpperCase()}
                            </div>
                            <div>
                                <p className="text-slate-900 dark:text-white/60 text-[10px] uppercase tracking-wider font-semibold">{getGreeting()}</p>
                                <h2 className="text-slate-900 dark:text-white/90 text-sm font-bold tracking-wide">{userName}</h2>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <button className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 dark:bg-white/5 backdrop-blur-xl border border-slate-300 dark:border-white/10 text-slate-900 dark:text-white/80 hover:bg-slate-200 dark:bg-white/10 hover:text-slate-900 dark:text-white transition-all shadow-lg active:scale-95">
                                <span className="material-symbols-outlined text-xl">notifications</span>
                            </button>
                            <button
                                onClick={() => setActiveSection('profile')}
                                className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 dark:bg-white/5 backdrop-blur-xl border border-slate-300 dark:border-white/10 text-slate-900 dark:text-white/80 hover:bg-slate-200 dark:bg-white/10 hover:text-slate-900 dark:text-white transition-all shadow-lg active:scale-95"
                            >
                                <span className="material-symbols-outlined text-xl">settings</span>
                            </button>
                        </div>
                    </div>

                    {/* Hero title */}
                    <div className="mb-8 pl-1">
                        <h1 className="text-slate-900 dark:text-white text-3xl sm:text-4xl font-black tracking-tight leading-[1.15]">
                            Evolve Your<br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-300 to-pink-400 drop-shadow-[0_0_15px_rgba(167,139,250,0.3)]">
                                Digital Wardrobe
                            </span>
                        </h1>
                        <p className="text-blue-100/60 text-sm mt-3 font-medium max-w-[280px]">
                            AI-powered styling and organization for the modern individual.
                        </p>
                    </div>

                    {/* Highly stylized Stats row */}
                    <div className="grid grid-cols-4 gap-3">
                        {[
                            { value: totalItems, label: 'Items', icon: 'checkroom', color: 'text-blue-400', bg: 'from-blue-500/10 to-transparent border-blue-500/20', action: () => setActiveSection('wardrobe') },
                            { value: favCount, label: 'Faves', icon: 'favorite', color: 'text-pink-400', bg: 'from-pink-500/10 to-transparent border-pink-500/20', action: () => setActiveSection('wardrobe') },
                            { value: savedCount, label: 'Outfits', icon: 'bookmark', color: 'text-indigo-400', bg: 'from-indigo-500/10 to-transparent border-indigo-500/20', action: () => setActiveSection('saved') },
                            { value: wornCount, label: 'Worn', icon: 'history', color: 'text-emerald-400', bg: 'from-emerald-500/10 to-transparent border-emerald-500/20', action: () => setActiveSection('saved') },
                        ].map((stat, i) => (
                            <button
                                key={stat.label}
                                onClick={stat.action}
                                className={`group flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl bg-gradient-to-b ${stat.bg} bg-slate-100 dark:bg-white/5 backdrop-blur-md border hover:bg-slate-200 dark:bg-white/10 transition-all cursor-pointer shadow-lg active:scale-90 fade-up`}
                                style={{ animationDelay: `${i * 0.1}s` }}
                            >
                                <span className={`material-symbols-outlined text-xl ${stat.color} group-hover:scale-110 transition-transform`}>{stat.icon}</span>
                                <div className="text-center">
                                    <p className="text-slate-900 dark:text-white text-lg font-black leading-none">{stat.value}</p>
                                    <p className="text-slate-900 dark:text-white/40 text-[9px] font-bold uppercase tracking-widest mt-1">{stat.label}</p>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            </header>

            {/* ========== PREMIUM QUICK ACTIONS ========== */}
            <section className="px-5">
                <div className="grid grid-cols-2 gap-4">
                    <button
                        onClick={onAddItem}
                        className="group relative flex flex-col items-start gap-4 rounded-[1.5rem] bg-white dark:bg-[#131B2F] p-5 shadow-[0_8px_30px_rgb(0,0,0,0.5)] border border-slate-200 dark:border-white/5 overflow-hidden active:scale-95 transition-all hover:bg-slate-50 dark:bg-[#1A233A] hover:border-slate-300 dark:border-white/10"
                    >
                        <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-blue-500/10 to-transparent rounded-bl-full -z-10 group-hover:scale-110 transition-transform" />
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-slate-900 dark:text-white shadow-[0_8px_16px_-6px_rgba(59,130,246,0.5)] hover:shadow-blue-500/50 transition-all">
                            <span className="material-symbols-outlined text-2xl font-light">add_circle</span>
                        </div>
                        <div className="text-left z-10">
                            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white group-hover:text-blue-400 transition-colors">Add Item</h3>
                            <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium mt-0.5">Digitize your clothing</p>
                        </div>
                    </button>
                    <button
                        onClick={() => setActiveSection('generate')}
                        className="group relative flex flex-col items-start gap-4 rounded-[1.5rem] bg-white dark:bg-[#131B2F] p-5 shadow-[0_8px_30px_rgb(0,0,0,0.5)] border border-slate-200 dark:border-white/5 overflow-hidden active:scale-95 transition-all hover:bg-slate-50 dark:bg-[#1A233A] hover:border-slate-300 dark:border-white/10"
                    >
                        <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-pink-500/10 to-transparent rounded-bl-full -z-10 group-hover:scale-110 transition-transform" />
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500 to-rose-600 text-slate-900 dark:text-white shadow-[0_8px_16px_-6px_rgba(236,72,153,0.5)] hover:shadow-pink-500/50 transition-all">
                            <span className="material-symbols-outlined text-2xl font-light">auto_fix_high</span>
                        </div>
                        <div className="text-left z-10">
                            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white group-hover:text-pink-400 transition-colors">Get Styled</h3>
                            <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium mt-0.5">AI outfit suggestions</p>
                        </div>
                    </button>
                </div>
            </section>

            {/* ========== PREMIUM DAILY STYLE TIP ========== */}
            <section className="px-5 pt-8 fade-up fade-up-d1">
                <div className="relative rounded-[1.5rem] bg-gradient-to-br from-gray-900 to-gray-800 p-5 overflow-hidden shadow-[0_10px_30px_rgb(0,0,0,0.15)] group">
                    {/* Decorative background element for tip card */}
                    <div className="absolute -right-6 -bottom-6 text-slate-900 dark:text-white/5 rotate-[-15deg] group-hover:rotate-[-5deg] transition-transform duration-700 pointer-events-none">
                        <span className="material-symbols-outlined text-[140px] leading-none">{todaysTip.icon}</span>
                    </div>

                    <div className="relative flex items-start gap-4 z-10">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-900 dark:text-white shadow-[0_8px_16px_-6px_rgba(245,158,11,0.5)] float-anim">
                            <span className="material-symbols-outlined text-[22px]">{todaysTip.icon}</span>
                        </div>
                        <div className="flex-1 min-w-0 pt-0.5">
                            <div className="flex items-center gap-2 mb-1.5">
                                <h3 className="text-[11px] font-black text-amber-400 uppercase tracking-widest">Fashion Insight</h3>
                            </div>
                            <p className="text-sm text-slate-900 dark:text-white/90 leading-relaxed font-medium">"{todaysTip.tip}"</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* ========== PREMIUM WARDROBE INSIGHTS ========== */}
            {categoryBreakdown.length > 0 && (
                <section className="px-5 pt-8 fade-up fade-up-d2">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-[17px] font-extrabold tracking-tight text-slate-900 dark:text-white">Wardrobe Breakdown</h3>
                        <button onClick={() => setActiveSection('wardrobe')} className="flex items-center gap-1 text-indigo-400 text-xs font-bold hover:text-indigo-300 transition-colors bg-indigo-500/10 px-3 py-1.5 rounded-full border border-indigo-500/20">
                            View All <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                        </button>
                    </div>
                    <div className="bg-white dark:bg-[#131B2F] rounded-[1.5rem] p-5 shadow-[0_8px_30px_rgb(0,0,0,0.5)] border border-slate-200 dark:border-white/5 space-y-4 relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-white/5 to-transparent rounded-bl-[100px] -z-10" />
                        {categoryBreakdown.map(([cat, count], i) => {
                            const percentage = Math.round((count / totalItems) * 100)
                            const colors = [
                                'from-blue-500 to-indigo-500 shadow-[0_0_15px_rgba(59,130,246,0.5)]',
                                'from-pink-500 to-rose-500 shadow-[0_0_15px_rgba(236,72,153,0.5)]',
                                'from-emerald-500 to-teal-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]',
                                'from-amber-500 to-orange-500 shadow-[0_0_15px_rgba(245,158,11,0.5)]',
                            ]
                            return (
                                <div key={cat} className="group flex items-center gap-3">
                                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300 w-24 capitalize truncate group-hover:text-slate-900 dark:text-white transition-colors">{cat}</p>
                                    <div className="flex-1 h-2 rounded-full bg-slate-50 dark:bg-[#0B0F19] overflow-hidden border border-slate-200 dark:border-white/5">
                                        <div
                                            className={`h-full rounded-full bg-gradient-to-r ${colors[i % colors.length]} relative overflow-hidden transition-all duration-1000 group-hover:brightness-125`}
                                            style={{ width: `${percentage}%` }}
                                        >
                                            <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.3)_50%,transparent_75%)] bg-[length:250%_250%] animate-shimmer" />
                                        </div>
                                    </div>
                                    <p className="text-xs font-black text-slate-600 dark:text-slate-400 w-8 text-right bg-slate-50 dark:bg-[#0B0F19] rounded-md py-1 border border-slate-200 dark:border-white/5">{count}</p>
                                </div>
                            )
                        })}
                    </div>
                </section>
            )}

            {/* ========== PREMIUM TOP COLORS ========== */}
            {topColors.length > 0 && (
                <section className="px-5 pt-8 fade-up fade-up-d3">
                    <h3 className="text-[17px] font-extrabold tracking-tight text-slate-900 dark:text-white mb-4">Color Palette</h3>
                    <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 px-1 -mx-1">
                        {topColors.map(([color, count]) => (
                            <div
                                key={color}
                                className="group flex flex-col items-center gap-2.5 shrink-0 bg-white dark:bg-[#131B2F] rounded-2xl p-4 px-5 border border-slate-200 dark:border-white/5 shadow-[0_8px_20px_rgb(0,0,0,0.3)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.6)] hover:bg-slate-50 dark:bg-[#1A233A] hover:border-slate-300 dark:border-white/10 hover:-translate-y-1 transition-all cursor-pointer min-w-[90px]"
                            >
                                <div
                                    className="w-10 h-10 rounded-full shadow-[inset_0_2px_4px_rgba(255,255,255,0.1),0_4px_15px_rgba(0,0,0,0.5)] ring-2 ring-white/10 group-hover:ring-white/30 transition-all"
                                    style={{ backgroundColor: getColorHex(color) }}
                                />
                                <div className="text-center">
                                    <p className="text-[12px] font-extrabold text-slate-900 dark:text-white capitalize">{color}</p>
                                    <p className="text-[10px] text-slate-600 dark:text-slate-400 font-semibold mt-0.5">{count} pcs</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* ========== PREMIUM FAVOURITE SHOWCASE ========== */}
            {favouriteItems.length > 0 && (
                <section className="px-5 pt-8">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <div className="bg-pink-500/10 p-1.5 rounded-lg border border-pink-500/20">
                                <span className="material-symbols-outlined text-pink-400 text-[18px] fill-icon drop-shadow-[0_0_8px_rgba(236,72,153,0.5)]">favorite</span>
                            </div>
                            <h3 className="text-[17px] font-extrabold tracking-tight text-slate-900 dark:text-white">Your Favourites</h3>
                        </div>
                        <button onClick={() => setActiveSection('wardrobe')} className="flex items-center gap-1 text-pink-400 text-xs font-bold hover:text-pink-300 transition-colors">
                            See All
                        </button>
                    </div>
                    <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2 px-1 -mx-1">
                        {favouriteItems.map((item) => (
                            <div key={item.id} className="min-w-[130px] flex flex-col gap-2 shrink-0 group">
                                <div className="h-[160px] w-full rounded-[1.25rem] bg-white dark:bg-[#131B2F] overflow-hidden border border-slate-200 dark:border-white/5 shadow-[0_8px_20px_rgb(0,0,0,0.3)] relative">
                                    {item.signedUrl ? (
                                        <img className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" src={item.signedUrl} alt={item.subcategory || 'item'} />
                                    ) : (
                                        <div className="h-full w-full flex items-center justify-center bg-slate-50 dark:bg-[#0B0F19]">
                                            <span className="material-symbols-outlined text-slate-900 dark:text-white/10 text-4xl">checkroom</span>
                                        </div>
                                    )}
                                    <div className="absolute top-2.5 right-2.5 bg-white/90 dark:bg-black/40 backdrop-blur-md p-1.5 rounded-full shadow-sm border border-slate-300 dark:border-white/10">
                                        <span className="material-symbols-outlined text-pink-500 text-[16px] fill-icon drop-shadow-[0_0_8px_rgba(236,72,153,0.8)]">favorite</span>
                                    </div>
                                    {/* Gradient overlay inside image bottom */}
                                    <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
                                </div>
                                <p className="text-[13px] font-bold text-slate-900 dark:text-white truncate capitalize px-1">{item.subcategory || item.category || item.type || 'Item'}</p>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* ========== PREMIUM EXPLORE MORE ========== */}
            <section className="px-5 pt-8 pb-8">
                <div className="grid grid-cols-2 gap-4">
                    <button
                        onClick={() => setActiveSection('saved')}
                        className="group relative flex flex-col items-center justify-center gap-2 rounded-[1.5rem] bg-indigo-900/40 p-6 border border-indigo-500/20 overflow-hidden active:scale-95 transition-all hover:bg-indigo-900/60 hover:border-indigo-400/30"
                    >
                        <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(99,102,241,0.1)_50%,transparent_75%)] bg-[length:250%_250%] opacity-0 group-hover:opacity-100 transition-opacity" />
                        <span className="material-symbols-outlined text-indigo-400 text-[32px] group-hover:scale-110 group-hover:drop-shadow-[0_0_10px_rgba(129,140,248,0.5)] transition-all">bookmark</span>
                        <div className="text-center mt-1">
                            <p className="text-sm font-extrabold text-slate-900 dark:text-white">Saved Outfits</p>
                            <p className="text-[11px] text-indigo-300/70 font-semibold mt-0.5">{savedCount} curated sets</p>
                        </div>
                    </button>
                    <button
                        onClick={() => setActiveSection('saved')}
                        className="group relative flex flex-col items-center justify-center gap-2 rounded-[1.5rem] bg-emerald-900/40 p-6 border border-emerald-500/20 overflow-hidden active:scale-95 transition-all hover:bg-emerald-900/60 hover:border-emerald-400/30"
                    >
                        <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(16,185,129,0.1)_50%,transparent_75%)] bg-[length:250%_250%] opacity-0 group-hover:opacity-100 transition-opacity" />
                        <span className="material-symbols-outlined text-emerald-400 text-[32px] group-hover:scale-110 group-hover:drop-shadow-[0_0_10px_rgba(52,211,153,0.5)] transition-all">history</span>
                        <div className="text-center mt-1">
                            <p className="text-sm font-extrabold text-slate-900 dark:text-white">Outfit History</p>
                            <p className="text-[11px] text-emerald-300/70 font-semibold mt-0.5">{wornCount} worn recently</p>
                        </div>
                    </button>
                </div>
            </section>

            {/* ========== PREMIUM EMPTY STATE ========== */}
            {items.length === 0 && (
                <div className="flex flex-col items-center justify-center px-6 py-16 text-center mt-4">
                    <div className="relative w-24 h-24 mb-6">
                        <div className="absolute inset-0 bg-blue-500/20 rounded-full blur-xl animate-pulse" />
                        <div className="relative flex w-full h-full rounded-[2rem] bg-gradient-to-br from-blue-500 to-indigo-600 items-center justify-center shadow-[0_10px_30px_rgba(59,130,246,0.3)] float-anim rotate-3">
                            <span className="material-symbols-outlined text-slate-900 dark:text-white text-[40px]">checkroom</span>
                        </div>
                    </div>
                    <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-2">Blank Canvas</h3>
                    <p className="text-slate-600 dark:text-slate-400 text-sm mb-8 max-w-[280px] leading-relaxed">
                        Add your first clothing piece and let our AI transform how you organize and style your everyday look.
                    </p>
                    <button
                        onClick={onAddItem}
                        className="group relative flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-8 py-4 rounded-xl font-bold hover:from-blue-500 hover:to-indigo-500 active:scale-[0.98] transition-all w-[240px] overflow-hidden shadow-[0_10px_30px_rgba(59,130,246,0.3)]"
                    >
                        <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.2)_50%,transparent_75%)] bg-[length:250%_250%] animate-shimmer" />
                        <span className="relative z-10 text-sm">Add First Item</span>
                        <span className="material-symbols-outlined relative z-10 text-[18px] group-hover:translate-x-1 transition-transform">arrow_forward</span>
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
