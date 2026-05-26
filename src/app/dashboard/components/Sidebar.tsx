'use client'

import { useRouter } from 'next/navigation'
import { supabase } from '../../../lib/supabase'

interface TopNavProps {
  activeSection: string
  setActiveSection: (value: any) => void
}

export default function TopNav({
  activeSection,
  setActiveSection,
}: TopNavProps) {
  const router = useRouter()

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const navItems = [
    { label: 'Wardrobe', value: 'wardrobe' },
    { label: 'Generate', value: 'generate' },
    { label: 'Saved', value: 'saved' },
    { label: 'History', value: 'history' },
    { label: 'Profile', value: 'profile' },
  ]

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-gray-200">
      <div className="max-w-6xl mx-auto px-6 flex items-center justify-between h-16">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <span className="text-xl">👗</span>
          <span className="text-lg font-bold text-[#1a1a1a]">Catalog</span>
        </div>

        {/* Nav links */}
        <div className="flex items-center gap-1">
          {navItems.map((item) => (
            <button
              key={item.value + item.label}
              onClick={() => setActiveSection(item.value)}
              className={`
                px-5 py-2 rounded-full text-sm font-medium transition-all duration-200
                ${activeSection === item.value
                  ? 'bg-[#1a1a1a] text-slate-900 dark:text-white'
                  : 'text-gray-500 hover:text-[#1a1a1a] hover:bg-gray-100'
                }
              `}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="p-2 rounded-lg text-gray-400 hover:text-[#1a1a1a] hover:bg-gray-100 transition-colors"
          title="Logout"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
        </button>
      </div>
    </nav>
  )
}
