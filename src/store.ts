import { create } from 'zustand'
import type { Alert, Telemetry, VitalsReport } from '../shared/types'

export type ConnectionMode = 'connecting' | 'online' | 'local'

interface AppState {
  mode: ConnectionMode
  telemetry: Telemetry | null
  alerts: Alert[]
  vitals: VitalsReport[]
  setMode: (mode: ConnectionMode) => void
  setTelemetry: (t: Telemetry) => void
  addAlert: (a: Alert) => void
  ackAlert: (id: string) => void
  addVitals: (v: VitalsReport) => void
}

const MAX_HISTORY = 100

export const useStore = create<AppState>((set) => ({
  mode: 'connecting',
  telemetry: null,
  alerts: [],
  vitals: [],
  setMode: (mode) => set({ mode }),
  setTelemetry: (telemetry) => set({ telemetry }),
  addAlert: (a) =>
    set((s) => (s.alerts.some((x) => x.id === a.id) ? s : { alerts: [a, ...s.alerts].slice(0, MAX_HISTORY) })),
  ackAlert: (id) =>
    set((s) => ({ alerts: s.alerts.map((a) => (a.id === id ? { ...a, acknowledged: true } : a)) })),
  addVitals: (v) => set((s) => ({ vitals: [v, ...s.vitals].slice(0, MAX_HISTORY) })),
}))
