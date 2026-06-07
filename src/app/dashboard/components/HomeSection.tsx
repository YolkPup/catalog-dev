'use client'

import { supabase } from '../../../lib/supabase'
import { useEffect, useMemo, useState } from 'react'
import { analyzeCloset } from '../../../lib/wardrobe/closetHealth'

interface HomeSectionProps {
    user: any
    items: any[]
    setActiveSection: (s: any) => void
    onAddItem: () => void
}

const STYLE_TIPS = [
    { tip: 'A structured outer layer makes even simple basics look intentional.', icon: 'dry_cleaning' },
    { tip: 'Repeat one color twice in an outfit to make it feel considered.', icon: 'palette' },
    { tip: 'Neutral shoes are the fastest way to make more combinations work.', icon: 'steps' },
    { tip: 'Save strong outfits as soon as they work. Your future morning will thank you.', icon: 'bookmark' },
    { tip: 'If an outfit feels flat, add texture before adding another color.', icon: 'texture' },
]

const WEEKLY_PLAN_KEY = 'catalogg-weekly-plan'
const WEEKLY_OUTFITS_KEY = 'catalogg-weekly-outfits'
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const PLAN_OCCASIONS = ['Work', 'Casual', 'Date Night', 'Formal Event', 'Ethnic', 'Gym/Active', 'Party', 'Vacation', 'Interview']
const DEFAULT_WEEKLY_PLAN: Record<string, string> = {
    Monday: 'Work',
    Tuesday: 'Casual',
    Wednesday: 'Work',
    Thursday: 'Casual',
    Friday: 'Party',
    Saturday: 'Vacation',
    Sunday: 'Casual',
}

function getGreeting() {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
}

type WeeklyOutfitDay = {
    day: string
    occasion: string
    pieces: any[]
    note: string
    missing?: string
}

function normalizeText(value?: string | null) {
    return (value || '').trim().toLowerCase()
}

function normalizeItemCategory(item: any) {
    const raw = normalizeText(item.category || item.type || item.subcategory)
    if (raw.includes('shoe') || raw.includes('sneaker') || raw.includes('boot') || raw.includes('heel') || raw.includes('sandal')) return 'shoes'
    if (raw.includes('dress') || raw.includes('gown') || raw.includes('saree') || raw.includes('lehenga') || raw.includes('kurti')) return 'dress'
    if (raw.includes('ethnic') || raw.includes('traditional')) return 'ethnic'
    if (raw.includes('active') || raw.includes('gym') || raw.includes('workout') || raw.includes('sport')) return 'activewear'
    if (raw.includes('bottom') || raw.includes('pant') || raw.includes('trouser') || raw.includes('jean') || raw.includes('short') || raw.includes('skirt')) return 'bottom'
    if (raw.includes('sweater') || raw.includes('hoodie') || raw.includes('cardigan') || raw.includes('pullover')) return 'top'
    if (raw.includes('top') || raw.includes('shirt') || raw.includes('tee') || raw.includes('blouse') || raw.includes('polo')) return 'top'
    return raw || 'other'
}

function itemMatchesPlanOccasion(item: any, occasion: string) {
    const target = normalizeText(occasion)
    const taggedOccasions = normalizeText(item.occasion).split(',').map(part => part.trim()).filter(Boolean)
    if (taggedOccasions.includes(target)) return true

    const style = normalizeText(item.style)
    if (target === 'casual' && style.includes('casual')) return true
    if ((target === 'work' || target === 'interview') && (style.includes('business') || style.includes('professional') || style.includes('formal'))) return true
    if (target === 'formal event' && style.includes('formal')) return true
    if (target === 'party' && style.includes('party')) return true
    if (target === 'gym/active' && (style.includes('athletic') || style.includes('sport'))) return true
    if (target === 'ethnic' && style.includes('ethnic')) return true
    return taggedOccasions.length === 0 && target === 'casual'
}

function pickPiece(pool: any[], usedIds: Set<string>, offset: number) {
    if (pool.length === 0) return null
    const fresh = pool.filter(item => !usedIds.has(item.id))
    const candidates = fresh.length > 0 ? fresh : pool
    return candidates[offset % candidates.length]
}

function outfitPieceLabel(item: any) {
    return item?.subcategory || item?.category || item?.type || 'Item'
}

function buildWeeklyOutfitForDay(allItems: any[], day: string, occasion: string, usedIds: Set<string>, index: number): WeeklyOutfitDay {
    const occasionItems = allItems.filter(item => itemMatchesPlanOccasion(item, occasion))
    const pool = occasionItems.length > 0 ? occasionItems : allItems
    const byCategory = pool.reduce<Record<string, any[]>>((acc, item) => {
        const category = normalizeItemCategory(item)
        acc[category] = acc[category] || []
        acc[category].push(item)
        return acc
    }, {})

    const shoes = pickPiece(byCategory.shoes || [], usedIds, index)
    const dressPool = [
        ...(byCategory.dress || []),
        ...(occasion === 'Ethnic' ? (byCategory.ethnic || []) : []),
    ]
    const dress = pickPiece(dressPool, usedIds, index)

    if ((occasion === 'Formal Event' || occasion === 'Ethnic' || occasion === 'Date Night') && dress) {
        const pieces = [dress, shoes].filter(Boolean)
        pieces.forEach(piece => usedIds.add(piece.id))
        return {
            day,
            occasion,
            pieces,
            note: `${outfitPieceLabel(dress)} anchors the ${occasion.toLowerCase()} look${shoes ? ` with ${outfitPieceLabel(shoes)}.` : '.'}`,
            missing: shoes ? undefined : 'Add shoes to complete this day.',
        }
    }

    const topPool = [
        ...(byCategory.top || []),
        ...(occasion === 'Gym/Active' ? (byCategory.activewear || []) : []),
    ]
    const top = pickPiece(topPool, usedIds, index)
    const bottom = pickPiece(byCategory.bottom || [], usedIds, index + 1)

    if (top && bottom) {
        const pieces = [top, bottom, shoes].filter(Boolean)
        pieces.forEach(piece => usedIds.add(piece.id))
        return {
            day,
            occasion,
            pieces,
            note: `${outfitPieceLabel(top)} pairs with ${outfitPieceLabel(bottom)} for ${occasion.toLowerCase()}${shoes ? `, finished with ${outfitPieceLabel(shoes)}.` : '.'}`,
            missing: shoes ? undefined : 'Add shoes to complete this day.',
        }
    }

    if (dress) {
        const pieces = [dress, shoes].filter(Boolean)
        pieces.forEach(piece => usedIds.add(piece.id))
        return {
            day,
            occasion,
            pieces,
            note: `${outfitPieceLabel(dress)} is the strongest available option for ${occasion.toLowerCase()}.`,
            missing: shoes ? undefined : 'Add shoes to complete this day.',
        }
    }

    const missing = [
        !top ? 'top' : '',
        !bottom ? 'bottom' : '',
        !shoes ? 'shoes' : '',
    ].filter(Boolean).join(', ')

    return {
        day,
        occasion,
        pieces: [top, bottom, shoes].filter(Boolean),
        note: 'Catalogg needs more pieces to build a complete outfit for this day.',
        missing: `Missing ${missing || 'suitable items'} for ${occasion}.`,
    }
}

export default function HomeSection({ user, items, setActiveSection, onAddItem }: HomeSectionProps) {
    const [profile, setProfile] = useState<any>(null)
    const [savedCount, setSavedCount] = useState(0)
    const [wornCount, setWornCount] = useState(0)
    const [weeklyPlan, setWeeklyPlan] = useState<Record<string, string>>(DEFAULT_WEEKLY_PLAN)
    const [weeklyOutfits, setWeeklyOutfits] = useState<WeeklyOutfitDay[]>([])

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

    useEffect(() => {
        try {
            const savedPlan = window.localStorage.getItem(`${WEEKLY_PLAN_KEY}:${user.id}`)
            if (savedPlan) {
                setWeeklyPlan({ ...DEFAULT_WEEKLY_PLAN, ...JSON.parse(savedPlan) })
            }

            const savedOutfits = window.localStorage.getItem(`${WEEKLY_OUTFITS_KEY}:${user.id}`)
            if (savedOutfits) {
                const parsed = JSON.parse(savedOutfits)
                if (Array.isArray(parsed)) setWeeklyOutfits(parsed)
            }
        } catch {
            setWeeklyPlan(DEFAULT_WEEKLY_PLAN)
            setWeeklyOutfits([])
        }
    }, [user.id])

    const updateWeeklyPlan = (day: string, nextOccasion: string) => {
        const nextPlan = { ...weeklyPlan, [day]: nextOccasion }
        setWeeklyPlan(nextPlan)
        setWeeklyOutfits([])
        window.localStorage.setItem(`${WEEKLY_PLAN_KEY}:${user.id}`, JSON.stringify(nextPlan))
        window.localStorage.removeItem(`${WEEKLY_OUTFITS_KEY}:${user.id}`)
    }

    const generateWeeklyOutfits = () => {
        const usedIds = new Set<string>()
        const nextOutfits = WEEKDAYS.map((day, index) =>
            buildWeeklyOutfitForDay(items, day, weeklyPlan[day] || 'Casual', usedIds, index)
        )
        setWeeklyOutfits(nextOutfits)
        window.localStorage.setItem(`${WEEKLY_OUTFITS_KEY}:${user.id}`, JSON.stringify(nextOutfits))
    }

    const totalItems = items.length
    const favCount = items.filter(item => item.is_favourite).length
    const userName = profile?.name || user.email?.split('@')[0]
    const todaysTip = useMemo(() => STYLE_TIPS[new Date().getDate() % STYLE_TIPS.length], [])
    const closetHealth = useMemo(() => analyzeCloset(items), [items])
    const readyOccasions = closetHealth.occasions.filter(item => item.ready).length
    const topOccasions = closetHealth.occasions
        .slice()
        .sort((a, b) => b.score - a.score)
        .slice(0, 4)

    const categoryBreakdown = useMemo(() => {
        const cats: Record<string, number> = {}
        items.forEach(item => {
            const cat = (item.category || item.type || 'other').toLowerCase()
            cats[cat] = (cats[cat] || 0) + 1
        })
        return Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 5)
    }, [items])

    const topColors = useMemo(() => {
        const colors: Record<string, number> = {}
        items.forEach(item => {
            if (!item.color) return
            const c = item.color.toLowerCase()
            colors[c] = (colors[c] || 0) + 1
        })
        return Object.entries(colors).sort((a, b) => b[1] - a[1]).slice(0, 6)
    }, [items])

    const favouriteItems = items.filter(item => item.is_favourite).slice(0, 5)

    return (
        <div className="min-h-screen px-4 pb-24 pt-5 text-[#171412] sm:px-6 lg:px-8 lg:pb-10">
            <div className="mx-auto max-w-6xl space-y-6">
                <section className="border border-[#e7ddd3] bg-white shadow-[0_16px_45px_rgba(53,40,30,0.08)] overflow-hidden rounded-[1.75rem]">
                    <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[1fr_340px] lg:p-8">
                        <div>
                            <div className="flex flex-wrap items-center gap-3">
                                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#14110f] text-[#fffaf4]">
                                    {profile?.name ? profile.name.charAt(0).toUpperCase() : user.email?.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <p className="text-xs font-black uppercase tracking-[0.22em] text-[#9a6b43]">{getGreeting()}</p>
                                    <h1 className="text-2xl font-black tracking-tight sm:text-4xl">Your wardrobe is ready, {userName}</h1>
                                </div>
                            </div>
                            <p className="mt-5 max-w-2xl text-sm font-medium leading-7 text-[#756b63] sm:text-base">
                                Add pieces, generate outfits, and keep a clean record of what works. Catalogg is your private styling system for everyday decisions.
                            </p>
                            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                                <button
                                    onClick={onAddItem}
                                    className="bg-[#14110f] text-[#fffaf4] shadow-[0_16px_32px_rgba(20,17,15,0.18)] hover:bg-[#2b241f] inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold transition-colors"
                                >
                                    <span className="material-symbols-outlined text-[19px]">add_circle</span>
                                    Add wardrobe item
                                </button>
                                <button
                                    onClick={() => setActiveSection('generate')}
                                    className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#ded3c7] bg-[#fffaf4] px-6 py-3.5 text-sm font-extrabold text-[#332b25] transition-colors hover:bg-white"
                                >
                                    <span className="material-symbols-outlined text-[19px]">auto_fix_high</span>
                                    Get styled
                                </button>
                            </div>
                        </div>

                        <div className="rounded-[1.5rem] border border-[#eadfd4] bg-[#f8f1e9] p-5">
                            <div className="flex items-start gap-3">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#9a6b43]">
                                    <span className="material-symbols-outlined text-[22px]">{todaysTip.icon}</span>
                                </div>
                                <div>
                                    <p className="text-xs font-black uppercase tracking-[0.2em] text-[#9a6b43]">Style note</p>
                                    <p className="mt-2 text-sm font-bold leading-6 text-[#4c423a]">{todaysTip.tip}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                        { value: totalItems, label: 'Wardrobe items', icon: 'checkroom', action: () => setActiveSection('wardrobe') },
                        { value: favCount, label: 'Favorites', icon: 'favorite', action: () => setActiveSection('wardrobe') },
                        { value: savedCount, label: 'Saved outfits', icon: 'bookmark', action: () => setActiveSection('saved') },
                        { value: wornCount, label: 'Worn records', icon: 'history', action: () => setActiveSection('saved') },
                    ].map((stat) => (
                        <button
                            key={stat.label}
                            onClick={stat.action}
                            className="border border-[#e7ddd3] bg-white shadow-[0_16px_45px_rgba(53,40,30,0.08)] flex items-center justify-between rounded-2xl p-5 text-left transition-transform active:scale-[0.99]"
                        >
                            <div>
                                <p className="text-3xl font-black tracking-tight">{stat.value}</p>
                                <p className="mt-1 text-xs font-black uppercase tracking-[0.18em] text-[#8a7d70]">{stat.label}</p>
                            </div>
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f1e8dd] text-[#7a513b]">
                                <span className="material-symbols-outlined text-[22px]">{stat.icon}</span>
                            </div>
                        </button>
                    ))}
                </section>

                <section className="grid gap-6 xl:grid-cols-[0.88fr_1.12fr]">
                    <div className="border border-[#e7ddd3] bg-white shadow-[0_16px_45px_rgba(53,40,30,0.08)] rounded-[1.75rem] p-5 sm:p-6">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <p className="text-xs font-black uppercase tracking-[0.2em] text-[#9a6b43]">Closet health</p>
                                <h2 className="mt-1 text-2xl font-black tracking-tight">{closetHealth.label}</h2>
                                <p className="mt-3 text-sm font-medium leading-7 text-[#756b63]">{closetHealth.summary}</p>
                            </div>
                            <div
                                className="grid h-24 w-24 shrink-0 place-items-center rounded-full p-2"
                                style={{ background: `conic-gradient(#14110f ${closetHealth.score * 3.6}deg, #efe5da 0deg)` }}
                            >
                                <div className="grid h-full w-full place-items-center rounded-full bg-white">
                                    <div className="text-center">
                                        <p className="text-2xl font-black tracking-tight">{closetHealth.score}</p>
                                        <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#8a7d70]">Score</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="mt-5 grid grid-cols-2 gap-3">
                            <div className="rounded-2xl border border-[#eadfd4] bg-[#fffaf4] p-4">
                                <p className="text-2xl font-black">{readyOccasions}</p>
                                <p className="mt-1 text-xs font-black uppercase tracking-[0.16em] text-[#8a7d70]">Ready occasions</p>
                            </div>
                            <div className="rounded-2xl border border-[#eadfd4] bg-[#fffaf4] p-4">
                                <p className="text-2xl font-black">{closetHealth.gaps.length}</p>
                                <p className="mt-1 text-xs font-black uppercase tracking-[0.16em] text-[#8a7d70]">Smart gaps</p>
                            </div>
                        </div>

                        <div className="mt-5 space-y-2">
                            {(closetHealth.strengths.length > 0 ? closetHealth.strengths : ['Add more items to reveal strengths']).map(strength => (
                                <div key={strength} className="flex items-center gap-2 rounded-xl bg-[#f4ece3] px-3 py-2">
                                    <span className="material-symbols-outlined text-[18px] text-[#7a513b]">check_circle</span>
                                    <p className="text-sm font-bold text-[#5b5048]">{strength}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="border border-[#e7ddd3] bg-white shadow-[0_16px_45px_rgba(53,40,30,0.08)] rounded-[1.75rem] p-5 sm:p-6">
                        <div className="mb-5 flex items-start justify-between gap-4">
                            <div>
                                <p className="text-xs font-black uppercase tracking-[0.2em] text-[#9a6b43]">Smart gaps</p>
                                <h2 className="mt-1 text-2xl font-black tracking-tight">What to add next</h2>
                            </div>
                            <button onClick={onAddItem} className="rounded-xl border border-[#ded3c7] bg-[#fffaf4] px-4 py-2 text-xs font-black text-[#5f564e] hover:bg-white">
                                Add item
                            </button>
                        </div>

                        <div className="space-y-3">
                            {closetHealth.gaps.slice(0, 3).map((gap) => (
                                <div key={`${gap.title}-${gap.detail}`} className="rounded-2xl border border-[#eadfd4] bg-[#fffaf4] p-4">
                                    <div className="flex items-start gap-3">
                                        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${gap.priority === 'high' ? 'bg-[#14110f] text-[#fffaf4]' : 'bg-[#f1e8dd] text-[#7a513b]'}`}>
                                            <span className="material-symbols-outlined text-[20px]">{gap.priority === 'high' ? 'priority_high' : 'lightbulb'}</span>
                                        </div>
                                        <div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="text-sm font-black">{gap.title}</h3>
                                                {gap.occasion && (
                                                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.12em] text-[#9a6b43]">{gap.occasion}</span>
                                                )}
                                            </div>
                                            <p className="mt-1 text-sm font-medium leading-6 text-[#756b63]">{gap.detail}</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="mt-5">
                            <p className="mb-3 text-xs font-black uppercase tracking-[0.18em] text-[#9a6b43]">Occasion readiness</p>
                            <div className="grid gap-2 sm:grid-cols-2">
                                {topOccasions.map(item => (
                                    <div key={item.occasion} className="rounded-xl border border-[#eadfd4] bg-[#fffaf4] px-3 py-2">
                                        <div className="flex items-center justify-between gap-3">
                                            <p className="text-sm font-extrabold">{item.occasion}</p>
                                            <p className="text-xs font-black text-[#8a7d70]">{item.score}%</p>
                                        </div>
                                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#efe5da]">
                                            <div className="h-full rounded-full bg-[#14110f]" style={{ width: `${Math.max(8, item.score)}%` }} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                {items.length === 0 ? (
                    <section className="border border-[#e7ddd3] bg-white shadow-[0_16px_45px_rgba(53,40,30,0.08)] flex flex-col items-center justify-center rounded-[1.75rem] px-6 py-16 text-center">
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#14110f] text-[#fffaf4]">
                            <span className="material-symbols-outlined text-[32px]">checkroom</span>
                        </div>
                        <h2 className="mt-5 text-2xl font-black tracking-tight">Start with your first piece</h2>
                        <p className="mt-3 max-w-md text-sm font-medium leading-7 text-[#756b63]">
                            Upload one item and Catalogg will classify it so your wardrobe starts becoming searchable.
                        </p>
                        <button
                            onClick={onAddItem}
                            className="bg-[#14110f] text-[#fffaf4] shadow-[0_16px_32px_rgba(20,17,15,0.18)] hover:bg-[#2b241f] mt-6 inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold transition-colors"
                        >
                            Add first item
                            <span className="material-symbols-outlined text-[19px]">arrow_forward</span>
                        </button>
                    </section>
                ) : (
                    <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
                        <section className="border border-[#e7ddd3] bg-white shadow-[0_16px_45px_rgba(53,40,30,0.08)] rounded-[1.75rem] p-5 sm:p-6">
                            <div className="mb-5 flex items-center justify-between gap-4">
                                <div>
                                    <p className="text-xs font-black uppercase tracking-[0.2em] text-[#9a6b43]">Inventory</p>
                                    <h2 className="mt-1 text-xl font-black tracking-tight">Wardrobe breakdown</h2>
                                </div>
                                <button onClick={() => setActiveSection('wardrobe')} className="text-sm font-extrabold text-[#7a513b] hover:text-[#14110f]">
                                    View all
                                </button>
                            </div>
                            <div className="space-y-4">
                                {categoryBreakdown.map(([cat, count]) => {
                                    const percentage = Math.max(8, Math.round((count / totalItems) * 100))
                                    return (
                                        <div key={cat}>
                                            <div className="mb-2 flex items-center justify-between text-sm">
                                                <span className="font-extrabold capitalize">{cat}</span>
                                                <span className="font-bold text-[#8a7d70]">{count}</span>
                                            </div>
                                            <div className="h-2 overflow-hidden rounded-full bg-[#efe5da]">
                                                <div className="h-full rounded-full bg-[#14110f]" style={{ width: `${percentage}%` }} />
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </section>

                        <section className="border border-[#e7ddd3] bg-white shadow-[0_16px_45px_rgba(53,40,30,0.08)] rounded-[1.75rem] p-5 sm:p-6">
                            <p className="text-xs font-black uppercase tracking-[0.2em] text-[#9a6b43]">Palette</p>
                            <h2 className="mt-1 text-xl font-black tracking-tight">Most used colors</h2>
                            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                                {topColors.map(([color, count]) => (
                                    <div key={color} className="rounded-2xl border border-[#eadfd4] bg-[#fffaf4] p-3">
                                        <div className="flex items-center gap-3">
                                            <div className="h-9 w-9 rounded-full border border-black/10" style={{ backgroundColor: getColorHex(color) }} />
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-extrabold capitalize">{color}</p>
                                                <p className="text-xs font-bold text-[#8a7d70]">{count} pcs</p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </div>
                )}

                {favouriteItems.length > 0 && (
                    <section className="border border-[#e7ddd3] bg-white shadow-[0_16px_45px_rgba(53,40,30,0.08)] rounded-[1.75rem] p-5 sm:p-6">
                        <div className="mb-5 flex items-center justify-between">
                            <div>
                                <p className="text-xs font-black uppercase tracking-[0.2em] text-[#9a6b43]">Shortlist</p>
                                <h2 className="mt-1 text-xl font-black tracking-tight">Favorite pieces</h2>
                            </div>
                            <button onClick={() => setActiveSection('wardrobe')} className="text-sm font-extrabold text-[#7a513b] hover:text-[#14110f]">
                                See all
                            </button>
                        </div>
                        <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
                            {favouriteItems.map((item) => (
                                <div key={item.id} className="w-36 shrink-0">
                                    <div className="h-44 overflow-hidden rounded-2xl border border-[#eadfd4] bg-[#f4ece3]">
                                        {item.signedUrl ? (
                                            <img className="h-full w-full object-cover" src={item.signedUrl} alt={item.subcategory || 'Wardrobe item'} />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center text-[#8a7d70]">
                                                <span className="material-symbols-outlined text-[34px]">checkroom</span>
                                            </div>
                                        )}
                                    </div>
                                    <p className="mt-2 truncate text-sm font-extrabold capitalize">{item.subcategory || item.category || item.type || 'Item'}</p>
                                    <p className="text-xs font-bold capitalize text-[#8a7d70]">{item.color || 'Color not set'}</p>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                <section className="border border-[#e7ddd3] bg-white shadow-[0_16px_45px_rgba(53,40,30,0.08)] rounded-[1.75rem] p-5 sm:p-6">
                    <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div>
                            <p className="text-xs font-black uppercase tracking-[0.2em] text-[#9a6b43]">Weekly planner</p>
                            <h2 className="mt-1 text-xl font-black tracking-tight">Plan your outfit occasions</h2>
                            <p className="mt-2 max-w-2xl text-sm font-medium leading-6 text-[#756b63]">
                                Set the kind of outfit you need each day. Use this as your weekly dressing map.
                            </p>
                        </div>
                        <div className="flex flex-col gap-2 sm:flex-row">
                            <button
                                onClick={generateWeeklyOutfits}
                                disabled={items.length === 0}
                                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#14110f] px-5 py-3 text-sm font-extrabold text-[#fffaf4] transition-colors hover:bg-[#2b241f] disabled:cursor-not-allowed disabled:bg-[#d8d0c7] disabled:text-[#8a7d70]"
                            >
                                Generate this week
                                <span className="material-symbols-outlined text-[18px]">calendar_month</span>
                            </button>
                            <button
                                onClick={() => setActiveSection('generate')}
                                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#ded3c7] bg-[#fffaf4] px-5 py-3 text-sm font-extrabold text-[#332b25] transition-colors hover:bg-white"
                            >
                                Open stylist
                                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                            </button>
                        </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
                        {WEEKDAYS.map(day => (
                            <div key={day} className="rounded-2xl border border-[#eadfd4] bg-[#fffaf4] p-3">
                                <p className="mb-2 text-xs font-black uppercase tracking-[0.16em] text-[#9a6b43]">{day.slice(0, 3)}</p>
                                <select
                                    value={weeklyPlan[day] || 'Casual'}
                                    onChange={(e) => updateWeeklyPlan(day, e.target.value)}
                                    className="h-10 w-full rounded-xl border border-[#ded3c7] bg-white px-2 text-xs font-bold text-[#332b25] focus:border-[#14110f] focus:outline-none focus:ring-2 focus:ring-[#14110f]/10"
                                >
                                    {PLAN_OCCASIONS.map(option => <option key={option} value={option}>{option}</option>)}
                                </select>
                            </div>
                        ))}
                    </div>

                    {weeklyOutfits.length > 0 && (
                        <div className="mt-5 grid gap-3 lg:grid-cols-7">
                            {weeklyOutfits.map(dayPlan => (
                                <div key={`${dayPlan.day}-${dayPlan.occasion}`} className="flex min-h-[220px] flex-col rounded-2xl border border-[#eadfd4] bg-[#fffaf4] p-3">
                                    <div className="mb-3 flex items-start justify-between gap-2">
                                        <div>
                                            <p className="text-xs font-black uppercase tracking-[0.16em] text-[#9a6b43]">{dayPlan.day.slice(0, 3)}</p>
                                            <h3 className="mt-1 text-sm font-black">{dayPlan.occasion}</h3>
                                        </div>
                                        <span className={`material-symbols-outlined text-[19px] ${dayPlan.missing ? 'text-amber-600' : 'text-emerald-600'}`}>
                                            {dayPlan.missing ? 'error' : 'check_circle'}
                                        </span>
                                    </div>

                                    <div className="flex -space-x-2">
                                        {dayPlan.pieces.slice(0, 3).map((piece, index) => (
                                            <div key={`${dayPlan.day}-${piece.id || index}`} className="h-12 w-12 overflow-hidden rounded-xl border-2 border-[#fffaf4] bg-white shadow-sm">
                                                {piece.signedUrl ? (
                                                    <img src={piece.signedUrl} alt={outfitPieceLabel(piece)} className="h-full w-full object-cover" />
                                                ) : (
                                                    <div className="flex h-full w-full items-center justify-center text-[#8a7d70]">
                                                        <span className="material-symbols-outlined text-[20px]">checkroom</span>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>

                                    <div className="mt-3 flex-1 space-y-1">
                                        {dayPlan.pieces.length > 0 ? dayPlan.pieces.slice(0, 3).map(piece => (
                                            <p key={`${dayPlan.day}-${piece.id}-name`} className="truncate text-xs font-bold capitalize text-[#5f564e]">
                                                {outfitPieceLabel(piece)}
                                            </p>
                                        )) : (
                                            <p className="text-xs font-bold text-[#8a7d70]">No pieces selected</p>
                                        )}
                                    </div>

                                    <p className="mt-3 line-clamp-3 text-[11px] font-medium leading-5 text-[#756b63]">
                                        {dayPlan.missing || dayPlan.note}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    )
}

function getColorHex(colorName: string): string {
    const map: Record<string, string> = {
        black: '#1a1a1a', white: '#f8f4ed', red: '#c2410c', blue: '#3b82f6',
        navy: '#1e3a5f', green: '#166534', yellow: '#eab308', orange: '#f97316',
        pink: '#ec4899', purple: '#7c3aed', brown: '#7c4a2d', grey: '#9ca3af',
        gray: '#9ca3af', beige: '#d4c5a9', cream: '#fff8dc', maroon: '#800000',
        teal: '#0f766e', olive: '#708238', tan: '#c49a6c', coral: '#ff7f7f',
        lavender: '#a78bfa', burgundy: '#800020', khaki: '#c3b091', silver: '#c0c0c0',
        gold: '#b48a46', charcoal: '#374151', ivory: '#fffff0', indigo: '#4f46e5',
        cyan: '#06b6d4', magenta: '#d946ef', peach: '#fcc89b',
        'light blue': '#93c5fd', 'dark blue': '#1e40af', 'dark green': '#166534',
        'light grey': '#d1d5db', 'light gray': '#d1d5db',
    }
    return map[colorName.toLowerCase()] || '#b8aa9b'
}
