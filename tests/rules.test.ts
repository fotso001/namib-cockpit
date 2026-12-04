import { describe, expect, it } from 'vitest'
import { evaluateForecast, evaluateTelemetry, heatIndex } from '../shared/rules'
import type { HourlyForecast, Robot, Telemetry } from '../shared/types'

const robot = (patch: Partial<Robot> = {}): Robot => ({
  id: 'qrx16', name: 'QrX16', role: 'Mule 4x4', battery: 90, lat: 0, lng: 0, status: 'idle', ...patch,
})

const telemetry = (camp: Partial<Telemetry['camp']> = {}, robots: Robot[] = [robot()]): Telemetry => ({
  ts: 0,
  camp: { temperature: 25, groundTemperature: 30, humidity: 20, windSpeed: 10, ...camp },
  robots,
})

const hour = (offsetH: number, patch: Partial<HourlyForecast> = {}, now = 0): HourlyForecast => ({
  time: new Date(now + offsetH * 3_600_000).toISOString(),
  temperature: 30,
  windGusts: 20,
  precipProbability: 0,
  weatherCode: 0,
  ...patch,
})

describe('heatIndex', () => {
  it('reste proche de la température par temps doux', () => {
    expect(Math.abs(heatIndex(20, 50) - 20)).toBeLessThan(1)
  })

  it('augmente fortement avec la chaleur humide', () => {
    expect(heatIndex(35, 70)).toBeGreaterThan(45)
  })

  it('corrige vers le bas par air très sec', () => {
    expect(heatIndex(38, 5)).toBeLessThan(38)
  })
})

describe('evaluateTelemetry', () => {
  it("ne lève aucune alerte quand tout est normal", () => {
    expect(evaluateTelemetry(telemetry())).toEqual([])
  })

  it('signale un risque de coup de chaleur au-delà de 41 °C ressentis', () => {
    const alerts = evaluateTelemetry(telemetry({ temperature: 45, humidity: 20 }))
    expect(alerts.map((a) => a.key)).toContain('heat-danger')
    expect(alerts.find((a) => a.key === 'heat-danger')?.level).toBe('danger')
  })

  it('signale une chaleur élevée entre 32 et 41 °C ressentis', () => {
    const alerts = evaluateTelemetry(telemetry({ temperature: 36, humidity: 30 }))
    expect(alerts.map((a) => a.key)).toEqual(['heat-warning'])
  })

  it('signale le vent fort', () => {
    expect(evaluateTelemetry(telemetry({ windSpeed: 55 })).map((a) => a.key)).toEqual(['wind'])
  })

  it("signale la batterie faible d'un robot", () => {
    const alerts = evaluateTelemetry(telemetry({}, [robot({ battery: 15 })]))
    expect(alerts).toHaveLength(1)
    expect(alerts[0]).toMatchObject({ key: 'battery-qrx16', source: 'QrX16' })
  })
})

describe('evaluateForecast', () => {
  const now = Date.parse('2026-12-04T10:00:00Z')

  it('ne renvoie rien sans prévision', () => {
    expect(evaluateForecast([], now)).toEqual([])
  })

  it('détecte un orage dans les 3 prochaines heures', () => {
    const alerts = evaluateForecast([hour(1, { weatherCode: 95 }, now)], now)
    expect(alerts).toHaveLength(1)
    expect(alerts[0]).toMatchObject({ key: 'storm', level: 'danger' })
  })

  it('détecte des rafales supérieures à 60 km/h', () => {
    const alerts = evaluateForecast([hour(2, { windGusts: 75 }, now)], now)
    expect(alerts.map((a) => a.key)).toEqual(['wind-forecast'])
  })

  it('ignore les prévisions passées ou trop lointaines', () => {
    const hourly = [hour(-5, { weatherCode: 99 }, now), hour(8, { windGusts: 90 }, now)]
    expect(evaluateForecast(hourly, now)).toEqual([])
  })
})
