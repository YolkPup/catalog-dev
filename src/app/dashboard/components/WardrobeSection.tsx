'use client'

import { useState, useRef, useEffect } from 'react'
import { supabase } from '../../../lib/supabase'

interface WardrobeSectionProps {
  user: any
  items: any[]
  fetchItems: () => Promise<void>
}

export default function WardrobeSection({
  user,
  items,
  fetchItems,
}: WardrobeSectionProps) {

  const [showModal, setShowModal] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [showCamera, setShowCamera] = useState(false)
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  // Cleanup camera on unmount
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop())
      }
    }
  }, [cameraStream])

  const [category, setCategory] = useState('')
  const [color, setColor] = useState('')
  const [gender, setGender] = useState('')
  const [season, setSeason] = useState('')
  const [selectedOccasions, setSelectedOccasions] = useState<string[]>([])

  const OCCASION_OPTIONS = [
    'Work', 'Casual', 'Date Night', 'Formal Event',
    'Gym/Active', 'Party', 'Vacation', 'Interview'
  ]

  const toggleOccasion = (occ: string) => {
    setSelectedOccasions(prev =>
      prev.includes(occ)
        ? prev.filter(o => o !== occ)
        : [...prev, occ]
    )
  }

  const [editingItem, setEditingItem] = useState<any>(null)
  const [activeFilter, setActiveFilter] =
    useState<'all' | 'top' | 'bottom' | 'shoes'>('all')

  const [selectedItems, setSelectedItems] = useState<string[]>([])
  const [deletingItemId, setDeletingItemId] = useState<string | null>(null)

  const resetForm = () => {
    setCategory('')
    setColor('')
    setGender('')
    setSeason('')
    setSelectedOccasions([])
    setFile(null)
    setPreviewUrl(null)
    // Stop camera if running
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

  // =========================
  // CAMERA FUNCTIONS
  // =========================
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      })
      setCameraStream(stream)
      setShowCamera(true)

      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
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
        const capturedFile = new File([blob], `camera-${Date.now()}.jpg`, {
          type: 'image/jpeg'
        })
        setFile(capturedFile)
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
    // Parse existing occasions from comma-separated string
    setSelectedOccasions(
      item.occasion ? item.occasion.split(',').map((o: string) => o.trim()).filter(Boolean) : []
    )
    setShowModal(true)
  }

  const toggleSelect = (id: string) => {
    setSelectedItems(prev =>
      prev.includes(id)
        ? prev.filter(i => i !== id)
        : [...prev, id]
    )
  }

  const handleBulkDelete = async () => {
    if (selectedItems.length === 0) return
    if (!confirm('Delete selected items?')) return

    await supabase
      .from('clothing_items')
      .delete()
      .in('id', selectedItems)

    const itemsToDelete = items.filter(item =>
      selectedItems.includes(item.id)
    )

    const paths = itemsToDelete
      .map(item => item.image_url)
      .filter(Boolean)

    if (paths.length > 0) {
      await supabase.storage
        .from('wardrobe')
        .remove(paths)
    }

    setSelectedItems([])
    await fetchItems()
  }

  const handleDelete = async (item: any) => {
    if (deletingItemId !== item.id) {
      // First click — show confirmation
      setDeletingItemId(item.id)
      // Auto-cancel after 3 seconds
      setTimeout(() => setDeletingItemId(prev => prev === item.id ? null : prev), 3000)
      return
    }

    // Second click — actually delete
    setDeletingItemId(null)

    const { error } = await supabase
      .from('clothing_items')
      .delete()
      .eq('id', item.id)

    if (error) {
      console.error('Delete error:', error)
      alert('Delete failed: ' + error.message)
      return
    }

    if (item.image_url) {
      await supabase.storage
        .from('wardrobe')
        .remove([item.image_url])
    }

    await fetchItems()
  }

  const handleSave = async () => {

    if (!user) return

    // =========================
    // UPDATE MODE
    // =========================
    if (editingItem) {
      const { error } = await supabase
        .from('clothing_items')
        .update({
          category,
          color,
          gender,
          season,
          occasion: selectedOccasions.join(','),
        })
        .eq('id', editingItem.id)

      if (error) {
        alert(error.message)
        return
      }

      await fetchItems()
      setEditingItem(null)
      resetForm()
      setShowModal(false)
      return
    }

    // =========================
    // CREATE MODE (AI TAGGING)
    // =========================
    if (!file) {
      alert('Select image')
      return
    }

    const filePath = `${user.id}/${Date.now()}-${file.name}`

    // 1️⃣ Upload image to storage FIRST (to get a URL for the classifier)
    const { error: uploadError } = await supabase.storage
      .from('wardrobe')
      .upload(filePath, file)

    if (uploadError) {
      alert(uploadError.message)
      return
    }

    // 2️⃣ Get signed URL for the uploaded image
    const { data: signedData } = await supabase.storage
      .from('wardrobe')
      .createSignedUrl(filePath, 3600)

    if (!signedData?.signedUrl) {
      alert('Failed to get image URL')
      return
    }

    const imageUrl = signedData.signedUrl

    // 3️⃣ Call AI classification API with the signed URL
    const classifyRes = await fetch('/api/classify-item', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageUrl }),
    })

    if (!classifyRes.ok) {
      const errData = await classifyRes.json()
      alert('AI classification failed: ' + (errData.error || 'Unknown error'))
      // Clean up the uploaded image if classification failed
      await supabase.storage.from('wardrobe').remove([filePath])
      return
    }

    const attributes = await classifyRes.json()

    // 4️⃣ Insert structured AI attributes
    const { error: dbError } = await supabase
      .from('clothing_items')
      .insert({
        user_id: user.id,
        image_url: filePath,
        type: attributes.type,
        subcategory: attributes.subcategory,
        style: attributes.style,
        color: attributes.color,
        season: attributes.season,
        pattern: attributes.pattern,
        gender: attributes.gender || 'unisex',
        // Additional AI-generated attributes
        fit: attributes.fit || 'regular',
        material: attributes.material || 'cotton',
        neckline: attributes.neckline || 'round',
        sleeve_length: attributes.sleeveLength || 'short',
        // Use user-selected occasions if any, otherwise fall back to AI tag
        occasion: selectedOccasions.length > 0
          ? selectedOccasions.join(',')
          : (attributes.occasion || 'casual'),
        details: attributes.details || 'solid',
      })

    if (dbError) {
      alert(dbError.message)
      return
    }

    await fetchItems()
    resetForm()
    setShowModal(false)
  }

  const safeItems = Array.isArray(items) ? items : []

  const filteredItems = safeItems.filter(item => {
    if (activeFilter === 'all') return true
    const type = item.type?.toLowerCase() || ''
    return type === activeFilter
  })

  return (
    <div>

      {/* HEADER */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Your Wardrobe</h1>

        <div className="flex gap-3">
          {selectedItems.length > 0 && (
            <button
              onClick={handleBulkDelete}
              className="bg-red-600 text-white px-4 py-2 rounded-xl"
            >
              Delete Selected ({selectedItems.length})
            </button>
          )}

          <button
            onClick={openAddModal}
            className="bg-black text-white px-4 py-2 rounded-xl dark:bg-white dark:text-black"
          >
            + Add Item
          </button>
        </div>
      </div>

      {/* FILTER */}
      <div className="flex gap-3 mb-8">
        {['all', 'top', 'bottom', 'shoes'].map(type => (
          <button
            key={type}
            onClick={() => setActiveFilter(type as any)}
            className={`px-4 py-2 rounded-full text-sm capitalize ${activeFilter === type
              ? 'bg-black text-white dark:bg-white dark:text-black'
              : 'bg-gray-200 dark:bg-gray-800'
              }`}
          >
            {type}
          </button>
        ))}
      </div>

      {/* GRID */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">

        {filteredItems.map(item => (
          <div
            key={item.id}
            className="relative group rounded-3xl overflow-hidden bg-white dark:bg-gray-900 border dark:border-gray-800 shadow-sm"
          >

            {/* Checkbox */}
            <input
              type="checkbox"
              checked={selectedItems.includes(item.id)}
              onChange={() => toggleSelect(item.id)}
              className="absolute top-3 left-3 w-4 h-4 z-10"
            />

            {/* Edit + Delete Group */}
            <div className="absolute top-3 right-3 flex gap-2 z-10">

              <button
                onClick={() => openEditModal(item)}
                className="bg-white/80 text-black text-xs px-3 py-1 rounded-full"
              >
                Edit
              </button>

              <button
                onClick={(e) => { e.stopPropagation(); handleDelete(item); }}
                className={`text-xs px-3 py-1 rounded-full transition-all ${deletingItemId === item.id
                  ? 'bg-red-600 text-white animate-pulse'
                  : 'bg-black/70 text-white hover:bg-red-600'
                  }`}
              >
                {deletingItemId === item.id ? 'Confirm?' : 'Delete'}
              </button>

            </div>

            <img
              src={item.signedUrl}
              className="w-full h-72 object-cover"
            />

            <div className="p-4">
              <p className="text-sm font-medium capitalize">
                {item.subcategory || item.category || item.type}
              </p>
              <p className="text-xs opacity-60 capitalize">
                {item.color}
              </p>
            </div>

          </div>
        ))}

      </div>

      {/* MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-3xl p-8 w-full max-w-md space-y-5">

            <h2 className="text-xl font-semibold">
              {editingItem ? 'Edit Item' : 'Add Item'}
            </h2>

            {/* IMAGE SOURCE SELECTOR */}
            {!editingItem && (
              <div className="flex gap-2 mb-4">
                <button
                  type="button"
                  onClick={() => { stopCamera(); document.getElementById('file-input')?.click() }}
                  className={`flex-1 py-2 rounded-xl text-sm ${!showCamera
                    ? 'bg-black text-white dark:bg-white dark:text-black'
                    : 'bg-gray-200 dark:bg-gray-700'
                    }`}
                >
                  📁 Upload
                </button>
                <button
                  type="button"
                  onClick={startCamera}
                  className={`flex-1 py-2 rounded-xl text-sm ${showCamera
                    ? 'bg-black text-white dark:bg-white dark:text-black'
                    : 'bg-gray-200 dark:bg-gray-700'
                    }`}
                >
                  📷 Camera
                </button>
              </div>
            )}

            {/* CAMERA VIEW */}
            {showCamera && !previewUrl && (
              <div className="relative rounded-xl overflow-hidden bg-black">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className="w-full h-64 object-cover"
                />
                <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-4">
                  <button
                    type="button"
                    onClick={capturePhoto}
                    className="bg-white text-black px-6 py-2 rounded-full font-medium"
                  >
                    Capture
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="bg-white/80 text-black px-4 py-2 rounded-full"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* PREVIEW */}
            {(previewUrl || editingItem) && (
              <div className="relative rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800">
                <img
                  src={previewUrl || editingItem?.signedUrl}
                  alt="Preview"
                  className="w-full h-64 object-cover"
                />
                {!editingItem && (
                  <button
                    type="button"
                    onClick={() => { setFile(null); setPreviewUrl(null) }}
                    className="absolute top-2 right-2 bg-black/50 text-white w-8 h-8 rounded-full flex items-center justify-center"
                  >
                    ✕
                  </button>
                )}
              </div>
            )}

            {/* FILE INPUT (HIDDEN) */}
            <input
              id="file-input"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category"
              className="w-full p-3 border rounded-xl"
            />

            <input
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder="Color"
              className="w-full p-3 border rounded-xl"
            />

            <select
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full p-3 border rounded-xl"
            >
              <option value="">Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>

            <select
              value={season}
              onChange={(e) => setSeason(e.target.value)}
              className="w-full p-3 border rounded-xl"
            >
              <option value="">Season</option>
              <option value="All">All</option>
              <option value="Summer">Summer</option>
              <option value="Winter">Winter</option>
            </select>

            {/* OCCASION MULTI-SELECT */}
            <div>
              <label className="block text-sm font-medium mb-2 opacity-70">Suitable Occasions</label>
              <div className="flex flex-wrap gap-2">
                {OCCASION_OPTIONS.map(occ => (
                  <button
                    key={occ}
                    type="button"
                    onClick={() => toggleOccasion(occ)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${selectedOccasions.includes(occ)
                      ? 'bg-black text-white dark:bg-white dark:text-black'
                      : 'bg-gray-100 dark:bg-gray-800 opacity-60 hover:opacity-100'
                      }`}
                  >
                    {occ}
                  </button>
                ))}
              </div>
              {selectedOccasions.length === 0 && (
                <p className="text-xs opacity-40 mt-1">AI will auto-tag if none selected</p>
              )}
            </div>

            <div className="flex gap-4">
              <button
                onClick={() => {
                  setEditingItem(null)
                  resetForm()
                  setShowModal(false)
                }}
                className="flex-1 bg-gray-200 py-3 rounded-xl"
              >
                Cancel
              </button>

              <button
                onClick={handleSave}
                className="flex-1 bg-black text-white dark:bg-white dark:text-black py-3 rounded-xl"
              >
                Save
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  )
}