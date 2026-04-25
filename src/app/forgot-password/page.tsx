'use client'

import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import Link from 'next/link'

export default function ForgotPassword() {
    const [email, setEmail] = useState('')
    const [loading, setLoading] = useState(false)
    const [sent, setSent] = useState(false)
    const [error, setError] = useState('')

    const handleReset = async () => {
        setLoading(true)
        setError('')
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}/reset-password`,
        })
        if (error) {
            setError(error.message)
        } else {
            setSent(true)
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
                                Reset your <em className="text-blue-300">password</em>
                            </h1>
                            <p className="text-white/60 text-sm mt-1">We&apos;ll send you a reset link.</p>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="px-8 py-8 space-y-5">
                        {sent ? (
                            <div className="text-center py-4">
                                <div className="flex h-16 w-16 mx-auto items-center justify-center rounded-2xl bg-green-50 text-green-500 mb-4">
                                    <span className="material-symbols-outlined text-4xl">mark_email_read</span>
                                </div>
                                <h2 className="text-lg font-bold text-gray-900 mb-2">Check your email</h2>
                                <p className="text-gray-500 text-sm mb-6">
                                    We&apos;ve sent a password reset link to <strong>{email}</strong>. Click the link in the email to reset your password.
                                </p>
                                <Link href="/login" className="text-primary font-bold hover:underline text-sm">
                                    Back to Sign In
                                </Link>
                            </div>
                        ) : (
                            <>
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
                                    <input
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="you@example.com"
                                        onKeyDown={(e) => e.key === 'Enter' && handleReset()}
                                        className="w-full h-13 px-4 rounded-xl border border-gray-200 bg-white text-gray-900 placeholder:text-gray-400 text-base focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                                    />
                                </div>

                                {error && (
                                    <div className="p-3 rounded-xl bg-red-50 text-red-600 text-sm font-medium">
                                        {error}
                                    </div>
                                )}

                                <button
                                    onClick={handleReset}
                                    disabled={loading || !email}
                                    className="w-full bg-primary hover:bg-blue-700 text-white font-bold py-4 rounded-2xl shadow-lg shadow-primary/25 transition-all disabled:opacity-50 flex items-center justify-center gap-2 text-lg"
                                >
                                    {loading ? (
                                        <span className="pulse-soft">Sending...</span>
                                    ) : (
                                        <>Send Reset Link <span className="material-symbols-outlined">send</span></>
                                    )}
                                </button>

                                <p className="text-center text-sm text-gray-500">
                                    Remember your password?{' '}
                                    <Link href="/login" className="text-primary font-bold hover:underline">
                                        Sign In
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
