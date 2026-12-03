// Surveillance automatique par les capteurs du téléphone :
// pas, mouvement, chute, immobilité prolongée, et rapport périodique au QG.
// Les capteurs exigent HTTPS (sauf localhost) et, sur iPhone, une autorisation explicite.

import { create } from 'zustand'
import { raiseAlert, sendVitals } from './live'
import { useVigilance } from './vigilance'

export type MotionStatus = 'off' | 'pending' | 'on' | 'unsupported' | 'denied'

interface MotionState {
  status: MotionStatus
  steps: number
  lastMoveAt: number
}

export const useMotion = create<MotionState>(() => ({ status: 'off', steps: 0, lastMoveAt: Date.now() }))

/** Délai sans mouvement avant contrôle de vigilance (court pour la démo) */
export const IMMOBILE_ALERT_MS = 2 * 60 * 1000
const REPORT_EVERY_MS = 60 * 1000
const SENSOR_DETECTION_MS = 3000
const GRAVITY = 9.81

// Seuils sur la norme de l'accélération (m/s²)
const MOVE_DELTA = 1.2
const STEP_HIGH = 11.5
const STEP_LOW = 9.5
const STEP_MIN_INTERVAL_MS = 250
const FREE_FALL = 3
const IMPACT = 25

let loops: ReturnType<typeof setInterval>[] = []
let receivedEvent = false
let stepArmed = true
let lastStepAt = 0
let pendingSteps = 0
let lastMoveWrite = 0
let freeFallAt = 0
let lastFallAt = 0
let immobileAlerted = false

function onMotion(e: DeviceMotionEvent) {
  const a = e.accelerationIncludingGravity
  if (a?.x == null || a.y == null || a.z == null) return
  receivedEvent = true
  const now = Date.now()
  const magnitude = Math.hypot(a.x, a.y, a.z)

  if (Math.abs(magnitude - GRAVITY) > MOVE_DELTA && now - lastMoveWrite > 1000) {
    lastMoveWrite = now
    immobileAlerted = false
    useMotion.setState({ lastMoveAt: now })
  }

  if (stepArmed && magnitude > STEP_HIGH && now - lastStepAt > STEP_MIN_INTERVAL_MS) {
    stepArmed = false
    lastStepAt = now
    pendingSteps++
  } else if (magnitude < STEP_LOW) {
    stepArmed = true
  }

  if (magnitude < FREE_FALL) freeFallAt = now
  if (magnitude > IMPACT && now - freeFallAt < 1000 && now - lastFallAt > 10000) {
    lastFallAt = now
    reportFall()
  }
}

export function reportFall() {
  raiseAlert({
    key: 'fall',
    level: 'warning',
    source: 'Télé-assistance',
    title: 'Chute détectée',
    message: "Choc important détecté par le téléphone de l'explorateur. Contrôle de vigilance en cours.",
  })
  useVigilance.getState().triggerCheckIn('Chute détectée', 30)
}

/** Démo : simule 2 minutes sans aucun mouvement */
export function simulateImmobility() {
  useMotion.setState({ lastMoveAt: Date.now() - IMMOBILE_ALERT_MS })
  useVigilance.getState().triggerCheckIn('Aucun mouvement depuis 2 min')
}

function tick() {
  if (pendingSteps) {
    const added = pendingSteps
    pendingSteps = 0
    useMotion.setState((s) => ({ steps: s.steps + added }))
  }
  const { status, lastMoveAt } = useMotion.getState()
  if (status === 'on' && !immobileAlerted && Date.now() - lastMoveAt >= IMMOBILE_ALERT_MS) {
    immobileAlerted = true
    useVigilance.getState().triggerCheckIn('Aucun mouvement depuis 2 min')
  }
}

function report() {
  const { status, steps, lastMoveAt } = useMotion.getState()
  const sensors = status === 'on'
  sendVitals({
    ts: Date.now(),
    note: 'Rapport automatique',
    steps: sensors ? steps : undefined,
    moving: sensors ? Date.now() - lastMoveAt < 30000 : undefined,
    vigilanceScore: useVigilance.getState().lastScore ?? undefined,
  })
}

/** À appeler depuis un clic : iOS n'autorise les capteurs que sur geste de l'utilisateur. */
export async function startMonitoring() {
  if (loops.length) return
  loops = [setInterval(tick, 1000), setInterval(report, REPORT_EVERY_MS)]
  useMotion.setState({ status: 'pending', steps: 0, lastMoveAt: Date.now() })
  report()

  if (typeof DeviceMotionEvent === 'undefined') {
    useMotion.setState({ status: 'unsupported' })
    return
  }
  const motionEvent = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> }
  if (typeof motionEvent.requestPermission === 'function') {
    try {
      if ((await motionEvent.requestPermission()) !== 'granted') {
        useMotion.setState({ status: 'denied' })
        return
      }
    } catch {
      useMotion.setState({ status: 'denied' })
      return
    }
  }

  receivedEvent = false
  window.addEventListener('devicemotion', onMotion)
  // Sur PC, l'événement existe mais ne se déclenche jamais
  setTimeout(() => {
    if (useMotion.getState().status !== 'pending') return
    if (receivedEvent) {
      useMotion.setState({ status: 'on' })
    } else {
      window.removeEventListener('devicemotion', onMotion)
      useMotion.setState({ status: 'unsupported' })
    }
  }, SENSOR_DETECTION_MS)
}

export function stopMonitoring() {
  loops.forEach(clearInterval)
  loops = []
  window.removeEventListener('devicemotion', onMotion)
  useMotion.setState({ status: 'off' })
}
