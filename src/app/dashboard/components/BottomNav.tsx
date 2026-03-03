'use client'

interface BottomNavProps {
    activeSection: string
    setActiveSection: (section: 'home' | 'wardrobe' | 'generate' | 'saved' | 'profile') => void
}

const tabs = [
    { id: 'home', icon: 'home', label: 'Home' },
    { id: 'wardrobe', icon: 'checkroom', label: 'Wardrobe' },
    { id: 'generate', icon: 'auto_fix_high', label: 'Stylist' },
    { id: 'saved', icon: 'bookmark', label: 'Saved' },
    { id: 'profile', icon: 'person', label: 'Profile' },
] as const

export default function BottomNav({ activeSection, setActiveSection }: BottomNavProps) {
    return (
        <nav className="sticky bottom-0 z-50 flex border-t border-gray-200 bg-white/95 backdrop-blur-md px-2 pb-6 pt-3">
            {tabs.map((tab) => {
                const isActive = activeSection === tab.id
                return (
                    <button
                        key={tab.id}
                        onClick={() => setActiveSection(tab.id as any)}
                        className={`flex flex-1 flex-col items-center justify-center gap-1 transition-colors ${isActive ? 'text-primary' : 'text-gray-400'
                            }`}
                    >
                        <span className={`material-symbols-outlined text-[22px] ${isActive ? 'fill-icon' : ''}`}>
                            {tab.icon}
                        </span>
                        <p className={`text-[10px] ${isActive ? 'font-bold' : 'font-medium'}`}>
                            {tab.label}
                        </p>
                    </button>
                )
            })}
        </nav>
    )
}
