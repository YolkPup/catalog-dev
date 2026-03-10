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
        const resolved = savedData.map(outfit => ({
          ...outfit,
          items: resolveOutfitItems(outfit, freshItems)
        }))
        setSavedOutfits(resolved)
      }

      // Fetch history
      const { data: historyData } = await supabase
        .from('worn_outfits')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (historyData) {
        const resolved = historyData.map(outfit => ({
          ...outfit,
          items: resolveOutfitItems(outfit, freshItems)
        }))
        setHistory(resolved)
      }

      setLoading(false)
    }
    loadData()
  }, [user])

  // ===== Actions =====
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

    const { error } = await supabase.from('worn_outfits').insert({
      user_id: user.id,
      occasion: outfit.occasion,
      top_id: outfit.top_id,
      bottom_id: outfit.bottom_id,
      shoes_id: outfit.shoes_id,
    })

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
      <div className="flex flex-col items-center justify-center py-20 bg-slate-50 dark:bg-[#0B0F19] min-h-screen">
        <span className="material-symbols-outlined text-4xl text-blue-400 animate-pulse mb-3 drop-shadow-[0_0_15px_rgba(59,130,246,0.5)]">bookmark</span>
        <p className="text-slate-600 dark:text-slate-400 text-sm font-medium">Loading collections...</p>
      </div>
    )
  }

  const currentList = activeTab === 'saved' ? savedOutfits : history

  return (
    <div className="flex flex-col pb-6 min-h-screen bg-slate-50 dark:bg-[#0B0F19] text-slate-800 dark:text-slate-200">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-white dark:bg-[#131B2F]/80 backdrop-blur-xl border-b border-slate-200 dark:border-white/5 shadow-sm transition-all">
        <div className="flex items-center justify-between px-5 py-4">
          <h1 className="text-[22px] font-black tracking-tight text-slate-900 dark:text-white drop-shadow-sm">Collections</h1>
          <span className="text-[13px] text-slate-600 dark:text-slate-400 font-bold uppercase tracking-wide">{currentList.length} outfits</span>
        </div>
        {/* Tabs */}
        <div className="flex px-5 gap-1 mt-1">
          <button
            onClick={() => setActiveTab('saved')}
            className={`flex-1 pb-3 text-[15px] font-extrabold text-center border-b-[3px] transition-all ${activeTab === 'saved'
              ? 'border-blue-500 text-blue-400 drop-shadow-[0_0_8px_rgba(59,130,246,0.3)]'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-300'
              }`}
          >
            Saved Outfits
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 pb-3 text-[15px] font-extrabold text-center border-b-[3px] transition-all ${activeTab === 'history'
              ? 'border-blue-500 text-blue-400 drop-shadow-[0_0_8px_rgba(59,130,246,0.3)]'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-300'
              }`}
          >
            Outfit History
          </button>
        </div>
      </header>

      {/* Content */}
      {currentList.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-20 text-center fade-in">
          <div className="relative w-24 h-24 mb-6">
            <div className={`absolute inset-0 rounded-full blur-xl animate-pulse ${activeTab === 'saved' ? 'bg-indigo-500/20' : 'bg-emerald-500/20'}`} />
            <div className={`relative flex w-full h-full rounded-[2rem] items-center justify-center shadow-[0_8px_20px_rgba(0,0,0,0.4)] border border-slate-200 dark:border-white/5 ${activeTab === 'saved' ? 'bg-gradient-to-br from-indigo-500/20 to-indigo-900/40 text-indigo-400' : 'bg-gradient-to-br from-emerald-500/20 to-emerald-900/40 text-emerald-400'}`}>
              <span className="material-symbols-outlined text-[40px]">
                {activeTab === 'saved' ? 'bookmark_border' : 'history'}
              </span>
            </div>
          </div>
          <h3 className="text-[20px] font-black text-slate-900 dark:text-white mb-2 leading-tight">
            {activeTab === 'saved' ? 'No saved outfits yet' : 'No outfit history yet'}
          </h3>
          <p className="text-slate-600 dark:text-slate-400 text-sm font-medium max-w-[260px]">
            {activeTab === 'saved'
              ? 'Generate outfits and save your favorites here!'
              : 'Wear some outfits to see them appear here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-5 px-5 pt-6">
          {currentList.map((outfit) => (
            <div
              key={outfit.id}
              className="bg-white dark:bg-[#131B2F] rounded-[1.5rem] border border-slate-200 dark:border-white/5 overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.5)] fade-up group hover:border-slate-300 dark:border-white/10 transition-colors"
            >
              {/* Outfit header */}
              <div className="flex items-center justify-between px-5 pt-5 pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-black text-blue-400 uppercase tracking-widest bg-blue-500/10 border border-blue-500/20 px-3 py-1.5 rounded-full shadow-[inset_0_0_10px_rgba(59,130,246,0.1)]">
                    {outfit.occasion}
                  </span>
                </div>
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  {new Date(outfit.created_at).toLocaleDateString()}
                </span>
              </div>

              {/* Item thumbnails */}
              <div className="flex gap-4 px-5 py-4 justify-center">
                {outfit.items?.map((item: any, idx: number) => (
                  <div key={idx} className="flex flex-col items-center gap-2">
                    <div className="w-[90px] h-[90px] rounded-[1rem] overflow-hidden bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/5 shadow-[0_4px_10px_rgba(0,0,0,0.3)]">
                      {item.signedUrl ? (
                        <img src={item.signedUrl} alt={item.type} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <span className="material-symbols-outlined text-[36px] text-slate-600">image</span>
                        </div>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 font-extrabold uppercase tracking-wide">{item.type}</p>
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div className="flex gap-3 px-5 pb-5 pt-2">
                {activeTab === 'saved' && (
                  <button
                    onClick={() => handleWear(outfit)}
                    className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-bold flex items-center justify-center gap-2 hover:shadow-[0_0_20px_rgba(255,255,255,0.2)] active:scale-[0.98] transition-all"
                  >
                    <span className="material-symbols-outlined text-[18px]">checkroom</span>
                    Wear Today
                  </button>
                )}
                <button
                  onClick={() => handleDeleteClick(outfit.id, activeTab)}
                  className="flex-1 py-3.5 rounded-xl bg-slate-50 dark:bg-[#1A233A] border border-slate-300 dark:border-white/10 text-red-400 text-sm font-bold flex items-center justify-center gap-2 hover:bg-white/90 dark:bg-black/40 hover:text-red-500 active:scale-[0.98] transition-colors"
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
        <div className="fixed inset-0 bg-white/95 dark:bg-black/60 backdrop-blur-md flex items-center justify-center z-50 fade-in">
          <div className="bg-white dark:bg-[#131B2F] border border-slate-300 dark:border-white/10 p-7 rounded-[2rem] shadow-[0_20px_40px_rgba(0,0,0,0.5)] max-w-[320px] w-full mx-6 transform transition-all scale-100">
            <div className="w-14 h-14 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-5 mx-auto shadow-[0_0_20px_rgba(239,68,68,0.2)]">
              <span className="material-symbols-outlined text-red-400 text-[28px]">warning</span>
            </div>
            <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2 text-center leading-tight tracking-tight">
              {deleteType === 'saved' ? 'Delete Outfit?' : 'Remove from History?'}
            </h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm mb-7 text-center font-medium leading-relaxed">
              This action cannot be undone. Are you sure you want to proceed?
            </p>
            <div className="flex flex-col gap-3">
              <button
                onClick={confirmDelete}
                className="w-full py-3.5 rounded-xl bg-red-500/20 border border-red-500/20 text-red-400 text-sm font-black hover:bg-red-500/30 hover:text-red-300 transition-colors shadow-[0_4px_10px_rgba(239,68,68,0.1)] active:scale-[0.98]"
              >
                {deleteType === 'saved' ? 'Yes, Delete' : 'Yes, Remove'}
              </button>
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="w-full py-3.5 rounded-xl bg-slate-50 dark:bg-[#1A233A] border border-slate-300 dark:border-white/10 text-slate-700 dark:text-slate-300 text-sm font-bold hover:bg-slate-100 dark:bg-white/5 hover:text-slate-900 dark:text-white transition-colors active:scale-[0.98]"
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
