import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { notify } from '../src/lib/feedback'
import { formatAgo, useNow } from '../src/lib/useNow'
import { fetchWeather, useWeather, weatherLabel } from '../src/lib/weather'

describe('formatAgo', () => {
  it('formate en secondes, minutes et heures', () => {
    expect(formatAgo(42_000)).toBe('42 s')
    expect(formatAgo(125_000)).toBe('2 min 5 s')
    expect(formatAgo(2 * 3_600_000 + 15 * 60_000)).toBe('2 h 15 min')
  })
})

describe('useNow', () => {
  afterEach(() => vi.useRealTimers())

  it("se met à jour à chaque intervalle", () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useNow(1000))
    const first = result.current
    act(() => vi.advanceTimersByTime(3000))
    expect(result.current - first).toBe(3000)
  })
})

describe('weatherLabel', () => {
  it.each([
    [0, 'Ensoleillé'], [2, 'Peu nuageux'], [3, 'Couvert'], [45, 'Brouillard'], [55, 'Bruine'],
    [63, 'Pluie'], [75, 'Neige'], [81, 'Averses'], [85, 'Averses de neige'], [95, 'Orage'], [90, 'Variable'],
  ])('code %i : %s', (code, label) => {
    expect(weatherLabel(code).label).toBe(label)
  })
})

const openMeteo = () => {
  const now = Date.now()
  const hours = [-3, -0.5, 0.5, 1.5].map((h) => new Date(now + h * 3_600_000).toISOString())
  return {
    current: { temperature_2m: 30, relative_humidity_2m: 12, wind_speed_10m: 20, uv_index: 9 },
    hourly: {
      time: hours,
      temperature_2m: [28, 29, 30, 31],
      wind_gusts_10m: [20, 25, 30, 35],
      precipitation_probability: [0, null, 0, 10],
      weather_code: [0, 0, 1, 95],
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

describe('fetchWeather', () => {
  it('convertit la réponse Open-Meteo et ignore les heures passées', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(openMeteo())))
    const weather = await fetchWeather(-24.7, 15.3)
    expect(weather).toMatchObject({ temperature: 30, humidity: 12, todayMax: 37, todayMin: 18 })
    expect(weather.hourly).toHaveLength(3)
    expect(weather.daily[1].precipProbability).toBe(0)
  })

  it("signale une erreur de l'API", async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 503 }))
    await expect(fetchWeather(0, 0)).rejects.toThrow('Open-Meteo 503')
  })

  it('expose la météo et les erreurs au composant', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(openMeteo())))
    const ok = renderHook(() => useWeather(0, 0))
    await waitFor(() => expect(ok.result.current.weather?.temperature).toBe(30))

    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('hors ligne'))
    const ko = renderHook(() => useWeather(1, 1))
    await waitFor(() => expect(ko.result.current.error).toBe('hors ligne'))
  })
})

describe('notify', () => {
  it('fait vibrer et sonner le téléphone', () => {
    const vibrate = vi.fn()
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })
    const osc = { frequency: { value: 0 }, connect: vi.fn(), start: vi.fn(), stop: vi.fn() }
    vi.stubGlobal('AudioContext', vi.fn(function (this: object) {
      return { createOscillator: () => osc, destination: {}, currentTime: 0 }
    }))
    notify('danger')
    notify('warning')
    expect(vibrate).toHaveBeenCalledTimes(2)
    expect(osc.start).toHaveBeenCalledTimes(2)
    vi.unstubAllGlobals()
  })

  it('reste silencieux si le son est bloqué', () => {
    vi.stubGlobal('AudioContext', vi.fn(() => { throw new Error('bloqué') }))
    expect(() => notify('info')).not.toThrow()
    vi.unstubAllGlobals()
  })
})
