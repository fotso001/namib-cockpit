import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CAMP, HELIPAD, createSimulator, makeId, type Simulator } from '../shared/simulator'
import type { Alert, Telemetry } from '../shared/types'

describe('makeId', () => {
  it('produit des identifiants différents', () => {
    expect(makeId()).not.toBe(makeId())
  })
})

describe('createSimulator', () => {
  let telemetry: Telemetry[]
  let alerts: Alert[]
  let sim: Simulator

  const last = () => telemetry[telemetry.length - 1]
  const robot = (id: string) => last().robots.find((r) => r.id === id)!

  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(Math, 'random').mockReturnValue(0.5) // ni bruit ni serpent
    telemetry = []
    alerts = []
    sim = createSimulator((t) => telemetry.push(t), (a) => alerts.push(a), 1000)
  })

  afterEach(() => {
    sim.stop()
    vi.useRealTimers()
  })

  it('émet la télémétrie à chaque intervalle', () => {
    expect(telemetry).toHaveLength(1)
    vi.advanceTimersByTime(3000)
    expect(telemetry).toHaveLength(4)
    expect(last().camp.humidity).toBeGreaterThanOrEqual(4)
    expect(last().robots.map((r) => r.id)).toEqual(['qrx16', 'ch2019'])
  })

  it("n'émet pas deux fois la même alerte pendant le délai de répit", () => {
    vi.advanceTimersByTime(5000)
    const keys = alerts.map((a) => a.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('ramène QrX16 vers l’hélisurface puis l’immobilise à l’arrivée', () => {
    sim.command('qrx16', 'return-helipad')
    vi.advanceTimersByTime(1000)
    expect(robot('qrx16')).toMatchObject({ status: 'returning', destination: { lat: HELIPAD.lat, lng: HELIPAD.lng } })
    vi.advanceTimersByTime(200_000)
    expect(robot('qrx16')).toMatchObject({ status: 'idle', lat: HELIPAD.lat, lng: HELIPAD.lng })
  })

  it('applique les autres commandes des robots', () => {
    sim.command('qrx16', 'return-camp')
    sim.command('qrx16', 'follow')
    sim.command('ch2019', 'pause')
    vi.advanceTimersByTime(1000)
    expect(robot('qrx16').status).toBe('following')
    expect(robot('ch2019').status).toBe('idle')

    sim.command('qrx16', 'wait')
    sim.command('ch2019', 'patrol')
    sim.command('inconnu', 'wait')
    vi.advanceTimersByTime(1000)
    expect(robot('qrx16').status).toBe('idle')
    expect(robot('ch2019').status).toBe('patrolling')
    expect(Math.abs(robot('ch2019').lat - CAMP.lat)).toBeLessThan(0.01)
  })

  it('signale un serpent quand CH2019 en détecte un', () => {
    vi.mocked(Math.random).mockReturnValue(0.001)
    vi.advanceTimersByTime(1000)
    expect(alerts.some((a) => a.key === 'snake' && a.level === 'danger')).toBe(true)
  })
})
