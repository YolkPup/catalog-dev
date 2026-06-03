'use client'

import { useState, useEffect } from 'react'
import { supabase } from '../../../lib/supabase'

interface SavedOutfitsSectionProps {
  user: any
  items: any[]
}

export default function SavedOutfitsSection({ user, items: propItems }: SavedOutfitsSectionProps) {
  const [activeTab, setActiveTab] = useState<'saved' | 'history'>('saved')
  const [savedOutfits, setSavedOutfits] = useState<any[]>([])
  const [history, setHistory] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState<any[]>(propItems || [])

  useEffect(() => {
    if (propItems && propItems.length > 0) {
      setItems(propItems)
    }
  }, [propItems])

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
    const isDressOutfit = outfit.top_id && !outfit.bottom_id
    if (outfit.top_id) {
      const topItem = currentItems.find(i => i.id === outfit.top_id)
      if (topItem) outfitItems.push({ ...topItem, type: isDressOutfit ? 'dress' : 'top' })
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

    const { data: existing } = await supabase
      .from('worn_outfits')
      .select('*')
      .eq('user_id', user.id)
      .eq('occasion', outfit.occasion)
      .eq('top_id', outfit.top_id)
      .eq('bottom_id', outfit.bottom_id)
      .eq('shoes_id', outfit.shoes_id)
      .gte('created_at', today.toISOString())

    if (existing && existing.length > 0) {
      alert('Already worn this outfit today!')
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
      alert('Error marking as worn: ' + error.message)
      return
    }

    alert('Marked as worn!')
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
      alert('Error deleting: ' + error.message)
      setDeleteConfirmId(null)
      return
    }

    if (deleteType === 'saved') {
      setSavedOutfits(prev => prev.filter(o => o.id !== deleteConfirmId))
    } else {
      setHistory(prev => prev.filter(o => o.id !== deleteConfirmId))
    }
    setDeleteConfirmId(null)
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

  return (
    <div className="min-h-screen px-4 pb-24 pt-5 text-[#171412] sm:px-6 lg:px-8 lg:pb-10">
      {/* Header */}
      <header className="mx-auto max-w-5xl rounded-[1.75rem] border border-[#e7ddd3] bg-white p-5 shadow-[0_16px_45px_rgba(53,40,30,0.08)] sm:p-7">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.22em] text-[#9a6b43]">Collections</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight">Saved looks</h1>
          </div>
          <span className="rounded-full bg-[#f1e8dd] px-3 py-1.5 text-xs font-black uppercase tracking-[0.16em] text-[#756b63]">{currentList.length} outfits</span>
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
          <p className="text-[#756b63] text-sm font-medium max-w-[260px]">
            {activeTab === 'saved'
              ? 'Generate outfits and save your favorites here!'
              : 'Wear some outfits to see them appear here.'}
          </p>
        </div>
      ) : (
        <div className="mx-auto max-w-5xl space-y-5 pt-6">
          {currentList.map((outfit) => (
            <div
              key={outfit.id}
              className="overflow-hidden rounded-[1.5rem] border border-[#e7ddd3] bg-white shadow-[0_16px_45px_rgba(53,40,30,0.08)] fade-up group transition-colors hover:border-[#cdbdac]"
            >
              {/* Outfit header */}
              <div className="flex items-center justify-between px-5 pt-5 pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-black text-[#7a513b] uppercase tracking-widest bg-[#f1e8dd] border border-[#eadfd4] px-3 py-1.5 rounded-full">
                    {outfit.occasion}
                  </span>
                </div>
                <span className="text-[11px] font-bold text-[#8a7d70] uppercase tracking-wider">
                  {new Date(outfit.created_at).toLocaleDateString()}
                </span>
              </div>

              {/* Item thumbnails */}
              <div className="flex gap-4 px-5 py-4 justify-center">
                {outfit.items?.map((item: any, idx: number) => (
                  <div key={idx} className="flex flex-col items-center gap-2">
                    <div className="w-[90px] h-[90px] rounded-[1rem] overflow-hidden bg-[#f4ece3] border border-[#eadfd4]">
                      {item.signedUrl ? (
                        <img src={item.signedUrl} alt={item.type} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <span className="material-symbols-outlined text-[36px] text-slate-600">image</span>
                        </div>
                      )}
                    </div>
                    <p className="text-[11px] text-[#8a7d70] font-extrabold uppercase tracking-wide">{item.type}</p>
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div className="flex gap-3 px-5 pb-5 pt-2">
                {activeTab === 'saved' && (
                  <button
                    onClick={() => handleWear(outfit)}
                    className="flex-1 py-3.5 rounded-xl bg-[#14110f] text-[#fffaf4] text-sm font-extrabold flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
                  >
                    <span className="material-symbols-outlined text-[18px]">checkroom</span>
                    Wear Today
                  </button>
                )}
                <button
                  onClick={() => handleDeleteClick(outfit.id, activeTab)}
                  className="flex-1 py-3.5 rounded-xl bg-[#fffaf4] border border-red-200 text-red-500 text-sm font-bold flex items-center justify-center gap-2 hover:bg-red-50 active:scale-[0.98] transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">delete</span>
                  {activeTab === 'saved' ? 'Delete' : 'Remove'}
                </button>
              </div>

            </div>
          ))}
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
              {deleteType === 'saved' ? 'Delete Outfit?' : 'Remove from History?'}
            </h3>
            <p className="mb-7 text-center text-sm font-medium leading-relaxed text-[#756b63]">
              This action cannot be undone. Are you sure you want to proceed?
            </p>
            <div className="flex flex-col gap-3">
              <button
                onClick={confirmDelete}
                className="w-full rounded-xl bg-red-500 py-3.5 text-sm font-black text-white shadow-[0_14px_28px_rgba(239,68,68,0.18)] transition-colors hover:bg-red-600 active:scale-[0.98]"
              >
                {deleteType === 'saved' ? 'Yes, Delete' : 'Yes, Remove'}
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
