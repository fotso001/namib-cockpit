// Télé-assistance vie : test de réflexes, score de vigilance et contrôles « Tout va bien ? ».

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { raiseAlert, sendVitals } from './live'

/** En dessous de ce score, la vigilance est jugée en baisse */
export const LOW_VIGILANCE_SCORE = 50
/** Délai pour répondre à un contrôle périodique (s) */
export const CHECK_IN_TIMEOUT_S = 60

/** 100 = aussi rapide que la référence ; −15 points par tranche de 10 % plus lent */
export function computeScore(reactionMs: number, baselineMs: number): number {
  const ratio = reactionMs / baselineMs
  return Math.max(0, Math.min(100, Math.round(100 - Math.max(0, ratio - 1) * 150)))
}

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2)
}

export interface PendingCheckIn {
  reason: string
  startedAt: number
  timeoutS: number
  /** true une fois l'alerte envoyée au QG faute de réponse */
  escalated: boolean
}

interface VigilanceState {
  baselineMs: number | null
  lastReactionMs: number | null
  lastScore: number | null
  monitoring: boolean
  checkInEveryMin: number
  lastCheckInAt: number
  pending: PendingCheckIn | null
  setMonitoring: (on: boolean) => void
  setCheckInEvery: (minutes: number) => void
  resetBaseline: () => void
  triggerCheckIn: (reason: string, timeoutS?: number) => void
  answerCheckIn: () => void
  escalate: () => void
  submitReactionTest: (medianMs: number) => { score: number; isBaseline: boolean }
}

export const useVigilance = create<VigilanceState>()(
  persist(
    (set, get) => ({
      baselineMs: null,
      lastReactionMs: null,
      lastScore: null,
      monitoring: false,
      checkInEveryMin: 5,
      lastCheckInAt: Date.now(),
      pending: null,

      setMonitoring: (monitoring) => set({ monitoring, lastCheckInAt: Date.now(), pending: null }),
      setCheckInEvery: (checkInEveryMin) => set({ checkInEveryMin, lastCheckInAt: Date.now() }),
      resetBaseline: () => set({ baselineMs: null, lastReactionMs: null, lastScore: null }),

      triggerCheckIn: (reason, timeoutS = CHECK_IN_TIMEOUT_S) => {
        if (get().pending) return
        set({ pending: { reason, startedAt: Date.now(), timeoutS, escalated: false } })
      },

      answerCheckIn: () => {
        const pending = get().pending
        if (!pending) return
        const seconds = Math.round((Date.now() - pending.startedAt) / 1000)
        set({ pending: null, lastCheckInAt: Date.now() })
        sendVitals({
          ts: Date.now(),
          note: pending.escalated
            ? `L'explorateur a répondu après l'alerte (${pending.reason})`
            : `Contrôle de vigilance OK, réponse en ${seconds} s (${pending.reason})`,
        })
      },

      escalate: () => {
        const pending = get().pending
        if (!pending || pending.escalated) return
        set({ pending: { ...pending, escalated: true } })
        raiseAlert({
          key: 'no-response',
          level: 'danger',
          source: 'Télé-assistance',
          title: 'Explorateur sans réponse',
          message: `Aucune réponse au contrôle « ${pending.reason} » depuis ${pending.timeoutS} s. Envisager le rapatriement par QrX16 ou les secours.`,
        })
      },

      submitReactionTest: (medianMs) => {
        const isBaseline = get().baselineMs === null
        const baseline = get().baselineMs ?? medianMs
        const score = computeScore(medianMs, baseline)
        set({ baselineMs: baseline, lastReactionMs: medianMs, lastScore: score })
        sendVitals({
          ts: Date.now(),
          note: isBaseline ? 'Test de réflexes (référence enregistrée)' : 'Test de réflexes',
          reactionMs: medianMs,
          vigilanceScore: score,
        })
        if (score < LOW_VIGILANCE_SCORE) {
          raiseAlert({
            key: 'low-vigilance',
            level: 'warning',
            source: 'Télé-assistance',
            title: 'Vigilance en baisse',
            message: `Réaction ${medianMs} ms, soit +${Math.round((medianMs / baseline - 1) * 100)} % par rapport à la référence (${baseline} ms). Faire une pause, s'hydrater, reporter les tâches à risque.`,
          })
        }
        return { score, isBaseline }
      },
    }),
    {
      name: 'namib-vigilance',
      partialize: (s) => ({
        baselineMs: s.baselineMs,
        lastReactionMs: s.lastReactionMs,
        lastScore: s.lastScore,
        checkInEveryMin: s.checkInEveryMin,
      }),
    },
  ),
)
