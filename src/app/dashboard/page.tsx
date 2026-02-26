'use client'

import Sidebar from './components/Sidebar'
import WardrobeSection from './components/WardrobeSection'
import GenerateSection from './components/GenerateSection'
import ProfileSection from './components/ProfileSection'
import SavedOutfitsSection from './components/SavedOutfitsSection'
import HistorySection from './components/HistorySection'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useRouter } from 'next/navigation'

export default function Dashboard() {
  const [activeSection, setActiveSection] = useState<
  'wardrobe' | 'generate' | 'saved' | 'history' | 'profile'
>('wardrobe')
  const [user, setUser] = useState<any>(null)
  const [items, setItems] = useState<any[]>([])
  const [category, setCategory] = useState('')
  const [color, setColor] = useState('')
  const [gender, setGender] = useState('')
  const [season, setSeason] = useState('')
  const [editingItem, setEditingItem] = useState<any>(null)
  const [occasion, setOccasion] = useState('')
  const [outfit, setOutfit] = useState<any[]>([])
  const [refreshKey, setRefreshKey] = useState(0)
  const router = useRouter()
  
  // Force refresh when switching to saved or history sections
  const handleSectionChange = (section: typeof activeSection) => {
    setActiveSection(section)
    if (section === 'saved' || section === 'history') {
      setRefreshKey(prev => prev + 1)
    }
  }
  
  

  const fetchItems = async () => {
    const { data, error } = await supabase
      .from('clothing_items')
      .select('*')
      .order('created_at', { ascending: false })

    if (error || !data) return

    const withUrls = await Promise.all(
      data.map(async (item) => {
        const { data: signed } = await supabase.storage
          .from('wardrobe')
          .createSignedUrl(item.image_url, 3600)

        return { ...item, signedUrl: signed?.signedUrl }
      })
    )

    setItems(withUrls)
  }

  useEffect(() => {
    const init = async () => {
      const { data } = await supabase.auth.getUser()
      if (!data.user) {
        router.push('/login')
      } else {
        setUser(data.user)
        await fetchItems()
      }
    }
    init()
  }, [router])

  const resetForm = () => {
    setCategory('')
    setColor('')
    setGender('')
    setSeason('')
    setEditingItem(null)
  }

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !user) return

    const filePath = `${user.id}/${Date.now()}-${file.name}`

    const { error: uploadError } = await supabase.storage
      .from('wardrobe')
      .upload(filePath, file)

    if (uploadError) {
      alert(uploadError.message)
      return
    }

    const { error: dbError } = await supabase
      .from('clothing_items')
      .insert({
        user_id: user.id,
        image_url: filePath,
        category,
        color,
        gender,
        season,
      })

    if (dbError) {
      alert(dbError.message)
      return
    }

    resetForm()
    await fetchItems()
  }

  const handleUpdate = async () => {
    if (!editingItem) return

    const { error } = await supabase
      .from('clothing_items')
      .update({
        category,
        color,
        gender,
        season,
      })
      .eq('id', editingItem.id)

    if (error) {
      alert(error.message)
      return
    }

    resetForm()
    await fetchItems()
  }

  const handleGenerate = async () => {
  if (!user || !occasion) return

  const res = await fetch('/api/generate-outfit', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    
    body: JSON.stringify({
      userId: user.id,
      occasion,
      //lockedItem, // if you're using lock feature
    }),
    
  })

  const data = await res.json()
  console.log("FULL RESPONSE:", data)

  setOutfit(data.outfits || [])
}
const handleDelete = async (item: any) => {
  if (!confirm("Are you sure you want to delete this item?")) return

  // 1. Delete from DB
  const { error: dbError } = await supabase
    .from('clothing_items')
    .delete()
    .eq('id', item.id)

  if (dbError) {
    alert(dbError.message)
    return
  }

  // 2. Delete from storage
  if (item.image_url) {
    await supabase.storage
      .from('wardrobe')
      .remove([item.image_url])
  }

  // 3. Refresh list
  await fetchItems()
}

const handleWearOutfit = async (o: any) => {
  if (!user) return

  const { error } = await supabase
    .from('worn_outfits')
    .insert({
      user_id: user.id,
      occasion,
      top_id: o.top?.id,
      bottom_id: o.bottom?.id,
      shoes_id: o.shoes?.id,
    })

  if (error) {
    alert(error.message)
    return
  }

  alert("Marked as worn!")
}

const handleSaveOutfit = async (o: any) => {
  if (!user) return

  const { error } = await supabase
    .from('saved_outfits')
    .insert({
      user_id: user.id,
      occasion,
      top_id: o.top?.id,
      bottom_id: o.bottom?.id,
      shoes_id: o.shoes?.id,
    })

  if (error) {
    alert(error.message)
    return
  }

  alert("Outfit saved!")
}
  if (!user) return <div className="p-10">Loading...</div>

return (
  
  <div
    className="
      flex min-h-screen
      bg-gray-50 text-gray-900
      dark:bg-black dark:text-white
    "
  >  
    <Sidebar
      activeSection={activeSection}
      setActiveSection={handleSectionChange}
    />

    <div
      className="
        flex-1 p-8 md:p-12
        bg-white
        dark:bg-black
      "
    >
      {activeSection === 'wardrobe' && (
        <WardrobeSection
          user={user}
          items={items}
          fetchItems={fetchItems}
        />
      )}

      {activeSection === 'generate' && (
        <GenerateSection
          user={user}
          items={items}
        />
      )}

      {activeSection === 'saved' && (
        <SavedOutfitsSection
          key={refreshKey}
          user={user}
          items={items}
        />
      )}

      {activeSection === 'history' && (
        <HistorySection
          key={refreshKey}
          user={user}
          items={items}
        />
      )}

      {activeSection === 'profile' && (
        <ProfileSection user={user} />
      )}

    </div>
  </div>
)
}
