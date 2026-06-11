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
        <div className="flex min-h-screen items-center justify-center bg-[#f7f4ef] px-4 text-[#171412] dark:bg-[#f7f4ef] dark:text-[#171412]">
            <div className="w-full max-w-md">
                <div className="border border-[#e7ddd3] bg-white shadow-[0_16px_45px_rgba(53,40,30,0.08)] overflow-hidden rounded-[1.75rem]">
                    {/* Header */}
                    <div className="relative overflow-hidden bg-[#14110f] px-8 py-8">
                        <div className="relative z-10">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fffaf4] text-[#14110f]">
                                    <span className="material-symbols-outlined">checkroom</span>
                                </div>
                                <span className="text-xl font-extrabold tracking-tight text-[#fffaf4]">Catalogg</span>
                            </div>
                            <h1 className="text-2xl font-black leading-tight tracking-tight text-[#fffaf4]">
                                Reset your password
                            </h1>
                            <p className="text-[#c8bfb5] text-sm mt-1">We&apos;ll send you a reset link.</p>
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
                                <Link href="/login" className="text-[#7a513b] font-bold hover:underline text-sm">
                                    Back to Sign In
                                </Link>
                            </div>
                        ) : (
                            <>
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
                                    <input
                                        type="email"
                                        value={email ?? ''}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="you@example.com"
                                        onKeyDown={(e) => e.key === 'Enter' && handleReset()}
                                        className="w-full h-13 px-4 rounded-xl border border-[#ded3c7] bg-[#fffaf4] text-gray-900 placeholder:text-gray-400 text-base focus:outline-none focus:ring-2 focus:ring-[#14110f]/15 focus:border-[#14110f] transition-all"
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
                                    className="bg-[#14110f] text-[#fffaf4] shadow-[0_16px_32px_rgba(20,17,15,0.18)] hover:bg-[#2b241f] w-full py-4 rounded-2xl transition-all disabled:opacity-50 flex items-center justify-center gap-2 text-lg font-extrabold"
                                >
                                    {loading ? (
                                        <span className="pulse-soft">Sending...</span>
                                    ) : (
                                        <>Send Reset Link <span className="material-symbols-outlined">send</span></>
                                    )}
                                </button>

                                <p className="text-center text-sm text-gray-500">
                                    Remember your password?{' '}
                                    <Link href="/login" className="text-[#7a513b] font-bold hover:underline">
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
