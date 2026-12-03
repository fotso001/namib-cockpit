// Vue « Star Command » : ce que voit le QG à distance
import { useStore } from '../store'

const LEVEL_COLOR = { danger: 'text-danger', warning: 'text-warn', info: 'text-stone-600' }
const time = (ts: number) => new Date(ts).toLocaleTimeString('fr-FR')

export default function QG() {
  const vitals = useStore((s) => s.vitals)
  const alerts = useStore((s) => s.alerts)

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="card">
        <h2 className="mb-2 text-xl font-extrabold">📡 Rapports de l'explorateur</h2>
        {vitals.length === 0 && <p className="text-stone-500">Aucun rapport reçu.</p>}
        <ul className="divide-y divide-stone-200">
          {vitals.map((v) => (
            <li key={v.ts} className="py-2">
              <span className="font-mono text-stone-500">{time(v.ts)}</span>{' '}
              {v.note ?? ''}
              {v.reactionMs !== undefined && ` · réaction ${v.reactionMs} ms`}
              {v.vigilanceScore !== undefined && ` · vigilance ${v.vigilanceScore}/100`}
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2 className="mb-2 text-xl font-extrabold">🚨 Historique des alertes</h2>
        {alerts.length === 0 && <p className="text-stone-500">Aucune alerte.</p>}
        <ul className="divide-y divide-stone-200">
          {alerts.map((a) => (
            <li key={a.id} className="py-2">
              <span className="font-mono text-stone-500">{time(a.ts)}</span>{' '}
              <span className={`font-bold ${LEVEL_COLOR[a.level]}`}>{a.title}</span>
              {a.acknowledged && <span className="text-stone-500"> · acquittée</span>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
