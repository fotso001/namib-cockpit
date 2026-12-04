// Centre d'alertes : bannière plein écran + vibration + bip sonore
// pour toute alerte non acquittée de niveau « warning » ou « danger ».

import { useEffect, useRef } from 'react'
import type { Alert } from '../../shared/types'
import { notify } from '../lib/feedback'
import { acknowledgeAlert } from '../lib/live'
import { useStore } from '../store'

const STYLE: Record<Alert['level'], string> = {
  danger: 'bg-danger text-white',
  warning: 'bg-warn text-white',
  info: 'bg-stone-700 text-white',
}

export default function AlertCenter() {
  const alerts = useStore((s) => s.alerts)
  const current = alerts.find((a) => !a.acknowledged && a.level !== 'info')
  const lastNotified = useRef<string | null>(null)

  useEffect(() => {
    if (!current || current.id === lastNotified.current) return
    lastNotified.current = current.id
    notify(current.level)
  }, [current])

  if (!current) return null

  return (
    <div
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
      className={`${STYLE[current.level]} flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center`}
    >
      <div className="flex-1">
        <p className="text-sm font-semibold uppercase opacity-90">{current.source}</p>
        <p className="text-2xl font-extrabold">⚠️ {current.title}</p>
        <p className="text-lg">{current.message}</p>
      </div>
      <button className="btn bg-white text-ink" onClick={() => acknowledgeAlert(current.id)}>
        J'ai compris
      </button>
    </div>
  )
}
