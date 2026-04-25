'use client'

import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function OnboardingTarget() {
    const router = useRouter()

    const handleSelect = (gender: 'Male' | 'Female') => {
        // 1. Store preference locally so Signup page can read it
        if (typeof window !== 'undefined') {
            localStorage.setItem('catalog_gender_preference', gender)
        }
        // 2. Redirect to signup
        router.push('/signup')
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-[#0B0F19] px-4 font-sans">
            <div className="w-full max-w-2xl bg-white dark:bg-[#131B2F] rounded-[2.5rem] shadow-[0_20px_40px_rgba(0,0,0,0.1)] dark:shadow-[0_20px_40px_rgba(0,0,0,0.4)] border border-slate-200 dark:border-white/5 overflow-hidden">

                {/* Premium Header */}
                <div className="bg-gradient-to-br from-[#0f172a] via-[#1e3a5f] to-[#144bb8] px-10 py-12 relative overflow-hidden text-center">
                    <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay" />
                    <div className="absolute -top-20 -right-10 w-64 h-64 rounded-full bg-indigo-500/20 blur-[60px] animate-pulse" />
                    <div className="absolute top-20 -left-20 w-56 h-56 rounded-full bg-blue-500/20 blur-[50px] animate-pulse" style={{ animationDelay: '2s' }} />

                    <div className="relative z-10">
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-md text-white border border-white/20 shadow-xl mb-6 float-anim">
                            <span className="material-symbols-outlined text-3xl">checkroom</span>
                        </div>
                        <h1 className="text-3xl sm:text-4xl font-black leading-tight tracking-tight text-white mb-3">
                            Who are we <em className="text-transparent bg-clip-text bg-gradient-to-r from-blue-300 to-indigo-200 font-serif not-italic">styling</em> today?
                        </h1>
                        <p className="text-white/70 text-base max-w-[280px] mx-auto font-medium leading-relaxed">
                            Personalize your AI Wardrobe experience.
                        </p>
                    </div>
                </div>

                {/* Generic Gender Selection Grid */}
                <div className="p-8 sm:p-10 bg-slate-50 dark:bg-[#0B0F19]">
                    <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
                        <button
                            onClick={() => handleSelect('Female')}
                            className="group relative flex flex-col items-center justify-center gap-4 bg-white dark:bg-[#131B2F] rounded-3xl p-8 border border-slate-200 dark:border-white/10 shadow-sm hover:border-pink-500 dark:hover:border-pink-500/50 hover:shadow-[0_8px_30px_rgba(236,72,153,0.15)] dark:hover:shadow-[0_8px_30px_rgba(236,72,153,0.2)] transition-all active:scale-[0.98] overflow-hidden"
                        >
                            <div className="absolute inset-0 bg-gradient-to-br from-pink-500/5 to-rose-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-pink-50 dark:bg-pink-500/10 text-pink-500 group-hover:scale-110 transition-transform duration-500">
                                <span className="material-symbols-outlined text-[32px] font-light">woman</span>
                            </div>
                            <span className="text-slate-900 dark:text-white font-bold text-lg">Womenswear</span>
                        </button>

                        <button
                            onClick={() => handleSelect('Male')}
                            className="group relative flex flex-col items-center justify-center gap-4 bg-white dark:bg-[#131B2F] rounded-3xl p-8 border border-slate-200 dark:border-white/10 shadow-sm hover:border-blue-500 dark:hover:border-blue-500/50 hover:shadow-[0_8px_30px_rgba(59,130,246,0.15)] dark:hover:shadow-[0_8px_30px_rgba(59,130,246,0.2)] transition-all active:scale-[0.98] overflow-hidden"
                        >
                            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-500/10 text-blue-500 group-hover:scale-110 transition-transform duration-500">
                                <span className="material-symbols-outlined text-[32px] font-light">man</span>
                            </div>
                            <span className="text-slate-900 dark:text-white font-bold text-lg">Menswear</span>
                        </button>
                    </div>

                    <div className="mt-8 text-center">
                        <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">
                            Already have an account?{' '}
                            <Link href="/login" className="text-primary hover:text-blue-600 dark:hover:text-blue-400 font-bold transition-colors">
                                Sign In directly
                            </Link>
                        </p>
                    </div>
                </div>

            </div>
        </div>
    )
}
