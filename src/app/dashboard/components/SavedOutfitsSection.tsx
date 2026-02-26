'use client'

import { useState, useEffect } from 'react'
import { supabase } from '../../../lib/supabase'

interface SavedOutfitsSectionProps {
  user: any
  items: any[]
}

export default function SavedOutfitsSection({ user, items: propItems }: SavedOutfitsSectionProps) {
  const [savedOutfits, setSavedOutfits] = useState<any[]>([])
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

  const fetchSavedOutfits = async (currentItems: any[]) => {
    if (!user) return

    setLoading(true)
    const { data, error } = await supabase
      .from('saved_outfits')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching saved outfits:', error)
      setLoading(false)
      return
    }

    // Add signed URLs to each item - use currentItems parameter
    const outfitsWithUrls = await Promise.all(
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

    setSavedOutfits(outfitsWithUrls)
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
        
        await fetchSavedOutfits(withUrls)
      }
    }
    loadData()
  }, [user])

  const handleWear = async (outfit: any) => {
    if (!user) return

    // Check if this outfit was already worn today
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const { data: existingOutfits } = await supabase
      .from('worn_outfits')
      .select('*')
      .eq('user_id', user.id)
      .eq('occasion', outfit.occasion)
      .eq('top_id', outfit.top_id)
      .eq('bottom_id', outfit.bottom_id)
      .eq('shoes_id', outfit.shoes_id)
      .gte('created_at', today.toISOString())

    if (existingOutfits && existingOutfits.length > 0) {
      alert('Already worn this outfit today!')
      return
    }

    // Mark as worn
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

    alert('Marked as worn! You can generate a new outfit now.')
  }

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)
  
  const handleDeleteClick = (outfitId: string) => {
    setDeleteConfirmId(outfitId)
  }
  
  const confirmDelete = async (outfitId: string) => {
    console.log('Confirmed delete for outfit ID:', outfitId)

    try {
      // First, let's check if the record exists
      const { data: checkData, error: checkError } = await supabase
        .from('saved_outfits')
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
        .from('saved_outfits')
        .delete()
        .eq('id', outfitId)

      console.log('Delete result - data:', data, 'error:', error)

      if (error) {
        alert('Error deleting outfit: ' + error.message)
        setDeleteConfirmId(null)
        return
      }

      // Update local state immediately by removing the deleted outfit
      setSavedOutfits(prev => {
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
        <div className="animate-pulse">Loading saved outfits...</div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl space-y-8">
      <h1 className="text-2xl font-bold">Saved Outfits</h1>

      {savedOutfits.length === 0 ? (
        <div className="text-center py-12 p-8 rounded-3xl bg-gray-100 dark:bg-gray-800">
          <p className="text-lg opacity-70">
            No saved outfits yet. Generate an outfit and save it!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {savedOutfits.map((outfit) => (
            <div
              key={outfit.id}
              className="
                p-6 rounded-3xl shadow-md
                bg-white border border-gray-200
                dark:bg-gray-900 dark:border-gray-800
              "
            >
              <div className="flex justify-between items-center mb-4">
                <span className="font-semibold">{outfit.occasion}</span>
                <span className="text-xs opacity-50">
                  {new Date(outfit.created_at).toLocaleDateString()}
                </span>
              </div>

              <div className="flex gap-3 mb-4 flex-wrap">
                {outfit.items?.map((item: any, idx: number) => (
                  <div key={idx} className="w-24">
                    <img
                      src={item.signedUrl}
                      alt={item.type}
                      className="w-full h-24 object-cover rounded-xl"
                    />
                    <p className="text-xs opacity-70 mt-1 text-center capitalize">
                      {item.type}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => handleWear(outfit)}
                  className="flex-1 py-2 rounded-xl bg-black text-white dark:bg-white dark:text-black text-sm"
                >
                  Wear
                </button>
                <button
                  onClick={() => handleDeleteClick(outfit.id)}
                  className="flex-1 py-2 rounded-xl bg-red-100 dark:bg-red-900/30 text-red-600 text-sm"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Custom Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-xl max-w-sm mx-4">
            <h3 className="text-lg font-semibold mb-4">Delete Outfit?</h3>
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              Are you sure you want to delete this saved outfit? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => cancelDelete()}
                className="flex-1 py-2 rounded-xl bg-gray-200 dark:bg-gray-700 text-sm"
              >
                Cancel
              </button>
              <button
                onClick={() => confirmDelete(deleteConfirmId)}
                className="flex-1 py-2 rounded-xl bg-red-500 text-white text-sm"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

