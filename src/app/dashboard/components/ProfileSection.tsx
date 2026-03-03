'use client'

import { useState, useEffect } from 'react'
import { supabase } from '../../../lib/supabase'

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
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [location, setLocation] = useState('')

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

        {message && (
          <div className={`p-3 rounded-xl text-sm font-medium text-center ${message.includes('Error') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
            {message}
          </div>
        )}

        <button onClick={handleSave} disabled={saving}
          className="w-full bg-primary hover:bg-blue-700 text-white font-bold py-4 rounded-2xl shadow-lg shadow-primary/25 transition-all disabled:opacity-50 flex items-center justify-center gap-2">
          {saving ? <span className="pulse-soft">Saving...</span> : <><span className="material-symbols-outlined">save</span> Save Changes</>}
        </button>
      </div>

      {/* Account Info */}
      <div className="mx-5 mt-6 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm fade-up fade-up-d2">
        <h3 className="font-bold text-sm mb-2">Account Information</h3>
        <p className="text-xs text-gray-400">User ID: {user?.id}</p>
        <p className="text-xs text-gray-400 mt-1">Account created: {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}</p>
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
