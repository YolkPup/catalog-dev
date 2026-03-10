'use client'

import { useState, useEffect } from 'react'
import { supabase } from '../../../lib/supabase'

interface HistorySectionProps {
  user: any
  items: any[]
}

export default function HistorySection({ user, items: propItems }: HistorySectionProps) {
  const [history, setHistory] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState<any[]>(propItems || [])

  // Update items when propItems changes
  useEffect(() => {
    if (propItems && propItems.length > 0) {
      setItems(propItems)
    }
  }, [propItems])

  // Fetch items if not provided via props
  const fetchItems = async () => {
    if (!user) return

    const { data, error } = await supabase
      .from('clothing_items')
      .select('*')
      .eq('user_id', user.id)

    if (error) {
      console.error('Error fetching items:', error)
      return
    }

    const withUrls = await Promise.all(
      (data || []).map(async (item) => {
        const { data: signed } = await supabase.storage
          .from('wardrobe')
          .createSignedUrl(item.image_url, 3600)
        return { ...item, signedUrl: signed?.signedUrl }
      })
    )

    setItems(withUrls)
  }

  const fetchHistory = async (currentItems: any[]) => {
    if (!user) return

    setLoading(true)
    const { data, error } = await supabase
      .from('worn_outfits')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching history:', error)
      setLoading(false)
      return
    }

    // Add signed URLs to each item - use currentItems parameter
    const historyWithUrls = await Promise.all(
      (data || []).map(async (outfit) => {
        const outfitItems = []

        if (outfit.top_id) {
          const topItem = currentItems.find(i => i.id === outfit.top_id)
          if (topItem) {
            outfitItems.push({ ...topItem, type: 'top' })
          }
        }

        if (outfit.bottom_id) {
          const bottomItem = currentItems.find(i => i.id === outfit.bottom_id)
          if (bottomItem) {
            outfitItems.push({ ...bottomItem, type: 'bottom' })
          }
        }

        if (outfit.shoes_id) {
          const shoesItem = currentItems.find(i => i.id === outfit.shoes_id)
          if (shoesItem) {
            outfitItems.push({ ...shoesItem, type: 'shoes' })
          }
        }

        return { ...outfit, items: outfitItems }
      })
    )

    setHistory(historyWithUrls)
    setLoading(false)
  }

  useEffect(() => {
    const loadData = async () => {
      if (user) {
        // Fetch items first
        let currentItems = items
        if (!currentItems || currentItems.length === 0) {
          await fetchItems()
          currentItems = items // This might still be stale, so let's fetch fresh
        }

        // Re-fetch items to ensure we have the latest
        const { data: itemData } = await supabase
          .from('clothing_items')
          .select('*')
          .eq('user_id', user.id)

        let withUrls: any[] = []
        if (itemData) {
          withUrls = await Promise.all(
            itemData.map(async (item) => {
              const { data: signed } = await supabase.storage
                .from('wardrobe')
                .createSignedUrl(item.image_url, 3600)
              return { ...item, signedUrl: signed?.signedUrl }
            })
          )
          setItems(withUrls)
        }

        await fetchHistory(withUrls)
      }
    }
    loadData()
  }, [user])

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)

  const handleDeleteClick = (outfitId: string) => {
    setDeleteConfirmId(outfitId)
  }

  const confirmDelete = async (outfitId: string) => {
    console.log('Confirmed delete for outfit ID:', outfitId)

    try {
      // First, let's check if the record exists
      const { data: checkData, error: checkError } = await supabase
        .from('worn_outfits')
        .select('id')
        .eq('id', outfitId)

      console.log('Check result - data:', checkData, 'error:', checkError)

      if (checkError) {
        alert('Error checking outfit: ' + checkError.message)
        setDeleteConfirmId(null)
        return
      }

      if (!checkData || checkData.length === 0) {
        alert('Outfit not found in database')
        setDeleteConfirmId(null)
        return
      }

      // Now try to delete
      const { data, error } = await supabase
        .from('worn_outfits')
        .delete()
        .eq('id', outfitId)

      console.log('Delete result - data:', data, 'error:', error)

      if (error) {
        alert('Error deleting outfit: ' + error.message)
        setDeleteConfirmId(null)
        return
      }

      // Update local state immediately by removing the deleted outfit
      setHistory(prev => {
        const newState = prev.filter(outfit => outfit.id !== outfitId)
        console.log('Updated state from', prev.length, 'to', newState.length, 'items')
        return newState
      })

      console.log('Delete completed successfully')
      setDeleteConfirmId(null)
    } catch (err: any) {
      console.error('Unexpected error during delete:', err)
      alert('An unexpected error occurred: ' + err.message)
      setDeleteConfirmId(null)
    }
  }

  const cancelDelete = () => {
    setDeleteConfirmId(null)
  }

  if (loading) {
    return (
      <div className="p-10 text-center">
        <div className="animate-pulse text-gray-400">Loading history...</div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#1a1a1a]">Outfit History</h1>
        <p className="text-gray-500 text-sm mt-1">Your previously worn outfits</p>
      </div>

      {history.length === 0 ? (
        <div className="text-center py-12 p-8 rounded-2xl bg-white border border-gray-100">
          <p className="text-lg text-gray-500">
            No outfit history yet. Wear some outfits to see them here!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {history.map((outfit) => (
            <div
              key={outfit.id}
              className="
                p-6 rounded-2xl shadow-sm
                bg-white border border-gray-100
              "
            >
              <div className="flex justify-between items-center mb-4">
                <span className="font-bold text-[#1a1a1a]">{outfit.occasion}</span>
                <span className="text-xs text-gray-400">
                  {new Date(outfit.created_at).toLocaleDateString()}
                </span>
              </div>

              <div className="flex gap-3 mb-4 flex-wrap justify-center">
                {outfit.items?.map((item: any, idx: number) => (
                  <div key={idx} className="w-20">
                    <img
                      src={item.signedUrl}
                      alt={item.type}
                      className="w-full h-20 object-cover rounded-xl border border-gray-100"
                    />
                    <p className="text-xs text-gray-400 mt-1 text-center capitalize">
                      {item.type}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => handleDeleteClick(outfit.id)}
                  className="py-2 px-4 rounded-xl bg-white border border-gray-200 text-red-600 text-sm font-medium hover:bg-red-50 transition-colors"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Custom Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-white/90 dark:bg-black/40 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-2xl shadow-xl max-w-sm mx-4">
            <h3 className="text-lg font-bold text-[#1a1a1a] mb-4">Remove from History?</h3>
            <p className="text-gray-500 mb-6">
              Are you sure you want to remove this outfit from your history? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => cancelDelete()}
                className="flex-1 py-2.5 rounded-xl bg-white border border-gray-200 text-sm font-medium hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => confirmDelete(deleteConfirmId)}
                className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-sm font-medium hover:bg-red-600 transition-colors"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

