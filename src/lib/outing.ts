// État de la préparation de sortie, conservé dans le navigateur
// pour ne rien perdre si l'app est rechargée ou hors ligne.

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { INITIAL_BATTERIES, type OutingPlan } from '../../shared/kit'

interface OutingState {
  plan: OutingPlan
  packed: Record<string, boolean>
  batteries: Record<string, number>
  validatedAt: number | null
  setPlan: (patch: Partial<OutingPlan>) => void
  togglePacked: (id: string) => void
  recharge: (id: string) => void
  validate: () => void
  reset: () => void
}

const DEFAULT_PLAN: OutingPlan = { days: 4, difficulty: 'difficile', mode: 'pied' }

export const useOuting = create<OutingState>()(
  persist(
    (set) => ({
      plan: DEFAULT_PLAN,
      packed: {},
      batteries: INITIAL_BATTERIES,
      validatedAt: null,
      setPlan: (patch) => set((s) => ({ plan: { ...s.plan, ...patch } })),
      togglePacked: (id) => set((s) => ({ packed: { ...s.packed, [id]: !s.packed[id] } })),
      // Simulation : en vrai, l'appareil remonte son niveau une fois branché
      recharge: (id) => set((s) => ({ batteries: { ...s.batteries, [id]: 100 } })),
      validate: () => set({ validatedAt: Date.now() }),
      reset: () => set({ plan: DEFAULT_PLAN, packed: {}, batteries: INITIAL_BATTERIES, validatedAt: null }),
    }),
    { name: 'namib-sortie' },
  ),
)
