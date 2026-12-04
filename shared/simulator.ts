// Simulateur des capteurs et robots du camp (CH2019, QrX16, station météo).
// Tourne côté serveur, et côté navigateur en mode autonome si le serveur est injoignable.

import type { Alert, Robot, RobotCommand, Telemetry } from './types'
import { evaluateTelemetry, type AlertDraft } from './rules'

export const CAMP = { lat: -24.7275, lng: 15.292, name: 'Camp de base, Sossusvlei' }

/** Hélisurface de secours, à environ 2 km du camp. */
export const HELIPAD = { lat: CAMP.lat + 0.018, lng: CAMP.lng + 0.012, name: 'Hélisurface de secours' }

/** Une journée simulée dure 4 minutes réelles, pour que la démo montre le cycle jour/nuit. */
const SIM_DAY_MS = 4 * 60 * 1000
/** Délai minimal avant de re-déclencher une alerte de même clé. */
const ALERT_COOLDOWN_MS = 60 * 1000
const SNAKE_PROBABILITY = 0.02

export function makeId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

const noise = (amplitude: number) => (Math.random() - 0.5) * 2 * amplitude

export interface Simulator {
  /** Arrête la boucle de simulation. */
  stop: () => void
  /** Applique une commande reçue de l'explorateur. */
  command: (robotId: string, command: RobotCommand) => void
}

export function createSimulator(
  onTelemetry: (t: Telemetry) => void,
  onAlert: (a: Alert) => void,
  intervalMs = 2000,
): Simulator {
  // Démarre en fin de matinée simulée pour que la chaleur apparaisse vite en démo
  const start = Date.now() - SIM_DAY_MS * 0.4
  const lastAlertAt = new Map<string, number>()
  const robots: Robot[] = [
    { id: 'qrx16', name: 'QrX16', role: 'Mule 4x4', battery: 92, lat: CAMP.lat, lng: CAMP.lng + 0.0004, status: 'idle' },
    { id: 'ch2019', name: 'CH2019', role: 'Patrouille capteurs', battery: 78, lat: CAMP.lat, lng: CAMP.lng, status: 'patrolling' },
  ]

  function emit(draft: AlertDraft) {
    const now = Date.now()
    const last = lastAlertAt.get(draft.key) ?? 0
    if (now - last < ALERT_COOLDOWN_MS) return
    lastAlertAt.set(draft.key, now)
    onAlert({ ...draft, id: makeId(), ts: now })
  }

  function applyCommand(robotId: string, command: RobotCommand) {
    const robot = robots.find((r) => r.id === robotId)
    if (!robot) return

    if (robot.id === 'qrx16') {
      switch (command) {
        case 'follow':
          robot.status = 'following'
          robot.destination = undefined
          break
        case 'wait':
          robot.status = 'idle'
          robot.destination = undefined
          break
        case 'return-camp':
          robot.status = 'returning'
          robot.destination = { lat: CAMP.lat, lng: CAMP.lng }
          break
        case 'return-helipad':
          robot.status = 'returning'
          robot.destination = { lat: HELIPAD.lat, lng: HELIPAD.lng }
          break
      }
    } else if (robot.id === 'ch2019') {
      if (command === 'patrol') robot.status = 'patrolling'
      if (command === 'pause') robot.status = 'idle'
    }
  }

  function tick() {
    const elapsed = Date.now() - start
    // 0 = minuit, 0.5 = midi
    const dayPhase = (elapsed % SIM_DAY_MS) / SIM_DAY_MS
    const sun = Math.sin((dayPhase - 0.25) * 2 * Math.PI) // -1 la nuit, 1 à midi

    const temperature = 30 + 15 * sun + noise(0.8)
    const telemetry: Telemetry = {
      ts: Date.now(),
      camp: {
        temperature,
        groundTemperature: temperature + Math.max(0, sun) * 25 + noise(1),
        humidity: Math.max(4, 22 - 14 * sun + noise(2)),
        windSpeed: Math.max(0, 18 + 12 * sun + noise(8)),
      },
      robots,
    }

    // CH2019 tourne autour du camp quand elle patrouille
    const ch = robots[1]
    if (ch.status === 'patrolling') {
      const angle = (elapsed / 30000) * 2 * Math.PI
      ch.lat = CAMP.lat + 0.0018 * Math.sin(angle)
      ch.lng = CAMP.lng + 0.0022 * Math.cos(angle)
    }
    ch.battery = Math.max(5, ch.battery - (ch.status === 'patrolling' ? 0.05 : 0.01))

    // QrX16 rejoint progressivement sa destination lors d'un rapatriement
    const qrx = robots[0]
    if (qrx.status === 'returning' && qrx.destination) {
      const dLat = qrx.destination.lat - qrx.lat
      const dLng = qrx.destination.lng - qrx.lng
      const distanceM = Math.hypot(dLat * 111_000, dLng * 111_000 * Math.cos((qrx.lat * Math.PI) / 180))
      if (distanceM < 30) {
        qrx.lat = qrx.destination.lat
        qrx.lng = qrx.destination.lng
        qrx.status = 'idle'
        qrx.destination = undefined
      } else {
        qrx.lat += dLat * 0.06
        qrx.lng += dLng * 0.06
      }
      // Le moteur consomme plus pendant le déplacement
      qrx.battery = Math.max(5, qrx.battery - 0.15)
    } else {
      qrx.battery = Math.max(5, qrx.battery - 0.02)
    }

    onTelemetry(structuredClone(telemetry))

    for (const draft of evaluateTelemetry(telemetry)) emit(draft)

    if (Math.random() < SNAKE_PROBABILITY) {
      const distance = Math.round(150 + Math.random() * 100)
      emit({
        key: 'snake',
        level: 'danger',
        source: 'CH2019',
        title: 'Serpent détecté',
        message: `Présence d'un serpent détectée à ${distance} m du camp par CH2019. Rester vigilant, porter les guêtres.`,
      })
    }
  }

  tick()
  const id = setInterval(tick, intervalMs)
  return { stop: () => clearInterval(id), command: applyCommand }
}
