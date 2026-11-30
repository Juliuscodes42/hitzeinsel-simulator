/**
 * Schritt 3 der Kette: Was in deiner Stadt passiert.
 *
 * Delta-Methode: Wir nehmen das echte Wetter der Jahre 1995–2024 (ERA5) und verschieben
 * jeden Tag um so viel, wie sich die Stadt bei der zusätzlichen Erwärmung der Erde erwärmt.
 * Wie stark sich Deutschland je Grad Erderwärmung erwärmt, lesen wir für jede Jahreszeit aus
 * der Vergangenheit ab: DWD-Gebietsmittel 1881–2024 gegen die globale Temperatur (HadCRUT5).
 *
 * Grenzen: Die Form der Wetterverteilung bleibt gleich. Werden Extreme stärker als der
 * Mittelwert, unterschätzt die Methode sie. Das prüfen wir mit der Rückrechnung.
 */

import germanyData from '../data/germanySeasons.json'
import globalData from '../data/globalTemperature.json'

/* ---------- Globale Temperatur ---------- */

const GLOBAL_FIRST = globalData.ersterJahrgang
const GLOBAL = globalData.werte

export const GLOBAL_LAST_YEAR = GLOBAL_FIRST + GLOBAL.length - 1

/** Beobachtete globale Erwärmung eines Jahres gegenüber 1850–1900 (HadCRUT5). */
export function globalAnomaly(year: number): number {
  const value = GLOBAL[year - GLOBAL_FIRST]
  if (value === undefined) throw new Error(`Keine globale Temperatur für ${year}.`)
  return value
}

/** Mittel der globalen Erwärmung über einen Zeitraum. */
export function globalMean(from: number, to: number): number {
  let sum = 0
  for (let y = from; y <= to; y++) sum += globalAnomaly(y)
  return sum / (to - from + 1)
}

/** Geglättete globale Erwärmung: Mittel über 11 Jahre (am Rand kürzer). */
export function globalSmoothed(year: number, half = 5): number {
  const from = Math.max(GLOBAL_FIRST, year - half)
  const to = Math.min(GLOBAL_LAST_YEAR, year + half)
  return globalMean(from, to)
}

/* ---------- Tägliche Wetterdaten einer Stadt ---------- */

export interface CityRecord {
  name: string
  lat: number
  lon: number
  source: string
  year: Int16Array
  /** Monat 1–12. */
  month: Uint8Array
  tmax: Float32Array
  tmin: Float32Array
  precip: Float32Array
}

/** Kompaktes Format aus scripts/build-klima-staedte.py (Werte × 10). */
export interface CompactCity {
  name: string
  lat: number
  lon: number
  quelle: string
  start: string
  tmax: (number | null)[]
  tmin: (number | null)[]
  precip: (number | null)[]
}

function calendar(start: string, length: number): { year: Int16Array; month: Uint8Array } {
  const year = new Int16Array(length)
  const month = new Uint8Array(length)
  const [y, m, d] = start.split('-').map(Number)
  const t0 = Date.UTC(y, m - 1, d)
  for (let i = 0; i < length; i++) {
    const date = new Date(t0 + i * 86_400_000)
    year[i] = date.getUTCFullYear()
    month[i] = date.getUTCMonth() + 1
  }
  return { year, month }
}

const toFloat = (values: (number | null)[], scale: number) =>
  Float32Array.from(values, (v) => (v === null ? Number.NaN : v / scale))

export function fromCompact(data: CompactCity): CityRecord {
  return {
    name: data.name,
    lat: data.lat,
    lon: data.lon,
    source: data.quelle,
    ...calendar(data.start, data.tmax.length),
    tmax: toFloat(data.tmax, 10),
    tmin: toFloat(data.tmin, 10),
    precip: toFloat(data.precip, 10),
  }
}

/** Antwort des Open-Meteo-Archivs (daily) in dasselbe Format bringen. */
export function fromOpenMeteo(
  name: string,
  lat: number,
  lon: number,
  daily: {
    time: string[]
    temperature_2m_max: (number | null)[]
    temperature_2m_min: (number | null)[]
    precipitation_sum: (number | null)[]
  },
): CityRecord {
  return {
    name,
    lat,
    lon,
    source: 'Open-Meteo.com, ERA5-Reanalyse (Copernicus/ECMWF), CC BY 4.0',
    ...calendar(daily.time[0], daily.time.length),
    tmax: toFloat(daily.temperature_2m_max, 1),
    tmin: toFloat(daily.temperature_2m_min, 1),
    precip: toFloat(daily.precipitation_sum, 1),
  }
}

/* ---------- Jahreszeiten ---------- */

export type Season = 'winter' | 'fruehling' | 'sommer' | 'herbst'
export const SEASONS: readonly Season[] = ['winter', 'fruehling', 'sommer', 'herbst']

export function seasonOf(month: number): Season {
  if (month === 12 || month <= 2) return 'winter'
  if (month <= 5) return 'fruehling'
  if (month <= 8) return 'sommer'
  return 'herbst'
}

/** Verschiebung je Jahreszeit in °C. */
export type SeasonShift = Record<Season, number>
export const NO_SHIFT: SeasonShift = { winter: 0, fruehling: 0, sommer: 0, herbst: 0 }

/* ---------- Kennzahlen ---------- */

export interface CityMetrics {
  /** Tage mit mindestens 30 °C je Jahr. */
  hotDays: number
  /** Tage mit mindestens 25 °C je Jahr. */
  summerDays: number
  /** Nächte, in denen es nicht unter 20 °C abkühlt, je Jahr. */
  tropicalNights: number
  /** Höchstwert des Jahres, im Mittel. */
  hottestDay: number
  /** Tage mit Frost (Tiefstwert unter 0 °C) je Jahr. */
  frostDays: number
  /** Tage, an denen es den ganzen Tag friert, je Jahr. */
  iceDays: number
  /** Tiefstwert des Jahres, im Mittel. */
  coldestNight: number
  /** Tage mit mindestens 1 mm Niederschlag bei Tagesmittel unter 0 °C (Schnee) je Jahr. */
  snowDays: number
  /** Mitteltemperatur im Sommer (Juni–August). */
  summerMean: number
  /** Mitteltemperatur im Winter (Dezember–Februar). */
  winterMean: number
}

export const METRIC_KEYS = [
  'hotDays',
  'summerDays',
  'tropicalNights',
  'hottestDay',
  'frostDays',
  'iceDays',
  'coldestNight',
  'snowDays',
  'summerMean',
  'winterMean',
] as const satisfies readonly (keyof CityMetrics)[]

/** Kennzahlen für die Jahre from–to, jeder Tag um `shift` seiner Jahreszeit verschoben. */
export function cityMetrics(rec: CityRecord, from: number, to: number, shift: SeasonShift = NO_SHIFT): CityMetrics {
  let hot = 0, summer = 0, tropical = 0, frost = 0, ice = 0, snow = 0
  let summerSum = 0, summerCount = 0, winterSum = 0, winterCount = 0
  const yearMax = new Map<number, number>()
  const yearMin = new Map<number, number>()

  for (let i = 0; i < rec.year.length; i++) {
    const y = rec.year[i]
    if (y < from || y > to) continue
    const season = seasonOf(rec.month[i])
    const d = shift[season]
    const tmax = rec.tmax[i] + d
    const tmin = rec.tmin[i] + d
    if (Number.isNaN(tmax) || Number.isNaN(tmin)) continue
    const mean = (tmax + tmin) / 2

    if (tmax >= 30) hot++
    if (tmax >= 25) summer++
    if (tmin >= 20) tropical++
    if (tmin < 0) frost++
    if (tmax < 0) ice++
    if (rec.precip[i] >= 1 && mean < 0) snow++
    if (season === 'sommer') { summerSum += mean; summerCount++ }
    if (season === 'winter') { winterSum += mean; winterCount++ }
    yearMax.set(y, Math.max(yearMax.get(y) ?? -Infinity, tmax))
    yearMin.set(y, Math.min(yearMin.get(y) ?? Infinity, tmin))
  }

  const years = yearMax.size
  if (years === 0) throw new Error(`Keine Wetterdaten zwischen ${from} und ${to}.`)
  const average = (m: Map<number, number>) => [...m.values()].reduce((a, b) => a + b, 0) / m.size
  return {
    hotDays: hot / years,
    summerDays: summer / years,
    tropicalNights: tropical / years,
    hottestDay: average(yearMax),
    frostDays: frost / years,
    iceDays: ice / years,
    coldestNight: average(yearMin),
    snowDays: snow / years,
    summerMean: summerSum / summerCount,
    winterMean: winterSum / winterCount,
  }
}

/* ---------- Faktor Stadt zu Welt ---------- */

export interface Factor {
  /** °C Erwärmung der Stadt je °C Erwärmung der Erde. */
  slope: number
  /** Standardfehler der Steigung. */
  error: number
}

export type SeasonFactors = Record<Season, Factor>

/** Mitteltemperatur jeder Jahreszeit je Jahr. Der Dezember zählt zum Winter des Folgejahres. */
export function seasonalMeans(rec: CityRecord, from: number, to: number): Record<Season, Map<number, number>> {
  const sums = Object.fromEntries(SEASONS.map((s) => [s, new Map<number, [number, number]>()])) as Record<
    Season,
    Map<number, [number, number]>
  >
  for (let i = 0; i < rec.year.length; i++) {
    const m = rec.month[i]
    const season = seasonOf(m)
    const y = season === 'winter' && m === 12 ? rec.year[i] + 1 : rec.year[i]
    if (y < from || y > to) continue
    const mean = (rec.tmax[i] + rec.tmin[i]) / 2
    if (Number.isNaN(mean)) continue
    const entry = sums[season].get(y) ?? [0, 0]
    entry[0] += mean
    entry[1]++
    sums[season].set(y, entry)
  }
  const result = {} as Record<Season, Map<number, number>>
  for (const s of SEASONS) {
    result[s] = new Map()
    for (const [y, [sum, n]] of sums[s]) if (n >= 80) result[s].set(y, sum / n)
  }
  return result
}

/** Lineare Regression y = a + b·x, mit Standardfehler von b. */
export function regression(xs: readonly number[], ys: readonly number[]): Factor {
  const n = xs.length
  if (n < 3) throw new Error('Zu wenige Jahre für eine Regression.')
  const mx = xs.reduce((a, b) => a + b, 0) / n
  const my = ys.reduce((a, b) => a + b, 0) / n
  let sxx = 0, sxy = 0
  for (let i = 0; i < n; i++) {
    sxx += (xs[i] - mx) ** 2
    sxy += (xs[i] - mx) * (ys[i] - my)
  }
  const slope = sxy / sxx
  let residual = 0
  for (let i = 0; i < n; i++) residual += (ys[i] - my - slope * (xs[i] - mx)) ** 2
  return { slope, error: Math.sqrt(residual / (n - 2) / sxx) }
}

/**
 * Wie stark sich Deutschland je Grad Erderwärmung erwärmt hat, je Jahreszeit:
 * Regression der DWD-Gebietsmittel auf die geglättete globale Temperatur.
 * Eine einzelne Stadt ist dafür zu verrauscht; die Deutschland-Reihe reicht bis 1881 zurück.
 */
export function germanyFactors(from: number, to: number): SeasonFactors {
  const result = {} as SeasonFactors
  for (const s of SEASONS) {
    const rows = (germanyData.jahreszeiten[s] as [number, number][]).filter(
      ([y]) => y >= from && y <= Math.min(to, GLOBAL_LAST_YEAR),
    )
    result[s] = regression(
      rows.map(([y]) => globalSmoothed(y)),
      rows.map(([, t]) => t),
    )
  }
  return result
}

/** Verschiebung je Jahreszeit für eine Änderung der Erderwärmung um `globalChange` °C. */
export function shiftFor(factors: SeasonFactors, globalChange: number): SeasonShift {
  return {
    winter: factors.winter.slope * globalChange,
    fruehling: factors.fruehling.slope * globalChange,
    sommer: factors.sommer.slope * globalChange,
    herbst: factors.herbst.slope * globalChange,
  }
}

/* ---------- Zeiträume ---------- */

/** „Früher“: klimatologische Bezugsperiode der WMO. */
export const PAST = { from: 1961, to: 1990 } as const
/** „Heute“: die letzten 30 vollständigen Jahre der Daten. */
export const PRESENT = { from: 1995, to: 2024 } as const
/** Zeitraum, aus dem der Faktor Deutschland zu Welt gelesen wird. */
export const FACTOR_PERIOD = { from: 1881, to: 2024 } as const

/** Die Stadt bei einer bestimmten Erderwärmung (°C gegenüber 1850–1900). */
export function projectCity(rec: CityRecord, factors: SeasonFactors, warming: number): CityMetrics {
  const change = warming - globalMean(PRESENT.from, PRESENT.to)
  return cityMetrics(rec, PRESENT.from, PRESENT.to, shiftFor(factors, change))
}

/* ---------- Rückrechnung ---------- */

export interface HindcastVariant {
  /** Verschiebung je Jahreszeit, die auf 1961–1990 angewendet wurde. */
  shift: SeasonShift
  predicted: CityMetrics
}

export interface Hindcast {
  globalChange: number
  observed: CityMetrics
  /** Was herauskäme, wenn sich nichts geändert hätte. */
  unchanged: CityMetrics
  /**
   * Prüft nur die Delta-Methode: verschoben um die tatsächlich gemessene Erwärmung der
   * Stadt je Jahreszeit. Abweichungen zeigen, dass sich die Extreme anders ändern als der Mittelwert.
   */
  perfect: HindcastVariant
  /** Echte Vorhersage: Faktor nur aus 1881–1994, die Prüfjahre fließen nicht ein. */
  outOfSample: HindcastVariant
  /** Mit dem Faktor, den die App nutzt (1881–2024). */
  app: HindcastVariant
}

/** Test an der Vergangenheit: Aus dem Wetter 1961–1990 sagen wir 1995–2024 vorher. */
export function hindcast(rec: CityRecord): Hindcast {
  const globalChange = globalMean(PRESENT.from, PRESENT.to) - globalMean(PAST.from, PAST.to)
  const variant = (shift: SeasonShift): HindcastVariant => ({
    shift,
    predicted: cityMetrics(rec, PAST.from, PAST.to, shift),
  })
  const means = seasonalMeans(rec, PAST.from, PRESENT.to)
  const measured = {} as SeasonShift
  for (const s of SEASONS) {
    const avg = (from: number, to: number) => {
      const values = [...means[s]].filter(([y]) => y >= from && y <= to).map(([, t]) => t)
      return values.reduce((a, b) => a + b, 0) / values.length
    }
    measured[s] = avg(PRESENT.from, PRESENT.to) - avg(PAST.from, PAST.to)
  }
  return {
    globalChange,
    observed: cityMetrics(rec, PRESENT.from, PRESENT.to),
    unchanged: cityMetrics(rec, PAST.from, PAST.to),
    perfect: variant(measured),
    outOfSample: variant(shiftFor(germanyFactors(FACTOR_PERIOD.from, PRESENT.from - 1), globalChange)),
    app: variant(shiftFor(germanyFactors(FACTOR_PERIOD.from, FACTOR_PERIOD.to), globalChange)),
  }
}
