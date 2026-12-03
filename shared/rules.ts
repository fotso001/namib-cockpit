// Moteur de règles « aide à la décision ».
// Transforme les données brutes en recommandations pour l'explorateur.
// Ajouter une règle = ajouter un bloc dans evaluateTelemetry().

import type { Alert, Telemetry } from './types'

export type AlertDraft = Omit<Alert, 'id' | 'ts'>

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
