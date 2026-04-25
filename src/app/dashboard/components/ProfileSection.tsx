'use client'

import { useState, useEffect } from 'react'
import { supabase } from '../../../lib/supabase'
import Link from 'next/link'

interface ProfileSectionProps {
  user: any
}

export default function ProfileSection({ user }: ProfileSectionProps) {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [gender, setGender] = useState('')
  const [defaultGender, setDefaultGender] = useState('')
  const [avatarPreset, setAvatarPreset] = useState('')
  const [size, setSize] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [location, setLocation] = useState('')
  const [subscription, setSubscription] = useState<any>(null)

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
      setDefaultGender(data.default_gender || '')
      setAvatarPreset(data.avatar_preset || '')
      setSize(data.size || '')
      setDateOfBirth(data.date_of_birth || '')
      setLocation(data.location || '')
    } else if (error) {
      setEmail(user.email || '')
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
        default_gender: defaultGender,
        avatar_preset: avatarPreset,
        size,
        date_of_birth: dateOfBirth,
        location,
        updated_at: new Date().toISOString()
      }, { onConflict: 'id' })

    if (error) {
      setMessage('Error saving profile: ' + error.message)
    } else {
      setMessage('Profile saved successfully!')
      setTimeout(() => setMessage(''), 3000)
    }
    setSaving(false)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-400 animate-pulse">Loading profile...</div>
      </div>
    )
  }

  return (
    <div className="flex flex-col pb-4">
      <header className="sticky top-0 z-10 flex items-center bg-[var(--background)]/80 backdrop-blur-md px-5 py-4 border-b border-gray-200">
        <h2 className="text-lg font-bold leading-tight tracking-tight">Profile Settings</h2>
      </header>

      {/* Avatar */}
      <div className="flex flex-col items-center py-8 fade-up">
        <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center text-3xl text-primary font-bold mb-3">
          {name ? name.charAt(0).toUpperCase() : '?'}
        </div>
        <h2 className="text-xl font-extrabold tracking-tight">{name || 'Your Name'}</h2>
        <p className="text-sm text-gray-400">{email}</p>
      </div>

      {/* Form */}
      <div className="px-5 space-y-4 fade-up fade-up-d1">
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Full Name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter your name"
              className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com"
              className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Phone Number</label>
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 234 567 8900"
              className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Gender</label>
            <select value={gender} onChange={(e) => setGender(e.target.value)}
              className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary">
              <option value="">Select Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Date of Birth</label>
            <input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)}
              className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Location</label>
            <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City, Country"
              className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
          </div>
        </div>

        {/* Avatar Configuration */}
        <div className="bg-white dark:bg-[#131B2F] rounded-2xl p-5 border border-gray-100 dark:border-white/5 shadow-sm space-y-4">
          <h3 className="font-bold text-sm mb-4 text-slate-900 dark:text-white flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">face</span>
            Avatar Customization
          </h3>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Default Styling Gender</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setDefaultGender('Female')}
                className={`h-12 flex items-center justify-center gap-2 rounded-xl text-sm font-bold border transition-all ${defaultGender === 'Female' ? 'bg-pink-50 dark:bg-pink-500/10 border-pink-500 text-pink-600' : 'bg-transparent border-gray-200 dark:border-white/10 text-gray-500 hover:border-pink-300'}`}
              >
                <span className="material-symbols-outlined text-xl">woman</span> Womenswear
              </button>
              <button
                onClick={() => setDefaultGender('Male')}
                className={`h-12 flex items-center justify-center gap-2 rounded-xl text-sm font-bold border transition-all ${defaultGender === 'Male' ? 'bg-blue-50 dark:bg-blue-500/10 border-blue-500 text-blue-600' : 'bg-transparent border-gray-200 dark:border-white/10 text-gray-500 hover:border-blue-300'}`}
              >
                <span className="material-symbols-outlined text-xl">man</span> Menswear
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Avatar Body Type</label>
            <select value={avatarPreset} onChange={(e) => setAvatarPreset(e.target.value)}
              className="w-full h-12 px-4 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0B0F19] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all">
              <option value="">Select Body Type</option>
              <option value="Slim">Slim</option>
              <option value="Average">Average</option>
              <option value="Athletic">Athletic</option>
              <option value="Curvy">Curvy</option>
              <option value="Plus">Plus</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Clothing Size Preference</label>
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
              {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((s) => (
                <button
                  key={s}
                  onClick={() => setSize(s)}
                  className={`shrink-0 w-12 h-12 rounded-xl text-sm font-bold flex items-center justify-center transition-all border ${size === s ? 'bg-primary text-white border-primary shadow-md shadow-primary/20' : 'bg-transparent border-gray-200 dark:border-white/10 text-gray-500 hover:border-primary/50'}`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {message && (
          <div className={`p-3 rounded-xl text-sm font-medium text-center ${message.includes('Error') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
            {message}
          </div>
        )}

        <button onClick={handleSave} disabled={saving}
          className="w-full bg-primary hover:bg-blue-700 text-slate-900 dark:text-white font-bold py-4 rounded-2xl shadow-lg shadow-primary/25 transition-all disabled:opacity-50 flex items-center justify-center gap-2">
          {saving ? <span className="pulse-soft">Saving...</span> : <><span className="material-symbols-outlined">save</span> Save Changes</>}
        </button>
      </div>

      {/* Subscription Plan */}
      {subscription && (
        <div className="mx-5 mt-6 bg-white dark:bg-[#131B2F] rounded-2xl p-5 border border-gray-100 dark:border-white/5 shadow-sm fade-up fade-up-d2">
          <h3 className="font-bold text-sm mb-4 text-slate-900 dark:text-white flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">card_membership</span>
            Subscription
          </h3>
          <div className="flex items-center gap-3 mb-4">
            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${subscription.plan === 'premium' ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-white' :
                subscription.plan === 'pro' ? 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white' :
                  'bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-gray-400'
              }`}>{subscription.plan}</span>
            <span className="text-xs text-gray-400">
              {subscription.plan === 'free' ? 'Free forever' : `₹${subscription.plan === 'pro' ? '199' : '399'}/month`}
            </span>
          </div>

          {/* Usage Meters */}
          <div className="space-y-3 mb-4">
            <div>
              <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                <span>Classifications</span>
                <span>{subscription.classifications_used || 0} / {subscription.plan === 'premium' ? 500 : subscription.plan === 'pro' ? 100 : 10}</span>
              </div>
              <div className="h-2 bg-gray-100 dark:bg-white/5 rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${Math.min(100, ((subscription.classifications_used || 0) / (subscription.plan === 'premium' ? 500 : subscription.plan === 'pro' ? 100 : 10)) * 100)}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                <span>Outfit Generations</span>
                <span>{subscription.generations_used || 0} / {subscription.plan === 'premium' ? 500 : subscription.plan === 'pro' ? 200 : 15}</span>
              </div>
              <div className="h-2 bg-gray-100 dark:bg-white/5 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-500 rounded-full transition-all" style={{ width: `${Math.min(100, ((subscription.generations_used || 0) / (subscription.plan === 'premium' ? 500 : subscription.plan === 'pro' ? 200 : 15)) * 100)}%` }} />
              </div>
            </div>
          </div>

          {subscription.plan === 'free' ? (
            <Link href="/pricing" className="block w-full bg-primary hover:bg-blue-700 text-white font-bold py-3 rounded-xl text-center text-sm transition-all">
              Upgrade Plan →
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
                  alert('Subscription cancelled successfully.')
                } else {
                  alert('Failed to cancel subscription.')
                }
              }}
              className="w-full bg-white dark:bg-white/5 border border-red-200 dark:border-red-500/20 text-red-500 font-semibold py-3 rounded-xl text-center text-sm hover:bg-red-50 dark:hover:bg-red-500/10 transition-all"
            >
              Cancel Subscription
            </button>
          )}
        </div>
      )}

      {/* Account Info */}
      <div className="mx-5 mt-6 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm fade-up fade-up-d2">
        <h3 className="font-bold text-sm mb-2">Account Information</h3>
        <p className="text-xs text-gray-400">Account created: {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}</p>
      </div>

      {/* Logout */}
      <div className="px-5 mt-6 mb-4">
        <button onClick={handleLogout}
          className="w-full bg-white border border-red-200 text-red-500 font-bold py-3.5 rounded-2xl flex items-center justify-center gap-2 hover:bg-red-50 transition-colors">
          <span className="material-symbols-outlined">logout</span> Sign Out
        </button>
      </div>
    </div>
  )
}
