'use client'

import { useEffect, useMemo, useState } from 'react'

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

const DISMISS_KEY = 'catalog_pwa_prompt_dismissed'

export default function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isStandalone, setIsStandalone] = useState(() => {
    if (typeof window === 'undefined') return false
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    )
  })
  const isIOS = useMemo(() => {
    if (typeof window === 'undefined') return false
    return /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase())
  }, [])
  const [dismissed, setDismissed] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.localStorage.getItem(DISMISS_KEY) === '1'
  })

  useEffect(() => {
    if (typeof window === 'undefined') return

    if ('serviceWorker' in navigator) {
      if (process.env.NODE_ENV === 'production') {
        navigator.serviceWorker.register('/sw.js').catch((error) => {
          console.warn('Service worker registration failed:', error)
        })
      } else {
        navigator.serviceWorker.getRegistrations()
          .then((registrations) => Promise.all(registrations.map((registration) => registration.unregister())))
          .then(() => caches?.keys?.())
          .then((keys) => Promise.all((keys || []).map((key) => caches.delete(key))))
          .then(() => {
            if (navigator.serviceWorker.controller && !sessionStorage.getItem('catalog_dev_sw_cleared')) {
              sessionStorage.setItem('catalog_dev_sw_cleared', '1')
              window.location.reload()
            }
          })
      }
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      setDeferredPrompt(event as BeforeInstallPromptEvent)
    }

    const handleInstalled = () => {
      setDeferredPrompt(null)
      setIsStandalone(true)
      window.localStorage.setItem(DISMISS_KEY, '1')
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleInstalled)
    }
  }, [])

  const visible = useMemo(() => {
    if (isStandalone || dismissed) return false
    return Boolean(deferredPrompt) || isIOS
  }, [deferredPrompt, dismissed, isIOS, isStandalone])

  if (!visible) return null

  const handleDismiss = () => {
    window.localStorage.setItem(DISMISS_KEY, '1')
    setDismissed(true)
  }

  const handleInstall = async () => {
    if (!deferredPrompt) return
    await deferredPrompt.prompt()
    const choice = await deferredPrompt.userChoice
    if (choice.outcome === 'accepted') {
      window.localStorage.setItem(DISMISS_KEY, '1')
      setDismissed(true)
      setDeferredPrompt(null)
    }
  }

  return (
    <div className="fixed bottom-4 left-1/2 z-[100] w-[min(92vw,420px)] -translate-x-1/2 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-xl backdrop-blur dark:border-white/10 dark:bg-[#111827]/95">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">Install Catalog</p>
          {deferredPrompt ? (
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Add Catalog to your home screen for quicker access.
            </p>
          ) : (
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              On iPhone: tap Share, then Add to Home Screen.
            </p>
          )}
        </div>
        <button
          onClick={handleDismiss}
          className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-white/10 dark:hover:text-white"
          aria-label="Dismiss install prompt"
        >
          ×
        </button>
      </div>
      {deferredPrompt && (
        <button
          onClick={handleInstall}
          className="mt-3 w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
        >
          Add to Home Screen
        </button>
      )}
    </div>
  )
}
