'use client'

import { useState, useRef, useEffect } from 'react'
import { supabase } from '../../../lib/supabase'
import { compressImage } from '../../../lib/imageCompression'

interface WardrobeSectionProps {
  user: any
  items: any[]
  fetchItems: () => Promise<void>
  initialShowModal?: boolean
  initialShowFavouritesOnly?: boolean
  onModalClosed?: () => void
}

export default function WardrobeSection({
  user,
  items,
  fetchItems,
  initialShowModal = false,
  initialShowFavouritesOnly = false,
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
  const [formError, setFormError] = useState('')
  const [formNotice, setFormNotice] = useState('')
  const [multiItemWarning, setMultiItemWarning] = useState<any[]>([])
  const [multiItemMode, setMultiItemMode] = useState<'single' | 'multiple' | null>(null)
  const [selectedDetectedItemIndex, setSelectedDetectedItemIndex] = useState(0)
  const [replacementImagePath, setReplacementImagePath] = useState<string | null>(null)

  // Drawer state
  const [showDrawer, setShowDrawer] = useState(false)
  const [sortMode, setSortMode] = useState<'newest' | 'oldest' | 'az' | 'za'>('newest')
  const [showFavouritesOnly, setShowFavouritesOnly] = useState(initialShowFavouritesOnly)

  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop())
      }
    }
  }, [cameraStream])

  useEffect(() => {
    if (showCamera && cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream
    }
  }, [showCamera, cameraStream])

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
  const [viewMode, setViewMode] = useState<'categories' | 'items'>(initialShowFavouritesOnly ? 'items' : 'categories')
  const [selectedCategory, setSelectedCategory] = useState('')

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState('')
  const [filterColor, setFilterColor] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterSeason, setFilterSeason] = useState('')
  const [showFilterDropdown, setShowFilterDropdown] = useState<string | null>(null)

  const OCCASION_OPTIONS = [
    'Work', 'Casual', 'Date Night', 'Formal Event',
    'Ethnic', 'Gym/Active', 'Party', 'Vacation', 'Interview'
  ]

  const toggleOccasion = (occ: string) => {
    setFormError('')
    setSelectedOccasions(prev =>
      prev.includes(occ) ? prev.filter(o => o !== occ) : [...prev, occ]
    )
  }

  const asInputString = (value: unknown) => {
    if (value === null || value === undefined) return ''
    return String(value)
  }

  const capitalize = (value: string) => value ? value.charAt(0).toUpperCase() + value.slice(1) : ''

  const normalizeWardrobeCategory = (itemOrValue?: any) => {
    const raw = typeof itemOrValue === 'string'
      ? itemOrValue
      : (itemOrValue?.category || itemOrValue?.type || 'other')
    const value = (raw || '').toLowerCase().trim()
    return value || 'other'
  }

  const normalizeSleeveLength = (value?: string) => {
    return (value || 'short-sleeve').replace('-sleeve', '')
  }

  const safeFileNamePart = (value?: string) => {
    return (value || 'item').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item'
  }

  const normalizeSearchToken = (token: string) => {
    const clean = token.toLowerCase().replace(/[^a-z0-9/]+/g, '')
    if (clean.length > 3 && clean.endsWith('s')) return clean.slice(0, -1)
    return clean
  }

  const searchableTextForItem = (item: any) => {
    return [
      item.subcategory,
      item.category,
      item.type,
      item.color,
      item.style,
      item.occasion,
      item.details,
      item.material,
      item.pattern,
      item.fit,
    ].filter(Boolean).join(' ').toLowerCase()
  }

  const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

  const fallbackBBoxForItem = (item: any, index: number, total: number) => {
    const type = (item?.type || '').toLowerCase()
    if (type === 'bottom') return { x: 0.08, y: 0.43, width: 0.84, height: 0.52 }
    if (type === 'shoes') return { x: 0.12, y: 0.72, width: 0.76, height: 0.24 }
    if (type === 'ethnic') return { x: 0.12, y: 0.1, width: 0.76, height: 0.82 }
    if (type === 'accessory') return { x: 0.18, y: 0.18, width: 0.64, height: 0.64 }
    if (type === 'sweaters' || type === 'top') return { x: 0.1, y: 0.08, width: 0.8, height: 0.52 }

    const sliceWidth = 1 / Math.max(total, 1)
    return { x: sliceWidth * index, y: 0.08, width: sliceWidth, height: 0.84 }
  }

  const getNormalizedBBox = (item: any, index: number, total: number) => {
    const raw = item?.bbox
    const bbox = raw &&
      Number.isFinite(raw.x) &&
      Number.isFinite(raw.y) &&
      Number.isFinite(raw.width) &&
      Number.isFinite(raw.height) &&
      raw.width > 0 &&
      raw.height > 0
      ? raw
      : fallbackBBoxForItem(item, index, total)

    const padding = 0.06
    const x = clamp(bbox.x - padding, 0, 1)
    const y = clamp(bbox.y - padding, 0, 1)
    const right = clamp(bbox.x + bbox.width + padding, 0, 1)
    const bottom = clamp(bbox.y + bbox.height + padding, 0, 1)

    return {
      x,
      y,
      width: clamp(right - x, 0.08, 1),
      height: clamp(bottom - y, 0.08, 1),
    }
  }

  const cropDetectedItem = async (sourceFile: File, item: any, index: number, total: number) => {
    const bitmap = await createImageBitmap(sourceFile)
    const bbox = getNormalizedBBox(item, index, total)
    const sx = Math.round(bbox.x * bitmap.width)
    const sy = Math.round(bbox.y * bitmap.height)
    const sw = Math.max(1, Math.round(bbox.width * bitmap.width))
    const sh = Math.max(1, Math.round(bbox.height * bitmap.height))
    const maxSide = 1400
    const scale = Math.min(1, maxSide / Math.max(sw, sh))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(sw * scale))
    canvas.height = Math.max(1, Math.round(sh * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Could not prepare item crop')

    ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height)
    bitmap.close?.()

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => {
        if (result) resolve(result)
        else reject(new Error('Could not crop detected item'))
      }, 'image/jpeg', 0.9)
    })

    return new File([blob], `${safeFileNamePart(item?.subcategory || item?.type)}-${index + 1}.jpg`, { type: 'image/jpeg' })
  }

  const shouldCleanSingleItemPhoto = (attributes: any) => {
    const bbox = attributes?.mainItemBbox
    return Boolean(
      attributes?.personDetected &&
      bbox &&
      Number.isFinite(bbox.x) &&
      Number.isFinite(bbox.y) &&
      Number.isFinite(bbox.width) &&
      Number.isFinite(bbox.height) &&
      bbox.width > 0 &&
      bbox.height > 0
    )
  }

  const buildClothingRow = (item: any, filePath: string) => ({
    user_id: user.id,
    image_url: filePath,
    type: item.type || 'top',
    subcategory: item.subcategory || item.type || 'clothing item',
    style: item.style || 'casual',
    color: item.color || 'unknown',
    season: item.season || 'all-season',
    pattern: item.pattern || 'solid',
    gender: item.gender || aiTags?.gender || 'unisex',
    fit: item.fit || 'regular',
    material: item.material || 'cotton',
    neckline: item.neckline || 'round',
    sleeve_length: normalizeSleeveLength(item.sleeveLength),
    category: normalizeWardrobeCategory(item.category || item.type),
    occasion: selectedOccasions.join(','),
    details: item.details || 'solid',
    is_favourite: false,
  })

  const applyDetectedItemToForm = (item: any) => {
    setCategory(capitalize(asInputString(item?.category || item?.type || 'other')))
    setColor(capitalize(asInputString(item?.color)))
    setGender(asInputString(item?.gender))
    setSeason(asInputString(item?.season))
  }

  const chooseSingleDetectedItem = (index: number) => {
    const item = multiItemWarning[index]
    setSelectedDetectedItemIndex(index)
    setMultiItemMode('single')
    setFormError('')
    if (item) applyDetectedItemToForm(item)
  }

  const chooseMultipleDetectedItems = () => {
    setMultiItemMode('multiple')
    setFormError('')
    setCategory('')
    setColor('')
  }

  const [editingItem, setEditingItem] = useState<any>(null)
  const [deletingItemId, setDeletingItemId] = useState<string | null>(null)
  const [deleteConfirmItem, setDeleteConfirmItem] = useState<any>(null)
  const [selectMode, setSelectMode] = useState(false)
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set())

  const resetForm = (preserveReplacementImage = false) => {
    setCategory('')
    setColor('')
    setGender('')
    setSeason('')
    setSelectedOccasions([])
    setFormError('')
    setFormNotice('')
    setMultiItemWarning([])
    setMultiItemMode(null)
    setSelectedDetectedItemIndex(0)
    if (!preserveReplacementImage && replacementImagePath) {
      supabase.storage.from('wardrobe').remove([replacementImagePath])
    }
    setReplacementImagePath(null)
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
    } catch (err) {
      console.error('Camera error:', err)
      setFormError('Could not access the camera. Use upload instead, or check browser permissions.')
    }
  }

  const classifyImage = async (imageFile: File) => {
    if (!user) return
    setClassifying(true)
    setAiTags(null)
    setFormNotice('')
    setMultiItemWarning([])
    setMultiItemMode(null)
    setSelectedDetectedItemIndex(0)
    // Compress image before upload to save storage and bandwidth
    let compressed: File
    try {
      compressed = await compressImage(imageFile)
    } catch (error: any) {
      setFormError(error?.message || 'Could not prepare this image. Please try another file.')
      setClassifying(false)
      return
    }
    const filePath = `${user.id}/${Date.now()}-${compressed.name}`
    const { error: uploadError } = await supabase.storage.from('wardrobe').upload(filePath, compressed)
    if (uploadError) { setFormError(uploadError.message); setClassifying(false); return }
    const { data: signedData } = await supabase.storage.from('wardrobe').createSignedUrl(filePath, 3600)
    if (!signedData?.signedUrl) { setFormError('Could not prepare this image. Please try another file.'); setClassifying(false); return }

    const classifyRes = await fetch('/api/classify-item', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageUrl: signedData.signedUrl, userId: user.id }),
    })

    if (!classifyRes.ok) {
      const errData = await classifyRes.json()
      setFormError(errData.error || 'Classification failed. Please try another image.')
      await supabase.storage.from('wardrobe').remove([filePath])
      setClassifying(false)
      return
    }

    const attributes = await classifyRes.json()

    if (attributes.multipleItems) {
      await supabase.storage.from('wardrobe').remove([filePath])
      const detectedItems = Array.isArray(attributes.detectedItems) && attributes.detectedItems.length > 0
        ? attributes.detectedItems
        : [{ ...attributes, bbox: undefined }]
      setAiTags(attributes)
      setCategory('')
      setColor('')
      setMultiItemWarning(detectedItems)
      setMultiItemMode(null)
      setSelectedDetectedItemIndex(0)
      setFormError('')
      setFormNotice('')
      setClassifying(false)
      return
    }

    let finalFilePath = filePath
    if (shouldCleanSingleItemPhoto(attributes)) {
      try {
        const croppedFile = await cropDetectedItem(
          imageFile,
          { ...attributes, bbox: attributes.mainItemBbox },
          0,
          1
        )
        const compressedCrop = await compressImage(croppedFile)
        const cleanedPath = `${user.id}/${Date.now()}-clean-${safeFileNamePart(attributes.subcategory || attributes.type)}.jpg`
        const { error: cleanedUploadError } = await supabase.storage.from('wardrobe').upload(cleanedPath, compressedCrop)
        if (cleanedUploadError) throw cleanedUploadError

        await supabase.storage.from('wardrobe').remove([filePath])
        finalFilePath = cleanedPath
        setFile(croppedFile)
        setPreviewUrl(URL.createObjectURL(croppedFile))
        setFormNotice('Person detected. Catalogg cropped the clothing item before saving.')
      } catch (cleanupError) {
        console.warn('Item photo cleanup failed, saving original image:', cleanupError)
        setFormNotice('Person detected. Catalogg could not crop this image cleanly, so the original will be used.')
      }
    }

    setAiTags({ ...attributes, _filePath: finalFilePath })
    setMultiItemWarning([])
    setMultiItemMode(null)
    setSelectedDetectedItemIndex(0)
    setCategory(capitalize(asInputString(attributes.category || attributes.type || 'other')))
    setColor(capitalize(asInputString(attributes.color)))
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
      setFormError('')
      setMultiItemWarning([])
      setMultiItemMode(null)
      setSelectedDetectedItemIndex(0)
      classifyImage(selectedFile)
    }
  }

  const handleReplacePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    e.target.value = ''
    if (!selectedFile || !editingItem || !user) return

    setClassifying(true)
    setFormError('')
    setFormNotice('')

    try {
      if (replacementImagePath) {
        await supabase.storage.from('wardrobe').remove([replacementImagePath])
        setReplacementImagePath(null)
      }

      const compressed = await compressImage(selectedFile)
      const originalPath = `${user.id}/${Date.now()}-replace-${compressed.name}`
      const { error: uploadError } = await supabase.storage.from('wardrobe').upload(originalPath, compressed)
      if (uploadError) throw uploadError

      let finalPath = originalPath
      const { data: signedData } = await supabase.storage.from('wardrobe').createSignedUrl(originalPath, 3600)

      if (signedData?.signedUrl) {
        try {
          const classifyRes = await fetch('/api/classify-item', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ imageUrl: signedData.signedUrl, userId: user.id }),
          })

          if (classifyRes.ok) {
            const attributes = await classifyRes.json()
            if (shouldCleanSingleItemPhoto(attributes)) {
              const croppedFile = await cropDetectedItem(
                selectedFile,
                { ...attributes, bbox: attributes.mainItemBbox },
                0,
                1
              )
              const compressedCrop = await compressImage(croppedFile)
              const cleanedPath = `${user.id}/${Date.now()}-replace-clean-${safeFileNamePart(attributes.subcategory || attributes.type)}.jpg`
              const { error: cleanedUploadError } = await supabase.storage.from('wardrobe').upload(cleanedPath, compressedCrop)
              if (cleanedUploadError) throw cleanedUploadError

              await supabase.storage.from('wardrobe').remove([originalPath])
              finalPath = cleanedPath
              setFile(croppedFile)
              setPreviewUrl(URL.createObjectURL(croppedFile))
              setFormNotice('Photo replaced. Person detected, so Catalogg cropped around the clothing item.')
            } else {
              setFile(selectedFile)
              setPreviewUrl(URL.createObjectURL(selectedFile))
              setFormNotice('Photo replaced. Review the item details, then save.')
            }
          } else {
            setFile(selectedFile)
            setPreviewUrl(URL.createObjectURL(selectedFile))
            setFormNotice('Photo replaced. Classification was skipped, so review the image before saving.')
          }
        } catch (classificationError) {
          console.warn('Replacement photo cleanup skipped:', classificationError)
          setFile(selectedFile)
          setPreviewUrl(URL.createObjectURL(selectedFile))
          setFormNotice('Photo replaced. Review the image before saving.')
        }
      } else {
        setFile(selectedFile)
        setPreviewUrl(URL.createObjectURL(selectedFile))
        setFormNotice('Photo replaced. Review the item details, then save.')
      }

      setReplacementImagePath(finalPath)
    } catch (error: any) {
      setFormError(error?.message || 'Could not replace this photo. Please try another image.')
    } finally {
      setClassifying(false)
    }
  }

  const openEditModal = (item: any) => {
    setEditingItem(item)
    setFormError('')
    setFormNotice('')
    setMultiItemWarning([])
    setMultiItemMode(null)
    setSelectedDetectedItemIndex(0)
    setFile(null)
    setPreviewUrl(null)
    setAiTags(null)
    setReplacementImagePath(null)
    setCategory(asInputString(item.category))
    setColor(asInputString(item.color))
    setGender(asInputString(item.gender))
    setSeason(asInputString(item.season))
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
    await supabase.from('saved_outfits').delete().or(`top_id.eq.${item.id},bottom_id.eq.${item.id},shoes_id.eq.${item.id}`)
    await supabase.from('worn_outfits').delete().or(`top_id.eq.${item.id},bottom_id.eq.${item.id},shoes_id.eq.${item.id}`)

    const { error } = await supabase.from('clothing_items').delete().eq('id', item.id)
    if (error) { setFormError(error.message || 'Could not delete this item.'); return }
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
      await supabase.from('saved_outfits').delete().or(`top_id.eq.${id},bottom_id.eq.${id},shoes_id.eq.${id}`)
      await supabase.from('worn_outfits').delete().or(`top_id.eq.${id},bottom_id.eq.${id},shoes_id.eq.${id}`)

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
    setFormError('')

    if (selectedOccasions.length === 0) {
      setFormError('Select at least one occasion before saving this item.')
      return
    }

    setSaving(true)

    // UPDATE MODE
    if (editingItem) {
      const updatePayload: Record<string, any> = {
        category,
        color,
        gender,
        season,
        occasion: selectedOccasions.join(','),
      }
      if (replacementImagePath) updatePayload.image_url = replacementImagePath

      const { error } = await supabase
        .from('clothing_items')
        .update(updatePayload)
        .eq('id', editingItem.id)
      if (error) { setFormError(error.message); setSaving(false); return }
      if (replacementImagePath && editingItem.image_url) {
        await supabase.storage.from('wardrobe').remove([editingItem.image_url])
      }
      await fetchItems()
      setEditingItem(null)
      setReplacementImagePath(null)
      resetForm(Boolean(replacementImagePath))
      setShowModal(false)
      setSaving(false)
      return
    }

    if (multiItemWarning.length > 0) {
      if (!file) { setFormError('Select an image before saving.'); setSaving(false); return }
      if (!multiItemMode) {
        setFormError('Choose whether to save one item or all detected items.')
        setSaving(false)
        return
      }

      const uploadedPaths: string[] = []
      try {
        if (multiItemMode === 'single') {
          const detectedItem = multiItemWarning[selectedDetectedItemIndex]
          if (!detectedItem) {
            setFormError('Choose the item you want to save.')
            setSaving(false)
            return
          }

          const croppedFile = await cropDetectedItem(file, detectedItem, selectedDetectedItemIndex, multiItemWarning.length)
          const compressed = await compressImage(croppedFile)
          const filePath = `${user.id}/${Date.now()}-single-${safeFileNamePart(detectedItem?.subcategory || detectedItem?.type)}.jpg`
          const { error: uploadError } = await supabase.storage.from('wardrobe').upload(filePath, compressed)
          if (uploadError) throw uploadError

          uploadedPaths.push(filePath)

          const row = buildClothingRow({
            ...detectedItem,
            category: category || detectedItem.category || detectedItem.type,
            color: color || detectedItem.color,
            gender: gender || detectedItem.gender,
            season: season || detectedItem.season,
          }, filePath)

          const { error: dbError } = await supabase.from('clothing_items').insert(row)
          if (dbError) throw dbError

          await fetchItems()
          resetForm()
          setShowModal(false)
          setSaving(false)
          return
        }

        const rows = []

        for (let index = 0; index < multiItemWarning.length; index += 1) {
          const detectedItem = multiItemWarning[index]
          const croppedFile = await cropDetectedItem(file, detectedItem, index, multiItemWarning.length)
          const compressed = await compressImage(croppedFile)
          const filePath = `${user.id}/${Date.now()}-${index + 1}-${safeFileNamePart(detectedItem?.subcategory || detectedItem?.type)}.jpg`
          const { error: uploadError } = await supabase.storage.from('wardrobe').upload(filePath, compressed)
          if (uploadError) throw uploadError

          uploadedPaths.push(filePath)
          rows.push(buildClothingRow(detectedItem, filePath))
        }

        const { error: dbError } = await supabase.from('clothing_items').insert(rows)
        if (dbError) throw dbError

        await fetchItems()
        resetForm()
        setShowModal(false)
        setSaving(false)
      } catch (error: any) {
        if (uploadedPaths.length > 0) {
          await supabase.storage.from('wardrobe').remove(uploadedPaths)
        }
        setFormError(error?.message || 'Could not save detected items. Try cropping the photo manually and upload again.')
        setSaving(false)
      }
      return
    }

    // CREATE MODE - Save with AI tags (classification already happened on upload)
    if (!file) { setFormError('Select an image before saving.'); setSaving(false); return }
    if (!aiTags) { setFormError('Wait for classification to finish before saving.'); setSaving(false); return }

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
      occasion: selectedOccasions.join(','),
      details: attributes.details || 'solid',
      is_favourite: false,
    })

    if (dbError) { setFormError(dbError.message); setSaving(false); return }
    await fetchItems()
    resetForm()
    setShowModal(false)
    setSaving(false)
  }

  const safeItems = Array.isArray(items) ? items : []

  // Group items by CATEGORY field for category view (not type)
  const categories = safeItems.reduce((acc: Record<string, any[]>, item) => {
    const cat = normalizeWardrobeCategory(item)
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(item)
    return acc
  }, {})

  const categoryList = Object.entries(categories).map(([type, catItems]) => ({
    type,
    count: catItems.length,
    image: catItems[0]?.signedUrl,
  }))

  // Filtered items for detail view
  let filteredItems = selectedCategory
    ? safeItems.filter(item => normalizeWardrobeCategory(item) === selectedCategory)
    : safeItems

  // Apply search
  if (searchQuery.trim()) {
    const ignored = new Set(['for', 'with', 'and', 'the', 'a', 'an', 'my', 'show', 'me'])
    const tokens = searchQuery
      .split(/\s+/)
      .map(normalizeSearchToken)
      .filter(token => token && !ignored.has(token))

    filteredItems = filteredItems.filter(item => {
      const text = searchableTextForItem(item)
      return tokens.every(token => text.includes(token))
    })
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

  const pageShell = "min-h-screen px-4 pb-24 pt-5 text-[#171412] sm:px-6 lg:px-8 lg:pb-10"
  const panel = "rounded-[1.75rem] border border-[#e7ddd3] bg-white shadow-[0_16px_45px_rgba(53,40,30,0.08)]"
  const softPanel = "rounded-2xl border border-[#eadfd4] bg-[#fffaf4]"
  const primaryButton = "bg-[#14110f] text-[#fffaf4] shadow-[0_16px_32px_rgba(20,17,15,0.18)] hover:bg-[#2b241f]"
  const subtleButton = "border border-[#ded3c7] bg-white text-[#332b25] hover:bg-[#fffaf4]"

  // ========== PREMIUM CATEGORY DETAIL VIEW ==========
  if (viewMode === 'items') {
    return (
      <div className={pageShell}>
        <div className="mx-auto max-w-6xl space-y-5">
        <header className={`${panel} p-5 sm:p-7`}>
          <div className="flex items-center justify-between gap-4">
          <button onClick={() => { setViewMode('categories'); setSelectedCategory(''); setSearchQuery(''); setFilterColor(''); setFilterType(''); setFilterSeason(''); setShowFavouritesOnly(false) }} className="flex size-11 items-center justify-center rounded-xl border border-[#ded3c7] bg-[#fffaf4] text-[#5f564e] transition-colors hover:bg-[#f4ece3] active:scale-95">
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <div className="flex-1 text-center">
            <p className="text-xs font-black uppercase tracking-[0.22em] text-[#9a6b43]">Wardrobe</p>
            <h2 className="mt-1 text-2xl font-black leading-tight tracking-tight capitalize sm:text-3xl">
              {showFavouritesOnly && !selectedCategory
                ? 'Favorites'
                : selectedCategory || 'All Items'}
            </h2>
          </div>
          <button onClick={openAddModal} className={`flex size-11 items-center justify-center rounded-xl transition-all active:scale-95 ${primaryButton}`}>
            <span className="material-symbols-outlined text-[22px]">add</span>
          </button>
          </div>
        </header>

        {/* Premium Search bar */}
        <div className={`${panel} p-4`}>
          <div className="relative group">
            <span className="material-symbols-outlined absolute left-4 top-1/2 z-10 -translate-y-1/2 text-xl text-[#8a7d70] transition-colors group-focus-within:text-[#14110f]">search</span>
            <input
              type="text"
              value={searchQuery ?? ''}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Try: black tops for work"
              className="relative h-12 w-full rounded-xl border border-[#ded3c7] bg-[#fffaf4] pl-12 pr-10 text-sm font-medium text-[#332b25] transition-all placeholder:text-[#8a7d70] focus:border-[#14110f] focus:outline-none focus:ring-2 focus:ring-[#14110f]/10"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 z-10 flex size-7 -translate-y-1/2 items-center justify-center rounded-full bg-[#f1e8dd] text-[#5f564e] transition-colors hover:bg-[#eadfd4]">
                <span className="material-symbols-outlined text-[14px]">close</span>
              </button>
            )}
          </div>
        </div>

        {/* Results count + Select toggle */}
        <div className="flex items-center justify-between px-1">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-[#9a6b43]">{filteredItems.length} item{filteredItems.length !== 1 ? 's' : ''}</p>
          <button
            onClick={() => { setSelectMode(!selectMode); setSelectedItems(new Set()) }}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition-all active:scale-95 ${selectMode ? 'bg-[#14110f] text-[#fffaf4]' : subtleButton}`}
          >
            <span className="material-symbols-outlined text-[16px]">{selectMode ? 'close' : 'checklist'}</span>
            {selectMode ? 'Cancel' : 'Select'}
          </button>
        </div>

        {/* Bulk actions toolbar */}
        {selectMode && selectedItems.size > 0 && (
          <div className="flex items-center justify-between rounded-2xl border border-red-100 bg-red-50 px-4 py-3 shadow-[0_10px_24px_rgba(239,68,68,0.08)]">
            <p className="text-sm font-extrabold text-red-600">{selectedItems.size} <span className="font-semibold">selected</span></p>
            <button onClick={handleBulkDelete}
              className="flex items-center gap-1.5 rounded-xl bg-red-500 px-4 py-2 text-sm font-bold text-white shadow-[0_12px_24px_rgba(239,68,68,0.18)] transition-all hover:bg-red-600 active:scale-95">
              <span className="material-symbols-outlined text-[18px]">delete</span> Delete
            </button>
          </div>
        )}

        {/* Premium Items grid */}
        <div className="grid grid-cols-2 gap-4 pb-6 sm:grid-cols-3 lg:grid-cols-4">
          {filteredItems.map(item => (
            <div key={item.id} className="flex flex-col gap-2.5 group">
              <div
                className={`relative aspect-[4/5] w-full cursor-pointer overflow-hidden rounded-[1.35rem] border bg-white shadow-[0_16px_45px_rgba(53,40,30,0.08)] transition-all ${selectMode && selectedItems.has(item.id) ? 'scale-[0.98] border-[#14110f] ring-4 ring-[#14110f]/12' : 'border-[#e7ddd3] hover:border-[#cdbdac]'}`}
                onClick={() => selectMode && toggleSelectItem(item.id)}
              >
                {item.signedUrl ? (
                  <img src={item.signedUrl} alt={item.subcategory || item.type} className="absolute inset-0 h-full w-full object-contain p-3 transition-transform duration-700 group-hover:scale-105" />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#f4ece3]">
                    <span className="material-symbols-outlined text-[40px] text-[#8a7d70]">checkroom</span>
                  </div>
                )}

                <div className="absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-black/20 to-transparent pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity" />

                {/* Select checkbox */}
                {selectMode && (
                  <div className={`absolute left-3 top-3 z-10 flex size-8 items-center justify-center rounded-full border-2 shadow-md transition-all ${selectedItems.has(item.id) ? 'border-[#14110f] bg-[#14110f]' : 'border-white/70 bg-[#14110f]/45 backdrop-blur-sm'}`}>
                    {selectedItems.has(item.id) && <span className="material-symbols-outlined text-[16px] font-bold text-[#fffaf4]">check</span>}
                  </div>
                )}

                {/* Favourite button */}
                {!selectMode && (
                  <button
                    onClick={(e) => { e.stopPropagation(); handleToggleFavourite(item) }}
                    className="absolute left-3 top-3 z-10 flex size-9 items-center justify-center rounded-full border border-white/70 bg-white/90 shadow-sm backdrop-blur-md transition-transform hover:bg-white active:scale-90"
                  >
                    <span className={`material-symbols-outlined text-[18px] transition-colors ${item.is_favourite ? 'text-red-500 fill-icon' : 'text-[#5f564e]'}`}>
                      favorite
                    </span>
                  </button>
                )}

                {/* Action buttons (edit/delete) */}
                {!selectMode && (
                  <div className="absolute top-3 right-3 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                    <button onClick={(e) => { e.stopPropagation(); openEditModal(item) }} className="flex size-9 items-center justify-center rounded-full border border-white/70 bg-white/90 text-[#5f564e] shadow-sm backdrop-blur-md transition-colors hover:bg-white hover:text-[#171412]">
                      <span className="material-symbols-outlined text-[16px]">edit</span>
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDelete(item) }}
                      className="flex size-9 items-center justify-center rounded-full border border-white/70 bg-white/90 text-red-500 shadow-sm backdrop-blur-md transition-colors hover:bg-white hover:text-red-600"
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
                        <span className="rounded-md border border-white/20 bg-white/20 px-2 py-0.5 text-[10px] font-bold capitalize text-white backdrop-blur-md">{item.type}</span>
                      )}
                      {item.color && (
                        <span className="rounded-md border border-white/20 bg-white/20 px-2 py-0.5 text-[10px] font-bold capitalize text-white backdrop-blur-md">{item.color}</span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="px-1.5 flex flex-col">
                <p className="truncate text-[14px] font-extrabold leading-tight capitalize text-[#171412]">{item.subcategory || item.category || item.type || 'Item'}</p>
                {item.occasion ? (
                  <p className="mt-1 truncate text-[11px] font-semibold text-[#8a7d70]">
                    {item.occasion.split(',').slice(0, 2).map((o: string) => o.trim()).join(' • ')}
                  </p>
                ) : (
                  <p className="mt-1 truncate text-[11px] font-medium text-[#8a7d70]">No occasion set</p>
                )}
              </div>
            </div>
          ))}
        </div>

        {filteredItems.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
            <div className="relative w-20 h-20 mb-4">
              <div className="relative flex h-full w-full items-center justify-center rounded-2xl border border-[#eadfd4] bg-[#fffaf4] shadow-[0_16px_45px_rgba(53,40,30,0.08)]">
                <span className="material-symbols-outlined text-[40px] text-[#8a7d70]">search_off</span>
              </div>
            </div>
            <h3 className="mb-1 text-[18px] font-black text-[#171412]">{showFavouritesOnly ? 'No favorites yet' : 'No matches found'}</h3>
            <p className="text-sm font-medium text-[#756b63]">{showFavouritesOnly ? 'Tap the heart on wardrobe items to build your favorites list.' : "Try adjusting your search or filters to find what you're looking for."}</p>
          </div>
        )}

        {/* FAB */}
        <div className="fixed bottom-24 right-6 z-20">
          <button onClick={openAddModal} className={`flex size-14 items-center justify-center rounded-2xl transition-transform active:scale-95 ${primaryButton}`}>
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
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171412]/35 p-4 backdrop-blur-md">
            <div className="w-full max-w-sm space-y-4 rounded-[1.75rem] border border-[#e7ddd3] bg-white p-6 text-center text-[#171412] shadow-[0_24px_70px_rgba(53,40,30,0.22)] animate-[fadeUp_0.3s_ease]">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-red-100 bg-red-50">
                <span className="material-symbols-outlined text-3xl text-red-500">delete</span>
              </div>
              <h3 className="text-lg font-black">
                {deleteConfirmItem._bulk ? `Delete ${deleteConfirmItem._ids.length} Items?` : 'Delete Item?'}
              </h3>
              <p className="text-sm font-medium text-[#756b63]">
                {deleteConfirmItem._bulk
                  ? `Are you sure you want to delete ${deleteConfirmItem._ids.length} selected items? This action cannot be undone.`
                  : <>Are you sure you want to delete this{' '}
                    <span className="font-semibold capitalize">{deleteConfirmItem.subcategory || deleteConfirmItem.type || 'item'}</span>?
                    This action cannot be undone.</>
                }
              </p>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setDeleteConfirmItem(null)}
                  className="flex-1 rounded-xl border border-[#ded3c7] bg-[#fffaf4] py-3 font-bold text-[#332b25] hover:bg-[#f4ece3]">
                  Cancel
                </button>
                <button onClick={deleteConfirmItem._bulk ? confirmBulkDelete : confirmDelete}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 py-3 font-bold text-white hover:bg-red-600">
                  <span className="material-symbols-outlined text-lg">delete</span> Delete
                </button>
              </div>
            </div>
          </div>
        )}
        </div>
      </div>
    )
  }

  // ========== PREMIUM CATEGORY GRID VIEW ==========
  return (
    <div className={pageShell}>
      <div className="mx-auto max-w-6xl space-y-5">
      <header className={`${panel} p-5 sm:p-7`}>
        <div className="flex items-center justify-between gap-4">
          <button onClick={() => setShowDrawer(true)} className="flex size-11 items-center justify-center rounded-xl border border-[#ded3c7] bg-[#fffaf4] text-[#5f564e] transition-colors hover:bg-[#f4ece3] lg:hidden active:scale-95">
            <span className="material-symbols-outlined">menu</span>
          </button>
          <div className="flex-1">
            <p className="text-xs font-black uppercase tracking-[0.22em] text-[#9a6b43]">Wardrobe</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Wardrobe</h1>
            <p className="mt-3 max-w-2xl text-sm font-medium leading-7 text-[#756b63]">Browse, search, and organize the pieces Catalogg can use for outfit generation.</p>
          </div>
          <button onClick={() => { setViewMode('items'); setSelectedCategory('') }} className="flex size-11 items-center justify-center rounded-xl border border-[#ded3c7] bg-[#fffaf4] text-[#5f564e] transition-colors hover:bg-[#f4ece3] active:scale-95" title="View all items">
            <span className="material-symbols-outlined text-[22px]">grid_view</span>
          </button>
        </div>
      </header>

      {/* Premium Search bar + Add Item */}
      <div className={`${panel} flex items-center gap-3 p-4`}>
        <div className="relative flex-1 group">
          <span className="material-symbols-outlined absolute left-4 top-1/2 z-10 -translate-y-1/2 text-xl text-[#8a7d70] transition-colors group-focus-within:text-[#14110f]">search</span>
          <input
            type="text"
            value=""
            placeholder="Search: black tops for work"
            onClick={() => { setViewMode('items'); setSelectedCategory('') }}
            readOnly
            className="relative h-12 w-full cursor-pointer rounded-xl border border-[#ded3c7] bg-[#fffaf4] pl-12 pr-4 text-sm font-medium text-[#332b25] transition-all placeholder:text-[#8a7d70] focus:border-[#14110f] focus:outline-none focus:ring-2 focus:ring-[#14110f]/10"
          />
        </div>
        <button
          onClick={openAddModal}
          className={`flex h-12 shrink-0 items-center gap-2 rounded-xl px-5 text-sm font-extrabold transition-all active:scale-[0.98] ${primaryButton}`}
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          <span className="hidden sm:inline">Add item</span>
        </button>
      </div>

      {(() => {
        const CFG: Record<string, { icon: string; bg: string }> = {
          top: { icon: 'dry_cleaning', bg: 'bg-[#f1e8dd] text-[#7a513b]' },
          bottom: { icon: 'styler', bg: 'bg-[#eadfd4] text-[#5f564e]' },
          dress: { icon: 'checkroom', bg: 'bg-[#f1e8dd] text-[#7a513b]' },
          sweaters: { icon: 'apparel', bg: 'bg-[#f1e8dd] text-[#7a513b]' },
          shoes: { icon: 'steps', bg: 'bg-[#eadfd4] text-[#5f564e]' },
          ethnic: { icon: 'diversity_3', bg: 'bg-[#f1e8dd] text-[#7a513b]' },
          outerwear: { icon: 'apparel', bg: 'bg-[#eadfd4] text-[#5f564e]' },
          activewear: { icon: 'fitness_center', bg: 'bg-[#f1e8dd] text-[#7a513b]' },
          accessory: { icon: 'watch', bg: 'bg-[#eadfd4] text-[#5f564e]' },
          accessories: { icon: 'watch', bg: 'bg-[#eadfd4] text-[#5f564e]' },
        }
        const categoryOrder = ['top', 'bottom', 'dress', 'sweaters', 'shoes', 'ethnic', 'outerwear', 'activewear', 'accessory', 'accessories', 'other']
        const list = categoryList.slice().sort((a, b) => {
          const aIndex = categoryOrder.indexOf(a.type)
          const bIndex = categoryOrder.indexOf(b.type)
          if (aIndex !== -1 || bIndex !== -1) {
            return (aIndex === -1 ? 999 : aIndex) - (bIndex === -1 ? 999 : bIndex)
          }
          return a.type.localeCompare(b.type)
        })

        if (safeItems.length === 0) {
          return (
            <section className={`${panel} flex flex-col items-center justify-center px-6 py-16 text-center`}>
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#14110f] text-[#fffaf4]">
                <span className="material-symbols-outlined text-[32px]">checkroom</span>
              </div>
              <p className="mt-5 text-xs font-black uppercase tracking-[0.2em] text-[#9a6b43]">Start your wardrobe</p>
              <h2 className="mt-2 text-2xl font-black tracking-tight">Add your first clothing item</h2>
              <p className="mt-3 max-w-md text-sm font-medium leading-7 text-[#756b63]">
                Upload a clear photo. Catalogg will classify the item and ask you to choose the occasions it should be used for.
              </p>
              <button
                onClick={openAddModal}
                className={`mt-6 inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold transition-colors ${primaryButton}`}
              >
                Add first item
                <span className="material-symbols-outlined text-[19px]">arrow_forward</span>
              </button>
            </section>
          )
        }

        return (
          <div className="space-y-3 pb-8">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
              {list.map((cat, idx) => {
                const cfg = CFG[cat.type] || { icon: 'checkroom', bg: 'bg-[#f1e8dd] text-[#7a513b]' }
                const label = cat.type === 'top'
                  ? 'Tops'
                  : cat.type === 'bottom'
                    ? 'Bottoms'
                    : cat.type === 'dress'
                      ? 'Dresses'
                      : cat.type === 'accessory'
                        ? 'Accessories'
                        : cat.type
                return (
                  <button
                    key={cat.type}
                    onClick={() => { setSelectedCategory(cat.type); setViewMode('items') }}
                    className="group relative flex cursor-pointer flex-col items-center gap-4 overflow-hidden rounded-[1.5rem] border border-[#e7ddd3] bg-white px-5 py-8 shadow-[0_16px_45px_rgba(53,40,30,0.08)] transition-all hover:-translate-y-1 hover:border-[#cdbdac] active:scale-[0.96] fade-up"
                    style={{ animationDelay: `${idx * 0.05}s` }}
                  >
                    <div className={`flex size-14 items-center justify-center rounded-[1.2rem] ${cfg.bg} transition-all group-hover:scale-110`}>
                      <span className="material-symbols-outlined text-[26px] font-light">{cfg.icon}</span>
                    </div>
                    <div className="text-center z-10">
                      <p className="text-[15px] font-extrabold capitalize leading-tight text-[#171412]">{label}</p>
                      <p className="mt-1 text-[11px] font-semibold text-[#8a7d70]">{cat.count} items</p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        )
      })()}

      {/* Hamburger Drawer */}
      {showDrawer && (
        <>
          <div className="fixed inset-0 z-40 bg-[#171412]/35 backdrop-blur-sm" onClick={() => setShowDrawer(false)} />
          <div className="fixed bottom-0 left-0 top-0 z-50 flex w-72 flex-col border-r border-[#e7ddd3] bg-white shadow-2xl animate-[fadeUp_0.3s_ease]">
            <div className="flex items-center justify-between border-b border-[#eadfd4] px-5 py-5">
              <h2 className="text-lg font-black">Options</h2>
              <button onClick={() => setShowDrawer(false)} className="flex size-10 items-center justify-center rounded-xl hover:bg-[#fffaf4]">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* Sort options */}
              <div>
                <h3 className="mb-3 text-xs font-black uppercase tracking-[0.18em] text-[#9a6b43]">Sort By</h3>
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
                      className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition-colors ${sortMode === opt.key ? 'bg-[#14110f] font-bold text-[#fffaf4]' : 'text-[#5f564e] hover:bg-[#fffaf4]'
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
                <h3 className="mb-3 text-xs font-black uppercase tracking-[0.18em] text-[#9a6b43]">Filter</h3>
                <button
                  onClick={() => setShowFavouritesOnly(!showFavouritesOnly)}
                  className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition-colors ${showFavouritesOnly ? 'bg-red-50 font-bold text-red-500' : 'text-[#5f564e] hover:bg-[#fffaf4]'
                    }`}
                >
                  <span className={`material-symbols-outlined text-lg ${showFavouritesOnly ? 'fill-icon' : ''}`}>favorite</span>
                  Favourites Only
                </button>
              </div>

              {/* Stats */}
              <div>
                <h3 className="mb-3 text-xs font-black uppercase tracking-[0.18em] text-[#9a6b43]">Summary</h3>
                <div className="space-y-2 rounded-xl border border-[#eadfd4] bg-[#fffaf4] p-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-[#756b63]">Total Items</span>
                    <span className="font-bold">{safeItems.length}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-[#756b63]">Categories</span>
                    <span className="font-bold">{categoryList.length}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-[#756b63]">Favourites</span>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171412]/35 p-4 backdrop-blur-md">
          <div className="w-full max-w-sm space-y-4 rounded-[1.75rem] border border-[#e7ddd3] bg-white p-6 text-center text-[#171412] shadow-[0_24px_70px_rgba(53,40,30,0.22)] animate-[fadeUp_0.3s_ease]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-red-100 bg-red-50">
              <span className="material-symbols-outlined text-3xl text-red-500">delete</span>
            </div>
            <h3 className="text-lg font-black">
              {deleteConfirmItem._bulk ? `Delete ${deleteConfirmItem._ids.length} Items?` : 'Delete Item?'}
            </h3>
            <p className="text-sm font-medium text-[#756b63]">
              {deleteConfirmItem._bulk
                ? `Are you sure you want to delete ${deleteConfirmItem._ids.length} selected items? This action cannot be undone.`
                : <>Are you sure you want to delete this{' '}
                  <span className="font-semibold capitalize">{deleteConfirmItem.subcategory || deleteConfirmItem.type || 'item'}</span>?
                  This action cannot be undone.</>
              }
            </p>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setDeleteConfirmItem(null)}
                className="flex-1 rounded-xl border border-[#ded3c7] bg-[#fffaf4] py-3 font-bold text-[#332b25] hover:bg-[#f4ece3]">
                Cancel
              </button>
              <button onClick={deleteConfirmItem._bulk ? confirmBulkDelete : confirmDelete}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 py-3 font-bold text-white hover:bg-red-600">
                <span className="material-symbols-outlined text-lg">delete</span> Delete
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  )

  // ========== SHARED MODAL ==========
  function renderModal() {
    const selectedDetectedItem = multiItemWarning[selectedDetectedItemIndex]
    const visibleAiTags = multiItemMode === 'single' ? selectedDetectedItem : aiTags
    const needsMultiItemChoice = multiItemWarning.length > 0 && !multiItemMode

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171412]/35 p-4 backdrop-blur-md">
        <div className="max-h-[90vh] w-full max-w-lg space-y-5 overflow-y-auto rounded-[1.75rem] border border-[#e7ddd3] bg-white p-6 text-[#171412] shadow-[0_24px_70px_rgba(53,40,30,0.22)] animate-[fadeUp_0.3s_ease]">

          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-[#9a6b43]">Wardrobe</p>
              <h2 className="mt-1 text-xl font-black">{editingItem ? 'Edit item' : 'Add wardrobe item'}</h2>
            </div>
            <button onClick={() => { resetForm(); setShowModal(false) }} className="flex size-10 items-center justify-center rounded-xl border border-[#ded3c7] bg-[#fffaf4] text-[#5f564e] hover:bg-[#f4ece3]">
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          {/* Image source */}
          {!editingItem && (
            <div className="flex gap-2">
              <button type="button" onClick={() => { stopCamera(); document.getElementById('file-input')?.click() }}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-sm font-extrabold transition-all ${!showCamera ? primaryButton : subtleButton}`}>
                <span className="material-symbols-outlined text-lg">upload</span> Upload
              </button>
              <button type="button" onClick={startCamera}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-sm font-extrabold transition-all ${showCamera ? primaryButton : subtleButton}`}>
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
            <div className="relative overflow-hidden rounded-2xl border border-[#eadfd4] bg-[#f4ece3]">
              <img src={previewUrl || editingItem?.signedUrl} alt="Preview" className="h-64 w-full object-contain p-3" />
              {editingItem ? (
                <button
                  type="button"
                  onClick={() => document.getElementById('replace-file-input')?.click()}
                  className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#14110f] px-3 py-2 text-xs font-black text-[#fffaf4] shadow-sm transition-colors hover:bg-[#2b241f]"
                >
                  <span className="material-symbols-outlined text-[15px]">photo_library</span>
                  Replace photo
                </button>
              ) : (
                <button type="button" onClick={() => { setFile(null); setPreviewUrl(null); setAiTags(null); setMultiItemWarning([]); setMultiItemMode(null); setSelectedDetectedItemIndex(0); setFormError('') }}
                  className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-[#14110f]/70 text-[#fffaf4] backdrop-blur-sm">
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              )}
            </div>
          )}

          <input id="file-input" type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
          <input id="replace-file-input" type="file" accept="image/*" onChange={handleReplacePhotoChange} className="hidden" />

          {/* Classifying indicator */}
          {classifying && (
            <div className="flex flex-col items-center justify-center py-6">
              <span className="material-symbols-outlined mb-3 animate-spin text-4xl text-[#7a513b]">auto_fix_high</span>
              <p className="text-sm font-medium text-[#756b63]">{editingItem ? 'Preparing replacement photo...' : 'Classifying item details...'}</p>
            </div>
          )}

          {(multiItemWarning.length === 0 || multiItemMode === 'single') && (
            <>
              {/* Editable fields */}
              <div className="flex items-center gap-2 pt-2">
                <span className="material-symbols-outlined text-xl text-[#7a513b]">temp_preferences_custom</span>
                <h3 className="text-base font-black">{editingItem ? 'Details' : (aiTags ? 'Edit Details' : 'Details')}</h3>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block px-1 text-xs font-bold uppercase tracking-[0.14em] text-[#8a7d70]">Category</label>
                  <input value={category ?? ''} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. Tops"
                    className="h-12 w-full rounded-xl border border-[#ded3c7] bg-[#fffaf4] px-4 text-sm capitalize text-[#332b25] focus:border-[#14110f] focus:outline-none focus:ring-2 focus:ring-[#14110f]/10" />
                </div>
                <div>
                  <label className="mb-1.5 block px-1 text-xs font-bold uppercase tracking-[0.14em] text-[#8a7d70]">Color</label>
                  <input value={color ?? ''} onChange={(e) => setColor(e.target.value)} placeholder="e.g. Navy"
                    className="h-12 w-full rounded-xl border border-[#ded3c7] bg-[#fffaf4] px-4 text-sm capitalize text-[#332b25] focus:border-[#14110f] focus:outline-none focus:ring-2 focus:ring-[#14110f]/10" />
                </div>
              </div>
            </>
          )}

          {/* AI Tags Display */}
          {visibleAiTags && !editingItem && (multiItemWarning.length === 0 || multiItemMode === 'single') && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-xl text-emerald-600">check_circle</span>
                <h3 className="text-base font-black">Attributes</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: 'Type', value: visibleAiTags.type, icon: 'category' },
                  { label: 'Item', value: visibleAiTags.subcategory, icon: 'checkroom' },
                  { label: 'Color', value: visibleAiTags.color, icon: 'palette' },
                  { label: 'Style', value: visibleAiTags.style, icon: 'style' },
                  { label: 'Material', value: visibleAiTags.material, icon: 'texture' },
                  { label: 'Pattern', value: visibleAiTags.pattern, icon: 'grid_view' },
                  { label: 'Fit', value: visibleAiTags.fit, icon: 'straighten' },
                ].filter(t => t.value).map(tag => (
                  <span key={tag.label} className="inline-flex items-center gap-1.5 rounded-full border border-[#eadfd4] bg-[#fffaf4] px-3 py-1.5 text-sm">
                    <span className="material-symbols-outlined text-sm text-[#8a7d70]">{tag.icon}</span>
                    <span className="text-[#8a7d70]">{tag.label}:</span>
                    <span className="font-semibold capitalize text-[#171412]">{tag.value}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Occasion tags */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <label className="block text-xs font-bold uppercase tracking-[0.14em] text-[#8a7d70]">Suitable Occasions</label>
              <span className="rounded-full bg-[#14110f] px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-[#fffaf4]">Required</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {OCCASION_OPTIONS.map(occ => (
                <button key={occ} type="button" onClick={() => toggleOccasion(occ)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition-all ${selectedOccasions.includes(occ) ? 'bg-[#14110f] text-[#fffaf4] shadow-sm' : 'border border-[#eadfd4] bg-[#fffaf4] text-[#5f564e] hover:bg-[#f4ece3]'}`}>
                  {occ}
                </button>
              ))}
            </div>
            {selectedOccasions.length === 0 && <p className="mt-2 text-xs font-medium text-[#8a7d70]">Choose where this item can be worn so outfit generation stays accurate.</p>}
          </div>

          {formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-bold text-red-700">
              {formError}
            </div>
          )}

          {formNotice && !formError && (
            <div className="rounded-xl border border-[#eadfd4] bg-[#fffaf4] px-3 py-2 text-sm font-bold text-[#7a513b]">
              {formNotice}
            </div>
          )}

          {multiItemWarning.length > 0 && (
            <div className="rounded-2xl border border-[#eadfd4] bg-[#fffaf4] p-4">
              <div className="mb-3 flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-[#7a513b]">splitscreen</span>
                <h3 className="text-sm font-black text-[#171412]">Detected multiple items</h3>
              </div>
              <p className="mb-3 text-xs font-medium leading-5 text-[#756b63]">
                Choose whether this photo should add one item or every detected item.
              </p>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => chooseSingleDetectedItem(selectedDetectedItemIndex)}
                  className={`rounded-xl px-3 py-2.5 text-xs font-black transition-all ${multiItemMode === 'single' ? primaryButton : subtleButton}`}
                >
                  Save one item
                </button>
                <button
                  type="button"
                  onClick={chooseMultipleDetectedItems}
                  className={`rounded-xl px-3 py-2.5 text-xs font-black transition-all ${multiItemMode === 'multiple' ? primaryButton : subtleButton}`}
                >
                  Save all detected
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {multiItemWarning.map((item, index) => (
                  <button
                    key={`${item?.subcategory || 'item'}-${index}`}
                    type="button"
                    onClick={() => chooseSingleDetectedItem(index)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-bold capitalize transition-all ${
                      multiItemMode === 'single' && selectedDetectedItemIndex === index
                        ? 'border-[#14110f] bg-[#14110f] text-[#fffaf4]'
                        : 'border-[#eadfd4] bg-white text-[#5f564e] hover:bg-[#f4ece3]'
                    }`}
                  >
                    {[item?.color, item?.subcategory || item?.type].filter(Boolean).join(' ')}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-xs font-medium leading-5 text-[#756b63]">
                {multiItemMode === 'single'
                  ? 'Pick the item to add. You can edit its details before saving.'
                  : multiItemMode === 'multiple'
                    ? 'Catalogg will crop and save each detected piece as a separate wardrobe item.'
                    : 'Choose one option to continue.'}
              </p>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button onClick={() => { resetForm(); setShowModal(false) }}
              className={`flex-1 rounded-xl py-3.5 font-bold ${subtleButton}`}>
              Cancel
            </button>
            <button onClick={handleSave} disabled={saving || classifying || selectedOccasions.length === 0 || needsMultiItemChoice}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-3.5 font-bold disabled:cursor-not-allowed disabled:bg-[#d8d0c7] disabled:text-[#8a7d70] disabled:shadow-none ${selectedOccasions.length === 0 ? '' : primaryButton}`}>
              {saving ? <span className="pulse-soft">Saving...</span>
                : classifying ? <span className="pulse-soft">Classifying...</span>
                  : editingItem ? 'Update item'
                    : multiItemWarning.length > 0
                      ? multiItemMode === 'single'
                        ? 'Save selected item'
                        : multiItemMode === 'multiple'
                          ? `Save ${multiItemWarning.length} items`
                          : 'Choose save option'
                    : 'Save item'}
            </button>
          </div>
        </div>
      </div>
    )
  }
}
