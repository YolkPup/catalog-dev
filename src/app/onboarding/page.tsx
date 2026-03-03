'use client'

import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useRouter } from 'next/navigation'

export default function Onboarding() {
    const [selectedGender, setSelectedGender] = useState('')
    const [loading, setLoading] = useState(false)
    const router = useRouter()

    useEffect(() => {
        const check = async () => {
            const { data } = await supabase.auth.getUser()
            if (!data.user) router.push('/login')
        }
        check()
    }, [router])

    const handleContinue = async () => {
        if (!selectedGender) return
        setLoading(true)
        const { data } = await supabase.auth.getUser()
        if (data.user) {
            await supabase.from('profiles').upsert({
                id: data.user.id,
                gender: selectedGender,
                email: data.user.email,
                updated_at: new Date().toISOString(),
            }, { onConflict: 'id' })
        }
        router.push('/dashboard')
    }

    return (
        <div className="flex flex-col min-h-screen">
            <header className="flex items-center px-5 pt-12 pb-4 justify-between">
                <div className="flex items-center gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
                        <span className="material-symbols-outlined">checkroom</span>
                    </div>
                    <span className="text-xl font-bold tracking-tight">STITCH.AI</span>
                </div>
            </header>

            <div className="flex-1 flex flex-col px-6 pt-8">
                <h1 className="text-4xl font-extrabold leading-tight tracking-tight fade-up">
                    Who are we<br /><em className="text-primary">styling</em> today?
                </h1>
                <p className="text-gray-500 text-base mt-3 fade-up fade-up-d1">
                    Select your preference to personalize your AI wardrobe experience.
                </p>

                <div className="grid grid-cols-2 gap-4 mt-10 fade-up fade-up-d2">
                    {['Female', 'Male'].map((g) => (
                        <button
                            key={g}
                            onClick={() => setSelectedGender(g)}
                            className={`relative aspect-[3/4] overflow-hidden rounded-2xl border-2 transition-all group ${selectedGender === g
                                    ? 'border-primary ring-2 ring-primary/20'
                                    : 'border-transparent hover:border-primary/40'
                                }`}
                        >
                            <div className="absolute inset-0 bg-gradient-to-t from-gray-900/70 via-transparent to-transparent" />
                            <div className="absolute inset-0 flex items-center justify-center">
                                <span className="material-symbols-outlined text-7xl text-white/80">
                                    {g === 'Female' ? 'female' : 'male'}
                                </span>
                            </div>
                            <div className="absolute inset-0 bg-primary/10" />
                            {selectedGender === g && (
                                <div className="absolute top-3 right-3 bg-primary text-white rounded-full p-1">
                                    <span className="material-symbols-outlined text-sm">check</span>
                                </div>
                            )}
                            <p className="absolute bottom-4 left-4 text-white text-xl font-bold">{g}</p>
                        </button>
                    ))}
                </div>

                <div className="flex justify-center gap-2 mt-8 fade-up fade-up-d3">
                    <div className="w-8 h-2 rounded-full bg-primary" />
                    <div className="w-2 h-2 rounded-full bg-gray-300" />
                    <div className="w-2 h-2 rounded-full bg-gray-300" />
                </div>
            </div>

            <div className="p-6 mt-auto">
                <button
                    onClick={handleContinue}
                    disabled={!selectedGender || loading}
                    className="w-full bg-primary hover:bg-blue-700 text-white font-bold py-4 rounded-2xl shadow-lg shadow-primary/25 transition-all disabled:opacity-50 flex items-center justify-center gap-2 text-lg"
                >
                    {loading ? 'Setting up...' : <>Continue <span className="material-symbols-outlined">arrow_forward</span></>}
                </button>
                <p className="text-center text-xs text-gray-400 mt-3 uppercase tracking-widest">Step 1 of 3</p>
            </div>
        </div>
    )
}
