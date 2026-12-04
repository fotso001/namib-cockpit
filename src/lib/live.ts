// Connexion temps réel au serveur, avec bascule automatique en « mode autonome »
// (simulateur exécuté dans le navigateur) si le serveur est injoignable.
// C'est aussi ce qui se passe dans le désert quand le lien satellite tombe.

import { io, type Socket } from 'socket.io-client'
import type { AlertDraft, ClientToServerEvents, ServerToClientEvents, VitalsReport } from '../../shared/types'
import { createSimulator, makeId } from '../../shared/simulator'
import { useStore } from '../store'

const FALLBACK_DELAY_MS = 4000

let socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null
let stopLocalSimulator: (() => void) | null = null
let fallbackTimer: ReturnType<typeof setTimeout> | undefined

function startLocalMode() {
  if (stopLocalSimulator) return
  const store = useStore.getState()
  store.setMode('local')
  stopLocalSimulator = createSimulator(store.setTelemetry, store.addAlert)
}

function stopLocalMode() {
  stopLocalSimulator?.()
  stopLocalSimulator = null
}

function scheduleFallback() {
  clearTimeout(fallbackTimer)
  fallbackTimer = setTimeout(() => {
    if (!socket?.connected) startLocalMode()
  }, FALLBACK_DELAY_MS)
}

export function startLive() {
  if (socket) return
  const store = useStore.getState()
  socket = io({ timeout: FALLBACK_DELAY_MS })

  socket.on('connect', () => {
    clearTimeout(fallbackTimer)
    stopLocalMode()
    store.setMode('online')
  })
  socket.on('disconnect', scheduleFallback)
  socket.on('telemetry', store.setTelemetry)
  socket.on('alert', store.addAlert)
  socket.on('alertAck', store.ackAlert)
  socket.on('vitals', store.addVitals)

  scheduleFallback()
}

export function acknowledgeAlert(id: string) {
  useStore.getState().ackAlert(id)
  if (socket?.connected) socket.emit('ackAlert', id)
}

export function sendVitals(report: VitalsReport) {
  if (socket?.connected) socket.emit('vitals', report)
  else useStore.getState().addVitals(report)
}

export function raiseAlert(draft: AlertDraft) {
  if (socket?.connected) socket.emit('raiseAlert', draft)
  else useStore.getState().addAlert({ ...draft, id: makeId(), ts: Date.now() })
}
