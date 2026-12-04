// Suivi des protocoles de mission : historique des réalisations, conservé dans le navigateur,
// rapports au QG et alertes (mesure hors plage, tâche en retard).

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  PROTOCOLS,
  findAnomalies,
  missionStatus,
  pendingOccurrence,
  startOfDay,
  type Completion,
  type Protocol,
} from '../../shared/missions'
import { raiseAlert, sendVitals } from './live'
import { useNow } from './useNow'

const MAX_HISTORY = 500
const DAY_MS = 24 * 60 * 60 * 1000

interface MissionsState {
  /** Premier jour de mission (début de journée), point de départ des échéances */
  missionStart: number
  history: Completion[]
  /** Décalage de l'horloge pour la démo (ms) */
  clockOffsetMs: number
  /** Occurrence (jour) déjà signalée en retard, par protocole : une seule alerte par retard */
  lateAlerted: Record<string, number>
  complete: (protocol: Protocol, values: Record<string, number>, now: number) => Completion
  checkLate: (now: number) => void
  advanceDay: () => void
  resetClock: () => void
  resetHistory: () => void
}

export const useMissions = create<MissionsState>()(
  persist(
    (set, get) => ({
      missionStart: startOfDay(Date.now()),
      history: [],
      clockOffsetMs: 0,
      lateAlerted: {},

      complete: (protocol, values, now) => {
        const anomalies = findAnomalies(protocol, values)
        const completion: Completion = { protocolId: protocol.id, ts: now, values, anomalies }
        set((s) => ({ history: [completion, ...s.history].slice(0, MAX_HISTORY) }))

        sendVitals({
          ts: Date.now(),
          note: anomalies.length
            ? `Protocole ${protocol.title} réalisé, ${anomalies.length} anomalie${anomalies.length > 1 ? 's' : ''} : ${anomalies.join(' ; ')}`
            : `Protocole ${protocol.title} réalisé`,
        })
        if (anomalies.length) {
          raiseAlert({
            key: `mission-measure-${protocol.id}`,
            level: 'warning',
            source: 'Protocoles',
            title: `Mesure hors plage : ${protocol.title}`,
            message: anomalies.join(' ; '),
          })
        }
        return completion
      },

      checkLate: (now) => {
        const { history, missionStart, lateAlerted } = get()
        for (const protocol of PROTOCOLS) {
          if (missionStatus(protocol, history, missionStart, now) !== 'en_retard') continue
          const occ = pendingOccurrence(protocol, history, missionStart)
          if (lateAlerted[protocol.id] === occ) continue
          set((s) => ({ lateAlerted: { ...s.lateAlerted, [protocol.id]: occ } }))
          raiseAlert({
            key: `mission-late-${protocol.id}`,
            level: 'warning',
            source: 'Protocoles',
            title: `En retard : ${protocol.title}`,
            message: `Le protocole « ${protocol.title} » n'a pas été réalisé à temps. À faire dès que possible.`,
          })
        }
      },

      advanceDay: () => set((s) => ({ clockOffsetMs: s.clockOffsetMs + DAY_MS })),
      resetClock: () => set({ clockOffsetMs: 0 }),
      resetHistory: () =>
        set({ history: [], lateAlerted: {}, clockOffsetMs: 0, missionStart: startOfDay(Date.now()) }),
    }),
    { name: 'namib-missions' },
  ),
)

/** Heure de la mission : heure réelle + décalage de démo */
export function useMissionNow(intervalMs = 1000) {
  const now = useNow(intervalMs)
  const offset = useMissions((s) => s.clockOffsetMs)
  return now + offset
}
