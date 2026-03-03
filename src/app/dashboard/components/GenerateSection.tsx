'use client'

import { useState } from 'react'
import { supabase } from '../../../lib/supabase'

interface GenerateSectionProps {
  user: any
  items: any[]
}

const OCCASIONS: Record<string, { icon: string; desc: string }> = {
  'Casual': { icon: 'weekend', desc: 'Relaxed everyday wear, running errands, hanging out with friends.' },
  'Work': { icon: 'work', desc: 'Professional business setting, office environment.' },
  'Formal Event': { icon: 'diamond', desc: 'Black tie event, wedding, gala, or important ceremony.' },
  'Party': { icon: 'celebration', desc: 'Birthday party, nightclub, or social gathering.' },
  'Date Night': { icon: 'favorite', desc: 'Romantic evening outing, dinner date, or special occasion.' },
  'Gym/Active': { icon: 'fitness_center', desc: 'Working out, exercising, sports activities.' },
  'Vacation': { icon: 'beach_access', desc: 'Beach trip, holiday getaway, resort wear.' },
  'Interview': { icon: 'business_center', desc: 'Job interview, important meeting. Professional attire.' },
}

export default function GenerateSection({ user, items }: GenerateSectionProps) {
  const [occasion, setOccasion] = useState('')
  const [outfits, setOutfits] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [emptyMessage, setEmptyMessage] = useState('')
  const [actionLoading, setActionLoading] = useState<{ [key: number]: boolean }>({})
  const [actionMessage, setActionMessage] = useState<{ [key: number]: string }>({})
  const [actionType, setActionType] = useState<{ [key: number]: 'success' | 'error' }>({})
  const [showResults, setShowResults] = useState(false)

  const handleGenerate = async () => {
    if (!user || !occasion) return
    setLoading(true)
    setOutfits([])
    setEmptyMessage('')

    const occasionDescription = OCCASIONS[occasion]?.desc || ''
    const res = await fetch('/api/generate-outfit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: user.id, occasion, occasionDescription }),
    })

    const data = await res.json()
    setOutfits(data.outfits || [])
    setEmptyMessage(data.message || '')
    setLoading(false)
    setShowResults(true)
  }

  const handleWear = async (o: any, index: number) => {
    if (!user) return
    setActionLoading(prev => ({ ...prev, [index]: true }))
    setActionMessage(prev => ({ ...prev, [index]: '' }))

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const { data: existing } = await supabase.from('worn_outfits')
      .select('*').eq('user_id', user.id).eq('occasion', occasion)
      .eq('top_id', o.top?.id).eq('bottom_id', o.bottom?.id).eq('shoes_id', o.shoes?.id)
      .gte('created_at', today.toISOString())

    if (existing && existing.length > 0) {
      setActionLoading(prev => ({ ...prev, [index]: false }))
      setActionType(prev => ({ ...prev, [index]: 'error' }))
      setActionMessage(prev => ({ ...prev, [index]: 'Already worn today!' }))
      return
    }

    const { error } = await supabase.from('worn_outfits').insert({
      user_id: user.id, occasion,
      top_id: o.top?.id, bottom_id: o.bottom?.id, shoes_id: o.shoes?.id,
    })
    setActionLoading(prev => ({ ...prev, [index]: false }))
    if (error) {
      setActionType(prev => ({ ...prev, [index]: 'error' }))
      setActionMessage(prev => ({ ...prev, [index]: 'Error: ' + error.message }))
    } else {
      setActionType(prev => ({ ...prev, [index]: 'success' }))
      setActionMessage(prev => ({ ...prev, [index]: 'Worn! Great choice!' }))
    }
  }

  const handleSave = async (o: any, index: number) => {
    if (!user) return
    setActionLoading(prev => ({ ...prev, [index]: true }))
    setActionMessage(prev => ({ ...prev, [index]: '' }))

    const { data: existing } = await supabase.from('saved_outfits')
      .select('*').eq('user_id', user.id).eq('occasion', occasion)
      .eq('top_id', o.top?.id).eq('bottom_id', o.bottom?.id).eq('shoes_id', o.shoes?.id)

    if (existing && existing.length > 0) {
      setActionLoading(prev => ({ ...prev, [index]: false }))
      setActionType(prev => ({ ...prev, [index]: 'error' }))
      setActionMessage(prev => ({ ...prev, [index]: 'Already saved!' }))
      return
    }

    const { error } = await supabase.from('saved_outfits').insert({
      user_id: user.id, occasion,
      top_id: o.top?.id, bottom_id: o.bottom?.id, shoes_id: o.shoes?.id,
    })
    setActionLoading(prev => ({ ...prev, [index]: false }))
    if (error) {
      setActionType(prev => ({ ...prev, [index]: 'error' }))
      setActionMessage(prev => ({ ...prev, [index]: 'Error: ' + error.message }))
    } else {
      setActionType(prev => ({ ...prev, [index]: 'success' }))
      setActionMessage(prev => ({ ...prev, [index]: 'Saved!' }))
    }
  }

  // ========== RESULTS VIEW ==========
  if (showResults) {
    return (
      <div className="flex flex-col pb-4">
        <header className="sticky top-0 z-10 flex items-center bg-[var(--background)]/80 backdrop-blur-md p-4 border-b border-gray-200">
          <button onClick={() => { setShowResults(false); setOutfits([]); setOccasion('') }}
            className="flex size-10 items-center justify-center rounded-full hover:bg-primary/10">
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <h2 className="text-lg font-bold leading-tight tracking-tight flex-1 text-center">Style Suggestion</h2>
          <div className="size-10" />
        </header>

        {loading && (
          <div className="flex flex-col items-center justify-center py-20">
            <span className="material-symbols-outlined text-5xl text-primary animate-spin mb-4">auto_fix_high</span>
            <p className="text-gray-500 text-sm font-medium">Styling your outfit...</p>
          </div>
        )}

        {!loading && emptyMessage && (
          <div className="flex flex-col items-center justify-center m-6 p-8 rounded-2xl bg-white border border-gray-100 text-center">
            <span className="material-symbols-outlined text-5xl text-gray-300 mb-4">sentiment_neutral</span>
            <p className="text-gray-500 text-sm">{emptyMessage}</p>
          </div>
        )}

        {!loading && outfits.length > 0 && (
          <div className="space-y-6 p-4">
            {outfits.map((o, index) => (
              <div key={index} className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm fade-up">
                {/* Outfit Header */}
                <div className="px-5 pt-5 pb-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-gray-400 font-medium uppercase tracking-widest">Look #{index + 1}</span>
                    <span className="text-xs font-bold text-primary bg-primary/10 px-3 py-1 rounded-full">{occasion}</span>
                  </div>
                  <h3 className="text-xl font-extrabold tracking-tight">Outfit {index + 1}</h3>
                </div>

                {/* Item list */}
                <div className="px-5 space-y-3 pb-4">
                  {[
                    { label: 'Top', item: o.top },
                    { label: 'Bottom', item: o.bottom },
                    { label: 'Shoes', item: o.shoes },
                  ].filter(x => x.item).map((x) => {
                    const full = items.find(i => i.id === x.item.id)
                    return (
                      <div key={x.label} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
                        <div className="w-14 h-14 rounded-lg overflow-hidden bg-gray-200 shrink-0">
                          {full?.signedUrl ? (
                            <img src={full.signedUrl} alt={x.label} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <span className="material-symbols-outlined text-gray-300">image</span>
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold capitalize truncate">{x.item.subcategory || x.label}</p>
                          <p className="text-xs text-gray-400 capitalize">{x.item.color}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Reasoning / Stylist's Note */}
                {o.reasoning && (
                  <div className="mx-5 mb-4 p-4 rounded-xl bg-primary/5 border border-primary/10">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="material-symbols-outlined text-primary text-lg">auto_fix_high</span>
                      <p className="text-xs font-bold text-primary uppercase tracking-wider">Stylist&apos;s Note</p>
                    </div>
                    <p className="text-sm text-gray-600 italic leading-relaxed">{o.reasoning}</p>
                  </div>
                )}

                {/* Action feedback */}
                {actionMessage[index] && (
                  <div className={`mx-5 mb-3 p-3 rounded-xl text-sm text-center font-medium ${actionType[index] === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    {actionMessage[index]}
                  </div>
                )}

                {/* Action buttons */}
                <div className="flex gap-3 p-5 pt-0">
                  <button onClick={() => handleWear(o, index)} disabled={actionLoading[index]}
                    className="flex-1 py-3 rounded-xl bg-primary text-white text-sm font-bold disabled:opacity-50 flex items-center justify-center gap-2">
                    {actionLoading[index] ? '...' : <><span className="material-symbols-outlined text-lg">checkroom</span> Wear</>}
                  </button>
                  <button onClick={() => handleSave(o, index)} disabled={actionLoading[index]}
                    className="flex-1 py-3 rounded-xl bg-white border border-gray-200 text-sm font-bold disabled:opacity-50 flex items-center justify-center gap-2">
                    {actionLoading[index] ? '...' : <><span className="material-symbols-outlined text-lg">bookmark</span> Save</>}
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
    <div className="flex flex-col pb-4">
      <header className="sticky top-0 z-10 flex items-center bg-[var(--background)]/80 backdrop-blur-md p-4 border-b border-gray-200">
        <h2 className="text-lg font-bold leading-tight tracking-tight flex-1 text-center">Style Preferences</h2>
      </header>

      <div className="px-5 pt-6">
        <h2 className="text-2xl font-extrabold tracking-tight">What&apos;s the occasion?</h2>
        <p className="text-gray-500 text-sm mt-1 mb-4">Tell us more about the event</p>

        {/* Progress bar */}
        <div className="flex items-center gap-3 mb-6">
          <div className="flex-1 h-2 rounded-full bg-gray-200 overflow-hidden">
            <div className={`h-full bg-primary rounded-full transition-all duration-500 ${occasion ? 'w-full' : 'w-1/3'}`} />
          </div>
          <span className="text-xs font-bold text-gray-500">{occasion ? '100%' : '33%'}</span>
        </div>
      </div>

      {/* Occasion grid */}
      <div className="grid grid-cols-2 gap-4 px-5 pb-6">
        {Object.entries(OCCASIONS).map(([key, val]) => (
          <button
            key={key}
            onClick={() => setOccasion(key)}
            className={`relative flex flex-col items-start p-4 rounded-2xl border-2 transition-all text-left aspect-[4/3] justify-end ${occasion === key
                ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                : 'border-transparent bg-white hover:border-primary/30'
              }`}
          >
            {occasion === key && (
              <div className="absolute top-3 right-3 bg-primary text-white rounded-full p-1">
                <span className="material-symbols-outlined text-sm">check</span>
              </div>
            )}
            <span className={`material-symbols-outlined text-3xl mb-2 ${occasion === key ? 'text-primary' : 'text-gray-400'}`}>
              {val.icon}
            </span>
            <p className="text-base font-bold">{key}</p>
          </button>
        ))}
      </div>

      {/* Generate button */}
      <div className="p-5 pt-0">
        <button
          onClick={handleGenerate}
          disabled={loading || !occasion}
          className="w-full bg-primary hover:bg-blue-700 text-white font-bold py-4 rounded-2xl shadow-lg shadow-primary/25 transition-all disabled:opacity-50 flex items-center justify-center gap-2 text-lg"
        >
          {loading ? (
            <span className="pulse-soft">Generating...</span>
          ) : (
            <>Generate Outfits <span className="material-symbols-outlined">arrow_forward</span></>
          )}
        </button>
      </div>
    </div>
  )
}
