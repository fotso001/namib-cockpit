// Moteur de règles « aide à la décision ».
// Transforme les données brutes en recommandations pour l'explorateur.
// Ajouter une règle = ajouter un bloc dans evaluateTelemetry().

import type { AlertDraft, HourlyForecast, Telemetry } from './types'

export type { AlertDraft }

/** Codes WMO d'orage (avec ou sans grêle). */
const STORM_CODES = new Set([95, 96, 97, 98, 99])
/** Rafales annoncées au-delà desquelles on prévient l'explorateur. */
export const GUST_WARNING_KMH = 60
/** Fenêtre de surveillance des prévisions (heures). */
export const FORECAST_HORIZON_H = 3

/** Indice de chaleur (température ressentie) en °C, formule NOAA (Rothfusz). */
export function heatIndex(tempC: number, humidity: number): number {
  const T = (tempC * 9) / 5 + 32
  const rh = humidity
  let hi = 0.5 * (T + 61 + (T - 68) * 1.2 + rh * 0.094)
  if (hi >= 80) {
    hi =
      -42.379 + 2.04901523 * T + 10.14333127 * rh - 0.22475541 * T * rh -
      0.00683783 * T * T - 0.05481717 * rh * rh + 0.00122874 * T * T * rh +
      0.00085282 * T * rh * rh - 0.00000199 * T * T * rh * rh
    if (rh < 13 && T >= 80 && T <= 112) {
      hi -= ((13 - rh) / 4) * Math.sqrt((17 - Math.abs(T - 95)) / 17)
    }
  }
  return ((hi - 32) * 5) / 9
}

export function evaluateTelemetry(t: Telemetry): AlertDraft[] {
  const alerts: AlertDraft[] = []
  const hi = heatIndex(t.camp.temperature, t.camp.humidity)

  if (hi >= 41) {
    alerts.push({
      key: 'heat-danger',
      level: 'danger',
      source: 'Station météo du camp',
      title: 'Risque de coup de chaleur',
      message: `Température ressentie ${hi.toFixed(0)} °C. Reporter toute sortie, s'hydrater et rester à l'ombre.`,
    })
  } else if (hi >= 32) {
    alerts.push({
      key: 'heat-warning',
      level: 'warning',
      source: 'Station météo du camp',
      title: 'Chaleur élevée',
      message: `Température ressentie ${hi.toFixed(0)} °C. Limiter les efforts et boire régulièrement.`,
    })
  }

  if (t.camp.windSpeed >= 50) {
    alerts.push({
      key: 'wind',
      level: 'warning',
      source: 'Station météo du camp',
      title: 'Vent fort',
      message: `Rafales à ${t.camp.windSpeed.toFixed(0)} km/h : risque de tempête de sable, sécuriser le camp.`,
    })
  }

  for (const robot of t.robots) {
    if (robot.battery <= 20) {
      alerts.push({
        key: `battery-${robot.id}`,
        level: 'warning',
        source: robot.name,
        title: `Batterie faible : ${robot.name}`,
        message: `${robot.battery.toFixed(0)} % restants. Prévoir une recharge solaire.`,
      })
    }
  }

  return alerts
}

/**
 * Règle pure sur les prévisions horaires : orage (danger) ou rafales fortes (warning)
 * dans les prochaines heures. Les clés sont stables pour éviter les doublons.
 */
export function evaluateForecast(hourly: HourlyForecast[], now = Date.now()): AlertDraft[] {
  const alerts: AlertDraft[] = []
  const horizon = now + FORECAST_HORIZON_H * 3_600_000
  // On garde l'heure en cours et les suivantes, pas le passé.
  const upcoming = hourly.filter((h) => {
    const t = Date.parse(h.time)
    return t >= now - 30 * 60_000 && t <= horizon
  })
  if (upcoming.length === 0) return alerts

  const storm = upcoming.find((h) => STORM_CODES.has(h.weatherCode))
  const maxGusts = Math.max(...upcoming.map((h) => h.windGusts))
  const when = (h: HourlyForecast) =>
    new Date(h.time).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

  if (storm) {
    alerts.push({
      key: 'storm',
      level: 'danger',
      source: 'Prévisions Open-Meteo',
      title: 'Orage prévu',
      message: `Orage attendu vers ${when(storm)}. Sécuriser le camp, rentrer les panneaux solaires et ne pas sortir.`,
    })
  }
  if (maxGusts > GUST_WARNING_KMH) {
    alerts.push({
      key: 'wind-forecast',
      level: 'warning',
      source: 'Prévisions Open-Meteo',
      title: 'Rafales annoncées',
      message: `Rafales jusqu'à ${maxGusts.toFixed(0)} km/h dans les ${FORECAST_HORIZON_H} prochaines heures. Fixer le matériel léger.`,
    })
  }

  return alerts
}
