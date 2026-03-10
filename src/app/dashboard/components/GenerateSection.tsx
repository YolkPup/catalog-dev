'use client'

import { useState } from 'react'
import { supabase } from '../../../lib/supabase'

interface GenerateSectionProps {
  user: any
  items: any[]
}

const OCCASIONS: Record<string, { icon: string; desc: string; gradient: string }> = {
  'Casual': { icon: 'weekend', desc: 'Relaxed everyday wear', gradient: 'from-amber-400 to-orange-500' },
  'Work': { icon: 'work', desc: 'Office & business attire', gradient: 'from-blue-500 to-indigo-600' },
  'Date Night': { icon: 'restaurant', desc: 'Romantic evening look', gradient: 'from-rose-400 to-pink-600' },
  'Formal Event': { icon: 'celebration', desc: 'Elegant formal wear', gradient: 'from-violet-500 to-purple-700' },
  'Gym/Active': { icon: 'fitness_center', desc: 'Sporty & athletic', gradient: 'from-emerald-400 to-teal-600' },
  'Party': { icon: 'nightlife', desc: 'Night out vibes', gradient: 'from-fuchsia-500 to-pink-600' },
  'Vacation': { icon: 'beach_access', desc: 'Holiday getaway style', gradient: 'from-cyan-400 to-blue-500' },
  'Interview': { icon: 'business_center', desc: 'Professional & polished', gradient: 'from-slate-500 to-gray-700' },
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

  const handleGenerate = async () => {
    if (!occasion) return
    setLoading(true)
    setShowResults(true)
    setEmptyMessage('')
    setOutfits([])
    setActionMessage({})
    setActionType({})
    try {
      const res = await fetch('/api/generate-outfit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ occasion, userId: user.id }),
      })
      const data = await res.json()
      if (!res.ok) { setEmptyMessage(data.error || 'Generation failed'); return }
      if (data.outfits.length === 0) { setEmptyMessage('No suitable items for this occasion. Try tagging more items!'); return }
      setOutfits(data.outfits)
    } catch (err) { setEmptyMessage('Network error') }
    finally { setLoading(false) }
  }

  const handleWear = async (o: any, index: number) => {
    setActionLoading(prev => ({ ...prev, [index]: true }))
    try {
      const topId = o.dress ? o.dress.id : o.top?.id
      const bottomId = o.dress ? null : o.bottom?.id
      if (topId) {
        await supabase.from('clothing_items').update({ last_worn: new Date().toISOString() }).eq('id', topId)
      }
      if (bottomId) {
        await supabase.from('clothing_items').update({ last_worn: new Date().toISOString() }).eq('id', bottomId)
      }
      const { error } = await supabase.from('outfit_history').insert({
        user_id: user.id,
        occasion,
        top_id: topId,
        bottom_id: bottomId,
        shoes_id: o.shoes?.id || null,
        reasoning: o.reasoning || '',
      })
      if (error) throw error
      setActionMessage(prev => ({ ...prev, [index]: '✅ Marked as worn!' }))
      setActionType(prev => ({ ...prev, [index]: 'success' }))
    } catch (err: any) {
      setActionMessage(prev => ({ ...prev, [index]: err.message || 'Failed' }))
      setActionType(prev => ({ ...prev, [index]: 'error' }))
    }
    setActionLoading(prev => ({ ...prev, [index]: false }))
  }

  const handleSave = async (o: any, index: number) => {
    setActionLoading(prev => ({ ...prev, [index]: true }))
    try {
      const { error } = await supabase.from('saved_outfits').insert({
        user_id: user.id,
        occasion,
        top_id: o.dress ? o.dress.id : o.top?.id,
        bottom_id: o.dress ? null : o.bottom?.id,
        shoes_id: o.shoes?.id || null,
        outerwear_id: o.outerwear?.id || null,
        reasoning: o.reasoning || '',
      })
      if (error) {
        if (error.code === '23505') {
          setActionMessage(prev => ({ ...prev, [index]: 'Already saved!' }))
          setActionType(prev => ({ ...prev, [index]: 'error' }))
        } else throw error
      } else {
        setActionMessage(prev => ({ ...prev, [index]: '🔖 Outfit saved!' }))
        setActionType(prev => ({ ...prev, [index]: 'success' }))
      }
    } catch (err: any) {
      setActionMessage(prev => ({ ...prev, [index]: err.message || 'Failed' }))
      setActionType(prev => ({ ...prev, [index]: 'error' }))
    }
    setActionLoading(prev => ({ ...prev, [index]: false }))
  }

  // ========== RESULTS VIEW ==========
  if (showResults) {
    return (
      <div className="flex flex-col pb-4 min-h-screen bg-slate-50 dark:bg-[#0B0F19] text-slate-800 dark:text-slate-200">
        {/* Premium header with gradient */}
        <header className="relative overflow-hidden">
          <div className={`bg-gradient-to-br ${OCCASIONS[occasion]?.gradient || 'from-blue-500 to-indigo-600'} px-5 pt-5 pb-8`}>
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(255,255,255,0.15),transparent_60%)]" />
            <div className="relative z-10">
              <button onClick={() => { setShowResults(false); setOutfits([]); setOccasion('') }}
                className="flex size-10 items-center justify-center rounded-full bg-white/15 backdrop-blur-md text-slate-900 dark:text-white mb-4 hover:bg-white/25 transition-all">
                <span className="material-symbols-outlined">arrow_back</span>
              </button>
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-4xl text-slate-900 dark:text-white/90">{OCCASIONS[occasion]?.icon}</span>
                <div>
                  <p className="text-slate-900 dark:text-white/60 text-xs font-bold uppercase tracking-widest">Your Outfits</p>
                  <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">{occasion}</h2>
                </div>
              </div>
            </div>
          </div>
          {/* Curved bottom edge */}
          <div className="h-5 bg-slate-50 dark:bg-[#0B0F19] -mt-5 rounded-t-3xl relative z-10" />
        </header>

        {loading && (
          <div className="flex flex-col items-center justify-center py-20 fade-in">
            <div className="relative">
              <div className="w-20 h-20 rounded-full bg-blue-500/20 flex items-center justify-center shadow-[0_0_30px_rgba(59,130,246,0.3)]">
                <span className="material-symbols-outlined text-4xl text-blue-400 animate-spin">auto_fix_high</span>
              </div>
              <div className="absolute inset-0 rounded-full border-2 border-blue-500/20 animate-ping" />
            </div>
            <p className="text-slate-700 dark:text-slate-300 text-sm font-medium mt-6">AI is styling your outfit...</p>
            <p className="text-slate-500 text-xs mt-1">Analyzing your wardrobe</p>
          </div>
        )}

        {!loading && emptyMessage && (
          <div className="flex flex-col items-center justify-center m-5 p-8 rounded-[1.5rem] bg-white dark:bg-[#131B2F] border border-slate-200 dark:border-white/5 text-center shadow-[0_8px_30px_rgb(0,0,0,0.5)]">
            <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-white/5 flex items-center justify-center mb-4 border border-slate-200 dark:border-white/5">
              <span className="material-symbols-outlined text-3xl text-slate-600 dark:text-slate-400">sentiment_neutral</span>
            </div>
            <p className="text-slate-700 dark:text-slate-300 text-sm font-medium">{emptyMessage}</p>
            <button onClick={() => { setShowResults(false); setOccasion('') }}
              className="mt-4 text-blue-400 text-sm font-bold hover:text-blue-300 transition-colors">Try another occasion</button>
          </div>
        )}

        {!loading && outfits.length > 0 && (
          <div className="space-y-6 px-5 mt-2">
            {outfits.map((o, index) => (
              <div key={index} className="bg-white dark:bg-[#131B2F] rounded-[1.5rem] border border-slate-200 dark:border-white/5 overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.5)] hover:border-slate-300 dark:border-white/10 transition-colors fade-up"
                style={{ animationDelay: `${index * 150}ms` }}>

                {/* Outfit Header with colored accent */}
                <div className="relative px-5 pt-5 pb-3">
                  <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${OCCASIONS[occasion]?.gradient || 'from-blue-500 to-indigo-600'}`} />
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${OCCASIONS[occasion]?.gradient || 'from-blue-500 to-indigo-600'} flex items-center justify-center`}>
                        <span className="text-slate-900 dark:text-white text-sm font-black">{index + 1}</span>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-600 dark:text-slate-400 font-extrabold uppercase tracking-widest">Look #{index + 1}</p>
                        <h3 className="text-[17px] font-black text-slate-900 dark:text-white tracking-tight">Outfit {index + 1}</h3>
                      </div>
                    </div>
                    <span className={`text-[10px] font-bold text-slate-900 dark:text-white px-2.5 py-1 rounded-full bg-gradient-to-r ${OCCASIONS[occasion]?.gradient || 'from-blue-500 to-indigo-600'} shadow-[0_0_10px_rgba(255,255,255,0.1)]`}>{occasion}</span>
                  </div>
                </div>

                {/* Items as horizontal cards */}
                <div className="px-5 pb-5">
                  <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 px-1 -mx-1">
                    {(o.dress
                      ? [
                        { label: 'Dress', item: o.dress, icon: 'checkroom' },
                        { label: 'Shoes', item: o.shoes, icon: 'steps' },
                      ]
                      : [
                        { label: 'Top', item: o.top, icon: 'shirt' },
                        { label: 'Bottom', item: o.bottom, icon: 'straighten' },
                        { label: 'Shoes', item: o.shoes, icon: 'steps' },
                      ]
                    ).filter(x => x.item).map((x) => {
                      const full = items.find(i => i.id === x.item.id)
                      return (
                        <div key={x.label} className="group shrink-0 w-[140px] rounded-[1.25rem] bg-slate-50 dark:bg-[#1A233A] border border-slate-200 dark:border-white/5 overflow-hidden shadow-[0_4px_15px_rgba(0,0,0,0.3)] hover:border-slate-400 dark:border-white/20 transition-all">
                          <div className="w-full h-[120px] bg-slate-50 dark:bg-[#0B0F19] overflow-hidden relative">
                            {full?.signedUrl ? (
                              <img src={full.signedUrl} alt={x.label} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <span className="material-symbols-outlined text-3xl text-slate-600">{x.icon}</span>
                              </div>
                            )}
                            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />
                          </div>
                          <div className="p-3 bg-slate-50 dark:bg-[#1A233A]">
                            <p className="text-[10px] text-slate-600 dark:text-slate-400 font-black uppercase tracking-wider">{x.label}</p>
                            <p className="text-[13px] font-bold text-slate-900 dark:text-white capitalize truncate leading-tight mt-0.5">{x.item.subcategory || x.label}</p>
                            <p className="text-[11px] text-slate-500 font-semibold capitalize mt-0.5">{x.item.color}</p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Stylist reasoning */}
                {o.reasoning && (
                  <div className="mx-5 mb-5 p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 shadow-[inset_0_0_20px_rgba(59,130,246,0.05)]">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="material-symbols-outlined text-blue-400 text-[18px]">auto_fix_high</span>
                      <p className="text-[11px] font-black text-blue-400 uppercase tracking-wider">Stylist&apos;s Note</p>
                    </div>
                    <p className="text-[13px] text-slate-700 dark:text-slate-300 italic leading-relaxed font-medium">{o.reasoning}</p>
                  </div>
                )}

                {/* Action feedback */}
                {actionMessage[index] && (
                  <div className={`mx-5 mb-4 p-3 rounded-xl text-sm text-center font-bold ${actionType[index] === 'success' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                    {actionMessage[index]}
                  </div>
                )}

                {/* Action buttons */}
                <div className="flex gap-3 p-5 pt-0">
                  <button onClick={() => handleWear(o, index)} disabled={actionLoading[index]}
                    className={`flex-1 py-3.5 rounded-xl text-slate-900 dark:text-white text-sm font-bold disabled:opacity-50 flex items-center justify-center gap-2 bg-gradient-to-r ${OCCASIONS[occasion]?.gradient || 'from-blue-500 to-indigo-600'} hover:shadow-[0_0_20px_rgba(255,255,255,0.2)] active:scale-[0.98] transition-all`}>
                    {actionLoading[index] ? '...' : <><span className="material-symbols-outlined text-[18px]">checkroom</span> Wear Today</>}
                  </button>
                  <button onClick={() => handleSave(o, index)} disabled={actionLoading[index]}
                    className="flex-1 py-3.5 rounded-xl bg-slate-50 dark:bg-[#1A233A] border border-slate-300 dark:border-white/10 text-slate-900 dark:text-white text-sm font-bold disabled:opacity-50 flex items-center justify-center gap-2 hover:bg-slate-200 dark:bg-white/10 active:scale-[0.98] transition-all">
                    {actionLoading[index] ? '...' : <><span className="material-symbols-outlined text-[18px]">bookmark</span> Save</>}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  // ========== OCCASION SELECTION VIEW ==========
  return (
    <div className="flex flex-col pb-6 min-h-screen bg-slate-50 dark:bg-[#0B0F19] text-slate-800 dark:text-slate-200">
      {/* Premium hero section */}
      <div className="relative overflow-hidden">
        <div className="bg-gradient-to-br from-[#131B2F] via-[#1A233A] to-[#0B0F19] px-5 pt-6 pb-12 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.5)] border-b border-slate-200 dark:border-white/5">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(59,130,246,0.1),transparent_60%)]" />
          <div className="absolute inset-0 shimmer-bg opacity-30" />
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <div className="relative w-12 h-12">
                <div className="absolute inset-0 bg-blue-500/20 rounded-2xl blur-lg animate-pulse" />
                <div className="relative w-full h-full rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-[0_4px_15px_rgba(59,130,246,0.4)] border border-slate-300 dark:border-white/10">
                  <span className="material-symbols-outlined text-2xl text-slate-900 dark:text-white">auto_fix_high</span>
                </div>
              </div>
              <div>
                <p className="text-blue-400 text-[10px] font-black uppercase tracking-widest drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]">AI Stylist</p>
                <h2 className="text-[22px] font-black text-slate-900 dark:text-white tracking-tight leading-tight">What&apos;s the occasion?</h2>
              </div>
            </div>
            <p className="text-slate-600 dark:text-slate-400 text-sm font-medium">Choose your vibe and let AI curate the perfect outfit from your wardrobe.</p>
          </div>
        </div>
      </div>

      {/* Occasion grid */}
      <div className="grid grid-cols-2 gap-4 px-5 pb-6 pt-6">
        {Object.entries(OCCASIONS).map(([key, val]) => (
          <button
            key={key}
            onClick={() => setOccasion(key)}
            className={`relative flex flex-col items-start rounded-[1.5rem] border transition-all text-left overflow-hidden group ${occasion === key
              ? 'border-transparent shadow-[0_8px_30px_rgb(0,0,0,0.6)] scale-[0.98] ring-2 ring-white/20'
              : 'border-slate-200 dark:border-white/5 bg-white dark:bg-[#131B2F] hover:bg-slate-50 dark:bg-[#1A233A] hover:border-slate-300 dark:border-white/10 shadow-[0_4px_20px_rgb(0,0,0,0.3)]'
              }`}
          >
            {occasion === key && (
              <div className="absolute inset-0 bg-slate-50 dark:bg-[#1A233A] opacity-90 z-0" />
            )}

            {/* Gradient accent bar */}
            <div className={`absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r ${val.gradient} ${occasion === key ? 'opacity-100' : 'opacity-30 group-hover:opacity-60'} transition-opacity z-10`} />

            <div className="p-4 pt-5 flex-1 flex flex-col justify-end w-full relative z-10">
              {occasion === key && (
                <div className="absolute top-4 right-3 bg-gradient-to-r from-blue-500 to-indigo-500 text-slate-900 dark:text-white rounded-full p-1 shadow-[0_0_10px_rgba(59,130,246,0.5)]">
                  <span className="material-symbols-outlined text-[14px] font-bold">check</span>
                </div>
              )}
              <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${val.gradient} flex items-center justify-center mb-3 transition-all ${occasion === key ? 'shadow-[0_4px_15px_rgba(0,0,0,0.5)] scale-110' : 'opacity-80 group-hover:opacity-100'}`}>
                <span className="material-symbols-outlined text-xl text-slate-900 dark:text-white font-light">{val.icon}</span>
              </div>
              <p className={`text-[15px] font-extrabold transition-colors ${occasion === key ? 'text-slate-900 dark:text-white' : 'text-slate-800 dark:text-slate-200'}`}>{key}</p>
              <p className={`text-[11px] mt-0.5 font-medium transition-colors ${occasion === key ? 'text-slate-700 dark:text-slate-300' : 'text-slate-600 dark:text-slate-400'}`}>{val.desc}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Generate button */}
      <div className="p-5 pt-0 mt-2">
        <button
          onClick={handleGenerate}
          disabled={loading || !occasion}
          className={`w-full text-slate-900 dark:text-white font-black py-4 rounded-2xl shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2 text-lg group relative overflow-hidden ${occasion ? `bg-gradient-to-r ${OCCASIONS[occasion]?.gradient || 'from-blue-500 to-indigo-600'} hover:shadow-[0_10px_30px_rgba(0,0,0,0.4)] active:scale-[0.98]` : 'bg-slate-50 dark:bg-[#1A233A] text-slate-500'}`}
        >
          {occasion && <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.2)_50%,transparent_75%)] bg-[length:250%_250%] animate-shimmer" />}
          {loading ? (
            <span className="pulse-soft relative z-10">Generating...</span>
          ) : (
            <>
              <span className="relative z-10">Generate Outfits</span>
              <span className={`material-symbols-outlined relative z-10 transition-transform ${occasion ? 'group-hover:rotate-12' : ''}`}>auto_fix_high</span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}
