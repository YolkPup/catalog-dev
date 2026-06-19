'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { getSmartGapForOccasion } from '../../../lib/wardrobe/closetHealth'

interface GenerateSectionProps {
  user: any
  items: any[]
}

const OCCASIONS: Record<string, { icon: string; desc: string }> = {
  'Casual': { icon: 'weekend', desc: 'Relaxed everyday wear' },
  'Work': { icon: 'work', desc: 'Sharp office-ready styling' },
  'Date Night': { icon: 'restaurant', desc: 'Easy evening polish' },
  'Formal Event': { icon: 'celebration', desc: 'Elevated special occasions' },
  'Ethnic': { icon: 'diversity_3', desc: 'Traditional and cultural styling' },
  'Gym/Active': { icon: 'fitness_center', desc: 'Practical activewear' },
  'Party': { icon: 'nightlife', desc: 'Confident night-out looks' },
  'Vacation': { icon: 'beach_access', desc: 'Travel-friendly combinations' },
  'Interview': { icon: 'business_center', desc: 'Composed and professional' },
}

const GENERATED_OUTFITS_CACHE_MS = 5 * 60 * 1000
const GENERATED_OUTFITS_CACHE_VERSION = 6
const STYLE_PROFILE_KEY = 'catalogg-style-profile'

type WeatherHint = {
  temperature: number
  precipitation: number
  advice: string
}

export default function GenerateSection({ user, items }: GenerateSectionProps) {
  const [occasion, setOccasion] = useState('')
  const [loading, setLoading] = useState(false)
  const [outfits, setOutfits] = useState<any[]>([])
  const [showResults, setShowResults] = useState(false)
  const [emptyMessage, setEmptyMessage] = useState('')
  const [actionLoading, setActionLoading] = useState<Record<number, boolean>>({})
  const [actionMessage, setActionMessage] = useState<Record<number, string>>({})
  const [actionType, setActionType] = useState<Record<number, string>>({})
  const [styleProfile, setStyleProfile] = useState<any>(null)
  const [agentInsights, setAgentInsights] = useState<any>(null)
  const [weatherHint] = useState<WeatherHint | null>(null)
  const [occasionMemory, setOccasionMemory] = useState<{ count: number; lastWorn: string | null }>({ count: 0, lastWorn: null })

  const cacheKey = user?.id ? `catalogg-generated-outfits:${user.id}` : ''

  const cacheGeneratedOutfits = (nextOccasion: string, nextOutfits: any[], nextAgentInsights: any) => {
    if (!cacheKey || typeof window === 'undefined') return
    window.sessionStorage.setItem(cacheKey, JSON.stringify({
      version: GENERATED_OUTFITS_CACHE_VERSION,
      occasion: nextOccasion,
      outfits: nextOutfits,
      agentInsights: nextAgentInsights,
      createdAt: Date.now(),
    }))
  }

  const clearCachedOutfits = () => {
    if (!cacheKey || typeof window === 'undefined') return
    window.sessionStorage.removeItem(cacheKey)
  }

  useEffect(() => {
    if (!cacheKey || typeof window === 'undefined') return

    try {
      const raw = window.sessionStorage.getItem(cacheKey)
      if (!raw) return

      const cached = JSON.parse(raw)
      const isFresh = cached?.createdAt && Date.now() - cached.createdAt <= GENERATED_OUTFITS_CACHE_MS
      const hasOutfits = Array.isArray(cached?.outfits) && cached.outfits.length > 0
      const isCurrentVersion = cached?.version === GENERATED_OUTFITS_CACHE_VERSION

      if (!isFresh || !hasOutfits || !isCurrentVersion) {
        window.sessionStorage.removeItem(cacheKey)
        return
      }

      setOccasion(cached.occasion || '')
      setOutfits(cached.outfits)
      setAgentInsights(cached.agentInsights || null)
      setShowResults(true)
      setEmptyMessage('')
      setActionMessage({})
      setActionType({})
    } catch {
      window.sessionStorage.removeItem(cacheKey)
    }
  }, [cacheKey])

  useEffect(() => {
    try {
      const savedProfile = window.localStorage.getItem(`${STYLE_PROFILE_KEY}:${user.id}`)
      setStyleProfile(savedProfile ? JSON.parse(savedProfile) : null)
    } catch {
      setStyleProfile(null)
    }
  }, [user.id])

  useEffect(() => {
    if (!occasion) {
      setOccasionMemory({ count: 0, lastWorn: null })
      return
    }

    const loadOccasionMemory = async () => {
      const { data } = await supabase
        .from('worn_outfits')
        .select('created_at')
        .eq('user_id', user.id)
        .eq('occasion', occasion)
        .order('created_at', { ascending: false })
        .limit(20)

      setOccasionMemory({
        count: data?.length || 0,
        lastWorn: data?.[0]?.created_at || null,
      })
    }

    loadOccasionMemory()
  }, [occasion, user.id])

  const buildOccasionContext = () => {
    const parts = []
    if (styleProfile?.stylePreferences?.length) parts.push(`Style preferences: ${styleProfile.stylePreferences.join(', ')}.`)
    if (styleProfile?.colorPreference && styleProfile.colorPreference !== 'No preference') parts.push(`Color preference: ${styleProfile.colorPreference}.`)
    if (weatherHint?.advice) parts.push(`Weather: ${weatherHint.temperature}C. ${weatherHint.advice}`)
    if (occasionMemory.count > 0) parts.push(`Avoid repeating recently worn ${occasion} combinations.`)
    return parts.join(' ')
  }

  const handleGenerate = async () => {
    if (!occasion) return
    setLoading(true)
    setShowResults(true)
    setEmptyMessage('')
    setOutfits([])
    setAgentInsights(null)
    setActionMessage({})
    setActionType({})

    try {
      const res = await fetch('/api/generate-outfit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ occasion, userId: user.id, occasionDescription: buildOccasionContext() }),
      })
      const data = await res.json()
      if (!res.ok) {
        setEmptyMessage(data.error || 'We could not generate outfits right now. Please try again.')
        return
      }
      if (data.outfits.length === 0) {
        const smartGap = getSmartGapForOccasion(items, occasion)
        setEmptyMessage(data.message || smartGap || 'No suitable items are ready for this occasion yet. Add or tag a few more pieces.')
        clearCachedOutfits()
        return
      }
      setOutfits(data.outfits)
      setAgentInsights(data.agents || null)
      cacheGeneratedOutfits(occasion, data.outfits, data.agents || null)
    } catch {
      setEmptyMessage('Connection issue. Please check your network and try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleWear = async (o: any, index: number) => {
    setActionLoading(prev => ({ ...prev, [index]: true }))
    try {
      const topId = o.dress?.id || o.top?.id || null
      const bottomId = o.dress ? null : o.bottom?.id || null
      const shoeId = o.shoes?.id || null

      if (topId) await supabase.from('clothing_items').update({ last_worn: new Date().toISOString() }).eq('id', topId)
      if (bottomId) await supabase.from('clothing_items').update({ last_worn: new Date().toISOString() }).eq('id', bottomId)
      if (shoeId) await supabase.from('clothing_items').update({ last_worn: new Date().toISOString() }).eq('id', shoeId)

      const wearPayload = {
        user_id: user.id,
        occasion,
        top_id: topId,
        bottom_id: bottomId,
        shoes_id: shoeId,
      }
      const { error } = await supabase.from('worn_outfits').insert(wearPayload)
      if (error) throw error
      setActionMessage(prev => ({ ...prev, [index]: 'Marked as worn.' }))
      setActionType(prev => ({ ...prev, [index]: 'success' }))
    } catch (err: any) {
      setActionMessage(prev => ({ ...prev, [index]: err.message || 'Failed to mark as worn.' }))
      setActionType(prev => ({ ...prev, [index]: 'error' }))
    } finally {
      setActionLoading(prev => ({ ...prev, [index]: false }))
    }
  }

  const handleSave = async (o: any, index: number) => {
    setActionLoading(prev => ({ ...prev, [index]: true }))
    try {
      const topId = o.dress?.id || o.top?.id || null
      const bottomId = o.dress ? null : o.bottom?.id || null

      const savePayload = {
        user_id: user.id,
        occasion,
        top_id: topId,
        bottom_id: bottomId,
        shoes_id: o.shoes?.id || null,
        reasoning: o.reasoning || null,
      }
      const { error } = await supabase.from('saved_outfits').insert(savePayload)
      if (error) {
        if (error.code === '23505') {
          setActionMessage(prev => ({ ...prev, [index]: 'Already saved.' }))
          setActionType(prev => ({ ...prev, [index]: 'error' }))
        } else {
          throw error
        }
      } else {
        setActionMessage(prev => ({ ...prev, [index]: 'Outfit saved.' }))
        setActionType(prev => ({ ...prev, [index]: 'success' }))
      }
    } catch (err: any) {
      setActionMessage(prev => ({ ...prev, [index]: err.message || 'Failed to save outfit.' }))
      setActionType(prev => ({ ...prev, [index]: 'error' }))
    } finally {
      setActionLoading(prev => ({ ...prev, [index]: false }))
    }
  }

  const sentenceCase = (value?: string) => {
    const text = (value || '').trim()
    if (!text) return ''
    return text.charAt(0).toUpperCase() + text.slice(1)
  }

  const itemName = (item: any, fallback: string) => {
    return sentenceCase(item?.subcategory || item?.type || fallback)
  }

  const itemMeta = (item: any) => {
    return [item?.color, item?.style].filter(Boolean).join(' • ')
  }

  const fullItem = (item: any) => {
    if (!item?.id) return null
    return items.find(i => i.id === item.id) || item
  }

  const outfitPieces = (o: any) => {
    if (o.dress) {
      return [
        { role: 'Main piece', item: o.dress, icon: 'checkroom' },
        { role: 'Shoes', item: o.shoes, icon: 'steps' },
      ].filter(piece => piece.item)
    }

    const pieces = [
      { role: 'Top', item: o.top, icon: 'checkroom' },
      { role: 'Bottom', item: o.bottom, icon: 'straighten' },
      { role: 'Shoes', item: o.shoes, icon: 'steps' },
    ]

    return pieces.filter(piece => piece.item)
  }

  const lookTitle = (o: any) => {
    if (o.dress) {
      return `${itemName(o.dress, 'Main piece')} look`
    }

    const top = itemName(o.top, 'Top')
    const bottom = itemName(o.bottom, 'Bottom')
    return `${top} with ${bottom}`
  }

  const lookSubtitle = (o: any) => {
    const colors = outfitPieces(o)
      .map(piece => piece.item?.color)
      .filter(Boolean)
      .slice(0, 3)
      .join(', ')

    return colors ? `${sentenceCase(colors)} palette` : `${occasion} ready`
  }

  const agentCards = () => {
    if (!agentInsights) return []
    return [
      agentInsights.stylist && {
        icon: 'auto_fix_high',
        title: agentInsights.stylist.name || 'AI Stylist Agent',
        text: agentInsights.stylist.summary,
      },
      agentInsights.critic && {
        icon: 'verified',
        title: agentInsights.critic.name || 'Outfit Critic Agent',
        text: agentInsights.critic.rejectedCount > 0
          ? `${agentInsights.critic.rejectedCount} combinations reviewed and filtered before showing results.`
          : agentInsights.critic.summary,
      },
      agentInsights.memory && {
        icon: 'psychology',
        title: agentInsights.memory.name || 'Style Memory Agent',
        text: agentInsights.memory.status === 'active'
          ? (agentInsights.memory.signals?.[0] || agentInsights.memory.summary)
          : agentInsights.memory.summary,
      },
    ].filter(Boolean)
  }

  if (showResults) {
    return (
      <div className="min-h-screen px-4 pb-24 pt-5 text-[#171412] sm:px-6 lg:px-8 lg:pb-10">
        <div className="mx-auto max-w-6xl space-y-6">
          <section className="border border-[#e7ddd3] bg-white shadow-[0_16px_45px_rgba(53,40,30,0.08)] rounded-[1.75rem] p-5 sm:p-7">
            <button
              onClick={() => { clearCachedOutfits(); setShowResults(false); setOutfits([]); setAgentInsights(null); setOccasion('') }}
              className="mb-5 inline-flex items-center gap-2 rounded-xl border border-[#ded3c7] bg-[#fffaf4] px-3 py-2 text-sm font-extrabold text-[#5f564e] transition-colors hover:bg-white"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              Choose occasion
            </button>
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.22em] text-[#9a6b43]">AI Stylist</p>
                <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">{occasion} outfits</h1>
                <p className="mt-3 max-w-2xl text-sm font-medium leading-7 text-[#756b63]">
                  {outfits.length > 0
                    ? `${outfits.length} occasion-ready look${outfits.length === 1 ? '' : 's'} generated from wardrobe items already in your closet.`
                    : 'These looks are generated from wardrobe items already in your closet.'}
                </p>
              </div>
              <button
                onClick={handleGenerate}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#14110f] px-5 py-3 text-sm font-extrabold text-[#fffaf4] transition-colors disabled:opacity-60"
              >
                <span className={`material-symbols-outlined text-[19px] ${loading ? 'animate-spin' : ''}`}>refresh</span>
                Regenerate looks
              </button>
            </div>
          </section>

          {!loading && outfits.length > 0 && agentInsights && (
            <section className="grid gap-3 lg:grid-cols-3">
              {agentCards().map((agent: any) => (
                <div key={agent.title} className="rounded-2xl border border-[#e7ddd3] bg-white p-4 shadow-[0_16px_45px_rgba(53,40,30,0.08)]">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f1e8dd] text-[#7a513b]">
                      <span className="material-symbols-outlined text-[20px]">{agent.icon}</span>
                    </div>
                    <div>
                      <p className="text-xs font-black uppercase tracking-[0.16em] text-[#9a6b43]">{agent.title}</p>
                      <p className="mt-1 text-sm font-bold leading-6 text-[#5f564e]">{agent.text}</p>
                    </div>
                  </div>
                </div>
              ))}
            </section>
          )}

          {loading && (
            <section className="border border-[#e7ddd3] bg-white shadow-[0_16px_45px_rgba(53,40,30,0.08)] flex flex-col items-center justify-center rounded-[1.75rem] py-20 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#14110f] text-[#fffaf4]">
                <span className="material-symbols-outlined animate-spin text-[30px]">progress_activity</span>
              </div>
              <p className="mt-5 text-sm font-extrabold">Creating polished outfit options...</p>
              <p className="mt-1 text-xs font-bold text-[#8a7d70]">Checking category, occasion, and color balance</p>
            </section>
          )}

          {!loading && emptyMessage && (
            <section className="border border-[#e7ddd3] bg-white shadow-[0_16px_45px_rgba(53,40,30,0.08)] flex flex-col items-center justify-center rounded-[1.75rem] px-6 py-14 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f1e8dd] text-[#7a513b]">
                <span className="material-symbols-outlined text-[28px]">lightbulb</span>
              </div>
              <p className="mt-5 text-xs font-black uppercase tracking-[0.2em] text-[#9a6b43]">Smart gap</p>
              <p className="mt-2 max-w-md text-sm font-bold leading-7 text-[#5f564e]">{emptyMessage}</p>
            </section>
          )}

          {!loading && outfits.length > 0 && (
            <div className="space-y-5">
              {outfits.map((o, index) => {
                const pieces = outfitPieces(o)
                const note = sentenceCase(o.reasoning) || `This combination is filtered for ${occasion.toLowerCase()} and uses pieces already in your wardrobe.`

                return (
                  <article key={index} className="overflow-hidden rounded-[1.75rem] border border-[#e7ddd3] bg-white shadow-[0_16px_45px_rgba(53,40,30,0.08)]">
                    <div className="border-b border-[#eadfd4] bg-[#fbf7f1] px-5 py-5 sm:px-6">
                      <div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-[#14110f] px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.16em] text-[#fffaf4]">
                              Look {index + 1}
                            </span>
                            <span className="rounded-full border border-[#eadfd4] bg-white px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.16em] text-[#7a513b]">
                              {occasion}
                            </span>
                          </div>
                          <h2 className="mt-4 text-2xl font-black tracking-tight sm:text-3xl">{lookTitle(o)}</h2>
                          <p className="mt-2 text-sm font-bold capitalize text-[#756b63]">{lookSubtitle(o)}</p>
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-0 lg:grid-cols-[1fr_340px]">
                      <div className="p-5 sm:p-6">
                        <div className="grid gap-3 sm:grid-cols-3">
                          {pieces.map((piece) => {
                            const full = fullItem(piece.item)
                            const imageUrl = full?.signedUrl || piece.item?.signedUrl

                            return (
                              <div key={piece.role} className="overflow-hidden rounded-2xl border border-[#eadfd4] bg-[#fffaf4]">
                                <div className="flex h-44 items-center justify-center bg-[#f4ece3] p-3">
                                  {imageUrl ? (
                                    <img src={imageUrl} alt={itemName(piece.item, piece.role)} className="h-full w-full object-contain" />
                                  ) : (
                                    <div className="flex h-full w-full items-center justify-center text-[#8a7d70]">
                                      <span className="material-symbols-outlined text-[34px]">{piece.icon}</span>
                                    </div>
                                  )}
                                </div>
                                <div className="p-3.5">
                                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#9a6b43]">{piece.role}</p>
                                  <p className="mt-1 line-clamp-2 min-h-10 text-sm font-extrabold capitalize leading-5">{itemName(piece.item, piece.role)}</p>
                                  <p className="mt-1 text-xs font-bold capitalize text-[#8a7d70]">{itemMeta(piece.item) || 'Details not set'}</p>
                                </div>
                              </div>
                            )
                          })}
                        </div>

                        <div className="mt-5 rounded-2xl border border-[#eadfd4] bg-[#fffaf4] p-4">
                          <div className="mb-2 flex items-center gap-2">
                            <span className="material-symbols-outlined text-[18px] text-[#7a513b]">auto_fix_high</span>
                            <p className="text-xs font-black uppercase tracking-[0.18em] text-[#9a6b43]">Why this works</p>
                          </div>
                          <p className="text-sm font-medium leading-7 text-[#5b5048]">{note}</p>
                          {o.styleNote && (
                            <div className="mt-4 rounded-xl border border-[#eadfd4] bg-white px-3 py-3">
                              <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#9a6b43]">Style note</p>
                              <p className="mt-1 text-sm font-medium leading-6 text-[#5b5048]">{sentenceCase(o.styleNote)}</p>
                            </div>
                          )}
                        </div>
                      </div>

                      <aside className="border-t border-[#eadfd4] bg-[#fbf7f1] p-5 lg:border-l lg:border-t-0">
                        <div className="rounded-2xl border border-[#eadfd4] bg-white p-5">
                          <p className="text-xs font-black uppercase tracking-[0.18em] text-[#9a6b43]">Next action</p>
                          <h3 className="mt-2 text-xl font-black tracking-tight">Keep this look</h3>
                          <p className="mt-2 text-sm font-medium leading-6 text-[#756b63]">
                            Save it for later, or mark it worn so Catalogg avoids repeating the same combination too often.
                          </p>
                        </div>

                        {actionMessage[index] && (
                          <div className={`mt-4 rounded-xl border px-3 py-2 text-center text-sm font-extrabold ${actionType[index] === 'success'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-red-200 bg-red-50 text-red-700'
                            }`}>
                            {actionMessage[index]}
                          </div>
                        )}

                        <div className="mt-4 grid gap-3">
                          <button
                            onClick={() => handleWear(o, index)}
                            disabled={actionLoading[index]}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#14110f] px-4 py-3.5 text-sm font-extrabold text-[#fffaf4] shadow-[0_16px_32px_rgba(20,17,15,0.18)] transition-colors hover:bg-[#2b241f] disabled:opacity-60"
                          >
                            <span className="material-symbols-outlined text-[18px]">checkroom</span>
                            Wear today
                          </button>
                          <button
                            onClick={() => handleSave(o, index)}
                            disabled={actionLoading[index]}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#ded3c7] bg-white px-4 py-3.5 text-sm font-extrabold text-[#332b25] transition-colors hover:bg-[#fffaf4] disabled:opacity-60"
                          >
                            <span className="material-symbols-outlined text-[18px]">bookmark</span>
                            Save outfit
                          </button>
                        </div>
                      </aside>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen px-4 pb-24 pt-5 text-[#171412] sm:px-6 lg:px-8 lg:pb-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="border border-[#e7ddd3] bg-white shadow-[0_16px_45px_rgba(53,40,30,0.08)] rounded-[1.75rem] p-5 sm:p-8">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-[#9a6b43]">AI Stylist</p>
          <div className="mt-3 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <h1 className="text-3xl font-black tracking-tight sm:text-4xl">What are you dressing for?</h1>
              <p className="mt-3 max-w-2xl text-sm font-medium leading-7 text-[#756b63]">
                Choose the occasion and Catalogg will create complete outfit options from your wardrobe.
              </p>
            </div>
            <div className="rounded-2xl border border-[#eadfd4] bg-[#fffaf4] px-4 py-3">
              <p className="text-xs font-black uppercase tracking-[0.18em] text-[#9a6b43]">{items.length} items ready</p>
            </div>
          </div>
        </section>

        <section className="grid gap-3 lg:grid-cols-3">
          <div className="rounded-2xl border border-[#e7ddd3] bg-white p-4 shadow-[0_16px_45px_rgba(53,40,30,0.08)]">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f1e8dd] text-[#7a513b]">
                <span className="material-symbols-outlined text-[20px]">history</span>
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-[0.16em] text-[#9a6b43]">Outfit memory</p>
                <p className="mt-1 text-sm font-bold text-[#5f564e]">
                  {occasion
                    ? occasionMemory.count > 0
                      ? `Worn ${occasionMemory.count} ${occasion} look${occasionMemory.count === 1 ? '' : 's'} recently. Last: ${occasionMemory.lastWorn ? new Date(occasionMemory.lastWorn).toLocaleDateString() : 'recently'}.`
                      : `No recent ${occasion} repeats.`
                    : 'Select an occasion to check repeats.'}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#e7ddd3] bg-white p-4 shadow-[0_16px_45px_rgba(53,40,30,0.08)]">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f1e8dd] text-[#7a513b]">
                <span className="material-symbols-outlined text-[20px]">verified</span>
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-[0.16em] text-[#9a6b43]">Agent review</p>
                <p className="mt-1 text-sm font-bold text-[#5f564e]">
                  Stylist, Critic, and Memory agents review every generated look before you see it.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#e7ddd3] bg-white p-4 shadow-[0_16px_45px_rgba(53,40,30,0.08)]">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f1e8dd] text-[#7a513b]">
                <span className="material-symbols-outlined text-[20px]">person</span>
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-[0.16em] text-[#9a6b43]">Style profile</p>
                <p className="mt-1 text-sm font-bold text-[#5f564e]">
                  {styleProfile?.stylePreferences?.length
                    ? styleProfile.stylePreferences.slice(0, 3).join(', ')
                    : 'Complete your style profile for better suggestions.'}
                </p>
              </div>
            </div>
          </div>

        </section>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Object.entries(OCCASIONS).map(([key, val]) => {
            const selected = occasion === key
            return (
              <button
                key={key}
                onClick={() => setOccasion(key)}
                className={`rounded-2xl border p-5 text-left transition-all ${selected
                  ? 'border-[#14110f] bg-[#14110f] text-[#fffaf4] shadow-lg'
                  : 'border-[#e7ddd3] bg-white/82 text-[#171412] hover:border-[#cdbdac] hover:bg-white'
                  }`}
              >
                <div className={`mb-5 flex h-11 w-11 items-center justify-center rounded-xl ${selected ? 'bg-white/12 text-[#fffaf4]' : 'bg-[#f1e8dd] text-[#7a513b]'}`}>
                  <span className="material-symbols-outlined text-[22px]">{val.icon}</span>
                </div>
                <h2 className="text-base font-black">{key}</h2>
                <p className={`mt-2 text-sm font-medium leading-6 ${selected ? 'text-[#d8d0c7]' : 'text-[#756b63]'}`}>{val.desc}</p>
              </button>
            )
          })}
        </section>

        <button
          onClick={handleGenerate}
          disabled={loading || !occasion}
          className="bg-[#14110f] text-[#fffaf4] shadow-[0_16px_32px_rgba(20,17,15,0.18)] hover:bg-[#2b241f] flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-black transition-colors disabled:cursor-not-allowed disabled:bg-[#d8d0c7] disabled:text-[#8a7d70] disabled:shadow-none"
        >
          {loading ? (
            <>
              <span className="material-symbols-outlined animate-spin text-[20px]">progress_activity</span>
              Generating outfits
            </>
          ) : (
            <>
              {occasion ? 'Generate outfits' : 'Select an occasion to continue'}
              <span className="material-symbols-outlined text-[20px]">auto_fix_high</span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}
