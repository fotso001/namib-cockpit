// Données partagées par les tests.
import type { Telemetry } from '../shared/types'
import { CAMP, HELIPAD } from '../shared/simulator'

export function openMeteoResponse(now = Date.now()) {
  const hours = [-3, -0.5, 0.5, 1.5].map((h) => new Date(now + h * 3_600_000).toISOString())
  return {
    current: { temperature_2m: 30, relative_humidity_2m: 12, wind_speed_10m: 20, uv_index: 9 },
    hourly: {
      time: hours,
      temperature_2m: [28, 29, 30, 31],
      wind_gusts_10m: [20, 25, 30, 35],
      precipitation_probability: [0, null, 0, 10],
      weather_code: [0, 0, 1, 2],
    },
    daily: {
      time: ['2026-12-04', '2026-12-05', '2026-12-06'],
      temperature_2m_max: [37, 38, 36],
      temperature_2m_min: [18, 19, 17],
      weather_code: [0, 1, 95],
      precipitation_probability_max: [0, null, 40],
    },
  }
}

export const sampleTelemetry: Telemetry = {
  ts: Date.now(),
  camp: { temperature: 44, groundTemperature: 67, humidity: 8, windSpeed: 34 },
  robots: [
    {
      id: 'qrx16', name: 'QrX16', role: 'Mule 4x4', battery: 15, lat: CAMP.lat, lng: CAMP.lng,
      status: 'returning', destination: { lat: HELIPAD.lat, lng: HELIPAD.lng },
    },
    { id: 'ch2019', name: 'CH2019', role: 'Patrouille capteurs', battery: 78, lat: CAMP.lat, lng: CAMP.lng, status: 'patrolling' },
  ],
}
