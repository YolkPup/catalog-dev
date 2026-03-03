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
    if (outfit.top_id) {
      const topItem = currentItems.find(i => i.id === outfit.top_id)
      if (topItem) outfitItems.push({ ...topItem, type: 'top' })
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
      <div className="flex flex-col items-center justify-center py-20">
        <span className="material-symbols-outlined text-4xl text-primary animate-pulse mb-3">bookmark</span>
        <p className="text-gray-400 text-sm font-medium">Loading...</p>
      </div>
    )
  }

  const currentList = activeTab === 'saved' ? savedOutfits : history

  return (
    <div className="flex flex-col pb-4">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-[var(--background)]/80 backdrop-blur-md border-b border-gray-200">
        <div className="flex items-center justify-between px-5 py-4">
          <h1 className="text-xl font-bold tracking-tight">Collections</h1>
          <span className="text-xs text-gray-400 font-medium">{currentList.length} outfits</span>
        </div>
        {/* Tabs */}
        <div className="flex px-5 gap-1">
          <button
            onClick={() => setActiveTab('saved')}
            className={`flex-1 pb-3 text-sm font-bold text-center border-b-2 transition-colors ${activeTab === 'saved'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-400 hover:text-gray-600'
              }`}
          >
            Saved Outfits
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 pb-3 text-sm font-bold text-center border-b-2 transition-colors ${activeTab === 'history'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-400 hover:text-gray-600'
              }`}
          >
            Outfit History
          </button>
        </div>
      </header>

      {/* Content */}
      {currentList.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <span className="material-symbols-outlined text-6xl text-gray-300 mb-4">
            {activeTab === 'saved' ? 'bookmark_border' : 'history'}
          </span>
          <h3 className="text-xl font-bold text-gray-700 mb-2">
            {activeTab === 'saved' ? 'No saved outfits yet' : 'No outfit history yet'}
          </h3>
          <p className="text-gray-500 text-sm">
            {activeTab === 'saved'
              ? 'Generate outfits and save your favorites here!'
              : 'Wear some outfits to see them appear here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4 p-4">
          {currentList.map((outfit) => (
            <div
              key={outfit.id}
              className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm fade-up"
            >
              {/* Outfit header */}
              <div className="flex items-center justify-between px-5 pt-4 pb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-primary bg-primary/10 px-3 py-1 rounded-full">
                    {outfit.occasion}
                  </span>
                </div>
                <span className="text-xs text-gray-400">
                  {new Date(outfit.created_at).toLocaleDateString()}
                </span>
              </div>

              {/* Item thumbnails */}
              <div className="flex gap-3 px-5 py-3 justify-center">
                {outfit.items?.map((item: any, idx: number) => (
                  <div key={idx} className="flex flex-col items-center gap-1">
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-gray-100 border border-gray-100">
                      {item.signedUrl ? (
                        <img src={item.signedUrl} alt={item.type} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <span className="material-symbols-outlined text-gray-300">image</span>
                        </div>
                      )}
                    </div>
                    <p className="text-[10px] text-gray-400 font-medium capitalize">{item.type}</p>
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div className="flex gap-3 px-5 pb-4">
                {activeTab === 'saved' && (
                  <button
                    onClick={() => handleWear(outfit)}
                    className="flex-1 py-2.5 rounded-xl bg-primary text-white text-sm font-bold flex items-center justify-center gap-2 active:scale-95 transition-transform"
                  >
                    <span className="material-symbols-outlined text-lg">checkroom</span>
                    Wear
                  </button>
                )}
                <button
                  onClick={() => handleDeleteClick(outfit.id, activeTab)}
                  className="flex-1 py-2.5 rounded-xl bg-white border border-gray-200 text-red-500 text-sm font-bold flex items-center justify-center gap-2 hover:bg-red-50 transition-colors"
                >
                  <span className="material-symbols-outlined text-lg">delete</span>
                  {activeTab === 'saved' ? 'Delete' : 'Remove'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-2xl shadow-xl max-w-sm mx-4">
            <h3 className="text-lg font-bold text-gray-900 mb-3">
              {deleteType === 'saved' ? 'Delete Outfit?' : 'Remove from History?'}
            </h3>
            <p className="text-gray-500 text-sm mb-6">
              This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 py-2.5 rounded-xl bg-white border border-gray-200 text-sm font-bold hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-sm font-bold hover:bg-red-600 transition-colors"
              >
                {deleteType === 'saved' ? 'Delete' : 'Remove'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
