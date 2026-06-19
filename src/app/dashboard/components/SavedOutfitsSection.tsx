'use client'

import { useState, useEffect } from 'react'
import { supabase } from '../../../lib/supabase'

interface SavedOutfitsSectionProps {
  user: any
  items: any[]
  initialTab?: 'saved' | 'history'
}

export default function SavedOutfitsSection({ user, items: propItems, initialTab = 'saved' }: SavedOutfitsSectionProps) {
  const [activeTab, setActiveTab] = useState<'saved' | 'history'>(initialTab)
  const [savedOutfits, setSavedOutfits] = useState<any[]>([])
  const [history, setHistory] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState<any[]>(propItems || [])
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    if (propItems && propItems.length > 0) {
      setItems(propItems)
    }
  }, [propItems])

  useEffect(() => {
    setActiveTab(initialTab)
  }, [initialTab])

  const fetchFreshItems = async () => {
    if (!user) return []
    const { data } = await supabase
      .from('clothing_items')
      .select('*')
      .eq('user_id', user.id)

    if (!data) return []

    const withUrls = await Promise.all(
      data.map(async (item) => {
        const { data: signed } = await supabase.storage
          .from('wardrobe')
          .createSignedUrl(item.image_url, 3600)
        return { ...item, signedUrl: signed?.signedUrl }
      })
    )
    setItems(withUrls)
    return withUrls
  }

  const resolveOutfitItems = (outfit: any, currentItems: any[]) => {
    const outfitItems = []
    const isSingleMainPiece = outfit.top_id && !outfit.bottom_id
    if (outfit.top_id) {
      const topItem = currentItems.find(i => i.id === outfit.top_id)
      if (topItem) outfitItems.push({ ...topItem, type: isSingleMainPiece ? 'main' : 'top' })
    }
    if (outfit.bottom_id) {
      const bottomItem = currentItems.find(i => i.id === outfit.bottom_id)
      if (bottomItem) outfitItems.push({ ...bottomItem, type: 'bottom' })
    }
    if (outfit.shoes_id) {
      const shoesItem = currentItems.find(i => i.id === outfit.shoes_id)
      if (shoesItem) outfitItems.push({ ...shoesItem, type: 'shoes' })
    }
    return outfitItems
  }

  useEffect(() => {
    const loadData = async () => {
      if (!user) return
      setLoading(true)

      const freshItems = items.length > 0 ? items : await fetchFreshItems()

      // Fetch saved outfits
      const { data: savedData } = await supabase
        .from('saved_outfits')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (savedData) {
        const resolved = await Promise.all(savedData.map(async (outfit) => ({
          ...outfit,
          items: resolveOutfitItems(outfit, freshItems),
        })))
        setSavedOutfits(resolved)
      }

      // Fetch history
      const { data: historyData } = await supabase
        .from('worn_outfits')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (historyData) {
        const resolved = await Promise.all(historyData.map(async (outfit) => ({
          ...outfit,
          items: resolveOutfitItems(outfit, freshItems),
        })))
        setHistory(resolved)
      }

      setLoading(false)
    }
    loadData()
  }, [user])

  const handleWear = async (outfit: any) => {
    if (!user) return
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    let duplicateQuery = supabase
      .from('worn_outfits')
      .select('*')
      .eq('user_id', user.id)
      .eq('occasion', outfit.occasion)
      .eq('top_id', outfit.top_id)
      .gte('created_at', today.toISOString())

    duplicateQuery = outfit.bottom_id
      ? duplicateQuery.eq('bottom_id', outfit.bottom_id)
      : duplicateQuery.is('bottom_id', null)

    duplicateQuery = outfit.shoes_id
      ? duplicateQuery.eq('shoes_id', outfit.shoes_id)
      : duplicateQuery.is('shoes_id', null)

    const { data: existing } = await duplicateQuery

    if (existing && existing.length > 0) {
      setStatusMessage({ type: 'error', text: 'This outfit is already recorded for today.' })
      return
    }

    const wearPayload = {
      user_id: user.id,
      occasion: outfit.occasion,
      top_id: outfit.top_id,
      bottom_id: outfit.bottom_id,
      shoes_id: outfit.shoes_id,
    }
    const { error } = await supabase.from('worn_outfits').insert(wearPayload)

    if (error) {
      setStatusMessage({ type: 'error', text: error.message || 'Could not mark this outfit as worn.' })
      return
    }

    setStatusMessage({ type: 'success', text: 'Outfit marked as worn.' })
    const { data: historyData } = await supabase
      .from('worn_outfits')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (historyData) {
      setHistory(historyData.map((entry) => ({
        ...entry,
        items: resolveOutfitItems(entry, items),
      })))
    }
  }

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)
  const [deleteType, setDeleteType] = useState<'saved' | 'history'>('saved')

  const handleDeleteClick = (id: string, type: 'saved' | 'history') => {
    setDeleteConfirmId(id)
    setDeleteType(type)
  }

  const confirmDelete = async () => {
    if (!deleteConfirmId) return
    const table = deleteType === 'saved' ? 'saved_outfits' : 'worn_outfits'

    const { error } = await supabase.from(table).delete().eq('id', deleteConfirmId)

    if (error) {
      setStatusMessage({ type: 'error', text: error.message || 'Could not remove this outfit.' })
      setDeleteConfirmId(null)
      return
    }

    if (deleteType === 'saved') {
      setSavedOutfits(prev => prev.filter(o => o.id !== deleteConfirmId))
    } else {
      setHistory(prev => prev.filter(o => o.id !== deleteConfirmId))
    }
    setDeleteConfirmId(null)
    setStatusMessage({ type: 'success', text: deleteType === 'saved' ? 'Saved outfit deleted.' : 'History record removed.' })
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center py-20 text-[#171412]">
        <span className="material-symbols-outlined mb-3 text-4xl text-[#7a513b] animate-pulse">bookmark</span>
        <p className="text-sm font-medium text-[#756b63]">Loading collections...</p>
      </div>
    )
  }

  const currentList = activeTab === 'saved' ? savedOutfits : history
  const titleWords: Record<string, string[]> = {
    Work: ['Polished', 'Sharp', 'Clean'],
    Casual: ['Easy', 'Relaxed', 'Everyday'],
    'Date Night': ['Evening', 'Soft', 'Confident'],
    'Formal Event': ['Refined', 'Elevated', 'Occasion'],
    Ethnic: ['Traditional', 'Elegant', 'Heritage'],
    Party: ['Bold', 'After-Dark', 'Statement'],
    Vacation: ['Resort', 'Breezy', 'Travel'],
    Interview: ['Composed', 'Focused', 'Professional'],
    'Gym/Active': ['Active', 'Performance', 'Fresh'],
  }

  const getItemName = (item: any) => item?.subcategory || item?.category || item?.type || 'Item'
  const getItemColor = (item: any) => item?.color || 'Neutral'
  const formatOccasion = (occasion: string) => occasion || 'Outfit'
  const sentenceCase = (value: string) => value ? value.charAt(0).toUpperCase() + value.slice(1) : value
  const getLookTitle = (outfit: any, index: number) => {
    const occasion = formatOccasion(outfit.occasion)
    const words = titleWords[occasion] || ['Curated', 'Styled', 'Ready']
    return `${words[index % words.length]} ${occasion} Look`
  }
  const getStyleNote = (outfit: any) => {
    const outfitItems = outfit.items || []
    const colors = [...new Set(outfitItems.map((item: any) => getItemColor(item)).filter(Boolean))]
      .slice(0, 2)
      .join(' and ')
    const pieces = outfitItems.map((item: any) => getItemName(item)).slice(0, 3).join(', ')
    const verb = outfitItems.length === 1 ? 'makes' : 'make'
    if (colors && pieces) {
      return sentenceCase(`${colors} tones keep this combination cohesive while ${pieces} ${verb} it ready for ${formatOccasion(outfit.occasion).toLowerCase()}.`)
    }
    return sentenceCase(`A saved ${formatOccasion(outfit.occasion).toLowerCase()} combination ready to repeat.`)
  }
  const orderedItems = (outfit: any) => {
    const items = outfit.items || []
    const order = ['main', 'top', 'bottom', 'shoes']
    return [...items].sort((a: any, b: any) => order.indexOf(a.type) - order.indexOf(b.type))
  }

  return (
    <div className="min-h-screen px-4 pb-24 pt-5 text-[#171412] sm:px-6 lg:px-8 lg:pb-10">
      {/* Header */}
      <header className="mx-auto max-w-5xl rounded-[1.75rem] border border-[#e7ddd3] bg-white p-5 shadow-[0_16px_45px_rgba(53,40,30,0.08)] sm:p-7">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.22em] text-[#9a6b43]">Collections</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight">
              {activeTab === 'saved' ? 'Saved looks' : 'Outfit history'}
            </h1>
          </div>
          <span className="rounded-full bg-[#f1e8dd] px-3 py-1.5 text-xs font-black uppercase tracking-[0.16em] text-[#756b63]">
            {currentList.length} {activeTab === 'saved' ? 'outfits' : 'records'}
          </span>
        </div>
        {/* Tabs */}
        <div className="mt-5 grid grid-cols-2 gap-2 rounded-2xl bg-[#f4ece3] p-1">
          <button
            onClick={() => setActiveTab('saved')}
            className={`rounded-xl px-4 py-3 text-sm font-extrabold transition-all ${activeTab === 'saved'
              ? 'bg-white text-[#171412] shadow-sm'
              : 'text-[#756b63] hover:text-[#171412]'
              }`}
          >
            Saved Outfits
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`rounded-xl px-4 py-3 text-sm font-extrabold transition-all ${activeTab === 'history'
              ? 'bg-white text-[#171412] shadow-sm'
              : 'text-[#756b63] hover:text-[#171412]'
              }`}
          >
            Outfit History
          </button>
        </div>
      </header>

      {statusMessage && (
        <div className={`mx-auto mt-4 flex max-w-5xl items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-bold shadow-[0_16px_45px_rgba(53,40,30,0.06)] ${statusMessage.type === 'success'
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
          : 'border-red-200 bg-red-50 text-red-700'
          }`}>
          <span>{statusMessage.text}</span>
          <button onClick={() => setStatusMessage(null)} className="rounded-lg px-2 py-1 text-xs font-black uppercase tracking-[0.12em] opacity-75 hover:opacity-100">
            Dismiss
          </button>
        </div>
      )}

      {/* Content */}
      {currentList.length === 0 ? (
        <div className="mx-auto mt-6 flex max-w-5xl flex-col items-center justify-center rounded-[1.75rem] border border-[#e7ddd3] bg-white px-6 py-20 text-center shadow-[0_16px_45px_rgba(53,40,30,0.08)] fade-in">
          <div className="relative mb-6 h-20 w-20">
            <div className="relative flex h-full w-full items-center justify-center rounded-2xl bg-[#f1e8dd] text-[#7a513b]">
              <span className="material-symbols-outlined text-[40px]">
                {activeTab === 'saved' ? 'bookmark_border' : 'history'}
              </span>
            </div>
          </div>
          <h3 className="text-[20px] font-black text-[#171412] mb-2 leading-tight">
            {activeTab === 'saved' ? 'No saved outfits yet' : 'No outfit history yet'}
          </h3>
          <p className="text-[#756b63] text-sm font-medium max-w-sm leading-6">
            {activeTab === 'saved'
              ? 'Save generated looks you would repeat. They will stay here for quick access.'
              : 'Mark outfits as worn to build a clean record of what you have used.'}
          </p>
        </div>
      ) : (
        <div className="mx-auto grid max-w-5xl gap-5 pt-6 lg:grid-cols-2">
          {currentList.map((outfit, index) => {
            const displayItems = orderedItems(outfit)
            const primary = displayItems.find((item: any) => item.type === 'main' || item.type === 'top') || displayItems[0]
            const secondary = displayItems.find((item: any) => item.type === 'bottom') || displayItems[1]
            const shoes = displayItems.find((item: any) => item.type === 'shoes') || displayItems[2]

            return (
            <article
              key={outfit.id}
              className="overflow-hidden rounded-[1.75rem] border border-[#e7ddd3] bg-white shadow-[0_16px_45px_rgba(53,40,30,0.08)] fade-up transition-colors hover:border-[#cdbdac]"
            >
              <div className="p-5">
                <div className="mb-4 flex items-start justify-between gap-4">
                  <div>
                    <span className="inline-flex rounded-full border border-[#eadfd4] bg-[#f1e8dd] px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-[#7a513b]">
                    {outfit.occasion}
                  </span>
                    <h2 className="mt-3 text-xl font-black leading-tight tracking-tight">
                      {getLookTitle(outfit, index)}
                    </h2>
                  </div>
                  <span className="shrink-0 pt-1 text-[11px] font-bold uppercase tracking-wider text-[#8a7d70]">
                    {new Date(outfit.created_at).toLocaleDateString()}
                  </span>
                </div>

                <div className="relative h-[300px] overflow-hidden rounded-[1.45rem] border border-[#eadfd4] bg-[#fbf7f1]">
                  <div className="absolute inset-0 bg-[#f4ece3]" />
                  <div className="absolute left-4 top-4 rounded-full bg-white/85 px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-[#7a513b] shadow-sm">
                    Look {index + 1}
                  </div>

                  {primary && (
                    <div className="absolute left-5 top-14 h-[210px] w-[46%] overflow-hidden rounded-[1.25rem] border border-white/80 bg-[#fffaf4] shadow-[0_16px_34px_rgba(53,40,30,0.16)]">
                      {primary.signedUrl ? (
                        <img src={primary.signedUrl} alt={getItemName(primary)} className="h-full w-full object-contain p-2" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[#f4ece3] text-[#8a7d70]">
                          <span className="material-symbols-outlined text-[40px]">checkroom</span>
                        </div>
                      )}
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3">
                        <p className="truncate text-xs font-black capitalize text-white">{getItemName(primary)}</p>
                      </div>
                    </div>
                  )}

                  {secondary && (
                    <div className="absolute right-5 top-12 h-[128px] w-[38%] overflow-hidden rounded-[1.15rem] border border-white/80 bg-[#fffaf4] shadow-[0_14px_28px_rgba(53,40,30,0.14)]">
                      {secondary.signedUrl ? (
                        <img src={secondary.signedUrl} alt={getItemName(secondary)} className="h-full w-full object-contain p-2" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[#f4ece3] text-[#8a7d70]">
                          <span className="material-symbols-outlined text-[34px]">styler</span>
                        </div>
                      )}
                    </div>
                  )}

                  {shoes && (
                    <div className="absolute bottom-5 right-8 h-[94px] w-[34%] overflow-hidden rounded-[1rem] border border-white/80 bg-[#fffaf4] shadow-[0_14px_28px_rgba(53,40,30,0.14)]">
                      {shoes.signedUrl ? (
                        <img src={shoes.signedUrl} alt={getItemName(shoes)} className="h-full w-full object-contain p-2" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[#f4ece3] text-[#8a7d70]">
                          <span className="material-symbols-outlined text-[30px]">steps</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-4 rounded-2xl bg-[#f4ece3] p-4">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-[#7a513b]">auto_fix_high</span>
                    <p className="text-xs font-black uppercase tracking-[0.18em] text-[#9a6b43]">Why this works</p>
                  </div>
                  <p className="text-sm font-medium leading-6 text-[#5f564e]">{getStyleNote(outfit)}</p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {displayItems.map((item: any, idx: number) => (
                    <span key={`${outfit.id}-${item.id || idx}`} className="inline-flex items-center gap-2 rounded-full border border-[#eadfd4] bg-[#fffaf4] px-3 py-2 text-xs font-bold text-[#5f564e]">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#7a513b]" />
                      <span className="capitalize">{getItemName(item)}</span>
                    </span>
                  ))}
                </div>

              {/* Actions */}
              <div className="mt-5 flex gap-3">
                {activeTab === 'saved' && (
                  <button
                    onClick={() => handleWear(outfit)}
                    className="flex-1 py-3.5 rounded-xl bg-[#14110f] text-[#fffaf4] text-sm font-extrabold flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
                  >
                    <span className="material-symbols-outlined text-[18px]">checkroom</span>
                    Wear today
                  </button>
                )}
                <button
                  onClick={() => handleDeleteClick(outfit.id, activeTab)}
                  className="flex-1 py-3.5 rounded-xl bg-[#fffaf4] border border-red-200 text-red-500 text-sm font-bold flex items-center justify-center gap-2 hover:bg-red-50 active:scale-[0.98] transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">delete</span>
                  {activeTab === 'saved' ? 'Delete saved look' : 'Remove record'}
                </button>
              </div>
              </div>

            </article>
            )
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171412]/35 px-5 backdrop-blur-md fade-in">
          <div className="w-full max-w-[340px] rounded-[1.75rem] border border-[#e7ddd3] bg-white p-6 shadow-[0_24px_70px_rgba(53,40,30,0.22)]">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-red-100 bg-red-50">
              <span className="material-symbols-outlined text-red-500 text-[28px]">warning</span>
            </div>
            <h3 className="mb-2 text-center text-xl font-black leading-tight tracking-tight text-[#171412]">
              {deleteType === 'saved' ? 'Delete saved outfit?' : 'Remove history record?'}
            </h3>
            <p className="mb-7 text-center text-sm font-medium leading-relaxed text-[#756b63]">
              This action cannot be undone. Are you sure you want to proceed?
            </p>
            <div className="flex flex-col gap-3">
              <button
                onClick={confirmDelete}
                className="w-full rounded-xl bg-red-500 py-3.5 text-sm font-black text-white shadow-[0_14px_28px_rgba(239,68,68,0.18)] transition-colors hover:bg-red-600 active:scale-[0.98]"
              >
                {deleteType === 'saved' ? 'Delete outfit' : 'Remove record'}
              </button>
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="w-full rounded-xl border border-[#ded3c7] bg-[#fffaf4] py-3.5 text-sm font-bold text-[#332b25] transition-colors hover:bg-[#f4ece3] active:scale-[0.98]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
