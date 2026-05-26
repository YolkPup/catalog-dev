'use client'

import { useState, useRef, useEffect } from 'react'
import { supabase } from '../../../lib/supabase'
import { compressImage } from '../../../lib/imageCompression'

interface WardrobeSectionProps {
  user: any
  items: any[]
  fetchItems: () => Promise<void>
  initialShowModal?: boolean
  onModalClosed?: () => void
}

export default function WardrobeSection({
  user,
  items,
  fetchItems,
  initialShowModal = false,
  onModalClosed,
}: WardrobeSectionProps) {

  const [showModal, setShowModal] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [showCamera, setShowCamera] = useState(false)
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [saving, setSaving] = useState(false)
  const [classifying, setClassifying] = useState(false)
  const [aiTags, setAiTags] = useState<any>(null)

  // Drawer state
  const [showDrawer, setShowDrawer] = useState(false)
  const [sortMode, setSortMode] = useState<'newest' | 'oldest' | 'az' | 'za'>('newest')
  const [showFavouritesOnly, setShowFavouritesOnly] = useState(false)

  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop())
      }
    }
  }, [cameraStream])

  // Auto-open modal from parent
  useEffect(() => {
    if (initialShowModal) {
      openAddModal()
      onModalClosed?.()
    }
  }, [initialShowModal])

  const [category, setCategory] = useState('')
  const [color, setColor] = useState('')
  const [gender, setGender] = useState('')
  const [season, setSeason] = useState('')
  const [selectedOccasions, setSelectedOccasions] = useState<string[]>([])
  const [viewMode, setViewMode] = useState<'categories' | 'items'>('categories')
  const [selectedCategory, setSelectedCategory] = useState('')

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState('')
  const [filterColor, setFilterColor] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterSeason, setFilterSeason] = useState('')
  const [showFilterDropdown, setShowFilterDropdown] = useState<string | null>(null)

  const OCCASION_OPTIONS = [
    'Work', 'Casual', 'Date Night', 'Formal Event',
    'Gym/Active', 'Party', 'Vacation', 'Interview'
  ]

  const toggleOccasion = (occ: string) => {
    setSelectedOccasions(prev =>
      prev.includes(occ) ? prev.filter(o => o !== occ) : [...prev, occ]
    )
  }

  const [editingItem, setEditingItem] = useState<any>(null)
  const [deletingItemId, setDeletingItemId] = useState<string | null>(null)
  const [deleteConfirmItem, setDeleteConfirmItem] = useState<any>(null)
  const [selectMode, setSelectMode] = useState(false)
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set())

  const resetForm = () => {
    setCategory('')
    setColor('')
    setGender('')
    setSeason('')
    setSelectedOccasions([])
    setFile(null)
    setPreviewUrl(null)
    setAiTags(null)
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop())
      setCameraStream(null)
    }
    setShowCamera(false)
  }

  const openAddModal = () => {
    setEditingItem(null)
    resetForm()
    setShowModal(true)
  }

  // Camera functions
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      setCameraStream(stream)
      setShowCamera(true)
      if (videoRef.current) videoRef.current.srcObject = stream
    } catch (err) {
      console.error('Camera error:', err)
      alert('Could not access camera')
    }
  }

  const classifyImage = async (imageFile: File) => {
    if (!user) return
    setClassifying(true)
    setAiTags(null)
    // Compress image before upload to save storage and bandwidth
    const compressed = await compressImage(imageFile)
    const filePath = `${user.id}/${Date.now()}-${compressed.name}`
    const { error: uploadError } = await supabase.storage.from('wardrobe').upload(filePath, compressed)
    if (uploadError) { alert(uploadError.message); setClassifying(false); return }
    const { data: signedData } = await supabase.storage.from('wardrobe').createSignedUrl(filePath, 3600)
    if (!signedData?.signedUrl) { alert('Failed to get image URL'); setClassifying(false); return }

    const classifyRes = await fetch('/api/classify-item', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageUrl: signedData.signedUrl, userId: user.id }),
    })

    if (!classifyRes.ok) {
      const errData = await classifyRes.json()
      alert('AI classification failed: ' + (errData.error || 'Unknown error'))
      await supabase.storage.from('wardrobe').remove([filePath])
      setClassifying(false)
      return
    }

    const attributes = await classifyRes.json()
    setAiTags({ ...attributes, _filePath: filePath })
    const cap = (s: string) => s ? s.charAt(0).toUpperCase() + s.slice(1) : ''
    setCategory(cap(attributes.category || attributes.type || 'other'))
    setColor(cap(attributes.color || ''))
    setClassifying(false)
  }

  const capturePhoto = () => {
    if (!videoRef.current) return
    const canvas = document.createElement('canvas')
    canvas.width = videoRef.current.videoWidth
    canvas.height = videoRef.current.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(videoRef.current, 0, 0)
    canvas.toBlob((blob) => {
      if (blob) {
        const f = new File([blob], `camera-${Date.now()}.jpg`, { type: 'image/jpeg' })
        setFile(f)
        setPreviewUrl(URL.createObjectURL(blob))
        classifyImage(f)
        stopCamera()
      }
    }, 'image/jpeg')
  }

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop())
      setCameraStream(null)
    }
    setShowCamera(false)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
      setPreviewUrl(URL.createObjectURL(selectedFile))
      classifyImage(selectedFile)
    }
  }

  const openEditModal = (item: any) => {
    setEditingItem(item)
    setCategory(item.category || '')
    setColor(item.color || '')
    setGender(item.gender || '')
    setSeason(item.season || '')
    setSelectedOccasions(
      item.occasion ? item.occasion.split(',').map((o: string) => o.trim()).filter(Boolean) : []
    )
    setShowModal(true)
  }

  const handleDelete = async (item: any) => {
    setDeleteConfirmItem(item)
  }

  const confirmDelete = async () => {
    const item = deleteConfirmItem
    if (!item) return
    setDeleteConfirmItem(null)

    // Strict Dependent Deletion: Delete outfits using this item
    await supabase.from('saved_outfits').delete().or(`top_id.eq.${item.id},bottom_id.eq.${item.id},shoes_id.eq.${item.id},outerwear_id.eq.${item.id}`)
    await supabase.from('worn_outfits').delete().or(`top_id.eq.${item.id},bottom_id.eq.${item.id},shoes_id.eq.${item.id},outerwear_id.eq.${item.id}`)

    const { error } = await supabase.from('clothing_items').delete().eq('id', item.id)
    if (error) { alert('Delete failed: ' + error.message); return }
    if (item.image_url) await supabase.storage.from('wardrobe').remove([item.image_url])
    await fetchItems()
  }

  const toggleSelectItem = (id: string) => {
    setSelectedItems(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  const handleBulkDelete = () => {
    if (selectedItems.size === 0) return
    setDeleteConfirmItem({ _bulk: true, _ids: Array.from(selectedItems) })
  }

  const confirmBulkDelete = async () => {
    const item = deleteConfirmItem
    if (!item?._bulk) return
    setDeleteConfirmItem(null)
    const ids = item._ids as string[]
    for (const id of ids) {
      // Strict Dependent Deletion: Delete outfits using this item
      await supabase.from('saved_outfits').delete().or(`top_id.eq.${id},bottom_id.eq.${id},shoes_id.eq.${id},outerwear_id.eq.${id}`)
      await supabase.from('worn_outfits').delete().or(`top_id.eq.${id},bottom_id.eq.${id},shoes_id.eq.${id},outerwear_id.eq.${id}`)

      const found = items.find(i => i.id === id)
      await supabase.from('clothing_items').delete().eq('id', id)
      if (found?.image_url) await supabase.storage.from('wardrobe').remove([found.image_url])
    }
    setSelectedItems(new Set())
    setSelectMode(false)
    await fetchItems()
  }

  const handleToggleFavourite = async (item: any) => {
    const newValue = !item.is_favourite
    const { error } = await supabase
      .from('clothing_items')
      .update({ is_favourite: newValue })
      .eq('id', item.id)
    if (error) {
      console.error('Favourite toggle error:', error)
      return
    }
    await fetchItems()
  }

  const handleSave = async () => {
    if (!user) return
    setSaving(true)

    // UPDATE MODE
    if (editingItem) {
      const { error } = await supabase
        .from('clothing_items')
        .update({ category, color, gender, season, occasion: selectedOccasions.join(',') })
        .eq('id', editingItem.id)
      if (error) { alert(error.message); setSaving(false); return }
      await fetchItems()
      setEditingItem(null)
      resetForm()
      setShowModal(false)
      setSaving(false)
      return
    }

    // CREATE MODE - Save with AI tags (classification already happened on upload)
    if (!file) { alert('Select image'); setSaving(false); return }
    if (!aiTags) { alert('Please wait for AI classification to finish'); setSaving(false); return }

    const attributes = aiTags
    const filePath = attributes._filePath
    const { error: dbError } = await supabase.from('clothing_items').insert({
      user_id: user.id,
      image_url: filePath,
      type: attributes.type,
      subcategory: attributes.subcategory,
      style: attributes.style,
      color: color || attributes.color,
      season: attributes.season,
      pattern: attributes.pattern,
      gender: attributes.gender || 'unisex',
      fit: attributes.fit || 'regular',
      material: attributes.material || 'cotton',
      neckline: attributes.neckline || 'round',
      sleeve_length: attributes.sleeveLength || 'short',
      category: category || attributes.category || attributes.type || 'other',
      occasion: selectedOccasions.length > 0
        ? selectedOccasions.join(',')
        : (attributes.occasion || 'casual'),
      details: attributes.details || 'solid',
      is_favourite: false,
    })

    if (dbError) { alert(dbError.message); setSaving(false); return }
    await fetchItems()
    resetForm()
    setShowModal(false)
    setSaving(false)
  }

  const safeItems = Array.isArray(items) ? items : []

  // Group items by CATEGORY field for category view (not type)
  const categories = safeItems.reduce((acc: Record<string, any[]>, item) => {
    const cat = (item.category || item.type || 'other').toLowerCase()
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(item)
    return acc
  }, {})

  const categoryList = Object.entries(categories).map(([cat, catItems]) => ({
    type: cat,
    count: catItems.length,
    image: (catItems as any[])[0]?.signedUrl,
  }))

  // Filtered items for detail view
  let filteredItems = selectedCategory
    ? safeItems.filter(item => (item.category || item.type || '').toLowerCase() === selectedCategory)
    : safeItems

  // Apply search
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase()
    filteredItems = filteredItems.filter(item =>
      (item.subcategory || '').toLowerCase().includes(q) ||
      (item.category || '').toLowerCase().includes(q) ||
      (item.type || '').toLowerCase().includes(q) ||
      (item.color || '').toLowerCase().includes(q) ||
      (item.style || '').toLowerCase().includes(q) ||
      (item.occasion || '').toLowerCase().includes(q)
    )
  }

  // Apply filter dropdowns
  if (filterColor) {
    filteredItems = filteredItems.filter(item => (item.color || '').toLowerCase() === filterColor.toLowerCase())
  }
  if (filterType) {
    filteredItems = filteredItems.filter(item => (item.subcategory || item.type || '').toLowerCase() === filterType.toLowerCase())
  }
  if (filterSeason) {
    filteredItems = filteredItems.filter(item => (item.season || '').toLowerCase() === filterSeason.toLowerCase())
  }

  // Apply favourites filter
  if (showFavouritesOnly) {
    filteredItems = filteredItems.filter(item => item.is_favourite)
  }

  // Apply sort
  filteredItems = [...filteredItems].sort((a, b) => {
    switch (sortMode) {
      case 'newest': return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      case 'oldest': return new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      case 'az': return (a.subcategory || a.type || '').localeCompare(b.subcategory || b.type || '')
      case 'za': return (b.subcategory || b.type || '').localeCompare(a.subcategory || a.type || '')
      default: return 0
    }
  })

  // Extract unique values for filter dropdowns
  const uniqueColors = [...new Set(safeItems.map(i => i.color).filter(Boolean))].sort()
  const uniqueTypes = [...new Set(safeItems.map(i => i.subcategory || i.type).filter(Boolean))].sort()
  const uniqueSeasons = [...new Set(safeItems.map(i => i.season).filter(Boolean))].sort()

  const activeFilterCount = [filterColor, filterType, filterSeason].filter(Boolean).length

  // ========== PREMIUM CATEGORY DETAIL VIEW ==========
  if (viewMode === 'items') {
    return (
      <div className="flex flex-col pb-6 bg-slate-50 dark:bg-[#0B0F19] min-h-screen text-slate-800 dark:text-slate-200">
        <header className="sticky top-0 z-20 flex items-center bg-white dark:bg-[#131B2F]/80 backdrop-blur-xl px-4 py-4 justify-between border-b border-slate-200 dark:border-white/5 shadow-sm transition-all">
          <button onClick={() => { setViewMode('categories'); setSelectedCategory(''); setSearchQuery(''); setFilterColor(''); setFilterType(''); setFilterSeason('') }} className="flex size-10 items-center justify-center rounded-full hover:bg-slate-100 dark:bg-white/5 transition-colors active:scale-95">
            <span className="material-symbols-outlined text-slate-700 dark:text-slate-300">arrow_back</span>
          </button>
          <h2 className="text-[19px] font-black leading-tight tracking-tight flex-1 text-center capitalize text-slate-900 dark:text-white drop-shadow-sm">{selectedCategory || 'All Items'}</h2>
          <button onClick={openAddModal} className="flex size-10 items-center justify-center rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_4px_10px_rgba(59,130,246,0.3)] hover:from-blue-500 hover:to-indigo-500 active:scale-95 transition-all">
            <span className="material-symbols-outlined text-[20px]">add</span>
          </button>
        </header>

        {/* Premium Search bar */}
        <div className="px-5 pt-5 pb-2">
          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-indigo-500/20 rounded-xl blur opacity-0 group-focus-within:opacity-100 transition-opacity" />
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-600 dark:text-slate-400 text-xl z-10 group-focus-within:text-blue-400 transition-colors">search</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search items..."
              className="relative w-full h-12 pl-12 pr-10 rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#131B2F] text-slate-800 dark:text-slate-200 text-sm shadow-[0_4px_15px_rgba(0,0,0,0.3)] hover:border-slate-400 dark:border-white/20 hover:bg-slate-50 dark:bg-[#1A233A] focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all font-medium placeholder:text-slate-500"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 flex size-6 items-center justify-center rounded-full bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-400 z-10 transition-colors">
                <span className="material-symbols-outlined text-[14px]">close</span>
              </button>
            )}
          </div>
        </div>

        {/* Results count + Select toggle */}
        <div className="flex items-center justify-between px-5 pb-3">
          <p className="text-[13px] text-slate-500 font-bold uppercase tracking-wide">{filteredItems.length} item{filteredItems.length !== 1 ? 's' : ''}</p>
          <button
            onClick={() => { setSelectMode(!selectMode); setSelectedItems(new Set()) }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm active:scale-95 ${selectMode ? 'bg-indigo-500 text-slate-900 dark:text-white shadow-indigo-500/30' : 'bg-white dark:bg-[#131B2F] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/5 hover:bg-slate-100 dark:bg-white/5 hover:border-slate-300 dark:border-white/10'}`}
          >
            <span className="material-symbols-outlined text-[16px]">{selectMode ? 'close' : 'checklist'}</span>
            {selectMode ? 'Cancel' : 'Select'}
          </button>
        </div>

        {/* Bulk actions toolbar */}
        {selectMode && selectedItems.size > 0 && (
          <div className="flex items-center justify-between mx-5 mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 shadow-[0_4px_15px_rgba(239,68,68,0.1)]">
            <p className="text-sm font-extrabold text-red-400">{selectedItems.size} <span className="font-semibold">selected</span></p>
            <button onClick={handleBulkDelete}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-500 text-white text-sm font-bold hover:bg-red-600 transition-all shadow-[0_4px_10px_rgba(239,68,68,0.3)] active:scale-95">
              <span className="material-symbols-outlined text-[18px]">delete</span> Delete
            </button>
          </div>
        )}

        {/* Premium Items grid */}
        <div className="grid grid-cols-2 gap-4 px-5 pb-6">
          {filteredItems.map(item => (
            <div key={item.id} className="flex flex-col gap-2.5 group">
              <div
                className={`relative w-full aspect-[4/5] bg-white dark:bg-[#131B2F] rounded-[1.25rem] overflow-hidden cursor-pointer shadow-[0_8px_20px_rgb(0,0,0,0.3)] border border-slate-200 dark:border-white/5 transition-all ${selectMode && selectedItems.has(item.id) ? 'ring-4 ring-indigo-500 border-transparent shadow-[0_0_20px_rgba(99,102,241,0.5)] scale-[0.98]' : 'hover:shadow-[0_8px_30px_rgb(0,0,0,0.6)] hover:border-slate-300 dark:border-white/10'}`}
                onClick={() => selectMode && toggleSelectItem(item.id)}
              >
                {item.signedUrl ? (
                  <img src={item.signedUrl} alt={item.subcategory || item.type} className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-50 dark:bg-[#0B0F19]">
                    <span className="material-symbols-outlined text-slate-900 dark:text-white/10 text-[40px]">checkroom</span>
                  </div>
                )}

                <div className="absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-black/20 to-transparent pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity" />

                {/* Select checkbox */}
                {selectMode && (
                  <div className={`absolute top-3 left-3 flex size-7 items-center justify-center rounded-full border-[2.5px] transition-all shadow-md z-10 ${selectedItems.has(item.id) ? 'bg-indigo-500 border-indigo-500' : 'bg-black/50 border-white/30 backdrop-blur-sm'}`}>
                    {selectedItems.has(item.id) && <span className="material-symbols-outlined text-slate-900 dark:text-white text-[16px] font-bold">check</span>}
                  </div>
                )}

                {/* Favourite button */}
                {!selectMode && (
                  <button
                    onClick={(e) => { e.stopPropagation(); handleToggleFavourite(item) }}
                    className="absolute top-3 left-3 flex size-8 items-center justify-center rounded-full bg-white/90 dark:bg-black/40 backdrop-blur-md shadow-sm border border-slate-300 dark:border-white/10 transition-transform active:scale-90 hover:bg-white/95 dark:bg-black/60 z-10"
                  >
                    <span className={`material-symbols-outlined text-[18px] transition-colors ${item.is_favourite ? 'text-pink-500 fill-icon drop-shadow-[0_0_8px_rgba(236,72,153,0.8)]' : 'text-slate-700 dark:text-slate-300'}`}>
                      favorite
                    </span>
                  </button>
                )}

                {/* Action buttons (edit/delete) */}
                {!selectMode && (
                  <div className="absolute top-3 right-3 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                    <button onClick={(e) => { e.stopPropagation(); openEditModal(item) }} className="flex size-8 items-center justify-center rounded-full bg-white/90 dark:bg-black/40 backdrop-blur-md text-slate-700 dark:text-slate-300 shadow-sm border border-slate-300 dark:border-white/10 hover:text-slate-900 dark:text-white hover:bg-white/95 dark:bg-black/60 transition-colors">
                      <span className="material-symbols-outlined text-[16px]">edit</span>
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDelete(item) }}
                      className="flex size-8 items-center justify-center rounded-full bg-white/90 dark:bg-black/40 backdrop-blur-md text-red-400 shadow-sm border border-slate-300 dark:border-white/10 hover:text-red-500 hover:bg-white/95 dark:bg-black/60 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                  </div>
                )}

                {/* Hover details overlay */}
                {!selectMode && (
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 flex flex-col justify-end opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="flex flex-wrap gap-1.5 mt-4">
                      {item.type && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-300 dark:bg-white/20 backdrop-blur-md text-slate-900 dark:text-white text-[10px] font-bold capitalize border border-slate-300 dark:border-white/10">{item.type}</span>
                      )}
                      {item.color && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-300 dark:bg-white/20 backdrop-blur-md text-slate-900 dark:text-white text-[10px] font-bold capitalize border border-slate-300 dark:border-white/10">{item.color}</span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="px-1.5 flex flex-col">
                <p className="text-[14px] font-extrabold text-slate-900 dark:text-white leading-tight truncate capitalize">{item.subcategory || item.category || item.type || 'Item'}</p>
                {item.occasion ? (
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 font-semibold mt-1 truncate">
                    {item.occasion.split(',').slice(0, 2).map((o: string) => o.trim()).join(' • ')}
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-500 font-medium mt-1 truncate">No occasion set</p>
                )}
              </div>
            </div>
          ))}
        </div>

        {filteredItems.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
            <div className="relative w-20 h-20 mb-4">
              <div className="absolute inset-0 bg-blue-500/10 rounded-full blur-lg animate-pulse" />
              <div className="relative flex w-full h-full rounded-2xl bg-white dark:bg-[#131B2F] border border-slate-200 dark:border-white/5 items-center justify-center shadow-[0_8px_20px_rgb(0,0,0,0.3)]">
                <span className="material-symbols-outlined text-[40px] text-slate-600 dark:text-slate-400">search_off</span>
              </div>
            </div>
            <h3 className="text-[18px] font-bold text-slate-900 dark:text-white mb-1">No matches found</h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm">Try adjusting your search or filters to find what you're looking for.</p>
          </div>
        )}

        {/* FAB */}
        <div className="fixed bottom-24 right-6 z-20">
          <button onClick={openAddModal} className="flex size-14 items-center justify-center rounded-full bg-primary text-white shadow-xl shadow-primary/30 active:scale-95 transition-transform">
            <span className="material-symbols-outlined text-[28px]">add</span>
          </button>
        </div>

        {/* Close filter dropdown on outside click */}
        {showFilterDropdown && (
          <div className="fixed inset-0 z-20" onClick={() => setShowFilterDropdown(null)} />
        )}

        {/* Modal */}
        {showModal && renderModal()}

        {/* Delete Confirmation Dialog */}
        {deleteConfirmItem && (
          <div className="fixed inset-0 bg-white/90 dark:bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl animate-[fadeUp_0.3s_ease] text-center space-y-4 text-slate-900">
              <div className="flex items-center justify-center w-14 h-14 rounded-full bg-red-50 mx-auto">
                <span className="material-symbols-outlined text-3xl text-red-500">delete</span>
              </div>
              <h3 className="text-lg font-bold">
                {deleteConfirmItem._bulk ? `Delete ${deleteConfirmItem._ids.length} Items?` : 'Delete Item?'}
              </h3>
              <p className="text-sm text-gray-500">
                {deleteConfirmItem._bulk
                  ? `Are you sure you want to delete ${deleteConfirmItem._ids.length} selected items? This action cannot be undone.`
                  : <>Are you sure you want to delete this{' '}
                    <span className="font-semibold capitalize">{deleteConfirmItem.subcategory || deleteConfirmItem.type || 'item'}</span>?
                    This action cannot be undone.</>
                }
              </p>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setDeleteConfirmItem(null)}
                  className="flex-1 bg-white border border-gray-200 text-gray-700 py-3 rounded-xl font-bold hover:bg-gray-50">
                  Cancel
                </button>
                <button onClick={deleteConfirmItem._bulk ? confirmBulkDelete : confirmDelete}
                  className="flex-1 bg-red-500 text-white py-3 rounded-xl font-bold hover:bg-red-600 flex items-center justify-center gap-2">
                  <span className="material-symbols-outlined text-lg">delete</span> Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  // ========== PREMIUM CATEGORY GRID VIEW ==========
  return (
    <div className="flex flex-col pb-6 bg-slate-50 dark:bg-[#0B0F19] min-h-screen text-slate-800 dark:text-slate-200">
      <header className="sticky top-0 z-20 flex items-center bg-white dark:bg-[#131B2F]/80 backdrop-blur-xl px-5 py-4 justify-between border-b border-slate-200 dark:border-white/5 shadow-sm">
        <div className="flex items-center gap-3">
          <button onClick={() => setShowDrawer(true)} className="flex size-10 items-center justify-center rounded-full hover:bg-slate-100 dark:bg-white/5 transition-colors lg:hidden active:scale-95">
            <span className="material-symbols-outlined text-slate-700 dark:text-slate-300">menu</span>
          </button>
          <h1 className="text-[22px] font-black tracking-tight text-slate-900 dark:text-white">Wardrobe</h1>
        </div>
        <button onClick={() => { setViewMode('items'); setSelectedCategory('') }} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-slate-100 dark:bg-white/5 transition-colors active:scale-95" title="View all items">
          <span className="material-symbols-outlined text-slate-700 dark:text-slate-300 text-[22px]">grid_view</span>
        </button>
      </header>

      <div className="px-6 pt-8 pb-4">
        <h2 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">My Collection</h2>
        <p className="text-slate-600 dark:text-slate-400 text-sm mt-1.5 font-medium">Organize and browse your digital closet</p>
      </div>

      {/* Premium Search bar + Add Item */}
      <div className="flex items-center gap-3 px-6 py-2 mb-4">
        <div className="relative flex-1 group">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-indigo-500/20 rounded-xl blur opacity-0 group-focus-within:opacity-100 transition-opacity" />
          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-600 dark:text-slate-400 text-xl z-10 group-focus-within:text-blue-400 transition-colors">search</span>
          <input
            type="text"
            placeholder="Search all items..."
            onClick={() => { setViewMode('items'); setSelectedCategory('') }}
            readOnly
            className="relative w-full h-12 pl-12 pr-4 rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#131B2F] text-slate-800 dark:text-slate-200 text-sm cursor-pointer shadow-[0_4px_15px_rgba(0,0,0,0.3)] hover:border-slate-400 dark:border-white/20 hover:bg-slate-50 dark:bg-[#1A233A] transition-all focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50"
          />
        </div>
        <button
          onClick={openAddModal}
          className="relative flex h-12 items-center gap-2 px-5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-bold shrink-0 shadow-[0_8px_16px_-6px_rgba(59,130,246,0.5)] hover:from-blue-500 hover:to-indigo-500 active:scale-[0.98] transition-all overflow-hidden group"
        >
          <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.2)_50%,transparent_75%)] bg-[length:250%_250%] animate-shimmer" />
          <span className="material-symbols-outlined text-[20px] relative z-10 group-hover:rotate-90 transition-transform">add</span>
          <span className="relative z-10">Add</span>
        </button>
      </div>

      {(() => {
        const CFG: Record<string, { icon: string; bg: string }> = {
          top: { icon: 'dry_cleaning', bg: 'bg-gradient-to-br from-blue-400 to-indigo-500 ring-blue-500/20' },
          bottom: { icon: 'styler', bg: 'bg-gradient-to-br from-purple-400 to-fuchsia-500 ring-purple-500/20' },
          sweaters: { icon: 'apparel', bg: 'bg-gradient-to-br from-teal-400 to-emerald-500 ring-teal-500/20' },
          shoes: { icon: 'steps', bg: 'bg-gradient-to-br from-amber-400 to-orange-500 ring-amber-500/20' },
          accessories: { icon: 'watch', bg: 'bg-gradient-to-br from-rose-400 to-pink-500 ring-rose-500/20' },
          dresses: { icon: 'checkroom', bg: 'bg-gradient-to-br from-pink-400 to-rose-500 ring-pink-500/20' },
          ethnic: { icon: 'diversity_3', bg: 'bg-gradient-to-br from-red-400 to-orange-500 ring-red-500/20' },
        }
        const FIXED = ['top', 'bottom', 'sweaters', 'shoes', 'accessories']
        const HIDDEN = ['outerwear', 'activewear']
        const list = FIXED.map(c => ({ type: c, count: (categories[c] || []).length }))
        Object.keys(categories).forEach(c => { if (!FIXED.includes(c) && !HIDDEN.includes(c)) list.push({ type: c, count: categories[c].length }) })

        return (
          <div className="grid grid-cols-2 gap-4 px-6 pt-2 pb-8">
            {list.map((cat, idx) => {
              const cfg = CFG[cat.type] || { icon: 'checkroom', bg: 'bg-gradient-to-br from-gray-400 to-gray-500 ring-gray-500/20' }
              return (
                <button
                  key={cat.type}
                  onClick={() => { setSelectedCategory(cat.type); setViewMode('items') }}
                  className="group relative flex flex-col items-center gap-4 py-8 px-5 rounded-[1.5rem] bg-white dark:bg-[#131B2F] border border-slate-200 dark:border-white/5 shadow-[0_8px_30px_rgb(0,0,0,0.5)] hover:-translate-y-1 hover:bg-slate-50 dark:bg-[#1A233A] hover:border-slate-300 dark:border-white/10 active:scale-[0.96] transition-all cursor-pointer overflow-hidden fade-up"
                  style={{ animationDelay: `${idx * 0.05}s` }}
                >
                  <div className={`absolute -right-4 -bottom-4 w-24 h-24 ${cfg.bg} opacity-[0.1] rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700`} />

                  <div className={`flex size-14 items-center justify-center rounded-[1.2rem] ${cfg.bg} text-slate-900 dark:text-white shadow-[0_8px_16px_-6px_rgba(0,0,0,0.5)] ring-2 ring-white/10 group-hover:scale-110 group-hover:ring-white/30 transition-all`}>
                    <span className="material-symbols-outlined text-[26px] font-light">{cfg.icon}</span>
                  </div>
                  <div className="text-center z-10">
                    <p className="text-[15px] font-extrabold text-slate-900 dark:text-white capitalize leading-tight">{cat.type === 'top' ? 'Tops' : cat.type === 'bottom' ? 'Bottoms' : cat.type}</p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 font-semibold mt-1">{cat.count} items</p>
                  </div>
                </button>
              )
            })}
          </div>
        )
      })()}

      {/* Hamburger Drawer */}
      {showDrawer && (
        <>
          <div className="fixed inset-0 bg-white/90 dark:bg-black/40 backdrop-blur-sm z-40" onClick={() => setShowDrawer(false)} />
          <div className="fixed left-0 top-0 bottom-0 w-72 bg-white z-50 shadow-2xl animate-[fadeUp_0.3s_ease] flex flex-col">
            <div className="flex items-center justify-between px-5 py-5 border-b border-gray-100">
              <h2 className="text-lg font-bold">Options</h2>
              <button onClick={() => setShowDrawer(false)} className="flex size-10 items-center justify-center rounded-full hover:bg-gray-100">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* Sort options */}
              <div>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Sort By</h3>
                <div className="space-y-1">
                  {([
                    { key: 'newest', label: 'Newest First', icon: 'arrow_downward' },
                    { key: 'oldest', label: 'Oldest First', icon: 'arrow_upward' },
                    { key: 'az', label: 'A → Z', icon: 'sort_by_alpha' },
                    { key: 'za', label: 'Z → A', icon: 'sort_by_alpha' },
                  ] as const).map(opt => (
                    <button
                      key={opt.key}
                      onClick={() => setSortMode(opt.key)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-colors ${sortMode === opt.key ? 'bg-primary/10 text-primary font-bold' : 'hover:bg-gray-50 text-gray-600'
                        }`}
                    >
                      <span className="material-symbols-outlined text-lg">{opt.icon}</span>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Favourites filter */}
              <div>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Filter</h3>
                <button
                  onClick={() => setShowFavouritesOnly(!showFavouritesOnly)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-colors ${showFavouritesOnly ? 'bg-red-50 text-red-500 font-bold' : 'hover:bg-gray-50 text-gray-600'
                    }`}
                >
                  <span className={`material-symbols-outlined text-lg ${showFavouritesOnly ? 'fill-icon' : ''}`}>favorite</span>
                  Favourites Only
                </button>
              </div>

              {/* Stats */}
              <div>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Summary</h3>
                <div className="bg-gray-50 rounded-xl p-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Total Items</span>
                    <span className="font-bold">{safeItems.length}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Categories</span>
                    <span className="font-bold">{categoryList.length}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Favourites</span>
                    <span className="font-bold">{safeItems.filter(i => i.is_favourite).length}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {showModal && renderModal()}

      {/* Delete Confirmation Dialog */}
      {deleteConfirmItem && (
        <div className="fixed inset-0 bg-white/90 dark:bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl animate-[fadeUp_0.3s_ease] text-center space-y-4 text-slate-900">
            <div className="flex items-center justify-center w-14 h-14 rounded-full bg-red-50 mx-auto">
              <span className="material-symbols-outlined text-3xl text-red-500">delete</span>
            </div>
            <h3 className="text-lg font-bold">
              {deleteConfirmItem._bulk ? `Delete ${deleteConfirmItem._ids.length} Items?` : 'Delete Item?'}
            </h3>
            <p className="text-sm text-gray-500">
              {deleteConfirmItem._bulk
                ? `Are you sure you want to delete ${deleteConfirmItem._ids.length} selected items? This action cannot be undone.`
                : <>Are you sure you want to delete this{' '}
                  <span className="font-semibold capitalize">{deleteConfirmItem.subcategory || deleteConfirmItem.type || 'item'}</span>?
                  This action cannot be undone.</>
              }
            </p>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setDeleteConfirmItem(null)}
                className="flex-1 bg-white border border-gray-200 text-gray-700 py-3 rounded-xl font-bold hover:bg-gray-50">
                Cancel
              </button>
              <button onClick={deleteConfirmItem._bulk ? confirmBulkDelete : confirmDelete}
                className="flex-1 bg-red-500 text-white py-3 rounded-xl font-bold hover:bg-red-600 flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-lg">delete</span> Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )

  // ========== SHARED MODAL ==========
  function renderModal() {
    return (
      <div className="fixed inset-0 bg-white/90 dark:bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-4 shadow-xl animate-[fadeUp_0.3s_ease] text-slate-900">

          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xl font-bold">{editingItem ? 'Edit Item' : 'Add Clothing Item'}</h2>
            <button onClick={() => { resetForm(); setShowModal(false) }} className="flex size-10 items-center justify-center rounded-full hover:bg-gray-100">
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          {/* Image source */}
          {!editingItem && (
            <div className="flex gap-2">
              <button type="button" onClick={() => { stopCamera(); document.getElementById('file-input')?.click() }}
                className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${!showCamera ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600 border border-gray-200'}`}>
                <span className="material-symbols-outlined text-lg">upload</span> Upload
              </button>
              <button type="button" onClick={startCamera}
                className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${showCamera ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600 border border-gray-200'}`}>
                <span className="material-symbols-outlined text-lg">photo_camera</span> Camera
              </button>
            </div>
          )}

          {/* Camera */}
          {showCamera && !previewUrl && (
            <div className="relative rounded-xl overflow-hidden bg-black">
              <video ref={videoRef} autoPlay playsInline className="w-full h-64 object-cover" />
              <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-4">
                <button type="button" onClick={capturePhoto} className="bg-white text-gray-900 px-6 py-2.5 rounded-xl font-bold shadow-lg">Capture</button>
                <button type="button" onClick={stopCamera} className="bg-white/80 text-gray-900 px-4 py-2.5 rounded-xl">Cancel</button>
              </div>
            </div>
          )}

          {/* Preview */}
          {(previewUrl || editingItem) && (
            <div className="relative rounded-xl overflow-hidden bg-gray-100">
              <img src={previewUrl || editingItem?.signedUrl} alt="Preview" className="w-full h-64 object-cover" />
              {!editingItem && (
                <button type="button" onClick={() => { setFile(null); setPreviewUrl(null); setAiTags(null) }}
                  className="absolute top-3 right-3 bg-black/50 text-slate-900 dark:text-white w-8 h-8 rounded-full flex items-center justify-center">
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              )}
            </div>
          )}

          <input id="file-input" type="file" accept="image/*" onChange={handleFileChange} className="hidden" />

          {/* Classifying indicator */}
          {classifying && (
            <div className="flex flex-col items-center justify-center py-6">
              <span className="material-symbols-outlined text-4xl text-primary animate-spin mb-3">auto_fix_high</span>
              <p className="text-sm text-gray-500 font-medium">Analyzing details...</p>
            </div>
          )}

          {/* Editable fields */}
          <div className="flex items-center gap-2 pt-2">
            <span className="material-symbols-outlined text-primary text-xl">temp_preferences_custom</span>
            <h3 className="text-base font-bold">{editingItem ? 'Details' : (aiTags ? 'Edit Details' : 'Details')}</h3>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5 px-1">Category</label>
              <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. Tops"
                className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-white text-slate-900 text-sm capitalize focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5 px-1">Color</label>
              <input value={color} onChange={(e) => setColor(e.target.value)} placeholder="e.g. Navy"
                className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-white text-slate-900 text-sm capitalize focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
            </div>
          </div>

          {/* AI Tags Display */}
          {aiTags && !editingItem && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-green-500 text-xl">check_circle</span>
                <h3 className="text-base font-bold">Attributes</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: 'Type', value: aiTags.type, icon: 'category' },
                  { label: 'Item', value: aiTags.subcategory, icon: 'checkroom' },
                  { label: 'Color', value: aiTags.color, icon: 'palette' },
                  { label: 'Style', value: aiTags.style, icon: 'style' },
                  { label: 'Material', value: aiTags.material, icon: 'texture' },
                  { label: 'Pattern', value: aiTags.pattern, icon: 'grid_view' },
                  { label: 'Fit', value: aiTags.fit, icon: 'straighten' },
                ].filter(t => t.value).map(tag => (
                  <span key={tag.label} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-100 text-sm border border-gray-200">
                    <span className="material-symbols-outlined text-gray-500 text-sm">{tag.icon}</span>
                    <span className="text-gray-500">{tag.label}:</span>
                    <span className="font-semibold capitalize text-slate-900">{tag.value}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Occasion tags */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-2">Suitable Occasions</label>
            <div className="flex flex-wrap gap-2">
              {OCCASION_OPTIONS.map(occ => (
                <button key={occ} type="button" onClick={() => toggleOccasion(occ)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${selectedOccasions.includes(occ) ? 'bg-primary text-white shadow-sm' : 'bg-gray-100 text-slate-600 border border-gray-200 hover:bg-gray-200'}`}>
                  {occ}
                </button>
              ))}
            </div>
            {selectedOccasions.length === 0 && <p className="text-xs text-slate-500 mt-2 font-medium">AI will auto-tag if none selected</p>}
          </div>

          <div className="flex gap-3 pt-2">
            <button onClick={() => { resetForm(); setShowModal(false) }}
              className="flex-1 bg-white border border-gray-200 text-gray-700 py-3.5 rounded-xl font-bold hover:bg-gray-50">
              Cancel
            </button>
            <button onClick={handleSave} disabled={saving || classifying}
              className="flex-1 bg-primary text-white py-3.5 rounded-xl font-bold hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2">
              {saving ? <span className="pulse-soft">Saving...</span>
                : classifying ? <span className="pulse-soft">Classifying...</span>
                  : editingItem ? 'Update'
                    : 'Save'}
            </button>
          </div>
        </div>
      </div>
    )
  }
}