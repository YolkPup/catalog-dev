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
        <div className="flex min-h-screen items-center justify-center bg-[#f7f4ef] px-4 font-sans text-[#171412] dark:bg-[#f7f4ef] dark:text-[#171412]">
            <div className="border border-[#e7ddd3] bg-white shadow-[0_16px_45px_rgba(53,40,30,0.08)] w-full max-w-2xl overflow-hidden rounded-[1.75rem]">

                {/* Premium Header */}
                <div className="relative overflow-hidden bg-[#14110f] px-10 py-12 text-center">
                    <div className="relative z-10">
                        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#fffaf4] text-[#14110f]">
                            <span className="material-symbols-outlined text-3xl">checkroom</span>
                        </div>
                        <h1 className="text-3xl sm:text-4xl font-black leading-tight tracking-tight text-[#fffaf4] mb-3">
                            Who are we styling today?
                        </h1>
                        <p className="text-[#c8bfb5] text-base max-w-[280px] mx-auto font-medium leading-relaxed">
                            Personalize your AI Wardrobe experience.
                        </p>
                    </div>
                </div>

                {/* Generic Gender Selection Grid */}
                <div className="bg-[#fffaf4] p-8 sm:p-10">
                    <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
                        <button
                            onClick={() => handleSelect('Female')}
                            className="group relative flex flex-col items-center justify-center gap-4 rounded-2xl border border-[#eadfd4] bg-white p-8 shadow-sm transition-all hover:border-[#cdbdac] active:scale-[0.98]"
                        >
                            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f1e8dd] text-[#7a513b] transition-transform duration-500 group-hover:scale-105">
                                <span className="material-symbols-outlined text-[32px] font-light">woman</span>
                            </div>
                            <span className="text-[#171412] font-extrabold text-lg">Womenswear</span>
                        </button>

                        <button
                            onClick={() => handleSelect('Male')}
                            className="group relative flex flex-col items-center justify-center gap-4 rounded-2xl border border-[#eadfd4] bg-white p-8 shadow-sm transition-all hover:border-[#cdbdac] active:scale-[0.98]"
                        >
                            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f1e8dd] text-[#7a513b] transition-transform duration-500 group-hover:scale-105">
                                <span className="material-symbols-outlined text-[32px] font-light">man</span>
                            </div>
                            <span className="text-[#171412] font-extrabold text-lg">Menswear</span>
                        </button>
                    </div>

                    <div className="mt-8 text-center">
                        <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">
                            Already have an account?{' '}
                            <Link href="/login" className="text-[#7a513b] font-bold transition-colors hover:text-[#14110f]">
                                Sign In directly
                            </Link>
                        </p>
                    </div>
                </div>

            </div>
        </div>
    )
}
