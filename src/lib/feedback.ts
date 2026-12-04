// Retour sensoriel des alertes : vibration + bip sonore.
import type { AlertLevel } from '../../shared/types'

function beep(level: AlertLevel) {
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

export function notify(level: AlertLevel) {
  navigator.vibrate?.(level === 'danger' ? [300, 150, 300, 150, 300] : [200])
  beep(level)
}
