// MODULE 5 : tâches et protocoles de mission (planification, suivi, conformité)
import { useEffect, useState } from 'react'
import {
  CATEGORY_LABEL,
  PROTOCOLS,
  SLOT_LABEL,
  complianceRate,
  frequencyLabel,
  isOutOfRange,
  lastCompletion,
  missionStatus,
  nextDue,
  rangeLabel,
  startOfDay,
  type MissionStatus,
  type Protocol,
  type ProtocolStep,
} from '../../shared/missions'
import { useMissionNow, useMissions } from '../lib/missions'

const STATUS_ORDER: MissionStatus[] = ['en_retard', 'a_faire', 'fait']

const STATUS_STYLE: Record<MissionStatus, { title: string; badge: string; border: string }> = {
  en_retard: { title: '⛔ En retard', badge: 'bg-danger text-white', border: 'border-danger' },
  a_faire: { title: '⏳ À faire', badge: 'bg-orange-100 text-warn', border: 'border-stone-300' },
  fait: { title: '✓ Fait', badge: 'bg-green-100 text-ok', border: 'border-ok' },
}

const time = (ts: number) => new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

function dayLabel(ts: number, now: number): string {
  const diff = Math.round((startOfDay(ts) - startOfDay(now)) / (24 * 60 * 60 * 1000))
  if (diff === 0) return "aujourd'hui"
  if (diff === 1) return 'demain'
  if (diff === -1) return 'hier'
  return new Date(ts).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
}

/** Convertit la saisie (virgule ou point) en nombre ; undefined si vide ou invalide */
function parseValue(raw: string | undefined): number | undefined {
  if (raw === undefined || raw.trim() === '') return undefined
  const n = Number(raw.replace(',', '.'))
  return Number.isFinite(n) ? n : undefined
}

function complianceColor(rate: number | null): string {
  if (rate === null) return 'bg-stone-200 text-ink'
  if (rate >= 90) return 'bg-ok text-white'
  if (rate >= 70) return 'bg-warn text-white'
  return 'bg-danger text-white'
}

function TaskCard({ protocol, status, now, onOpen }: { protocol: Protocol; status: MissionStatus; now: number; onOpen: () => void }) {
  const history = useMissions((s) => s.history)
  const missionStart = useMissions((s) => s.missionStart)
  const due = nextDue(protocol, history, missionStart, now)
  const last = lastCompletion(protocol.id, history)
  const style = STATUS_STYLE[status]

  const detail =
    status === 'fait'
      ? `Fait ${last ? `${dayLabel(last.ts, now)} à ${time(last.ts)}` : ''} · prochain ${dayLabel(due, now)}`
      : status === 'en_retard'
        ? `Prévu avant ${time(due)} ${dayLabel(due, now)}`
        : `Avant ${time(due)}`

  return (
    <button
      onClick={onOpen}
      className={`flex w-full items-center gap-3 rounded-2xl border-2 bg-white p-4 text-left shadow-sm active:scale-[0.98] ${style.border}`}
    >
      <div className="flex-1">
        <p className="text-sm font-semibold text-stone-500">
          {CATEGORY_LABEL[protocol.category]} · {SLOT_LABEL[protocol.slot]} · {protocol.durationMin} min
        </p>
        <p className="text-xl font-extrabold">{protocol.title}</p>
        <p className={`font-semibold ${status === 'en_retard' ? 'text-danger' : 'text-stone-600'}`}>{detail}</p>
        {status === 'fait' && last && last.anomalies.length > 0 && (
          <p className="font-bold text-warn">⚠ {last.anomalies.length} mesure{last.anomalies.length > 1 ? 's' : ''} hors plage</p>
        )}
      </div>
      <span className={`shrink-0 rounded-lg px-3 py-1 text-sm font-bold ${style.badge}`}>{style.title}</span>
    </button>
  )
}

function StepRow({
  step,
  checked,
  raw,
  onToggle,
  onInput,
}: {
  step: ProtocolStep
  checked: boolean
  raw: string | undefined
  onToggle: () => void
  onInput: (raw: string) => void
}) {
  if (!step.measure) {
    return (
      <li>
        <button
          onClick={onToggle}
          aria-pressed={checked}
          className={`flex min-h-14 w-full items-center gap-3 rounded-xl px-3 text-left text-lg ${checked ? 'bg-green-50' : ''}`}
        >
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 text-xl ${
              checked ? 'border-ok bg-ok text-white' : 'border-stone-400'
            }`}
          >
            {checked ? '✓' : ''}
          </span>
          <span className={checked ? 'text-stone-500 line-through' : 'font-semibold'}>{step.label}</span>
        </button>
      </li>
    )
  }

  const value = parseValue(raw)
  const out = value !== undefined && isOutOfRange(step.measure, value)
  const range = rangeLabel(step.measure)
  const inputId = `mesure-${step.id}`

  return (
    <li className="flex flex-col gap-1 px-3 py-2">
      <label htmlFor={inputId} className="text-lg font-semibold">
        {value !== undefined ? (out ? '⚠️ ' : '✓ ') : ''}
        {step.label}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={inputId}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={raw ?? ''}
          onChange={(e) => onInput(e.target.value)}
          aria-invalid={out}
          className={`min-h-14 w-40 rounded-xl border-2 px-3 text-2xl font-extrabold ${
            out ? 'border-danger bg-red-50 text-danger' : value !== undefined ? 'border-ok' : 'border-stone-400'
          }`}
        />
        <span className="text-xl font-bold">{step.measure.unit}</span>
      </div>
      {range && (
        <p className={out ? 'font-bold text-danger' : 'text-stone-500'}>
          {out ? 'Hors plage, normal : ' : 'Normal : '}
          {range}
        </p>
      )}
    </li>
  )
}

function ProtocolRunner({ protocol, now, onClose }: { protocol: Protocol; now: number; onClose: (done: boolean) => void }) {
  const complete = useMissions((s) => s.complete)
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [raw, setRaw] = useState<Record<string, string>>({})

  const isStepDone = (step: ProtocolStep) => (step.measure ? parseValue(raw[step.id]) !== undefined : !!checked[step.id])
  const doneCount = protocol.steps.filter(isStepDone).length
  const allDone = doneCount === protocol.steps.length

  const finish = () => {
    if (!allDone) return
    const values: Record<string, number> = {}
    for (const step of protocol.steps) {
      const v = parseValue(raw[step.id])
      if (step.measure && v !== undefined) values[step.id] = v
    }
    complete(protocol, values, now)
    onClose(true)
  }

  return (
    <div className="flex flex-col gap-4 pb-40">
      <section className="card flex flex-col gap-1">
        <p className="text-sm font-semibold text-stone-500">
          {CATEGORY_LABEL[protocol.category]} · {frequencyLabel(protocol.frequency)} · {protocol.durationMin} min
        </p>
        <h2 className="text-2xl font-extrabold">{protocol.title}</h2>
        <p className="text-lg font-bold">
          Étapes : {doneCount}/{protocol.steps.length}
        </p>
      </section>

      <section className="card">
        <ol className="divide-y divide-stone-200">
          {protocol.steps.map((step) => (
            <StepRow
              key={step.id}
              step={step}
              checked={!!checked[step.id]}
              raw={raw[step.id]}
              onToggle={() => setChecked((c) => ({ ...c, [step.id]: !c[step.id] }))}
              onInput={(value) => setRaw((r) => ({ ...r, [step.id]: value }))}
            />
          ))}
        </ol>
      </section>

      <div className="fixed inset-x-0 bottom-16 border-t-2 border-stone-300 bg-white p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-5xl gap-2">
          <button className="btn border-2 border-stone-300 bg-white" onClick={() => onClose(false)}>
            Annuler
          </button>
          <button
            className="btn flex-1 bg-ok text-white disabled:bg-stone-300 disabled:text-stone-500"
            disabled={!allDone}
            onClick={finish}
          >
            {allDone ? 'Terminer' : `Terminer (${protocol.steps.length - doneCount} restante${protocol.steps.length - doneCount > 1 ? 's' : ''})`}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Missions() {
  const now = useMissionNow()
  const { history, missionStart, clockOffsetMs, checkLate, advanceDay, resetClock, resetHistory } = useMissions()
  const [openId, setOpenId] = useState<string | null>(null)
  const [sentAt, setSentAt] = useState<number | null>(null)

  // Une tâche qui passe en retard prévient le QG une seule fois
  useEffect(() => {
    checkLate(now)
  }, [now, checkLate])

  const open = PROTOCOLS.find((p) => p.id === openId)
  if (open) {
    return (
      <ProtocolRunner
        key={open.id}
        protocol={open}
        now={now}
        onClose={(done) => {
          setOpenId(null)
          if (done) setSentAt(Date.now())
        }}
      />
    )
  }

  const tasks = PROTOCOLS.map((protocol) => ({ protocol, status: missionStatus(protocol, history, missionStart, now) }))
  const sorted = STATUS_ORDER.flatMap((status) =>
    tasks
      .filter((t) => t.status === status)
      .sort((a, b) => nextDue(a.protocol, history, missionStart, now) - nextDue(b.protocol, history, missionStart, now)),
  )
  const count = (status: MissionStatus) => tasks.filter((t) => t.status === status).length
  const rate = complianceRate(PROTOCOLS, history, missionStart, now)
  const missionDay = Math.round((startOfDay(now) - missionStart) / (24 * 60 * 60 * 1000)) + 1

  return (
    <div className="flex flex-col gap-4">
      <section className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 ${complianceColor(rate)}`}>
        <div>
          <p className="text-sm font-semibold uppercase opacity-90">Conformité 7 jours</p>
          <p className="text-4xl font-extrabold">{rate === null ? '–' : `${rate} %`}</p>
        </div>
        <p className="text-lg font-bold">
          Jour {missionDay}/121
          <br />
          {count('en_retard')} en retard · {count('a_faire')} à faire · {count('fait')} faites
        </p>
      </section>

      {sentAt && Date.now() - sentAt < 8000 && (
        <p role="status" className="card border-ok bg-green-50 text-lg font-bold text-ok">
          ✓ Protocole terminé, rapport envoyé au QG.
        </p>
      )}

      {clockOffsetMs > 0 && (
        <p className="card border-warn bg-orange-50 text-lg font-bold text-warn">
          🎬 Horloge de démo : {new Date(now).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}{' '}
          {time(now)}
        </p>
      )}

      <h2 className="text-2xl font-extrabold">✅ Aujourd'hui</h2>
      <div className="flex flex-col gap-3">
        {sorted.map(({ protocol, status }) => (
          <TaskCard key={protocol.id} protocol={protocol} status={status} now={now} onOpen={() => setOpenId(protocol.id)} />
        ))}
      </div>

      <details className="card">
        <summary className="cursor-pointer text-lg font-bold">🎬 Démo (simulations)</summary>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <button className="btn border-2 border-stone-300 bg-white" onClick={advanceDay}>
            Avancer d'un jour
          </button>
          <button className="btn border-2 border-stone-300 bg-white disabled:text-stone-400" disabled={clockOffsetMs === 0} onClick={resetClock}>
            Revenir à l'heure réelle
          </button>
          <button className="btn border-2 border-stone-300 bg-white" onClick={resetHistory}>
            Effacer l'historique
          </button>
        </div>
      </details>
    </div>
  )
}
