'use client'

import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function Signup() {
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [gender, setGender] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  useEffect(() => {
    // Read pre-login selection if it exists
    const storedGender = localStorage.getItem('catalog_gender_preference')
    if (storedGender) {
      setGender(storedGender)
    }
  }, [])
  const [emailSent, setEmailSent] = useState(false)

  const handleSignup = async () => {
    setLoading(true)
    setError('')
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, phone },
        emailRedirectTo: `${window.location.origin}/auth/confirm`,
      }
    })
    if (error) {
      setError(error.message)
    } else if (data.user) {
      // Save profile info
      await supabase.from('profiles').upsert({
        id: data.user.id,
        name: fullName,
        phone,
        email,
        default_gender: gender || null
      })
      localStorage.removeItem('catalog_gender_preference')
      // Show email verification message instead of auto-redirect
      setEmailSent(true)
    }
    setLoading(false)
  }

  const handleGoogleSignup = async () => {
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
                Create your <em className="text-blue-300">account</em>
              </h1>
              <p className="text-white/60 text-sm mt-1">Start building your AI-powered wardrobe.</p>
            </div>
          </div>

          {/* Form */}
          <div className="px-8 py-8 space-y-4">
            {emailSent ? (
              <div className="text-center py-4">
                <div className="flex h-16 w-16 mx-auto items-center justify-center rounded-2xl bg-green-50 text-green-500 mb-4">
                  <span className="material-symbols-outlined text-4xl">mark_email_read</span>
                </div>
                <h2 className="text-lg font-bold text-gray-900 mb-2">Check your email</h2>
                <p className="text-gray-500 text-sm mb-4">
                  We&apos;ve sent a verification link to <strong>{email}</strong>.
                  Click the link to activate your account.
                </p>
                <p className="text-gray-400 text-xs">
                  Didn&apos;t receive it? Check your spam folder or{' '}
                  <button
                    onClick={() => setEmailSent(false)}
                    className="text-primary font-bold hover:underline"
                  >
                    try again
                  </button>
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Full Name</label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="John Doe"
                      className="w-full h-13 px-4 rounded-xl border border-gray-200 bg-white text-gray-900 placeholder:text-gray-400 text-base focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Phone</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 XXXXX"
                      className="w-full h-13 px-4 rounded-xl border border-gray-200 bg-white text-gray-900 placeholder:text-gray-400 text-base focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-13 px-4 rounded-xl border border-gray-200 bg-white text-gray-900 placeholder:text-gray-400 text-base focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    onKeyDown={(e) => e.key === 'Enter' && handleSignup()}
                    className="w-full h-13 px-4 rounded-xl border border-gray-200 bg-white text-gray-900 placeholder:text-gray-400 text-base focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                  />
                </div>

                {error && (
                  <div className="p-3 rounded-xl bg-red-50 text-red-600 text-sm font-medium">
                    {error}
                  </div>
                )}

                <button
                  onClick={handleSignup}
                  disabled={loading || !email || !password || !fullName}
                  className="w-full bg-primary hover:bg-blue-700 text-white font-bold py-4 rounded-2xl shadow-lg shadow-primary/25 transition-all disabled:opacity-50 flex items-center justify-center gap-2 text-lg"
                >
                  {loading ? (
                    <span className="pulse-soft">Creating account...</span>
                  ) : (
                    <>Create Account <span className="material-symbols-outlined">arrow_forward</span></>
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
                  onClick={handleGoogleSignup}
                  disabled={googleLoading}
                  className="w-full bg-white hover:bg-gray-50 text-gray-700 font-semibold py-4 rounded-2xl border border-gray-200 shadow-sm transition-all disabled:opacity-50 flex items-center justify-center gap-3 text-base"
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
                      Sign up with Google
                    </>
                  )}
                </button>

                <p className="text-center text-sm text-gray-500">
                  Already have an account?{' '}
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

