/**
 * Städte: drei Beispielstädte mit fest gespeicherten Daten (laufen ohne Internet)
 * und beliebige Orte in Deutschland über die Ortssuche und das Open-Meteo-Archiv.
 * Die Dienste werden nur auf Knopfdruck gefragt.
 */

import { type CityRecord, type CompactCity, fromCompact, fromOpenMeteo, PAST, PRESENT } from '../model/cityClimate.ts'

export interface CityChoice {
  id: string
  name: string
}

export const EXAMPLE_CITIES: readonly CityChoice[] = [
  { id: 'elmshorn', name: 'Elmshorn' },
  { id: 'berlin', name: 'Berlin' },
  { id: 'muenchen', name: 'München' },
]

export async function loadExampleCity(id: string): Promise<CityRecord> {
  const response = await fetch(`./klima/${id}.json`)
  if (!response.ok) throw new Error(`Daten für ${id} nicht gefunden.`)
  return fromCompact((await response.json()) as CompactCity)
}

export interface CityHit {
  name: string
  /** Längere Beschreibung zur Unterscheidung gleichnamiger Orte. */
  detail: string
  lat: number
  lon: number
}

/** Sucht Städte und Gemeinden in Deutschland (Nominatim, OpenStreetMap). */
export async function searchCities(query: string, signal?: AbortSignal): Promise<CityHit[]> {
  const url = new URL('https://nominatim.openstreetmap.org/search')
  url.searchParams.set('format', 'jsonv2')
  url.searchParams.set('countrycodes', 'de')
  url.searchParams.set('featureType', 'settlement')
  url.searchParams.set('limit', '5')
  url.searchParams.set('q', query)
  const response = await fetch(url, { signal, headers: { 'Accept-Language': 'de' } })
  if (!response.ok) throw new Error(`Ortssuche antwortet mit Fehler ${response.status}.`)
  const hits = (await response.json()) as { name: string; display_name: string; lat: string; lon: string }[]
  return hits.map((hit) => ({
    name: hit.name || hit.display_name.split(',')[0],
    detail: hit.display_name,
    lat: Number(hit.lat),
    lon: Number(hit.lon),
  }))
}

interface ArchiveResponse {
  daily: {
    time: string[]
    temperature_2m_max: (number | null)[]
    temperature_2m_min: (number | null)[]
    precipitation_sum: (number | null)[]
  }
}

async function archive(lat: number, lon: number, from: number, to: number, signal?: AbortSignal) {
  const url = new URL('https://archive-api.open-meteo.com/v1/archive')
  url.searchParams.set('latitude', lat.toFixed(4))
  url.searchParams.set('longitude', lon.toFixed(4))
  url.searchParams.set('start_date', `${from}-01-01`)
  url.searchParams.set('end_date', `${to}-12-31`)
  url.searchParams.set('daily', 'temperature_2m_max,temperature_2m_min,precipitation_sum')
  url.searchParams.set('timezone', 'Europe/Berlin')
  const response = await fetch(url, { signal: AbortSignal.any([AbortSignal.timeout(60_000), ...(signal ? [signal] : [])]) })
  if (!response.ok) throw new Error(`Wetterarchiv antwortet mit Fehler ${response.status}.`)
  return ((await response.json()) as ArchiveResponse).daily
}

const CACHE_PREFIX = 'zukunft-stadt:'

/**
 * Lädt das Wetter 1961–2024 für einen Ort. Einmal geladene Orte bleiben im Browser
 * gespeichert, damit das Archiv nicht mehrfach gefragt wird.
 */
export async function loadLiveCity(hit: CityHit, signal?: AbortSignal): Promise<CityRecord> {
  const key = `${CACHE_PREFIX}${hit.lat.toFixed(3)},${hit.lon.toFixed(3)}`
  try {
    const cached = localStorage.getItem(key)
    if (cached) return fromCompact(JSON.parse(cached) as CompactCity)
  } catch {
    // Speicher nicht verfügbar: neu laden.
  }
  const daily = await archive(hit.lat, hit.lon, PAST.from, PRESENT.to, signal)
  const rec = fromOpenMeteo(hit.name, hit.lat, hit.lon, daily)
  try {
    const compact: CompactCity = {
      name: hit.name,
      lat: hit.lat,
      lon: hit.lon,
      quelle: rec.source,
      start: daily.time[0],
      tmax: daily.temperature_2m_max.map((v) => (v === null ? null : Math.round(v * 10))),
      tmin: daily.temperature_2m_min.map((v) => (v === null ? null : Math.round(v * 10))),
      precip: daily.precipitation_sum.map((v) => (v === null ? null : Math.round(v * 10))),
    }
    localStorage.setItem(key, JSON.stringify(compact))
  } catch {
    // Speicher voll oder gesperrt: dann eben ohne Zwischenspeicher.
  }
  return rec
}
