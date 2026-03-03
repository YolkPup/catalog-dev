'use client'

import { useState, useRef, useEffect } from 'react'
import { supabase } from '../../../lib/supabase'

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

  const resetForm = () => {
    setCategory('')
    setColor('')
    setGender('')
    setSeason('')
    setSelectedOccasions([])
    setFile(null)
    setPreviewUrl(null)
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
    if (deletingItemId !== item.id) {
      setDeletingItemId(item.id)
      setTimeout(() => setDeletingItemId(prev => prev === item.id ? null : prev), 3000)
      return
    }
    setDeletingItemId(null)
    const { error } = await supabase.from('clothing_items').delete().eq('id', item.id)
    if (error) { alert('Delete failed: ' + error.message); return }
    if (item.image_url) await supabase.storage.from('wardrobe').remove([item.image_url])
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

    // CREATE MODE (AI TAGGING)
    if (!file) { alert('Select image'); setSaving(false); return }
    const filePath = `${user.id}/${Date.now()}-${file.name}`
    const { error: uploadError } = await supabase.storage.from('wardrobe').upload(filePath, file)
    if (uploadError) { alert(uploadError.message); setSaving(false); return }
    const { data: signedData } = await supabase.storage.from('wardrobe').createSignedUrl(filePath, 3600)
    if (!signedData?.signedUrl) { alert('Failed to get image URL'); setSaving(false); return }

    const classifyRes = await fetch('/api/classify-item', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageUrl: signedData.signedUrl }),
    })

    if (!classifyRes.ok) {
      const errData = await classifyRes.json()
      alert('AI classification failed: ' + (errData.error || 'Unknown error'))
      await supabase.storage.from('wardrobe').remove([filePath])
      setSaving(false)
      return
    }

    const attributes = await classifyRes.json()
    const { error: dbError } = await supabase.from('clothing_items').insert({
      user_id: user.id,
      image_url: filePath,
      type: attributes.type,
      subcategory: attributes.subcategory,
      style: attributes.style,
      color: attributes.color,
      season: attributes.season,
      pattern: attributes.pattern,
      gender: attributes.gender || 'unisex',
      fit: attributes.fit || 'regular',
      material: attributes.material || 'cotton',
      neckline: attributes.neckline || 'round',
      sleeve_length: attributes.sleeveLength || 'short',
      category: attributes.category || attributes.type || 'other',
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

  // ========== CATEGORY DETAIL VIEW ==========
  if (viewMode === 'items') {
    return (
      <div className="flex flex-col pb-4">
        <header className="sticky top-0 z-10 flex items-center bg-[var(--background)]/80 backdrop-blur-md p-4 justify-between border-b border-gray-200">
          <button onClick={() => { setViewMode('categories'); setSelectedCategory(''); setSearchQuery(''); setFilterColor(''); setFilterType(''); setFilterSeason('') }} className="flex size-10 items-center justify-center rounded-full hover:bg-primary/10 transition-colors">
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <h2 className="text-lg font-bold leading-tight tracking-tight flex-1 text-center capitalize">{selectedCategory || 'All Items'}</h2>
          <button onClick={openAddModal} className="flex size-10 items-center justify-center rounded-full bg-primary text-white">
            <span className="material-symbols-outlined">add</span>
          </button>
        </header>

        {/* Search bar */}
        <div className="px-4 pt-4">
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xl">search</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search items..."
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2">
                <span className="material-symbols-outlined text-gray-400 text-lg">close</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter chips */}
        <div className="flex gap-2 p-4 overflow-x-auto no-scrollbar">
          {/* Color filter */}
          <div className="relative">
            <button
              onClick={() => setShowFilterDropdown(showFilterDropdown === 'color' ? null : 'color')}
              className={`flex h-10 shrink-0 items-center justify-center gap-x-2 rounded-xl px-4 border transition-colors ${filterColor ? 'bg-primary text-white border-primary' : 'bg-primary/10 border-primary/5'
                }`}
            >
              <span className="text-sm font-semibold">{filterColor || 'Color'}</span>
              <span className={`material-symbols-outlined text-[18px] transition-transform ${showFilterDropdown === 'color' ? 'rotate-180' : ''}`}>expand_more</span>
            </button>
            {showFilterDropdown === 'color' && (
              <div className="absolute top-12 left-0 z-30 w-44 max-h-52 overflow-y-auto bg-white rounded-xl border border-gray-200 shadow-xl py-1">
                <button onClick={() => { setFilterColor(''); setShowFilterDropdown(null) }}
                  className="w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 text-gray-400">All Colors</button>
                {uniqueColors.map(c => (
                  <button key={c} onClick={() => { setFilterColor(c); setShowFilterDropdown(null) }}
                    className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 capitalize ${filterColor === c ? 'text-primary font-bold' : ''}`}>{c}</button>
                ))}
              </div>
            )}
          </div>

          {/* Type filter */}
          <div className="relative">
            <button
              onClick={() => setShowFilterDropdown(showFilterDropdown === 'type' ? null : 'type')}
              className={`flex h-10 shrink-0 items-center justify-center gap-x-2 rounded-xl px-4 border transition-colors ${filterType ? 'bg-primary text-white border-primary' : 'bg-primary/10 border-primary/5'
                }`}
            >
              <span className="text-sm font-semibold">{filterType || 'Type'}</span>
              <span className={`material-symbols-outlined text-[18px] transition-transform ${showFilterDropdown === 'type' ? 'rotate-180' : ''}`}>expand_more</span>
            </button>
            {showFilterDropdown === 'type' && (
              <div className="absolute top-12 left-0 z-30 w-44 max-h-52 overflow-y-auto bg-white rounded-xl border border-gray-200 shadow-xl py-1">
                <button onClick={() => { setFilterType(''); setShowFilterDropdown(null) }}
                  className="w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 text-gray-400">All Types</button>
                {uniqueTypes.map(t => (
                  <button key={t} onClick={() => { setFilterType(t); setShowFilterDropdown(null) }}
                    className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 capitalize ${filterType === t ? 'text-primary font-bold' : ''}`}>{t}</button>
                ))}
              </div>
            )}
          </div>

          {/* Season filter */}
          <div className="relative">
            <button
              onClick={() => setShowFilterDropdown(showFilterDropdown === 'season' ? null : 'season')}
              className={`flex h-10 shrink-0 items-center justify-center gap-x-2 rounded-xl px-4 border transition-colors ${filterSeason ? 'bg-primary text-white border-primary' : 'bg-primary/10 border-primary/5'
                }`}
            >
              <span className="text-sm font-semibold">{filterSeason || 'Season'}</span>
              <span className={`material-symbols-outlined text-[18px] transition-transform ${showFilterDropdown === 'season' ? 'rotate-180' : ''}`}>expand_more</span>
            </button>
            {showFilterDropdown === 'season' && (
              <div className="absolute top-12 left-0 z-30 w-44 max-h-52 overflow-y-auto bg-white rounded-xl border border-gray-200 shadow-xl py-1">
                <button onClick={() => { setFilterSeason(''); setShowFilterDropdown(null) }}
                  className="w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 text-gray-400">All Seasons</button>
                {uniqueSeasons.map(s => (
                  <button key={s} onClick={() => { setFilterSeason(s); setShowFilterDropdown(null) }}
                    className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 capitalize ${filterSeason === s ? 'text-primary font-bold' : ''}`}>{s}</button>
                ))}
              </div>
            )}
          </div>

          {/* Clear filters */}
          {activeFilterCount > 0 && (
            <button
              onClick={() => { setFilterColor(''); setFilterType(''); setFilterSeason(''); setSearchQuery('') }}
              className="flex h-10 shrink-0 items-center justify-center gap-x-1 rounded-xl px-3 bg-red-50 text-red-500 border border-red-100"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
              <span className="text-xs font-bold">Clear</span>
            </button>
          )}
        </div>

        {/* Results count */}
        <div className="px-4 pb-2">
          <p className="text-xs text-gray-400 font-medium">{filteredItems.length} item{filteredItems.length !== 1 ? 's' : ''}</p>
        </div>

        {/* Items grid */}
        <div className="grid grid-cols-2 gap-4 p-4 pt-0">
          {filteredItems.map(item => (
            <div key={item.id} className="flex flex-col gap-3 group">
              <div className="relative w-full aspect-[3/4] bg-primary/5 rounded-xl overflow-hidden">
                {item.signedUrl ? (
                  <img src={item.signedUrl} alt={item.subcategory || item.type} className="absolute inset-0 w-full h-full object-cover" />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                    <span className="material-symbols-outlined text-gray-300 text-4xl">image</span>
                  </div>
                )}
                {/* Favourite button */}
                <button
                  onClick={(e) => { e.stopPropagation(); handleToggleFavourite(item) }}
                  className="absolute top-2 left-2 flex size-8 items-center justify-center rounded-full bg-white/80 backdrop-blur-md shadow-sm transition-transform active:scale-90"
                >
                  <span className={`material-symbols-outlined text-[18px] ${item.is_favourite ? 'text-red-500 fill-icon' : 'text-gray-400'}`}>
                    favorite
                  </span>
                </button>
                {/* Action buttons on hover */}
                <div className="absolute top-2 right-2 flex flex-col gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => openEditModal(item)} className="flex size-8 items-center justify-center rounded-full bg-white/80 backdrop-blur-md text-gray-700 shadow-sm">
                    <span className="material-symbols-outlined text-[16px]">edit</span>
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDelete(item) }}
                    className={`flex size-8 items-center justify-center rounded-full backdrop-blur-md shadow-sm ${deletingItemId === item.id ? 'bg-red-500 text-white animate-pulse' : 'bg-white/80 text-red-500'}`}
                  >
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                  </button>
                </div>
              </div>
              <div className="px-1">
                <p className="text-sm font-bold leading-tight truncate capitalize">{item.subcategory || item.category || item.type || 'Item'}</p>
                {item.occasion && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {item.occasion.split(',').slice(0, 2).map((occ: string) => (
                      <div key={occ} className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/5 text-primary text-[10px] font-bold uppercase tracking-wider">
                        <span>{occ.trim()}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {filteredItems.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <span className="material-symbols-outlined text-5xl text-gray-300 mb-3">search_off</span>
            <p className="text-gray-500 text-sm">No items match your filters</p>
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
      </div>
    )
  }

  // ========== CATEGORY GRID VIEW ==========
  return (
    <div className="flex flex-col pb-4">
      <header className="sticky top-0 z-10 flex items-center bg-[var(--background)]/80 backdrop-blur-md px-5 py-4 justify-between border-b border-gray-200">
        <div className="flex items-center gap-2">
          <button onClick={() => setShowDrawer(true)} className="flex size-10 items-center justify-center rounded-full hover:bg-gray-100 transition-colors">
            <span className="material-symbols-outlined text-gray-600">menu</span>
          </button>
          <h1 className="text-xl font-bold tracking-tight">Wardrobe</h1>
        </div>
        <div className="flex gap-3">
          <button onClick={() => { setViewMode('items'); setSelectedCategory('') }} className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100">
            <span className="material-symbols-outlined text-gray-600">search</span>
          </button>
          <button onClick={openAddModal} className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white">
            <span className="material-symbols-outlined">add</span>
          </button>
        </div>
      </header>

      <div className="px-5 pt-6 pb-3">
        <h2 className="text-3xl font-extrabold italic tracking-tight text-gray-800">Elegant Collection</h2>
        <p className="text-gray-500 text-sm mt-1">Curate your personal style, piece by piece.</p>
      </div>

      {/* Category grid */}
      {categoryList.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 px-5 pb-6">
          {categoryList.map(cat => (
            <button
              key={cat.type}
              onClick={() => { setSelectedCategory(cat.type); setViewMode('items') }}
              className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-gray-200 cursor-pointer group shadow-sm text-left"
            >
              {cat.image ? (
                <img
                  src={cat.image}
                  alt={cat.type}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-b from-primary/20 to-primary/40 flex items-center justify-center">
                  <span className="material-symbols-outlined text-white text-5xl">checkroom</span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 text-white">
                <p className="text-lg font-bold capitalize">{cat.type}</p>
                <p className="text-xs text-white/70">{cat.count} items</p>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <span className="material-symbols-outlined text-6xl text-gray-300 mb-4">checkroom</span>
          <h3 className="text-xl font-bold text-gray-700 mb-2">No items yet</h3>
          <p className="text-gray-500 text-sm mb-6">Add your first clothing item to see categories.</p>
          <button onClick={openAddModal} className="bg-primary text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-primary/25">
            Add Your First Item
          </button>
        </div>
      )}

      {/* Hamburger Drawer */}
      {showDrawer && (
        <>
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40" onClick={() => setShowDrawer(false)} />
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
    </div>
  )

  // ========== SHARED MODAL ==========
  function renderModal() {
    return (
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-end justify-center z-50">
        <div className="bg-white rounded-t-3xl p-6 w-full max-w-[430px] max-h-[90vh] overflow-y-auto space-y-4 shadow-xl animate-[fadeUp_0.3s_ease]">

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
                <button type="button" onClick={() => { setFile(null); setPreviewUrl(null) }}
                  className="absolute top-3 right-3 bg-black/50 text-white w-8 h-8 rounded-full flex items-center justify-center">
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              )}
            </div>
          )}

          <input id="file-input" type="file" accept="image/*" onChange={handleFileChange} className="hidden" />

          {/* AI Detection Results label */}
          <div className="flex items-center gap-2 pt-2">
            <span className="material-symbols-outlined text-primary text-xl">temp_preferences_custom</span>
            <h3 className="text-base font-bold">Details</h3>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5 px-1">Category</label>
              <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. Tops"
                className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5 px-1">Color</label>
              <input value={color} onChange={(e) => setColor(e.target.value)} placeholder="e.g. Navy"
                className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5 px-1">Gender</label>
              <select value={gender} onChange={(e) => setGender(e.target.value)}
                className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary">
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5 px-1">Season</label>
              <select value={season} onChange={(e) => setSeason(e.target.value)}
                className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary">
                <option value="">Select</option>
                <option value="All">All</option>
                <option value="Summer">Summer</option>
                <option value="Winter">Winter</option>
              </select>
            </div>
          </div>

          {/* Occasion tags */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-2">Suitable Occasions</label>
            <div className="flex flex-wrap gap-2">
              {OCCASION_OPTIONS.map(occ => (
                <button key={occ} type="button" onClick={() => toggleOccasion(occ)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${selectedOccasions.includes(occ) ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
                  {occ}
                </button>
              ))}
            </div>
            {selectedOccasions.length === 0 && <p className="text-xs text-gray-400 mt-1">AI will auto-tag if none selected</p>}
          </div>

          <div className="flex gap-3 pt-2">
            <button onClick={() => { resetForm(); setShowModal(false) }}
              className="flex-1 bg-white border border-gray-200 text-gray-700 py-3.5 rounded-xl font-bold hover:bg-gray-50">
              Cancel
            </button>
            <button onClick={handleSave} disabled={saving}
              className="flex-1 bg-primary text-white py-3.5 rounded-xl font-bold hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2">
              {saving ? <span className="pulse-soft">Saving...</span> : 'Save'}
            </button>
          </div>
        </div>
      </div>
    )
  }
}