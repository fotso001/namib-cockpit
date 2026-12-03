// MODULE 3 : préparation d'une sortie (paquetage + état du matériel)
import { CATEGORY_LABEL, checkOuting, type Difficulty, type KitCategory, type PackingLine, type TravelMode } from '../../shared/kit'
import { heatIndex } from '../../shared/rules'
import { sendVitals } from '../lib/live'
import { useOuting } from '../lib/outing'
import { useStore } from '../store'

function Segmented<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div className="flex gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`btn flex-1 border-2 ${o.value === value ? 'border-ink bg-ink text-white' : 'border-stone-300 bg-white'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function BatteryBadge({ level, required }: { level: number; required: number }) {
  const ok = level >= required
  return (
    <span className={`rounded-lg px-2 py-1 text-sm font-bold ${ok ? 'bg-green-100 text-ok' : 'bg-red-100 text-danger'}`}>
      🔋 {level} % {ok ? '' : `/ ${required} % requis`}
    </span>
  )
}

function Line({ line }: { line: PackingLine }) {
  const packed = useOuting((s) => !!s.packed[line.item.id])
  const battery = useOuting((s) => s.batteries[line.item.id] ?? 0)
  const togglePacked = useOuting((s) => s.togglePacked)
  const recharge = useOuting((s) => s.recharge)
  const { item, quantity, requiredBattery } = line
  const lowBattery = requiredBattery !== undefined && battery < requiredBattery

  return (
    <li className="flex flex-wrap items-center gap-3 py-2">
      <button
        onClick={() => togglePacked(item.id)}
        aria-pressed={packed}
        className={`flex min-h-12 flex-1 items-center gap-3 rounded-xl px-3 text-left text-lg ${packed ? 'bg-green-50' : ''}`}
      >
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 text-xl ${
            packed ? 'border-ok bg-ok text-white' : 'border-stone-400'
          }`}
        >
          {packed ? '✓' : ''}
        </span>
        <span className={packed ? 'text-stone-500 line-through' : 'font-semibold'}>
          {item.name}
          {(quantity > 1 || item.unit) && (
            <span className="font-bold text-ink no-underline"> · {quantity} {item.unit}</span>
          )}
        </span>
      </button>
      {requiredBattery !== undefined && (
        <div className="flex items-center gap-2">
          <BatteryBadge level={battery} required={requiredBattery} />
          {lowBattery && (
            <button className="btn min-h-10 bg-warn px-3 text-base text-white" onClick={() => recharge(item.id)}>
              Recharger
            </button>
          )}
        </div>
      )}
    </li>
  )
}

export default function Sortie() {
  const { plan, packed, batteries, validatedAt, setPlan, validate, reset } = useOuting()
  const telemetry = useStore((s) => s.telemetry)
  const qrx16 = telemetry?.robots.find((r) => r.id === 'qrx16')
  const hi = telemetry ? heatIndex(telemetry.camp.temperature, telemetry.camp.humidity) : undefined

  const check = checkOuting({ plan, packed, batteries, qrx16Battery: qrx16?.battery, heatIndex: hi })
  const water = check.lines.find((l) => l.item.id === 'eau')
  const packedCount = check.lines.filter((l) => packed[l.item.id]).length
  const canGo = check.blockers.length === 0

  const byCategory = new Map<KitCategory, PackingLine[]>()
  for (const line of check.lines) {
    byCategory.set(line.item.category, [...(byCategory.get(line.item.category) ?? []), line])
  }

  const onValidate = () => {
    validate()
    sendVitals({
      ts: Date.now(),
      note: `Départ en sortie validé : ${plan.days} j, ${plan.difficulty}, ${plan.mode === 'qrx16' ? 'avec QrX16' : 'à pied'}, ${check.totalWeightKg.toFixed(0)} kg`,
    })
  }

  if (validatedAt) {
    return (
      <div className="card flex flex-col items-center gap-4 py-10 text-center">
        <p className="text-6xl">✅</p>
        <h2 className="text-3xl font-extrabold">Sortie validée</h2>
        <p className="text-lg">
          {plan.days} jour{plan.days > 1 ? 's' : ''} · {plan.difficulty} · {plan.mode === 'qrx16' ? 'avec QrX16' : 'à pied'}
          <br />
          Le QG a été prévenu à {new Date(validatedAt).toLocaleTimeString('fr-FR')}.
        </p>
        <button className="btn bg-ink text-white" onClick={reset}>
          Préparer une nouvelle sortie
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 pb-24">
      <section className="card flex flex-col gap-4">
        <h2 className="text-2xl font-extrabold">🎒 Préparer une sortie</h2>
        <div>
          <p className="mb-2 font-bold">Durée</p>
          <div className="flex items-center gap-3">
            <button className="btn border-2 border-stone-300 bg-white text-2xl" onClick={() => setPlan({ days: Math.max(1, plan.days - 1) })}>
              −
            </button>
            <p className="min-w-24 text-center text-3xl font-extrabold">
              {plan.days} j
            </p>
            <button className="btn border-2 border-stone-300 bg-white text-2xl" onClick={() => setPlan({ days: Math.min(10, plan.days + 1) })}>
              +
            </button>
          </div>
        </div>
        <div>
          <p className="mb-2 font-bold">Difficulté</p>
          <Segmented<Difficulty>
            value={plan.difficulty}
            onChange={(difficulty) => setPlan({ difficulty })}
            options={[
              { value: 'facile', label: 'Facile' },
              { value: 'moyenne', label: 'Moyenne' },
              { value: 'difficile', label: 'Difficile' },
            ]}
          />
        </div>
        <div>
          <p className="mb-2 font-bold">Moyen</p>
          <Segmented<TravelMode>
            value={plan.mode}
            onChange={(mode) => setPlan({ mode })}
            options={[
              { value: 'pied', label: '🥾 À pied' },
              { value: 'qrx16', label: '🤖 Avec QrX16' },
            ]}
          />
        </div>
      </section>

      <section className="grid grid-cols-3 gap-3">
        <div className="card">
          <p className="text-sm font-semibold text-stone-500">Eau</p>
          <p className="text-3xl font-extrabold">{water?.quantity ?? 0} L</p>
        </div>
        <div className="card">
          <p className="text-sm font-semibold text-stone-500">Charge</p>
          <p className="text-3xl font-extrabold">{check.totalWeightKg.toFixed(0)} kg</p>
        </div>
        <div className="card">
          <p className="text-sm font-semibold text-stone-500">Dans le sac</p>
          <p className="text-3xl font-extrabold">
            {packedCount}/{check.lines.length}
          </p>
        </div>
      </section>

      {check.warnings.length > 0 && (
        <section className="card border-warn bg-orange-50">
          <h3 className="mb-1 text-lg font-extrabold text-warn">Points de vigilance</h3>
          <ul className="list-disc pl-6 text-lg">
            {check.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </section>
      )}

      {[...byCategory].map(([category, lines]) => (
        <section key={category} className="card">
          <h3 className="text-xl font-extrabold">{CATEGORY_LABEL[category]}</h3>
          <ul className="divide-y divide-stone-200">
            {lines.map((line) => (
              <Line key={line.item.id} line={line} />
            ))}
          </ul>
        </section>
      ))}

      <div className="fixed inset-x-0 bottom-16 border-t-2 border-stone-300 bg-white p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 sm:flex-row sm:items-center">
          <p className={`flex-1 text-lg font-bold ${canGo ? 'text-ok' : 'text-danger'}`}>
            {canGo
              ? '✓ Tout est prêt'
              : `⛔ ${check.blockers.length} point${check.blockers.length > 1 ? 's' : ''} bloquant${check.blockers.length > 1 ? 's' : ''} : ${check.blockers[0]}`}
          </p>
          <button className="btn bg-ok text-white disabled:bg-stone-300 disabled:text-stone-500" disabled={!canGo} onClick={onValidate}>
            Valider le départ
          </button>
        </div>
      </div>
    </div>
  )
}
