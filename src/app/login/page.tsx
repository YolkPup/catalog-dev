'use client'

import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const handleLogin = async () => {
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })
    if (error) {
      setError(error.message)
    } else {
      router.push('/dashboard')
    }
    setLoading(false)
  }

  const handleGoogleLogin = async () => {
    setGoogleLoading(true)
    setError('')
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })
    if (error) {
      setError(error.message)
      setGoogleLoading(false)
    }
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
                Welcome back
              </h1>
              <p className="text-[#c8bfb5] text-sm mt-1">Sign in to access your wardrobe.</p>
            </div>
          </div>

          {/* Form */}
          <div className="px-8 py-8 space-y-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
              <input
                type="email"
                value={email ?? ''}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-13 px-4 rounded-xl border border-[#ded3c7] bg-[#fffaf4] text-gray-900 placeholder:text-gray-400 text-base focus:outline-none focus:ring-2 focus:ring-[#14110f]/15 focus:border-[#14110f] transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Password</label>
              <input
                type="password"
                value={password ?? ''}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                className="w-full h-13 px-4 rounded-xl border border-[#ded3c7] bg-[#fffaf4] text-gray-900 placeholder:text-gray-400 text-base focus:outline-none focus:ring-2 focus:ring-[#14110f]/15 focus:border-[#14110f] transition-all"
              />
            </div>
            <div className="flex justify-end -mt-2">
              <Link href="/forgot-password" className="text-xs text-[#7a513b] font-bold hover:underline">
                Forgot password?
              </Link>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 text-red-600 text-sm font-medium">
                {error}
              </div>
            )}

            <button
              onClick={handleLogin}
              disabled={loading || !email || !password}
              className="bg-[#14110f] text-[#fffaf4] shadow-[0_16px_32px_rgba(20,17,15,0.18)] hover:bg-[#2b241f] w-full py-4 rounded-2xl transition-all disabled:opacity-50 flex items-center justify-center gap-2 text-lg font-extrabold"
            >
              {loading ? (
                <span className="pulse-soft">Signing in...</span>
              ) : (
                <>Sign In <span className="material-symbols-outlined">arrow_forward</span></>
              )}
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-gray-200" />
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest">or</span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>

            {/* Google SSO */}
            <button
              onClick={handleGoogleLogin}
              disabled={googleLoading}
              className="w-full bg-white hover:bg-[#fffaf4] text-gray-700 font-bold py-4 rounded-2xl border border-[#ded3c7] shadow-sm transition-all disabled:opacity-50 flex items-center justify-center gap-3 text-base"
            >
              {googleLoading ? (
                <span className="pulse-soft text-gray-500">Redirecting...</span>
              ) : (
                <>
                  <svg width="20" height="20" viewBox="0 0 48 48">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                    <path fill="#FBBC05" d="M10.53 28.59a14.5 14.5 0 0 1 0-9.18l-7.98-6.19a24.0 24.0 0 0 0 0 21.56l7.98-6.19z" />
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                  </svg>
                  Sign in with Google
                </>
              )}
            </button>

            <p className="text-center text-sm text-gray-500">
              Don&apos;t have an account?{' '}
              <Link href="/onboarding-start" className="text-[#7a513b] font-bold hover:underline">
                Sign Up
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
