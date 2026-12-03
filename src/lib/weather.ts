// Météo réelle via Open-Meteo (gratuit, sans clé d'API).
import { useEffect, useState } from 'react'

export interface Weather {
  temperature: number
  humidity: number
  windSpeed: number
  uvIndex: number
  todayMax: number
  todayMin: number
  fetchedAt: number
}

const REFRESH_MS = 10 * 60 * 1000

export async function fetchWeather(lat: number, lng: number): Promise<Weather> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lng),
    current: 'temperature_2m,relative_humidity_2m,wind_speed_10m,uv_index',
    daily: 'temperature_2m_max,temperature_2m_min',
    timezone: 'auto',
    forecast_days: '1',
  })
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`)
  if (!res.ok) throw new Error(`Open-Meteo ${res.status}`)
  const data = await res.json()
  return {
    temperature: data.current.temperature_2m,
    humidity: data.current.relative_humidity_2m,
    windSpeed: data.current.wind_speed_10m,
    uvIndex: data.current.uv_index,
    todayMax: data.daily.temperature_2m_max[0],
    todayMin: data.daily.temperature_2m_min[0],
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
