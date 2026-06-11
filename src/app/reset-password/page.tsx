'use client'

import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function ResetPassword() {
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState(false)
    const [ready, setReady] = useState(false)
    const router = useRouter()

    useEffect(() => {
        // Listen for the PASSWORD_RECOVERY event when Supabase processes the token from the URL
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
            if (event === 'PASSWORD_RECOVERY') {
                setReady(true)
            }
        })

        return () => subscription.unsubscribe()
    }, [])

    const handleUpdate = async () => {
        if (password !== confirmPassword) {
            setError('Passwords do not match')
            return
        }
        if (password.length < 6) {
            setError('Password must be at least 6 characters')
            return
        }

        setLoading(true)
        setError('')

        const { error } = await supabase.auth.updateUser({ password })
        if (error) {
            setError(error.message)
        } else {
            setSuccess(true)
            setTimeout(() => router.push('/login'), 2000)
        }
        setLoading(false)
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#f6f6f8] to-[#e8ebf4] px-4">
            <div className="w-full max-w-md">
                <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
                    {/* Header */}
                    <div className="bg-gradient-to-br from-[#0f172a] via-[#1e3a5f] to-[#144bb8] px-8 py-8 relative overflow-hidden">
                        <div className="absolute inset-0 shimmer-bg" />
                        <div className="relative z-10">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-md text-white border border-white/10">
                                    <span className="material-symbols-outlined">checkroom</span>
                                </div>
                                <span className="text-xl font-bold tracking-tight text-white">CATALOG</span>
                            </div>
                            <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-white">
                                Set new <em className="text-blue-300">password</em>
                            </h1>
                            <p className="text-white/60 text-sm mt-1">Enter your new password below.</p>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="px-8 py-8 space-y-5">
                        {success ? (
                            <div className="text-center py-4">
                                <div className="flex h-16 w-16 mx-auto items-center justify-center rounded-2xl bg-green-50 text-green-500 mb-4">
                                    <span className="material-symbols-outlined text-4xl">check_circle</span>
                                </div>
                                <h2 className="text-lg font-bold text-gray-900 mb-2">Password updated!</h2>
                                <p className="text-gray-500 text-sm">Redirecting to sign in...</p>
                            </div>
                        ) : !ready ? (
                            <div className="text-center py-4">
                                <div className="flex h-16 w-16 mx-auto items-center justify-center rounded-2xl bg-blue-50 text-primary mb-4 animate-pulse">
                                    <span className="material-symbols-outlined text-4xl">hourglass_top</span>
                                </div>
                                <h2 className="text-lg font-bold text-gray-900 mb-2">Verifying reset link...</h2>
                                <p className="text-gray-500 text-sm">Please wait while we verify your reset token.</p>
                            </div>
                        ) : (
                            <>
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">New Password</label>
                                    <input
                                        type="password"
                                        value={password ?? ''}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="Min 6 characters"
                                        className="w-full h-13 px-4 rounded-xl border border-gray-200 bg-white text-gray-900 placeholder:text-gray-400 text-base focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">Confirm Password</label>
                                    <input
                                        type="password"
                                        value={confirmPassword ?? ''}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        placeholder="Re-enter password"
                                        onKeyDown={(e) => e.key === 'Enter' && handleUpdate()}
                                        className="w-full h-13 px-4 rounded-xl border border-gray-200 bg-white text-gray-900 placeholder:text-gray-400 text-base focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                                    />
                                </div>

                                {error && (
                                    <div className="p-3 rounded-xl bg-red-50 text-red-600 text-sm font-medium">
                                        {error}
                                    </div>
                                )}

                                <button
                                    onClick={handleUpdate}
                                    disabled={loading || !password || !confirmPassword}
                                    className="w-full bg-primary hover:bg-blue-700 text-white font-bold py-4 rounded-2xl shadow-lg shadow-primary/25 transition-all disabled:opacity-50 flex items-center justify-center gap-2 text-lg"
                                >
                                    {loading ? (
                                        <span className="pulse-soft">Updating...</span>
                                    ) : (
                                        <>Update Password <span className="material-symbols-outlined">lock_reset</span></>
                                    )}
                                </button>

                                <p className="text-center text-sm text-gray-500">
                                    <Link href="/login" className="text-primary font-bold hover:underline">
                                        Back to Sign In
                                    </Link>
                                </p>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
