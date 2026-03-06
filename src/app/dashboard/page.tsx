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

const SIDEBAR_TABS = [
  { id: 'home', icon: 'home', label: 'Home' },
  { id: 'wardrobe', icon: 'checkroom', label: 'Wardrobe' },
  { id: 'generate', icon: 'auto_fix_high', label: 'Stylist' },
  { id: 'saved', icon: 'bookmark', label: 'Saved' },
  { id: 'profile', icon: 'person', label: 'Profile' },
] as const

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

  const renderContent = () => {
    switch (activeSection) {
      case 'home':
        return (
          <HomeSection
            user={user}
            items={items}
            setActiveSection={setActiveSection}
            onAddItem={handleAddItem}
          />
        )
      case 'wardrobe':
        return (
          <WardrobeSection
            user={user}
            items={items}
            fetchItems={fetchItems}
            initialShowModal={showAddModal}
            onModalClosed={() => setShowAddModal(false)}
          />
        )
      case 'generate':
        return <GenerateSection user={user} items={items} />
      case 'saved':
        return <SavedOutfitsSection user={user} items={items} />
      case 'profile':
        return <ProfileSection user={user} />
      default:
        return null
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* ========== DESKTOP SIDEBAR (hidden on mobile) ========== */}
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-gray-200 sticky top-0 h-screen">
        {/* Logo */}
        <div className="flex items-center gap-3 px-6 py-6 border-b border-gray-100">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/20">
            <span className="material-symbols-outlined">checkroom</span>
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">CATALOG</h1>
            <p className="text-[10px] text-gray-400 font-medium uppercase tracking-widest">AI Wardrobe</p>
          </div>
        </div>

        {/* Nav items */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {SIDEBAR_TABS.map((tab) => {
            const isActive = activeSection === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSection(tab.id as any)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${isActive
                    ? 'bg-primary/10 text-primary font-bold'
                    : 'text-gray-500 hover:bg-gray-50 hover:text-gray-700'
                  }`}
              >
                <span className={`material-symbols-outlined text-xl ${isActive ? 'fill-icon' : ''}`}>
                  {tab.icon}
                </span>
                {tab.label}
              </button>
            )
          })}
        </nav>

        {/* Sidebar footer */}
        <div className="px-4 py-4 border-t border-gray-100">
          <div className="flex items-center gap-3 px-2">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-sm">
              {user.email?.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{user.email?.split('@')[0]}</p>
              <p className="text-[10px] text-gray-400 truncate">{user.email}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* ========== MAIN CONTENT ========== */}
      <div className="flex-1 flex flex-col min-h-screen">
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-4xl mx-auto">
            {renderContent()}
          </div>
        </main>

        {/* ========== MOBILE BOTTOM NAV (hidden on desktop) ========== */}
        <div className="lg:hidden">
          <BottomNav
            activeSection={activeSection}
            setActiveSection={setActiveSection}
          />
        </div>
      </div>
    </div>
  )
}
