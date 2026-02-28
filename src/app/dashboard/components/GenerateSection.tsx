'use client'

import { useState } from 'react'
import { supabase } from '../../../lib/supabase'

interface GenerateSectionProps {
  user: any
  items: any[]
}

// Occasion descriptions for better AI context
const OCCASIONS = {
  'Work': 'Professional business setting, office environment, typically Monday-Friday workdays. Think smart casual or business formal.',
  'Casual': 'Relaxed everyday wear, running errands, hanging out with friends. Comfortable and laid-back.',
  'Date Night': 'Romantic evening outing, dinner date, or special occasion with someone special. Look stylish and put-together.',
  'Formal Event': 'Black tie event, wedding, gala, or important ceremony. Elegant and sophisticated attire required.',
  'Gym/Active': 'Working out, exercising, sports activities. Athletic wear that allows movement and breathability.',
  'Party': 'Birthday party, celebration, nightclub, or social gathering. Fun, trendy, and eye-catching.',
  'Vacation': 'Beach trip, holiday getaway, resort wear. Light, breathable, and vacation-appropriate.',
  'Interview': 'Job interview, important meeting. Professional, polished, and conservative.',
}

export default function GenerateSection({ user, items }: GenerateSectionProps) {

  const [occasion, setOccasion] = useState('')
  const [outfits, setOutfits] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [emptyMessage, setEmptyMessage] = useState('')
  const [actionLoading, setActionLoading] = useState<{ [key: number]: boolean }>({})
  const [actionMessage, setActionMessage] = useState<{ [key: number]: string }>({})
  const [actionType, setActionType] = useState<{ [key: number]: 'success' | 'error' }>({})

  const handleGenerate = async () => {
    if (!user || !occasion) return

    setLoading(true)
    setOutfits([])
    setEmptyMessage('')

    // Get the description for the selected occasion
    const occasionDescription = OCCASIONS[occasion as keyof typeof OCCASIONS] || ''

    const res = await fetch('/api/generate-outfit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: user.id,
        occasion,
        occasionDescription, // Send description to AI
      }),
    })

    const data = await res.json()

    setOutfits(data.outfits || [])
    setEmptyMessage(data.message || '')
    setLoading(false)
  }

  const handleWear = async (o: any, index: number) => {
    if (!user) return

    setActionLoading(prev => ({ ...prev, [index]: true }))
    setActionMessage(prev => ({ ...prev, [index]: '' }))

    // Check if this outfit was already worn today
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const { data: existingOutfits } = await supabase
      .from('worn_outfits')
      .select('*')
      .eq('user_id', user.id)
      .eq('occasion', occasion)
      .eq('top_id', o.top?.id)
      .eq('bottom_id', o.bottom?.id)
      .eq('shoes_id', o.shoes?.id)
      .gte('created_at', today.toISOString())

    if (existingOutfits && existingOutfits.length > 0) {
      setActionLoading(prev => ({ ...prev, [index]: false }))
      setActionType(prev => ({ ...prev, [index]: 'error' }))
      setActionMessage(prev => ({ ...prev, [index]: 'Already worn this outfit today!' }))
      return
    }

    const { error } = await supabase.from('worn_outfits').insert({
      user_id: user.id,
      occasion,
      top_id: o.top?.id,
      bottom_id: o.bottom?.id,
      shoes_id: o.shoes?.id,
    })

    setActionLoading(prev => ({ ...prev, [index]: false }))

    if (error) {
      setActionType(prev => ({ ...prev, [index]: 'error' }))
      setActionMessage(prev => ({ ...prev, [index]: 'Error: ' + error.message }))
      return
    }

    setActionType(prev => ({ ...prev, [index]: 'success' }))
    setActionMessage(prev => ({ ...prev, [index]: 'Worn! Great choice!' }))
  }

  const handleSave = async (o: any, index: number) => {
    if (!user) return

    setActionLoading(prev => ({ ...prev, [index]: true }))
    setActionMessage(prev => ({ ...prev, [index]: '' }))

    // Check if this outfit is already saved
    const { data: existingOutfits } = await supabase
      .from('saved_outfits')
      .select('*')
      .eq('user_id', user.id)
      .eq('occasion', occasion)
      .eq('top_id', o.top?.id)
      .eq('bottom_id', o.bottom?.id)
      .eq('shoes_id', o.shoes?.id)

    if (existingOutfits && existingOutfits.length > 0) {
      setActionLoading(prev => ({ ...prev, [index]: false }))
      setActionType(prev => ({ ...prev, [index]: 'error' }))
      setActionMessage(prev => ({ ...prev, [index]: 'Already saved!' }))
      return
    }

    const { error } = await supabase.from('saved_outfits').insert({
      user_id: user.id,
      occasion,
      top_id: o.top?.id,
      bottom_id: o.bottom?.id,
      shoes_id: o.shoes?.id,
    })

    setActionLoading(prev => ({ ...prev, [index]: false }))

    if (error) {
      setActionType(prev => ({ ...prev, [index]: 'error' }))
      setActionMessage(prev => ({ ...prev, [index]: 'Error: ' + error.message }))
      return
    }

    setActionType(prev => ({ ...prev, [index]: 'success' }))
    setActionMessage(prev => ({ ...prev, [index]: 'Saved!' }))
  }

  return (
    <div className="max-w-3xl space-y-8">

      <h1 className="text-2xl font-bold">
        Generate Outfit
      </h1>

      {/* Occasion */}
      <div className="space-y-4">

        <select
          value={occasion}
          onChange={(e) => setOccasion(e.target.value)}
          className="
            w-full px-4 py-3 rounded-xl border
            bg-white text-black
            border-gray-300
            dark:bg-gray-800 dark:text-white dark:border-gray-700
          "
        >
          <option value="">Select Occasion</option>
          <option value="Work">Work</option>
          <option value="Casual">Casual</option>
          <option value="Date Night">Date Night</option>
          <option value="Formal Event">Formal Event</option>
          <option value="Gym/Active">Gym/Active</option>
          <option value="Party">Party</option>
          <option value="Vacation">Vacation</option>
          <option value="Interview">Interview</option>
        </select>

        {/* Occasion Description */}
        {occasion && OCCASIONS[occasion as keyof typeof OCCASIONS] && (
          <div className="p-4 rounded-xl bg-gray-100 dark:bg-gray-800 text-sm">
            <span className="font-medium">📝 Context: </span>
            <span className="opacity-80">{OCCASIONS[occasion as keyof typeof OCCASIONS]}</span>
          </div>
        )}

        <button
          onClick={handleGenerate}
          disabled={loading || !occasion}
          className="
            w-full py-3 rounded-xl
            bg-black text-white
            dark:bg-white dark:text-black
            font-semibold
            disabled:opacity-50 disabled:cursor-not-allowed
          "
        >
          {loading ? 'Generating...' : 'Generate Outfit'}
        </button>

      </div>

      {/* Loading */}
      {loading && (
        <div className="text-center py-12 animate-pulse">
          Styling your outfit...
        </div>
      )}

      {/* Empty State */}
      {!loading && emptyMessage && (
        <div className="
          p-8 rounded-3xl
          bg-gray-100 dark:bg-gray-800
          text-center
        ">
          <p className="text-lg font-medium">
            {emptyMessage}
          </p>
        </div>
      )}

      {/* Results */}
      {!loading && outfits.length > 0 && (
        <div className="space-y-6">

          {outfits.map((o, index) => (
            <div
              key={index}
              className="
                p-8 rounded-3xl shadow-md
                bg-white border border-gray-200
                dark:bg-gray-900 dark:border-gray-800
              "
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-semibold">
                  Outfit {index + 1}
                </h3>
                <span className="text-xs opacity-60">
                  {occasion}
                </span>
              </div>

              <div className="flex gap-6 mb-6 flex-wrap">

                {o.top && (
                  <div className="w-40">
                    <img
                      src={items.find(i => i.id === o.top.id)?.signedUrl}
                      className="w-full h-40 object-cover rounded-2xl"
                    />
                    <p className="text-xs opacity-70 mt-2 text-center">Top</p>
                  </div>
                )}

                {o.bottom && (
                  <div className="w-40">
                    <img
                      src={items.find(i => i.id === o.bottom.id)?.signedUrl}
                      className="w-full h-40 object-cover rounded-2xl"
                    />
                    <p className="text-xs opacity-70 mt-2 text-center">Bottom</p>
                  </div>
                )}

                {o.shoes && (
                  <div className="w-40">
                    <img
                      src={items.find(i => i.id === o.shoes.id)?.signedUrl}
                      className="w-full h-40 object-cover rounded-2xl"
                    />
                    <p className="text-xs opacity-70 mt-2 text-center">Shoes</p>
                  </div>
                )}

              </div>
              <p className="text-sm opacity-70 mb-6">
                {o.reasoning}
              </p>

              {/* Action Feedback Message */}
              {actionMessage[index] && (
                <div className={`mb-4 p-3 rounded-xl text-sm text-center ${actionType[index] === 'success'
                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                    : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                  }`}>
                  {actionMessage[index]}
                </div>
              )}

              <div className="flex gap-4 relative z-10">
                <button
                  onClick={() => handleWear(o, index)}
                  disabled={actionLoading[index]}
                  className="flex-1 py-3 rounded-2xl bg-black text-white dark:bg-white dark:text-black disabled:opacity-50 cursor-pointer relative z-20"
                >
                  {actionLoading[index] ? '...' : 'Wear'}
                </button>

                <button
                  onClick={() => handleSave(o, index)}
                  disabled={actionLoading[index]}
                  className="flex-1 py-3 rounded-2xl bg-gray-200 dark:bg-gray-700 disabled:opacity-50 cursor-pointer relative z-20"
                >
                  {actionLoading[index] ? '...' : 'Save'}
                </button>
              </div>

            </div>
          ))}

        </div>
      )}

    </div>
  )
}
