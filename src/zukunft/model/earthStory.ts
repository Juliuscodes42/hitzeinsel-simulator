/** Zahlen und Hilfen für „Was passiert mit der Erde?“ als Schritt-Geschichte. */

import { GLOBAL_LAST_YEAR, globalAnomaly, globalSmoothed } from './cityClimate.ts'
import type { WorldResult } from './scenario.ts'
import { WARMING_2024 } from './warming.ts'

/** Die fünf Schritte: gemessen, Grenzen, dein Weg, die anderen Wege, klimaneutral. */
export const EARTH_STEPS = 5
export const EARTH_LAST = EARTH_STEPS - 1

export const CHART_FIRST = 1850
export const CHART_LAST = 2100
/** Senkrechter Bereich der Grafik in °C. */
export const CHART_MIN = -0.3
export const CHART_MAX = 3.4

export type Point = readonly [number, number]

export interface Measured {
  /** Jedes einzelne Jahr. */
  yearly: Point[]
  /** Mittel über elf Jahre. */
  smooth: Point[]
}

let measuredCache: Measured | undefined

/** Gemessene Erwärmung der Erde seit 1850 (HadCRUT5), einmal berechnet. */
export function measuredSeries(): Measured {
  if (!measuredCache) {
    const yearly: Point[] = []
    const smooth: Point[] = []
    for (let year = CHART_FIRST; year <= GLOBAL_LAST_YEAR; year++) {
      yearly.push([year, globalAnomaly(year)])
      smooth.push([year, globalSmoothed(year)])
    }
    measuredCache = { yearly, smooth }
  }
  return measuredCache
}

export interface EarthFacts {
  /** Erwärmung 2100, Bestwert und wahrscheinlicher Bereich. */
  end: number
  low: number
  high: number
  /** Höchster Wert bis 2100 und das Jahr dazu. */
  peak: number
  peakYear: number
  neutralYear: number | null
  /** Ausstoß in Gt CO₂e: heute (erstes Jahr der Rechnung) und 2100. */
  emitNow: number
  emitEnd: number
}

export function earthFacts(r: WorldResult): EarthFacts {
  const last = r.warming[r.warming.length - 1]
  const top = r.warming.reduce((m, p) => (p.best > m.best ? p : m), r.warming[0])
  return {
    end: last.best,
    low: last.low,
    high: last.high,
    peak: top.best,
    peakYear: top.year,
    neutralYear: r.neutralYear,
    emitNow: r.emissions[0]?.total ?? 0,
    emitEnd: r.emissions[r.emissions.length - 1]?.total ?? 0,
  }
}

/** Gibt es einen Gipfel, der deutlich vor 2100 liegt und höher ist als der Endwert? */
export function peaksEarly(f: EarthFacts): boolean {
  return f.peakYear <= 2090 && f.peak - f.end >= 0.05
}

/** Linie eines Wegs: von heute (2024) bis 2100, Bestwerte. */
export function pathLine(r: WorldResult): Point[] {
  const pts: Point[] = r.warming.map((p) => [p.year, p.best])
  return pts[0]?.[0] === 2024 ? pts : [[2024, WARMING_2024], ...pts]
}

/** Wahrscheinlicher Bereich eines Wegs als geschlossene Fläche: oben hin, unten zurück. */
export function bandOutline(r: WorldResult): Point[] {
  const upper: Point[] = r.warming.map((p) => [p.year, p.high])
  const lower: Point[] = r.warming.map((p) => [p.year, p.low])
  return [...upper, ...lower.reverse()]
}

/**
 * Beschriftungen übereinander: Wer zu nah am oberen Nachbarn liegt, rutscht nach unten,
 * bis überall mindestens `gap` Abstand ist. Ragt die unterste über `max` hinaus, wandern alle nach oben.
 * Gibt die neuen Höhen in der ursprünglichen Reihenfolge zurück.
 */
export function spreadLabels(ys: readonly number[], gap: number, max = Infinity): number[] {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y)
  for (let k = 1; k < order.length; k++) order[k].y = Math.max(order[k].y, order[k - 1].y + gap)
  const over = order.length ? order[order.length - 1].y - max : 0
  if (over > 0) for (const o of order) o.y -= over
  const out = new Array<number>(ys.length)
  for (const o of order) out[o.i] = o.y
  return out
}

/** Spanne der Werte für 2100 über mehrere Wege: vom kleinsten bis zum größten. */
export function endRange(results: readonly WorldResult[]): [number, number] {
  const ends = results.map((r) => r.warming[r.warming.length - 1].best)
  return [Math.min(...ends), Math.max(...ends)]
}
