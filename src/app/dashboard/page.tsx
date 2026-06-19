'use client'

import HomeSection from './components/HomeSection'
import WardrobeSection from './components/WardrobeSection'
import GenerateSection from './components/GenerateSection'
import SavedOutfitsSection from './components/SavedOutfitsSection'
import ProfileSection from './components/ProfileSection'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useRouter } from 'next/navigation'

import { useTheme } from 'next-themes'
import { Moon, Sun } from 'lucide-react'

const SIDEBAR_TABS = [
  { id: 'home', icon: 'home', label: 'Home' },
  { id: 'wardrobe', icon: 'checkroom', label: 'Wardrobe' },
  { id: 'generate', icon: 'auto_fix_high', label: 'Stylist' },
  { id: 'saved', icon: 'bookmark', label: 'Saved' },
  { id: 'profile', icon: 'person', label: 'Profile' },
] as const

function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  // Avoid hydration mismatch
  useEffect(() => setMounted(true), [])
  if (!mounted) return <div className="w-10 h-10" />

  const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  return (
    <button
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      className="flex h-10 w-10 items-center justify-center rounded-xl text-[#756b63] hover:bg-[#f1e8dd] dark:text-[#c8bfb5] dark:hover:bg-white/10 transition-colors"
      aria-label="Toggle theme"
    >
      {isDark ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  )
}

export default function Dashboard() {
  const [activeSection, setActiveSection] = useState<
    'home' | 'wardrobe' | 'favorites' | 'generate' | 'saved' | 'profile'
  >('home')
  const [user, setUser] = useState<any>(null)
  const [items, setItems] = useState<any[]>([])
  const [loadingDashboard, setLoadingDashboard] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [savedInitialTab, setSavedInitialTab] = useState<'saved' | 'history'>('saved')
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
      try {
        const { data } = await supabase.auth.getUser()
        if (!data.user) {
          router.push('/login')
          return
        }

        await fetchItems()
        setUser(data.user)
      } finally {
        setLoadingDashboard(false)
      }
    }
    init()
  }, [router])

  useEffect(() => {
    const closeMenu = window.setTimeout(() => {
      setIsMobileMenuOpen(false)
    }, 0)

    return () => window.clearTimeout(closeMenu)
  }, [activeSection])

  const handleAddItem = () => {
    setShowAddModal(true)
    setActiveSection('wardrobe')
  }

  const openSavedOutfits = () => {
    setSavedInitialTab('saved')
    setActiveSection('saved')
  }

  const openOutfitHistory = () => {
    setSavedInitialTab('history')
    setActiveSection('saved')
  }

  if (loadingDashboard || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-white animate-pulse">
            <span className="material-symbols-outlined">checkroom</span>
          </div>
          <p className="text-gray-400 text-sm font-medium">Preparing your wardrobe</p>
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
            onOpenSaved={openSavedOutfits}
            onOpenHistory={openOutfitHistory}
          />
        )
      case 'wardrobe':
        return (
          <WardrobeSection
            key="wardrobe"
            user={user}
            items={items}
            fetchItems={fetchItems}
            initialShowModal={showAddModal}
            onModalClosed={() => setShowAddModal(false)}
          />
        )
      case 'favorites':
        return (
          <WardrobeSection
            key="favorites"
            user={user}
            items={items}
            fetchItems={fetchItems}
            initialShowFavouritesOnly
          />
        )
      case 'generate':
        return <GenerateSection user={user} items={items} />
      case 'saved':
        return <SavedOutfitsSection user={user} items={items} initialTab={savedInitialTab} />
      case 'profile':
        return <ProfileSection user={user} />
      default:
        return null
    }
  }

  return (
    <div className="catalogg-dashboard flex min-h-screen bg-[#f7f4ef] text-[#171412] dark:bg-[#14110f] dark:text-[#fffaf4]">
      {/* ========== MOBILE OVERLAY ========== */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-[#171412]/30 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* ========== SIDEBAR (Drawer on mobile, sticky on desktop) ========== */}
      <aside className={`fixed lg:sticky top-0 left-0 z-50 flex flex-col w-64 h-screen bg-[#fffaf4]/95 dark:bg-[#1d1916]/95 border-r border-[#e7ddd3] dark:border-white/10 backdrop-blur-xl transform transition-transform duration-300 ease-in-out ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-6 py-6 border-b border-[#e7ddd3] dark:border-white/10">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#14110f] text-[#fffaf4] shadow-sm">
            <span className="material-symbols-outlined">checkroom</span>
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-[#171412] dark:text-[#fffaf4]">Catalogg</h1>
            <p className="text-[10px] text-[#8a7d70] font-bold uppercase tracking-[0.2em]">AI Wardrobe</p>
          </div>
        </div>

        {/* Nav items */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {SIDEBAR_TABS.map((tab) => {
            const isActive = activeSection === tab.id || (activeSection === 'favorites' && tab.id === 'wardrobe')
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setIsMobileMenuOpen(false)
                  if (tab.id === 'saved') setSavedInitialTab('saved')
                  setActiveSection(tab.id as any)
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${isActive
                  ? 'bg-[#14110f] text-[#fffaf4] shadow-sm'
                  : 'text-[#756b63] hover:bg-[#f1e8dd] hover:text-[#171412] dark:text-[#c8bfb5] dark:hover:bg-white/10 dark:hover:text-white'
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

        {/* Theme Toggle (Desktop) */}
        <div className="px-4 py-2 mt-auto">
          <ThemeToggle />
        </div>

        {/* Sidebar footer */}
        <div className="px-4 py-4 border-t border-[#e7ddd3] dark:border-white/10">
          <div className="flex items-center gap-3 px-2">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#f1e8dd] text-[#7a513b] font-black text-sm dark:bg-white/10 dark:text-[#d5b780]">
              {user.email?.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold truncate text-[#171412] dark:text-[#fffaf4]">{user.email?.split('@')[0]}</p>
              <p className="text-[10px] text-[#8a7d70] truncate">{user.email}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* ========== MAIN CONTENT ========== */}
      <div className="flex-1 flex flex-col min-h-screen w-full lg:min-w-0">
        {/* ========== MOBILE HEADER ========== */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[#fffaf4]/90 backdrop-blur-xl border-b border-[#e7ddd3] shadow-sm dark:border-white/10 dark:bg-[#1d1916]/90">
          <button
            onClick={() => {
              setActiveSection('home')
              setIsMobileMenuOpen(false)
            }}
            className="flex items-center gap-2 group cursor-pointer"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#14110f] text-[#fffaf4] shadow-sm">
              <span className="material-symbols-outlined text-[18px]">checkroom</span>
            </div>
            <h1 className="text-base font-extrabold tracking-tight text-[#171412] dark:text-[#fffaf4]">Catalogg</h1>
          </button>

          <div className="flex items-center gap-1">
            <ThemeToggle />
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="p-2 -mr-2 text-[#756b63] rounded-lg hover:bg-[#f1e8dd] dark:text-[#c8bfb5] dark:hover:bg-white/10"
            >
              <span className="material-symbols-outlined">menu</span>
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="w-full h-full">
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  )
}
