// MODULE 1 : cockpit numérique (météo, carte, capteurs du camp, robots)
import { CircleMarker, MapContainer, TileLayer, Tooltip } from 'react-leaflet'
import { CAMP } from '../../shared/simulator'
import { heatIndex } from '../../shared/rules'
import { useWeather } from '../lib/weather'
import { useStore } from '../store'

function Stat({ label, value, unit }: { label: string; value: number | undefined; unit: string }) {
  return (
    <div className="card">
      <p className="text-sm font-semibold text-stone-500">{label}</p>
      <p className="text-3xl font-extrabold">
        {value === undefined ? '…' : value.toFixed(0)}
        <span className="text-lg font-bold text-stone-500"> {unit}</span>
      </p>
    </div>
  )
}

export default function Cockpit() {
  const telemetry = useStore((s) => s.telemetry)
  const { weather, error } = useWeather(CAMP.lat, CAMP.lng)
  const camp = telemetry?.camp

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
          <p className="text-lg">
            {weather.temperature.toFixed(0)} °C · humidité {weather.humidity} % · vent {weather.windSpeed.toFixed(0)} km/h ·
            UV {weather.uvIndex.toFixed(0)} · aujourd'hui {weather.todayMin.toFixed(0)} / {weather.todayMax.toFixed(0)} °C
          </p>
        ) : (
          !error && <p>Chargement…</p>
        )}
      </section>

      <section className="card p-0 overflow-hidden">
        <MapContainer center={[CAMP.lat, CAMP.lng]} zoom={15} className="h-72 w-full md:h-96">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <CircleMarker center={[CAMP.lat, CAMP.lng]} radius={12} pathOptions={{ color: '#1c1917', fillOpacity: 0.8 }}>
            <Tooltip permanent>Camp</Tooltip>
          </CircleMarker>
          {telemetry?.robots.map((r) => (
            <CircleMarker key={r.id} center={[r.lat, r.lng]} radius={8} pathOptions={{ color: '#c2410c', fillOpacity: 0.9 }}>
              <Tooltip>{r.name}</Tooltip>
            </CircleMarker>
          ))}
        </MapContainer>
      </section>

      <section className="grid gap-3 md:grid-cols-2">
        {telemetry?.robots.map((r) => (
          <div key={r.id} className="card flex items-center justify-between">
            <div>
              <p className="text-xl font-extrabold">{r.name}</p>
              <p className="text-stone-500">
                {r.role} · {r.status}
              </p>
            </div>
            <p className={`text-2xl font-extrabold ${r.battery <= 20 ? 'text-danger' : 'text-ok'}`}>
              🔋 {r.battery.toFixed(0)} %
            </p>
          </div>
        ))}
      </section>
    </div>
  )
}
