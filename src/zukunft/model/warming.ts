/**
 * Schritt 2 der Kette: Aus den weltweiten Treibhausgasen wird die Erwärmung der Erde.
 *
 * Grundidee (IPCC AR6, Kapitel 5): Die Erwärmung wächst fast genau proportional
 * zur Gesamtmenge an CO₂, die seit Beginn der Industrialisierung ausgestoßen wurde.
 * Der Faktor heißt TCRE: etwa 0,45 °C je 1000 Gt CO₂ (wahrscheinlich 0,27–0,63 °C).
 *
 * Wir rechnen ab heute weiter:
 *   T(t) = T(2024) + TCRE · (Summe der CO₂-Wärme-Äquivalente seit 2025) + Aerosol-Effekt
 *
 * - CO₂, Lachgas und F-Gase bleiben lange in der Luft: Sie zählen mit ihrem GWP100.
 * - Methan baut sich in etwa 12 Jahren ab: Für die Erwärmung zählt vor allem, ob der
 *   Ausstoß steigt oder fällt. Dafür nutzen wir GWP* (Smith et al. 2021).
 * - Schwefel-Aerosole aus Kohle und Öl kühlen. Fallen sie weg, wird es etwas wärmer.
 */

/** Menschengemachte Erwärmung 2024 gegenüber 1850–1900 (Forster et al. 2025, IGCC 2024). */
export const WARMING_2024 = 1.36

/** TCRE in °C je 1000 Gt CO₂: Bestwert und wahrscheinlicher Bereich (IPCC AR6 WGI SPM D.1.1). */
export const TCRE = { best: 0.45, low: 0.27, high: 0.63 } as const

export type TcreCase = keyof typeof TCRE

/** Treibhauspotenzial über 100 Jahre (IPCC AR6 WGI, Tabelle 7.15). */
export const GWP100 = { ch4: 27.9, n2o: 273 } as const

/** GWP*-Faktoren für Methan (Smith et al. 2021): 4,53 · E(t) − 4,25 · E(t − 20). */
export const GWP_STAR = { now: 4.53, past: 4.25, lag: 20 } as const

/**
 * Kühlung durch Aerosole heute in °C (IPCC AR6 WGI SPM A.1.3: andere menschliche
 * Einflüsse, vor allem Aerosole, kühlen um 0,0–0,8 °C, Bestwert 0,4 °C).
 */
export const AEROSOL_COOLING = 0.4

/**
 * Weltweiter Methan-Ausstoß 2004–2024 in Mt CH₄ je Jahr (RCMIP, Verlauf bis 2014,
 * danach Mittel aus 2015 und 2020). Gebraucht für den Rückblick von GWP*.
 */
export const CH4_HISTORY: Readonly<Record<number, number>> = {
  2004: 338.9, 2005: 346.4, 2006: 356.5, 2007: 355.0, 2008: 360.5, 2009: 364.2,
  2010: 370.9, 2011: 372.7, 2012: 380.8, 2013: 381.6, 2014: 387.9, 2015: 388.1,
  2016: 388.1, 2017: 388.1, 2018: 388.1, 2019: 388.1, 2020: 388.1, 2021: 388.5,
  2022: 389.0, 2023: 389.5, 2024: 390.0,
}

/** Ausstoß eines Jahres, aufgeteilt nach Wirkung. */
export interface YearEmissions {
  year: number
  /** CO₂ aus Kohle, Öl, Gas und Zement in Gt. */
  co2Fossil: number
  /** CO₂ aus Wäldern und Böden in Gt (negativ = Aufnahme). */
  co2Land: number
  /** Methan in Mt CH₄. */
  ch4: number
  /** Lachgas und F-Gase in Gt CO₂e (GWP100). */
  longLived: number
  /** Schwefel-Aerosole relativ zu 2024 (1 = so viel wie heute). */
  aerosol: number
}

export interface WarmingPoint {
  year: number
  /** Erwärmung gegenüber 1850–1900 in °C (Bestwert). */
  best: number
  /** Wahrscheinlicher Bereich aus der Unsicherheit des TCRE. */
  low: number
  high: number
}

/** Treibhausgase eines Jahres in Gt CO₂e (GWP100), wie in Emissionsberichten üblich. */
export function totalCo2e(e: YearEmissions): number {
  return e.co2Fossil + e.co2Land + (e.ch4 * GWP100.ch4) / 1000 + e.longLived
}

/** Methan als CO₂-Wärme-Äquivalent nach GWP* in Gt. */
export function methaneWarmingEquivalent(ch4: number, ch4TwentyYearsAgo: number): number {
  return ((GWP_STAR.now * ch4 - GWP_STAR.past * ch4TwentyYearsAgo) * GWP100.ch4) / 1000
}

/**
 * Erwärmung Jahr für Jahr. `path` muss lückenlos ab 2025 aufsteigen.
 * Für jedes Jahr wird der Bestwert und der wahrscheinliche Bereich (TCRE niedrig/hoch) berechnet.
 */
export function simulateWarming(path: readonly YearEmissions[]): WarmingPoint[] {
  const ch4ByYear = new Map<number, number>(
    Object.entries(CH4_HISTORY).map(([year, value]) => [Number(year), value]),
  )
  for (const e of path) ch4ByYear.set(e.year, e.ch4)

  const points: WarmingPoint[] = [{ year: 2024, best: WARMING_2024, low: WARMING_2024, high: WARMING_2024 }]
  let cumulative = 0
  let expectedYear = 2025
  for (const e of path) {
    if (e.year !== expectedYear) throw new Error(`Emissionspfad lückenhaft: ${expectedYear} fehlt.`)
    expectedYear++
    const past = ch4ByYear.get(e.year - GWP_STAR.lag) ?? e.ch4
    cumulative +=
      e.co2Fossil + e.co2Land + e.longLived + methaneWarmingEquivalent(e.ch4, past)
    const aerosol = AEROSOL_COOLING * (1 - e.aerosol)
    const at = (tcre: number) => WARMING_2024 + (tcre * cumulative) / 1000 + aerosol
    // Ist seit 2025 netto CO₂ entnommen worden, liefert der niedrige TCRE die höhere Erwärmung.
    const a = at(TCRE.low)
    const b = at(TCRE.high)
    points.push({ year: e.year, best: at(TCRE.best), low: Math.min(a, b), high: Math.max(a, b) })
  }
  return points
}

/** Mittel der Bestwerte über einen Zeitraum (beide Jahre eingeschlossen). */
export function meanWarming(points: readonly WarmingPoint[], from: number, to: number, key: 'best' | 'low' | 'high' = 'best'): number {
  const inRange = points.filter((p) => p.year >= from && p.year <= to)
  if (inRange.length === 0) throw new Error(`Keine Werte zwischen ${from} und ${to}.`)
  return inRange.reduce((sum, p) => sum + p[key], 0) / inRange.length
}

/** Wert eines Jahres; außerhalb der Reihe wird der nächste Rand genommen. */
export function warmingIn(points: readonly WarmingPoint[], year: number): WarmingPoint {
  const first = points[0]
  const last = points[points.length - 1]
  if (year <= first.year) return first
  if (year >= last.year) return last
  return points[year - first.year]
}
