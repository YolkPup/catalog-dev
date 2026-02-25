'use client'

import { useRouter } from 'next/navigation'
import { supabase } from '../../../lib/supabase'

interface SidebarProps {
  activeSection: string
  setActiveSection: (value: any) => void
}

export default function Sidebar({
  activeSection,
  setActiveSection,
}: SidebarProps) {
  const router = useRouter()

  const navItem = (label: string, value: string, icon?: string) => (
    <button
      onClick={() => setActiveSection(value)}
      className={`
        w-full text-left px-5 py-3 rounded-xl transition flex items-center gap-3
        ${activeSection === value
          ? 'bg-black text-white dark:bg-white dark:text-black'
          : 'hover:bg-gray-200 dark:hover:bg-gray-800'}
      `}
    >
      {icon && <span>{icon}</span>}
      {label}
    </button>
  )

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <div className="
      w-64 p-6 space-y-6
      bg-white border-r border-gray-200
      dark:bg-black dark:border-gray-800 flex flex-col
    ">

      <div className="text-xl font-bold">
        Catalog
      </div>

      <div className="space-y-3 flex-1">
        {navItem('Wardrobe', 'wardrobe', '👕')}
        {navItem('Generate Outfit', 'generate', '✨')}
        {navItem('Saved', 'saved', '💾')}
        {navItem('History', 'history', '📜')}
        {navItem('Profile', 'profile', '👤')}
      </div>

      <button
        onClick={handleLogout}
        className="
          w-full text-left px-5 py-3 rounded-xl transition flex items-center gap-3
          hover:bg-red-100 text-red-600 dark:hover:bg-red-900/30
        "
      >
        <span>🚪</span>
        Logout
      </button>

    </div>
  )
}
