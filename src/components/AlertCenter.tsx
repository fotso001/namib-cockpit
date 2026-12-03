// Centre d'alertes : bannière plein écran + vibration + bip sonore
// pour toute alerte non acquittée de niveau « warning » ou « danger ».

import { useEffect, useRef } from 'react'
import type { Alert } from '../../shared/types'
import { acknowledgeAlert } from '../lib/live'
import { useStore } from '../store'

const STYLE: Record<Alert['level'], string> = {
  danger: 'bg-danger text-white',
  warning: 'bg-warn text-white',
  info: 'bg-stone-700 text-white',
}

function beep(level: Alert['level']) {
  try {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    osc.frequency.value = level === 'danger' ? 880 : 600
    osc.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.4)
  } catch {
    // Le navigateur bloque le son tant que l'utilisateur n'a pas interagi avec la page
  }
}

export default function AlertCenter() {
  const alerts = useStore((s) => s.alerts)
  const current = alerts.find((a) => !a.acknowledged && a.level !== 'info')
  const lastNotified = useRef<string | null>(null)

  useEffect(() => {
    if (!current || current.id === lastNotified.current) return
    lastNotified.current = current.id
    navigator.vibrate?.(current.level === 'danger' ? [300, 150, 300, 150, 300] : [200])
    beep(current.level)
  }, [current])

  if (!current) return null

  return (
    <div role="alert" className={`${STYLE[current.level]} flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center`}>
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
