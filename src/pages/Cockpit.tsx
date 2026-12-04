// MODULE 1 : cockpit numérique (météo, carte, capteurs du camp, robots)
import { useEffect, useRef, useState } from 'react'
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip } from 'react-leaflet'
import { CAMP, HELIPAD } from '../../shared/simulator'
import { evaluateForecast, heatIndex } from '../../shared/rules'
import type { HourlyForecast } from '../../shared/types'
import ForecastStrip from '../components/ForecastStrip'
import RobotControl from '../components/RobotControl'
import { raiseAlert } from '../lib/live'
import { useWeather } from '../lib/weather'
import { useStore } from '../store'

const ROBOT_COLOR: Record<string, string> = { qrx16: '#c2410c', ch2019: '#15803d' }

function Stat({ label, value, unit }: { label: string; value: number | undefined; unit: string }) {
  return (
    <div className="card">
      <p className="text-sm font-semibold text-stone-600">{label}</p>
      <p className="text-3xl font-extrabold">
        {value === undefined ? '…' : value.toFixed(0)}
        <span className="text-lg font-bold text-stone-600"> {unit}</span>
      </p>
    </div>
  )
}

/** Prévision d'orage injectée pour la démonstration. */
function buildStormForecast(base: HourlyForecast[]): HourlyForecast[] {
  const now = Date.now()
  if (base.length === 0) {
    return Array.from({ length: 12 }, (_, i) => {
      const storm = i === 1 || i === 2
      return {
        time: new Date(now + i * 3_600_000).toISOString(),
        temperature: 30 + (i % 4),
        windGusts: storm ? 82 : 35,
        precipProbability: storm ? 90 : 10,
        weatherCode: storm ? 95 : 1,
      }
    })
  }
  return base.map((h, i) =>
    i < 3 ? { ...h, weatherCode: 95, windGusts: 82, precipProbability: 90 } : h,
  )
}

export default function Cockpit() {
  const telemetry = useStore((s) => s.telemetry)
  const { weather, error } = useWeather(CAMP.lat, CAMP.lng)
  const [demoForecast, setDemoForecast] = useState<HourlyForecast[] | null>(null)
  const raisedKeys = useRef<Set<string>>(new Set())
  const camp = telemetry?.camp

  const hourly = demoForecast ?? weather?.hourly ?? []

  // Position de l'explorateur : GPS réel si l'on est dans la zone du camp, sinon position simulée.
  const [explorer, setExplorer] = useState({
    lat: CAMP.lat - 0.0012,
    lng: CAMP.lng + 0.0017,
    simulated: true,
  })
  useEffect(() => {
    if (!navigator.geolocation) return
    const watch = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords
        const distanceM = Math.hypot(
          (lat - CAMP.lat) * 111_000,
          (lng - CAMP.lng) * 111_000 * Math.cos((CAMP.lat * Math.PI) / 180),
        )
        // En démo hors du Namib, on garde le point simulé près du camp pour ne pas perdre la carte.
        if (distanceM < 50_000) setExplorer({ lat, lng, simulated: false })
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 60_000 },
    )
    return () => navigator.geolocation.clearWatch(watch)
  }, [])

  // Alerte d'orage / rafales à partir des prévisions horaires (une seule fois par clé).
  useEffect(() => {
    if (hourly.length === 0) return
    for (const draft of evaluateForecast(hourly)) {
      if (raisedKeys.current.has(draft.key)) continue
      raisedKeys.current.add(draft.key)
      raiseAlert(draft)
    }
  }, [hourly])

  return (
    <div className="flex flex-col gap-4">
      <section>
        <h2 className="mb-2 text-lg font-bold">Capteurs du camp (temps réel)</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Stat label="Air" value={camp?.temperature} unit="°C" />
          <Stat label="Sol" value={camp?.groundTemperature} unit="°C" />
          <Stat label="Ressentie" value={camp && heatIndex(camp.temperature, camp.humidity)} unit="°C" />
          <Stat label="Humidité" value={camp?.humidity} unit="%" />
          <Stat label="Vent" value={camp?.windSpeed} unit="km/h" />
        </div>
      </section>

      <section className="card">
        <h2 className="mb-1 text-lg font-bold">Météo réelle : désert du Namib</h2>
        {error && <p className="text-warn">Météo indisponible ({error}). Données du camp uniquement.</p>}
        {weather ? (
          <>
            <p className="text-lg">
              {weather.temperature.toFixed(0)} °C · humidité {weather.humidity} % · vent{' '}
              {weather.windSpeed.toFixed(0)} km/h · UV {weather.uvIndex.toFixed(0)} · aujourd'hui{' '}
              {weather.todayMin.toFixed(0)} / {weather.todayMax.toFixed(0)} °C
            </p>
            <div className="mt-4">
              <ForecastStrip
                hourly={hourly}
                daily={weather.daily}
                demo={demoForecast !== null}
                onDemo={() => setDemoForecast(buildStormForecast(weather.hourly))}
                onReset={() => setDemoForecast(null)}
              />
            </div>
          </>
        ) : (
          !error && <p>Chargement…</p>
        )}
      </section>

      <section className="card p-0 overflow-hidden">
        <h2 className="sr-only">Carte du camp et des robots</h2>
        <MapContainer center={[CAMP.lat, CAMP.lng]} zoom={14} className="h-72 w-full md:h-96">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <CircleMarker center={[CAMP.lat, CAMP.lng]} radius={12} pathOptions={{ color: '#1c1917', fillOpacity: 0.8 }}>
            <Tooltip permanent>Camp</Tooltip>
          </CircleMarker>
          <CircleMarker
            center={[HELIPAD.lat, HELIPAD.lng]}
            radius={10}
            pathOptions={{ color: '#0f766e', fillColor: '#14b8a6', fillOpacity: 0.8 }}
          >
            <Tooltip permanent>Hélisurface</Tooltip>
          </CircleMarker>
          <CircleMarker
            center={[explorer.lat, explorer.lng]}
            radius={7}
            pathOptions={{ color: '#1c1917', fillColor: '#1c1917', fillOpacity: 1 }}
          >
            <Tooltip permanent>Explorateur{explorer.simulated ? ' (simulé)' : ''}</Tooltip>
          </CircleMarker>
          {telemetry?.robots.map((r) => (
            <CircleMarker
              key={r.id}
              center={[r.lat, r.lng]}
              radius={9}
              pathOptions={{ color: ROBOT_COLOR[r.id] ?? '#c2410c', fillOpacity: 0.9 }}
            >
              <Tooltip>{r.name}</Tooltip>
            </CircleMarker>
          ))}
          {telemetry?.robots
            .filter((r) => r.destination)
            .map((r) => (
              <Polyline
                key={`trajet-${r.id}`}
                positions={[
                  [r.lat, r.lng],
                  [r.destination!.lat, r.destination!.lng],
                ]}
                pathOptions={{ color: '#b91c1c', dashArray: '8 8', weight: 3 }}
              >
                <Tooltip>Trajet de {r.name}</Tooltip>
              </Polyline>
            ))}
        </MapContainer>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-bold">🤖 Robots</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {telemetry?.robots.map((r) => (
            <RobotControl key={r.id} robot={r} />
          ))}
        </div>
      </section>
    </div>
  )
}
