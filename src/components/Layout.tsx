/// <reference types="vite-plugin-pwa/react" />

import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { NavLink, Outlet } from 'react-router'
import { useStore, type ConnectionMode } from '../store'
import AlertCenter from './AlertCenter'
import CheckInGuard from './CheckInGuard'

const NAV = [
  { to: '/cockpit', label: 'Cockpit', icon: '🧭' },
  { to: '/missions', label: 'Missions', icon: '✅' },
  { to: '/sortie', label: 'Sortie', icon: '🎒' },
  { to: '/vigilance', label: 'Vigilance', icon: '❤️' },
  { to: '/qg', label: 'QG', icon: '📡' },
]

const MODE_LABEL: Record<ConnectionMode, { text: string; className: string }> = {
  connecting: { text: 'Connexion…', className: 'bg-stone-700 text-white' },
  online: { text: '● Liaison QG', className: 'bg-ok text-white' },
  local: { text: '● Mode autonome', className: 'bg-warn text-white' },
}

const LARGE_TEXT_KEY = 'namib-large-text'

function readLargeText() {
  try {
    return localStorage.getItem(LARGE_TEXT_KEY) === 'true'
  } catch {
    return false
  }
}

export default function Layout() {
  const mode = useStore((s) => s.mode)
  const modeLabel = MODE_LABEL[mode]
  const [offline, setOffline] = useState(() => !navigator.onLine)
  const [largeText, setLargeText] = useState(readLargeText)
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW()

  useEffect(() => {
    const updateConnection = () => setOffline(!navigator.onLine)
    window.addEventListener('online', updateConnection)
    window.addEventListener('offline', updateConnection)
    updateConnection()

    return () => {
      window.removeEventListener('online', updateConnection)
      window.removeEventListener('offline', updateConnection)
    }
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('large-text', largeText)
  }, [largeText])

  function toggleLargeText() {
    const enabled = !largeText
    setLargeText(enabled)
    try {
      localStorage.setItem(LARGE_TEXT_KEY, String(enabled))
    } catch {
      // Le réglage reste actif pour cette session.
    }
  }

  return (
    <div className="flex h-full flex-col">

      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[3000] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-bold focus:text-ink"
      >
        Aller au contenu
      </a>
      <header className="flex items-center justify-between bg-ink px-4 py-3 text-white">
=======
      <header className="flex flex-wrap items-center justify-between gap-2 bg-ink px-4 py-3 text-white">

        <h1 className="text-xl font-extrabold tracking-tight">Namib Cockpit</h1>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-2 text-sm font-bold" role="status">
            <span className={`rounded-full px-3 py-1 ${modeLabel.className}`}>{modeLabel.text}</span>
            {offline && <span className="rounded-full bg-stone-200 px-3 py-1 text-ink">Hors ligne</span>}
          </div>
          <button
            type="button"
            aria-pressed={largeText}
            className={`min-h-12 rounded-lg border px-3 text-sm font-bold ${
              largeText ? 'border-sand bg-sand text-ink' : 'border-stone-400 text-white'
            }`}
            onClick={toggleLargeText}
          >
            Grand texte
          </button>
        </div>
      </header>

      {needRefresh && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-orange-300 bg-orange-100 px-4 py-2 text-ink">
          <p role="status" className="font-bold">Nouvelle version disponible</p>
          <button
            type="button"
            className="btn bg-ink text-white"
            onClick={() => void updateServiceWorker(true)}
          >
            Recharger
          </button>
        </div>
      )}

      <AlertCenter />
      <CheckInGuard />

      <main id="contenu" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 overflow-y-auto p-4 pb-28">
        <Outlet />
      </main>

      <nav
        aria-label="Navigation principale"
        className="fixed inset-x-0 bottom-0 grid grid-cols-5 border-t-2 border-stone-300 bg-white pb-[env(safe-area-inset-bottom)]"
      >
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex min-h-16 flex-col items-center justify-center text-sm font-bold ${
                isActive ? 'bg-ink text-white' : 'text-stone-600'
              }`
            }
          >
            <span className="text-2xl" aria-hidden>
              {item.icon}
            </span>
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
