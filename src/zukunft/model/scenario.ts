/**
 * Die ganze Kette für einen Plan: Emissionen → Klimaneutralität → Erwärmung → Stadt.
 */

import {
  type CityMetrics,
  type CityRecord,
  cityMetrics,
  FACTOR_PERIOD,
  germanyFactors,
  PAST,
  PRESENT,
  projectCity,
  type SeasonFactors,
} from './cityClimate.ts'
import { climateNeutralYear, emissionPath, type Plan, totalPath } from './sectors.ts'
import { meanWarming, simulateWarming, type WarmingPoint } from './warming.ts'

export interface WorldResult {
  plan: Plan
  emissions: { year: number; total: number }[]
  warming: WarmingPoint[]
  neutralYear: number | null
  /** Höchste Erwärmung bis 2100 (Bestwert). */
  peak: number
}

export function worldResult(plan: Plan): WorldResult {
  const warming = simulateWarming(emissionPath(plan))
  return {
    plan,
    emissions: totalPath(plan),
    warming,
    neutralYear: climateNeutralYear(plan),
    peak: Math.max(...warming.map((p) => p.best)),
  }
}

/** Die Zeiträume, für die die Stadt gezeigt wird (20-Jahres-Mittel wie beim IPCC). */
export const HORIZONS = [
  { id: '2050', label: 'um 2050', from: 2041, to: 2060 },
  { id: '2100', label: 'um 2100', from: 2081, to: 2100 },
] as const

export type HorizonId = (typeof HORIZONS)[number]['id']

/** Zeitraum um ein beliebiges Jahr (z. B. „wenn du 70 bist“), höchstens bis 2100. */
export function horizonAround(year: number) {
  const to = Math.min(2100, year + 9)
  return { from: to - 19, to }
}

export interface CityFuture {
  /** Erwärmung der Erde im Zeitraum (Bestwert, Bereich). */
  warming: { best: number; low: number; high: number }
  best: CityMetrics
  low: CityMetrics
  high: CityMetrics
}

export interface CityResult {
  past: CityMetrics
  present: CityMetrics
  factors: SeasonFactors
}

let cachedFactors: SeasonFactors | undefined
/** Faktor Deutschland zu Welt, so wie die App ihn nutzt. */
export function appFactors(): SeasonFactors {
  cachedFactors ??= germanyFactors(FACTOR_PERIOD.from, FACTOR_PERIOD.to)
  return cachedFactors
}

export function cityToday(rec: CityRecord): CityResult {
  return {
    past: cityMetrics(rec, PAST.from, PAST.to),
    present: cityMetrics(rec, PRESENT.from, PRESENT.to),
    factors: appFactors(),
  }
}

export function cityFuture(rec: CityRecord, world: WorldResult, from: number, to: number): CityFuture {
  const warming = {
    best: meanWarming(world.warming, from, to, 'best'),
    low: meanWarming(world.warming, from, to, 'low'),
    high: meanWarming(world.warming, from, to, 'high'),
  }
  const factors = appFactors()
  return {
    warming,
    best: projectCity(rec, factors, warming.best),
    low: projectCity(rec, factors, warming.low),
    high: projectCity(rec, factors, warming.high),
  }
}
