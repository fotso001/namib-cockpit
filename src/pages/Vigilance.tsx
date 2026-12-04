// MODULE 4 : télé-assistance vie (côté explorateur)
import ReactionTest from '../components/ReactionTest'
import Segmented from '../components/Segmented'
import { sendVitals } from '../lib/live'
import { reportFall, simulateImmobility, startMonitoring, stopMonitoring, useMotion, type MotionStatus } from '../lib/motion'
import { formatAgo, useNow } from '../lib/useNow'
import { LOW_VIGILANCE_SCORE, useVigilance } from '../lib/vigilance'

const SENSOR_LABEL: Record<MotionStatus, string> = {
  off: 'Arrêtés',
  pending: 'Activation…',
  on: 'Actifs : pas, mouvement, chutes',
  unsupported: 'Indisponibles sur cet appareil (utiliser un téléphone, en HTTPS)',
  denied: "Refusés : autoriser l'accès aux mouvements dans le navigateur",
}

export default function Vigilance() {
  const now = useNow()
  const {
    monitoring, checkInEveryMin, lastCheckInAt, baselineMs, lastReactionMs, lastScore,
    setMonitoring, setCheckInEvery, resetBaseline, triggerCheckIn,
  } = useVigilance()
  const { status, steps, lastMoveAt } = useMotion()

  const toggleMonitoring = () => {
    if (monitoring) {
      stopMonitoring()
      setMonitoring(false)
    } else {
      setMonitoring(true)
      void startMonitoring()
    }
  }

  const nextCheckInMs = Math.max(0, checkInEveryMin * 60_000 - (now - lastCheckInAt))

  return (
    <div className="flex flex-col gap-4">
      <section className="card flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold">❤️ Surveillance automatique</h2>
            <p className="text-stone-600">Capteurs du téléphone, contrôles réguliers et rapports au QG.</p>
          </div>
          <button
            onClick={toggleMonitoring}
            aria-pressed={monitoring}
            className={`btn min-h-14 text-xl text-white ${monitoring ? 'bg-ok' : 'bg-stone-500'}`}
          >
            {monitoring ? '● Activée' : 'Activer'}
          </button>
        </div>

        {monitoring && (
          <dl className="grid grid-cols-2 gap-3 text-lg md:grid-cols-4">
            <div>
              <dt className="text-sm font-semibold text-stone-600">Capteurs</dt>
              <dd className="font-bold">{SENSOR_LABEL[status]}</dd>
            </div>
            <div>
              <dt className="text-sm font-semibold text-stone-600">Pas</dt>
              <dd className="text-2xl font-extrabold">{status === 'on' ? steps : '–'}</dd>
            </div>
            <div>
              <dt className="text-sm font-semibold text-stone-600">Dernier mouvement</dt>
              <dd className="font-bold">{status === 'on' ? `il y a ${formatAgo(now - lastMoveAt)}` : '–'}</dd>
            </div>
            <div>
              <dt className="text-sm font-semibold text-stone-600">Prochain contrôle</dt>
              <dd className="font-bold">dans {formatAgo(nextCheckInMs)}</dd>
            </div>
          </dl>
        )}

        <div>
          <p className="mb-2 font-bold">Contrôle « Tout va bien ? » toutes les</p>
          <Segmented<number>
            value={checkInEveryMin}
            onChange={setCheckInEvery}
            options={[2, 5, 15, 30].map((m) => ({ value: m, label: `${m} min` }))}
          />
        </div>
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="text-2xl font-extrabold">⚡ Test de réflexes</h2>
        <p className="text-stone-600">
          Touchez la zone dès qu'elle devient verte. Le premier test sert de référence ; les suivants mesurent l'écart.
        </p>
        <ReactionTest />
      </section>

      <section className="card grid grid-cols-3 gap-3">
        <div>
          <p className="text-sm font-semibold text-stone-600">Score de vigilance</p>
          <p
            className={`text-4xl font-extrabold ${
              lastScore === null ? '' : lastScore < LOW_VIGILANCE_SCORE ? 'text-danger' : 'text-ok'
            }`}
          >
            {lastScore ?? '–'}
            <span className="text-lg text-stone-600">/100</span>
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold text-stone-600">Dernière réaction</p>
          <p className="text-3xl font-extrabold">{lastReactionMs ? `${lastReactionMs} ms` : '–'}</p>
        </div>
        <div>
          <p className="text-sm font-semibold text-stone-600">Référence</p>
          <p className="text-3xl font-extrabold">{baselineMs ? `${baselineMs} ms` : '–'}</p>
          {baselineMs && (
            <button
              className="mt-1 min-h-11 rounded-lg px-2 py-2 text-sm font-bold text-stone-600 underline"
              onClick={resetBaseline}
            >
              Réinitialiser
            </button>
          )}
        </div>
      </section>

      <details className="card">
        <summary className="flex min-h-11 cursor-pointer items-center text-lg font-bold">
          🎬 Démo (simulations)
        </summary>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <button className="btn border-2 border-stone-300 bg-white" onClick={reportFall}>
            Simuler une chute
          </button>
          <button className="btn border-2 border-stone-300 bg-white" onClick={simulateImmobility}>
            Simuler 2 min d'immobilité
          </button>
          <button className="btn border-2 border-stone-300 bg-white" onClick={() => triggerCheckIn('Contrôle manuel', 15)}>
            Contrôle immédiat (15 s)
          </button>
          <button
            className="btn border-2 border-stone-300 bg-white"
            onClick={() => sendVitals({ ts: Date.now(), note: 'Signal de vie manuel' })}
          >
            Envoyer un signal de vie
          </button>
        </div>
      </details>
    </div>
  )
}
