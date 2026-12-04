// Vue « Star Command » : ce que voit le QG à distance
import type { VitalsReport } from '../../shared/types'
import { formatAgo, useNow } from '../lib/useNow'
import { LOW_VIGILANCE_SCORE } from '../lib/vigilance'
import { useStore } from '../store'

const LEVEL_COLOR = { danger: 'text-danger', warning: 'text-warn', info: 'text-stone-600' }
/** Sans nouvelles depuis ce délai, l'explorateur est « à surveiller » */
const SILENCE_WARNING_MS = 3 * 60 * 1000
const time = (ts: number) => new Date(ts).toLocaleTimeString('fr-FR')

type ExplorerStatus = 'inconnu' | 'ok' | 'surveiller' | 'urgence'

const STATUS_STYLE: Record<ExplorerStatus, { label: string; className: string }> = {
  inconnu: { label: 'Aucune donnée', className: 'bg-stone-700 text-white' },
  ok: { label: '✓ Tout va bien', className: 'bg-ok text-white' },
  surveiller: { label: '⚠ À surveiller', className: 'bg-warn text-white' },
  urgence: { label: '🚨 Urgence', className: 'bg-danger text-white' },
}

function ReactionChart({ vitals }: { vitals: VitalsReport[] }) {
  const points = vitals
    .filter((v) => v.reactionMs !== undefined)
    .slice(0, 12)
    .reverse()
    .map((v) => v.reactionMs!)
  if (points.length < 2) return <p className="text-stone-600">Au moins 2 tests de réflexes nécessaires.</p>

  const min = Math.min(...points) * 0.9
  const max = Math.max(...points) * 1.1
  const x = (i: number) => (i / (points.length - 1)) * 300
  const y = (ms: number) => 80 - ((ms - min) / (max - min)) * 80

  return (
    <svg viewBox="-6 -6 312 92" className="h-28 w-full" role="img" aria-label="Évolution du temps de réaction">
      <polyline
        points={points.map((ms, i) => `${x(i)},${y(ms)}`).join(' ')}
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        className="text-ink"
      />
      {points.map((ms, i) => (
        <circle key={i} cx={x(i)} cy={y(ms)} r="4" className="fill-warn" />
      ))}
    </svg>
  )
}

export default function QG() {
  const now = useNow()
  const vitals = useStore((s) => s.vitals)
  const alerts = useStore((s) => s.alerts)

  const lastReport = vitals[0]
  const lastScored = vitals.find((v) => v.vigilanceScore !== undefined)
  const lastSteps = vitals.find((v) => v.steps !== undefined)
  const lastReaction = vitals.find((v) => v.reactionMs !== undefined)
  const emergency = alerts.find((a) => a.source === 'Télé-assistance' && a.level === 'danger' && !a.acknowledged)
  const silenceMs = lastReport ? now - lastReport.ts : Infinity

  const status: ExplorerStatus = emergency
    ? 'urgence'
    : !lastReport
      ? 'inconnu'
      : silenceMs > SILENCE_WARNING_MS || (lastScored?.vigilanceScore ?? 100) < LOW_VIGILANCE_SCORE
        ? 'surveiller'
        : 'ok'

  return (
    <div className="flex flex-col gap-4">
      <section className="card flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-extrabold">📡 Explorateur</h2>
          <span className={`rounded-full px-4 py-2 text-lg font-extrabold ${STATUS_STYLE[status].className}`}>
            {STATUS_STYLE[status].label}
          </span>
        </div>
        {emergency && (
          <p role="alert" aria-live="assertive" className="text-lg font-bold text-danger">
            {emergency.message}
          </p>
        )}
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <div>
            <dt className="text-sm font-semibold text-stone-600">Dernier signe de vie</dt>
            <dd className="text-xl font-extrabold">{lastReport ? `il y a ${formatAgo(silenceMs)}` : '–'}</dd>
          </div>
          <div>
            <dt className="text-sm font-semibold text-stone-600">Vigilance</dt>
            <dd className="text-xl font-extrabold">{lastScored ? `${lastScored.vigilanceScore}/100` : '–'}</dd>
          </div>
          <div>
            <dt className="text-sm font-semibold text-stone-600">Temps de réaction</dt>
            <dd className="text-xl font-extrabold">{lastReaction ? `${lastReaction.reactionMs} ms` : '–'}</dd>
          </div>
          <div>
            <dt className="text-sm font-semibold text-stone-600">Pas</dt>
            <dd className="text-xl font-extrabold">
              {lastSteps ? `${lastSteps.steps}${lastSteps.moving ? ' · en mouvement' : ' · immobile'}` : '–'}
            </dd>
          </div>
        </dl>
        <div>
          <h3 className="font-bold">Évolution du temps de réaction</h3>
          <ReactionChart vitals={vitals} />
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card">
          <h2 className="mb-2 text-xl font-extrabold">Rapports reçus</h2>
          {vitals.length === 0 && <p className="text-stone-600">Aucun rapport reçu.</p>}
          <ul className="divide-y divide-stone-200">
            {vitals.map((v, i) => (
              <li key={`${v.ts}-${i}`} className="py-2">
                <span className="font-mono text-stone-600">{time(v.ts)}</span> {v.note ?? ''}
                {v.reactionMs !== undefined && ` · réaction ${v.reactionMs} ms`}
                {v.vigilanceScore !== undefined && ` · vigilance ${v.vigilanceScore}/100`}
                {v.steps !== undefined && ` · ${v.steps} pas`}
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <h2 className="mb-2 text-xl font-extrabold">🚨 Historique des alertes</h2>
          {alerts.length === 0 && <p className="text-stone-600">Aucune alerte.</p>}
          <ul className="divide-y divide-stone-200">
            {alerts.map((a) => (
              <li key={a.id} className="py-2">
                <span className="font-mono text-stone-600">{time(a.ts)}</span>{' '}
                <span className={`font-bold ${LEVEL_COLOR[a.level]}`}>{a.title}</span>
                {a.acknowledged && <span className="text-stone-600"> · acquittée</span>}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
