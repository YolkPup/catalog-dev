'use client'

import BottomNav from './components/BottomNav'
import HomeSection from './components/HomeSection'
import WardrobeSection from './components/WardrobeSection'
import GenerateSection from './components/GenerateSection'
import SavedOutfitsSection from './components/SavedOutfitsSection'
import ProfileSection from './components/ProfileSection'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useRouter } from 'next/navigation'

export default function Dashboard() {
  const [activeSection, setActiveSection] = useState<
    'home' | 'wardrobe' | 'generate' | 'saved' | 'profile'
  >('home')
  const [user, setUser] = useState<any>(null)
  const [items, setItems] = useState<any[]>([])
  const [showAddModal, setShowAddModal] = useState(false)
  const router = useRouter()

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

  const handleAddItem = () => {
    setShowAddModal(true)
    setActiveSection('wardrobe')
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-white animate-pulse">
            <span className="material-symbols-outlined">checkroom</span>
          </div>
          <p className="text-gray-400 text-sm font-medium">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col min-h-screen">
      <div className="flex-1 overflow-y-auto">
        {activeSection === 'home' && (
          <HomeSection
            user={user}
            items={items}
            setActiveSection={setActiveSection}
            onAddItem={handleAddItem}
          />
        )}

        {activeSection === 'wardrobe' && (
          <WardrobeSection
            user={user}
            items={items}
            fetchItems={fetchItems}
            initialShowModal={showAddModal}
            onModalClosed={() => setShowAddModal(false)}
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
            user={user}
            items={items}
          />
        )}

        {activeSection === 'profile' && (
          <ProfileSection user={user} />
        )}
      </div>

      <BottomNav
        activeSection={activeSection}
        setActiveSection={setActiveSection}
      />
    </div>
  )
}
