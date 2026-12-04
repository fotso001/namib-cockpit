// Prévisions météo : frise horaire sur 48 h (SVG inline) et résumé sur 3 jours.
import type { DailyForecast, HourlyForecast } from '../../shared/types'
import { weatherLabel } from '../lib/weather'

const W = 720
const H = 190
const PLOT_TOP = 18
const PLOT_BOTTOM = 122
const BAR_TOP = 128
const BAR_BOTTOM = 166
const PAD = 10

const hourLabel = (iso: string) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit' })
const dayLabel = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' })

function HourlyChart({ hourly }: { hourly: HourlyForecast[] }) {
  const points = hourly.slice(0, 48)
  if (points.length < 2) return null

  const temps = points.map((h) => h.temperature)
  const min = Math.min(...temps) - 2
  const max = Math.max(...temps) + 2
  const span = Math.max(1, max - min)
  const x = (i: number) => PAD + (i / (points.length - 1)) * (W - PAD * 2)
  const y = (t: number) => PLOT_BOTTOM - ((t - min) / span) * (PLOT_BOTTOM - PLOT_TOP)
  const path = points.map((h, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(h.temperature).toFixed(1)}`).join(' ')
  const barWidth = Math.max(2, (W - PAD * 2) / points.length - 1)

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-48 w-full"
      role="img"
      aria-label={`Frise des températures et des précipitations sur ${points.length} heures`}
    >
      {/* Repères horizontaux */}
      {[0, 0.5, 1].map((f) => (
        <line
          key={f}
          x1={PAD}
          x2={W - PAD}
          y1={PLOT_TOP + f * (PLOT_BOTTOM - PLOT_TOP)}
          y2={PLOT_TOP + f * (PLOT_BOTTOM - PLOT_TOP)}
          className="stroke-stone-200"
          strokeWidth="1"
        />
      ))}

      {/* Barres de probabilité de précipitations */}
      {points.map((h, i) => {
        const height = (Math.max(0, Math.min(100, h.precipProbability)) / 100) * (BAR_BOTTOM - BAR_TOP)
        return (
          <rect
            key={`p-${h.time}`}
            x={x(i) - barWidth / 2}
            y={BAR_BOTTOM - height}
            width={barWidth}
            height={height}
            className="fill-sky-500"
            opacity="0.55"
          />
        )
      })}

      {/* Courbe de température */}
      <path d={path} fill="none" className="stroke-danger" strokeWidth="3" strokeLinejoin="round" />

      {/* Heures d'orage signalées */}
      {points.map((h, i) =>
        h.weatherCode >= 95 ? (
          <circle key={`s-${h.time}`} cx={x(i)} cy={y(h.temperature)} r="5" className="fill-danger" />
        ) : null,
      )}

      {/* Étiquettes toutes les 6 h */}
      {points.map((h, i) =>
        i % 6 === 0 ? (
          <text key={`t-${h.time}`} x={x(i)} y={H - 4} textAnchor="middle" className="fill-stone-600" fontSize="12">
            {hourLabel(h.time)}
          </text>
        ) : null,
      )}

      <text x={PAD} y={PLOT_TOP - 4} className="fill-stone-600" fontSize="12">
        {max.toFixed(0)} °C
      </text>
      <text x={PAD} y={PLOT_BOTTOM + 12} className="fill-stone-600" fontSize="12">
        {min.toFixed(0)} °C
      </text>
    </svg>
  )
}

function HourChip({ hour }: { hour: HourlyForecast }) {
  const { icon, label } = weatherLabel(hour.weatherCode)
  return (
    <li className="flex min-w-20 shrink-0 flex-col items-center rounded-xl border-2 border-stone-200 bg-white px-2 py-2 text-center">
      <span className="text-sm font-bold text-stone-600">{hourLabel(hour.time)}</span>
      <span className="text-2xl" aria-hidden>
        {icon}
      </span>
      <span className="text-lg font-extrabold">{hour.temperature.toFixed(0)}°</span>
      <span className="text-xs font-semibold text-stone-600">💨 {hour.windGusts.toFixed(0)} km/h</span>
      <span className="text-xs font-semibold text-sky-700">💧 {hour.precipProbability.toFixed(0)} %</span>
      <span className="sr-only">{label}</span>
    </li>
  )
}

export default function ForecastStrip({
  hourly,
  daily,
  demo,
  onDemo,
  onReset,
}: {
  hourly: HourlyForecast[]
  daily: DailyForecast[]
  demo: boolean
  onDemo: () => void
  onReset: () => void
}) {
  const nextHours = hourly.slice(0, 24)

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h3 className="text-lg font-extrabold">Prochaines 48 heures</h3>
        <p className="mb-2 text-sm font-semibold text-stone-600">
          Température (rouge), précipitations (bleu). Chaque point rouge signale une heure d'orage.
        </p>
        <HourlyChart hourly={hourly} />
        <ul className="mt-2 flex gap-2 overflow-x-auto pb-2" aria-label="Détail des 24 prochaines heures">
          {nextHours.map((h) => (
            <HourChip key={h.time} hour={h} />
          ))}
        </ul>
      </div>

      <div>
        <h3 className="text-lg font-extrabold">Résumé sur 3 jours</h3>
        <ul className="grid gap-2 sm:grid-cols-3">
          {daily.map((day) => {
            const { icon, label } = weatherLabel(day.weatherCode)
            return (
              <li key={day.date} className="rounded-xl border-2 border-stone-200 bg-white p-3">
                <p className="font-bold capitalize">{dayLabel(day.date)}</p>
                <p className="text-2xl" aria-hidden>
                  {icon}
                </p>
                <p className="text-lg font-extrabold">
                  {day.max.toFixed(0)}° <span className="text-stone-600">/ {day.min.toFixed(0)}°</span>
                </p>
                <p className="text-sm font-semibold text-stone-600">
                  {label} · 💧 {day.precipProbability.toFixed(0)} %
                </p>
              </li>
            )
          })}
        </ul>
      </div>

      <details className="rounded-xl border-2 border-stone-300 bg-stone-50 p-3">
        <summary className="flex min-h-11 cursor-pointer items-center text-lg font-bold">
          🎬 Démo (prévision d'orage)
        </summary>
        <p className="mt-2 text-sm text-stone-600">
          Injecte un orage dans les prochaines heures pour montrer l'alerte et le rapatriement par QrX16.
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <button className="btn flex-1 bg-danger text-white" onClick={onDemo}>
            Injecter une prévision d'orage
          </button>
          <button
            className="btn flex-1 border-2 border-stone-300 bg-white disabled:opacity-50"
            onClick={onReset}
            disabled={!demo}
          >
            Revenir aux prévisions réelles
          </button>
        </div>
      </details>
    </div>
  )
}
