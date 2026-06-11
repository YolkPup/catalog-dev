'use client'

import { useState, useEffect } from 'react'
import { supabase } from '../../../lib/supabase'
import Link from 'next/link'

interface ProfileSectionProps {
  user: any
}

const STYLE_OPTIONS = ['Minimal', 'Classic', 'Streetwear', 'Ethnic', 'Formal', 'Bold Colors', 'Soft Neutrals', 'Athleisure']
const FIT_OPTIONS = ['Tailored', 'Relaxed', 'Oversized', 'Body-skimming', 'No preference']
const COLOR_OPTIONS = ['Neutrals', 'Earth tones', 'Dark colors', 'Pastels', 'Bright colors', 'No preference']
const STYLE_PROFILE_KEY = 'catalogg-style-profile'

export default function ProfileSection({ user }: ProfileSectionProps) {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [gender, setGender] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [location, setLocation] = useState('')
  const [subscription, setSubscription] = useState<any>(null)
  const [stylePreferences, setStylePreferences] = useState<string[]>([])
  const [fitPreference, setFitPreference] = useState('No preference')
  const [colorPreference, setColorPreference] = useState('No preference')

  const planLimits = {
    free: { classifications: 10, generations: 10 },
    pro: { classifications: 100, generations: 100 },
    premium: { classifications: 500, generations: 300 },
  } as const

  const currentPlan = (subscription?.plan || 'free') as keyof typeof planLimits
  const currentLimits = planLimits[currentPlan] || planLimits.free

  useEffect(() => {
    if (user) fetchProfile()
  }, [user])

  const fetchProfile = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (data) {
      setName(data.name || '')
      setEmail(data.email || user.email || '')
      setPhone(data.phone || '')
      setGender(data.gender || '')
      setDateOfBirth(data.date_of_birth || '')
      setLocation(data.location || '')
    } else if (error) {
      setEmail(user.email || '')
    }

    try {
      const savedStyleProfile = window.localStorage.getItem(`${STYLE_PROFILE_KEY}:${user.id}`)
      if (savedStyleProfile) {
        const parsed = JSON.parse(savedStyleProfile)
        setStylePreferences(Array.isArray(parsed.stylePreferences) ? parsed.stylePreferences : [])
        setFitPreference(parsed.fitPreference || 'No preference')
        setColorPreference(parsed.colorPreference || 'No preference')
      }
    } catch {
      setStylePreferences([])
      setFitPreference('No preference')
      setColorPreference('No preference')
    }

    // Fetch subscription data
    const { data: subData } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .single()
    setSubscription(subData || { plan: 'free', classifications_used: 0, generations_used: 0 })

    setLoading(false)
  }

  const handleSave = async () => {
    setSaving(true)
    setMessage('')

    const { error } = await supabase
      .from('profiles')
      .upsert({
        id: user.id,
        email,
        name,
        phone,
        gender,
        date_of_birth: dateOfBirth,
        location,
        updated_at: new Date().toISOString()
      }, { onConflict: 'id' })

    if (error) {
      setMessage('Error saving profile: ' + error.message)
    } else {
      window.localStorage.setItem(`${STYLE_PROFILE_KEY}:${user.id}`, JSON.stringify({
        stylePreferences,
        fitPreference,
        colorPreference,
      }))
      setMessage('Profile saved.')
      setTimeout(() => setMessage(''), 3000)
    }
    setSaving(false)
  }

  const toggleStylePreference = (style: string) => {
    setStylePreferences(prev =>
      prev.includes(style) ? prev.filter(item => item !== style) : [...prev, style]
    )
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center text-[#171412]">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#14110f] text-[#fffaf4]">
          <span className="material-symbols-outlined animate-spin text-[28px]">progress_activity</span>
        </div>
        <p className="text-sm font-extrabold text-[#756b63]">Loading profile...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen px-4 pb-24 pt-5 text-[#171412] sm:px-6 lg:px-8 lg:pb-10">
      <header className="mx-auto max-w-4xl">
        <div className="rounded-[1.75rem] border border-[#e7ddd3] bg-white p-5 shadow-[0_16px_45px_rgba(53,40,30,0.08)] sm:p-7">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-[#9a6b43]">Account</p>
          <h2 className="mt-2 text-3xl font-black tracking-tight">Profile settings</h2>
          <p className="mt-2 text-sm font-medium leading-6 text-[#756b63]">
            Manage your basic account details and subscription usage.
          </p>
        </div>
      </header>

      {/* Avatar */}
      <div className="mx-auto flex max-w-4xl flex-col items-center py-8 fade-up">
        <div className="mb-3 flex h-20 w-20 items-center justify-center rounded-2xl bg-[#14110f] text-3xl font-black text-[#fffaf4] shadow-[0_16px_32px_rgba(20,17,15,0.18)]">
          {name ? name.charAt(0).toUpperCase() : '?'}
        </div>
        <h2 className="text-xl font-extrabold tracking-tight">{name || 'Your Name'}</h2>
        <p className="text-sm font-medium text-[#8a7d70]">{email}</p>
      </div>

      {/* Form */}
      <div className="mx-auto max-w-4xl space-y-4 fade-up fade-up-d1">
        <div className="rounded-[1.5rem] border border-[#e7ddd3] bg-white p-5 shadow-[0_16px_45px_rgba(53,40,30,0.08)] space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.14em] text-[#8a7d70] mb-1.5">Full Name</label>
            <input type="text" value={name ?? ''} onChange={(e) => setName(e.target.value)} placeholder="Enter your name"
              className="w-full h-12 px-4 rounded-xl border border-[#ded3c7] bg-[#fffaf4] text-sm focus:outline-none focus:ring-2 focus:ring-[#14110f]/15 focus:border-[#14110f]" />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.14em] text-[#8a7d70] mb-1.5">Email</label>
            <input type="email" value={email ?? ''} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com"
              className="w-full h-12 px-4 rounded-xl border border-[#ded3c7] bg-[#fffaf4] text-sm focus:outline-none focus:ring-2 focus:ring-[#14110f]/15 focus:border-[#14110f]" />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.14em] text-[#8a7d70] mb-1.5">Phone Number</label>
            <input type="tel" value={phone ?? ''} onChange={(e) => setPhone(e.target.value)} placeholder="+1 234 567 8900"
              className="w-full h-12 px-4 rounded-xl border border-[#ded3c7] bg-[#fffaf4] text-sm focus:outline-none focus:ring-2 focus:ring-[#14110f]/15 focus:border-[#14110f]" />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.14em] text-[#8a7d70] mb-1.5">Gender</label>
            <select value={gender ?? ''} onChange={(e) => setGender(e.target.value)}
              className="w-full h-12 px-4 rounded-xl border border-[#ded3c7] bg-[#fffaf4] text-sm focus:outline-none focus:ring-2 focus:ring-[#14110f]/15 focus:border-[#14110f]">
              <option value="">Select Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.14em] text-[#8a7d70] mb-1.5">Date of Birth</label>
            <input type="date" value={dateOfBirth ?? ''} onChange={(e) => setDateOfBirth(e.target.value)}
              className="w-full h-12 px-4 rounded-xl border border-[#ded3c7] bg-[#fffaf4] text-sm focus:outline-none focus:ring-2 focus:ring-[#14110f]/15 focus:border-[#14110f]" />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.14em] text-[#8a7d70] mb-1.5">Location</label>
            <input type="text" value={location ?? ''} onChange={(e) => setLocation(e.target.value)} placeholder="City, Country"
              className="w-full h-12 px-4 rounded-xl border border-[#ded3c7] bg-[#fffaf4] text-sm focus:outline-none focus:ring-2 focus:ring-[#14110f]/15 focus:border-[#14110f]" />
          </div>
        </div>

        <div className="rounded-[1.5rem] border border-[#e7ddd3] bg-white p-5 shadow-[0_16px_45px_rgba(53,40,30,0.08)] space-y-5">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[#9a6b43]">Style profile</p>
            <h3 className="mt-1 text-xl font-black tracking-tight">Personal styling signals</h3>
            <p className="mt-2 text-sm font-medium leading-6 text-[#756b63]">
              These preferences help Catalogg steer outfit generation toward your taste.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.14em] text-[#8a7d70] mb-2">Preferred styles</label>
            <div className="flex flex-wrap gap-2">
              {STYLE_OPTIONS.map(style => (
                <button
                  key={style}
                  type="button"
                  onClick={() => toggleStylePreference(style)}
                  className={`rounded-full px-3 py-2 text-xs font-bold transition-all ${stylePreferences.includes(style)
                    ? 'bg-[#14110f] text-[#fffaf4]'
                    : 'border border-[#eadfd4] bg-[#fffaf4] text-[#5f564e] hover:bg-[#f4ece3]'
                    }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.14em] text-[#8a7d70] mb-1.5">Fit direction</label>
              <select value={fitPreference ?? 'No preference'} onChange={(e) => setFitPreference(e.target.value)}
                className="w-full h-12 px-4 rounded-xl border border-[#ded3c7] bg-[#fffaf4] text-sm focus:outline-none focus:ring-2 focus:ring-[#14110f]/15 focus:border-[#14110f]">
                {FIT_OPTIONS.map(option => <option key={option} value={option}>{option}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.14em] text-[#8a7d70] mb-1.5">Color direction</label>
              <select value={colorPreference ?? 'No preference'} onChange={(e) => setColorPreference(e.target.value)}
                className="w-full h-12 px-4 rounded-xl border border-[#ded3c7] bg-[#fffaf4] text-sm focus:outline-none focus:ring-2 focus:ring-[#14110f]/15 focus:border-[#14110f]">
                {COLOR_OPTIONS.map(option => <option key={option} value={option}>{option}</option>)}
              </select>
            </div>
          </div>
        </div>

        {message && (
          <div className={`p-3 rounded-xl text-sm font-medium text-center ${message.includes('Error') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
            {message}
          </div>
        )}

        <button onClick={handleSave} disabled={saving}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#14110f] py-4 font-extrabold text-[#fffaf4] shadow-[0_16px_32px_rgba(20,17,15,0.18)] transition-colors hover:bg-[#2b241f] disabled:opacity-50">
          {saving ? <span className="pulse-soft">Saving...</span> : <><span className="material-symbols-outlined">save</span> Save changes</>}
        </button>
      </div>

      {/* Subscription Plan */}
      {subscription && (
        <div className="mx-auto mt-6 max-w-4xl rounded-[1.5rem] border border-[#e7ddd3] bg-white p-5 shadow-[0_16px_45px_rgba(53,40,30,0.08)] fade-up fade-up-d2">
          <h3 className="font-black text-sm mb-4 text-[#171412] flex items-center gap-2">
            <span className="material-symbols-outlined text-[#7a513b]">card_membership</span>
            Subscription
          </h3>
          <div className="flex items-center gap-3 mb-4">
            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${subscription.plan === 'premium' ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-white' :
                subscription.plan === 'pro' ? 'bg-[#14110f] text-[#fffaf4]' :
                  'bg-[#f1e8dd] text-[#756b63]'
              }`}>{subscription.plan}</span>
            <span className="text-xs font-bold text-[#8a7d70]">
              {subscription.plan === 'free' ? 'Free forever' : `₹${subscription.plan === 'pro' ? '199' : '399'}/month`}
            </span>
          </div>

          {/* Usage Meters */}
          <div className="space-y-3 mb-4">
            <div>
              <div className="flex justify-between text-xs font-bold text-[#8a7d70] mb-1">
                <span>Classifications</span>
                <span>{subscription.classifications_used || 0} / {currentLimits.classifications}</span>
              </div>
              <div className="h-2 bg-[#f1e8dd] rounded-full overflow-hidden">
                <div className="h-full bg-[#14110f] rounded-full transition-all" style={{ width: `${Math.min(100, ((subscription.classifications_used || 0) / currentLimits.classifications) * 100)}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs font-bold text-[#8a7d70] mb-1">
                <span>Outfit Generations</span>
                <span>{subscription.generations_used || 0} / {currentLimits.generations}</span>
              </div>
              <div className="h-2 bg-[#f1e8dd] rounded-full overflow-hidden">
                <div className="h-full bg-[#7a513b] rounded-full transition-all" style={{ width: `${Math.min(100, ((subscription.generations_used || 0) / currentLimits.generations) * 100)}%` }} />
              </div>
            </div>
          </div>

          {subscription.plan === 'free' ? (
            <Link href="/pricing" className="block w-full rounded-xl bg-[#14110f] py-3 text-center text-sm font-extrabold text-[#fffaf4] transition-colors hover:bg-[#2b241f]">
              View plans
            </Link>
          ) : (
            <button
              onClick={async () => {
                if (!confirm('Are you sure you want to cancel your subscription? You will be reverted to the Free plan.')) return
                const res = await fetch('/api/razorpay/cancel', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ userId: user.id }),
                })
                const data = await res.json()
                if (data.success) {
                  setSubscription({ ...subscription, plan: 'free', status: 'canceled' })
                  setMessage('Subscription cancelled.')
                } else {
                  setMessage('Could not cancel subscription. Please try again.')
                }
              }}
              className="w-full bg-white border border-red-200 text-red-500 font-semibold py-3 rounded-xl text-center text-sm hover:bg-red-50 transition-all"
            >
              Cancel Subscription
            </button>
          )}
        </div>
      )}

      {/* Account Info */}
      <div className="mx-auto mt-6 max-w-4xl rounded-[1.5rem] border border-[#e7ddd3] bg-white p-5 shadow-[0_16px_45px_rgba(53,40,30,0.08)] fade-up fade-up-d2">
        <h3 className="font-bold text-sm mb-2">Account Information</h3>
        <p className="text-xs font-medium text-[#8a7d70]">Account created: {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}</p>
      </div>

      {/* Logout */}
      <div className="mx-auto mt-6 mb-4 w-full max-w-4xl">
        <button onClick={handleLogout}
          className="w-full bg-white border border-red-200 text-red-500 font-bold py-3.5 rounded-2xl flex items-center justify-center gap-2 hover:bg-red-50 transition-colors">
          <span className="material-symbols-outlined">logout</span> Sign Out
        </button>
      </div>
    </div>
  )
}
