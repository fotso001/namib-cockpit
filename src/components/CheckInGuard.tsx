// Contrôle « Tout va bien ? » en plein écran, sur toutes les pages.
// Déclenché périodiquement, après une chute ou une immobilité prolongée ;
// sans réponse dans le délai, une alerte urgente part au QG.

import { useEffect } from 'react'
import { notify } from '../lib/feedback'
import { useNow } from '../lib/useNow'
import { useVigilance } from '../lib/vigilance'

const REMIND_EVERY_S = 5

export default function CheckInGuard() {
  const now = useNow()
  const pending = useVigilance((s) => s.pending)
  const answer = useVigilance((s) => s.answerCheckIn)

  useEffect(() => {
    const s = useVigilance.getState()
    if (s.pending) {
      if (!s.pending.escalated && now - s.pending.startedAt >= s.pending.timeoutS * 1000) s.escalate()
    } else if (s.monitoring && now - s.lastCheckInAt >= s.checkInEveryMin * 60_000) {
      s.triggerCheckIn('Contrôle périodique')
    }
  }, [now])

  const elapsedS = pending ? Math.floor((now - pending.startedAt) / 1000) : 0

  useEffect(() => {
    if (pending && elapsedS % REMIND_EVERY_S === 0) notify(pending.escalated ? 'danger' : 'warning')
  }, [pending, elapsedS])

  if (!pending) return null
  const remaining = Math.max(0, pending.timeoutS - elapsedS)

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="checkin-title"
      className={`fixed inset-0 z-[2000] flex flex-col items-center justify-center gap-6 p-6 text-center text-white ${
        pending.escalated ? 'bg-danger' : 'bg-warn'
      }`}
    >
      <p className="text-lg font-semibold uppercase opacity-90">{pending.reason}</p>
      <h2 id="checkin-title" className="text-5xl font-extrabold">
        Tout va bien ?
      </h2>
      {pending.escalated ? (
        <p className="text-2xl font-bold">🚨 Pas de réponse : le QG a été alerté.</p>
      ) : (
        <p className="text-2xl">
          Alerte au QG dans <span className="font-extrabold">{remaining} s</span>
        </p>
      )}
      <button onClick={answer} className="btn min-h-24 w-full max-w-md bg-white text-3xl text-ink">
        Je vais bien
      </button>
    </div>
  )
}
