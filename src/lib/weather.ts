// Météo réelle via Open-Meteo (gratuit, sans clé d'API).
import { useEffect, useState } from 'react'
import type { DailyForecast, HourlyForecast } from '../../shared/types'

export interface Weather {
  temperature: number
  humidity: number
  windSpeed: number
  uvIndex: number
  todayMax: number
  todayMin: number
  /** Prévisions horaires sur 48 h */
  hourly: HourlyForecast[]
  /** Résumé sur 3 jours */
  daily: DailyForecast[]
  fetchedAt: number
}

const REFRESH_MS = 10 * 60 * 1000

/** Libellé court et pictogramme d'un code météo WMO. */
export function weatherLabel(code: number): { icon: string; label: string } {
  if (code === 0) return { icon: '☀️', label: 'Ensoleillé' }
  if (code <= 2) return { icon: '🌤️', label: 'Peu nuageux' }
  if (code === 3) return { icon: '☁️', label: 'Couvert' }
  if (code <= 48) return { icon: '🌫️', label: 'Brouillard' }
  if (code <= 57) return { icon: '🌦️', label: 'Bruine' }
  if (code <= 67) return { icon: '🌧️', label: 'Pluie' }
  if (code <= 77) return { icon: '❄️', label: 'Neige' }
  if (code <= 82) return { icon: '🌦️', label: 'Averses' }
  if (code <= 86) return { icon: '🌨️', label: 'Averses de neige' }
  if (code >= 95) return { icon: '⛈️', label: 'Orage' }
  return { icon: '🌡️', label: 'Variable' }
}

export async function fetchWeather(lat: number, lng: number): Promise<Weather> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lng),
    current: 'temperature_2m,relative_humidity_2m,wind_speed_10m,uv_index',
    hourly: 'temperature_2m,wind_gusts_10m,precipitation_probability,weather_code',
    daily: 'temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max',
    timezone: 'auto',
    forecast_days: '3',
  })
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`)
  if (!res.ok) throw new Error(`Open-Meteo ${res.status}`)
  const data = await res.json()

  const now = Date.now()
  const hourly: HourlyForecast[] = (data.hourly.time as string[])
    .map((time, i) => ({
      time,
      temperature: data.hourly.temperature_2m[i],
      windGusts: data.hourly.wind_gusts_10m[i],
      precipProbability: data.hourly.precipitation_probability[i] ?? 0,
      weatherCode: data.hourly.weather_code[i],
    }))
    .filter((h) => Date.parse(h.time) >= now - 3_600_000)
    .slice(0, 48)

  const daily: DailyForecast[] = (data.daily.time as string[]).slice(0, 3).map((date, i) => ({
    date,
    min: data.daily.temperature_2m_min[i],
    max: data.daily.temperature_2m_max[i],
    weatherCode: data.daily.weather_code[i],
    precipProbability: data.daily.precipitation_probability_max[i] ?? 0,
  }))

  return {
    temperature: data.current.temperature_2m,
    humidity: data.current.relative_humidity_2m,
    windSpeed: data.current.wind_speed_10m,
    uvIndex: data.current.uv_index,
    todayMax: daily[0]?.max ?? data.daily.temperature_2m_max[0],
    todayMin: daily[0]?.min ?? data.daily.temperature_2m_min[0],
    hourly,
    daily,
    fetchedAt: Date.now(),
  }
}

export function useWeather(lat: number, lng: number) {
  const [weather, setWeather] = useState<Weather | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const load = () =>
      fetchWeather(lat, lng)
        .then((w) => !cancelled && (setWeather(w), setError(null)))
        .catch((e: Error) => !cancelled && setError(e.message))
    load()
    const id = setInterval(load, REFRESH_MS)
    return () => {
      cancelled = true
      clearInterval(id)
    }
  }, [lat, lng])

  return { weather, error }
}
