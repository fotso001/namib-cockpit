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
  connecting: { text: 'Connexion…', className: 'bg-stone-200 text-stone-700' },
  online: { text: '● Liaison QG', className: 'bg-green-100 text-ok' },
  local: { text: '● Mode autonome', className: 'bg-orange-100 text-warn' },
}

export default function Layout() {
  const mode = useStore((s) => s.mode)
  const modeLabel = MODE_LABEL[mode]

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between bg-ink px-4 py-3 text-white">
        <h1 className="text-xl font-extrabold tracking-tight">Namib Cockpit</h1>
        <span className={`rounded-full px-3 py-1 text-sm font-bold ${modeLabel.className}`}>{modeLabel.text}</span>
      </header>

      <AlertCenter />
      <CheckInGuard />

      <main className="mx-auto w-full max-w-5xl flex-1 overflow-y-auto p-4 pb-28">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 grid grid-cols-5 border-t-2 border-stone-300 bg-white pb-[env(safe-area-inset-bottom)]">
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
