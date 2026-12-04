/**
 * Schritt 1 der Kette: Was die Welt tut.
 *
 * Die weltweiten Treibhausgase (57,7 Gt CO₂e im Jahr 2024, UNEP Emissions Gap Report 2025)
 * sind auf Bereiche verteilt. Für jeden Bereich wählt man ein Zieljahr. Bis dahin sinkt der
 * Ausstoß gleichmäßig auf einen Rest, der sich kaum vermeiden lässt (z. B. Methan von Kühen).
 * Ohne Zieljahr geht es weiter wie bisher: langsam fallend um 0,5 % im Jahr.
 *
 * Anteile nach UNEP Emissions Gap Report 2024 (Abbildung ES.2), gerundet. Die Aufteilung
 * auf die Gase ist unsere Schätzung aus dem Global Methane Budget und dem Global Carbon Budget.
 */

import { GWP100, type YearEmissions } from './warming.ts'

export const TOTAL_2024 = 57.7 // Gt CO₂e
export const START_YEAR = 2025
export const END_YEAR = 2100
/** Trend „weiter wie bisher“: −0,5 % je Jahr (in etwa der Weg der heutigen Politik). */
export const CURRENT_TREND = -0.005

export type SectorId =
  | 'strom'
  | 'verkehr'
  | 'industrie'
  | 'gebaeude'
  | 'foerderung'
  | 'landwirtschaft'
  | 'wald'
  | 'abfall'

export interface Sector {
  id: SectorId
  name: string
  /** Was „umgestellt“ in diesem Bereich bedeutet. */
  measure: string
  /** Anteil an allen Treibhausgasen 2024. */
  share: number
  /** Zusammensetzung des Ausstoßes (Anteile an den CO₂e des Bereichs, Summe 1). */
  gases: { co2Fossil: number; co2Land: number; ch4: number; longLived: number }
  /** Was nach dem Umbau bleibt, als Anteil von heute (negativ = nimmt CO₂ auf). */
  residual: number
}

export const SECTORS: readonly Sector[] = [
  {
    id: 'strom',
    name: 'Strom',
    measure: 'Kohle- und Gaskraftwerke durch Sonne, Wind und Speicher ersetzen',
    share: 0.26,
    gases: { co2Fossil: 1, co2Land: 0, ch4: 0, longLived: 0 },
    residual: 0.02,
  },
  {
    id: 'verkehr',
    name: 'Verkehr',
    measure: 'Elektroautos, Bahn und Bus; Schiffe und Flugzeuge mit neuen Treibstoffen',
    share: 0.15,
    gases: { co2Fossil: 1, co2Land: 0, ch4: 0, longLived: 0 },
    residual: 0.05,
  },
  {
    id: 'industrie',
    name: 'Industrie',
    measure: 'Stahl mit Wasserstoff, neuer Zement, Wärme aus Strom',
    share: 0.2,
    gases: { co2Fossil: 0.9, co2Land: 0, ch4: 0, longLived: 0.1 },
    residual: 0.1,
  },
  {
    id: 'gebaeude',
    name: 'Heizen',
    measure: 'Wärmepumpen und Fernwärme statt Öl- und Gasheizung, Häuser dämmen',
    share: 0.06,
    gases: { co2Fossil: 1, co2Land: 0, ch4: 0, longLived: 0 },
    residual: 0.02,
  },
  {
    id: 'foerderung',
    name: 'Öl, Gas und Kohle fördern',
    measure: 'Förderung von Öl, Gas und Kohle beenden, bis dahin Lecks an Gasleitungen und Bohrstellen schließen',
    share: 0.1,
    gases: { co2Fossil: 0.35, co2Land: 0, ch4: 0.65, longLived: 0 },
    residual: 0.05,
  },
  {
    id: 'landwirtschaft',
    name: 'Landwirtschaft und Essen',
    measure: 'weniger Fleisch und Milch, sparsamer düngen, Reis anders anbauen',
    share: 0.11,
    gases: { co2Fossil: 0, co2Land: 0, ch4: 0.6, longLived: 0.4 },
    residual: 0.6,
  },
  {
    id: 'wald',
    name: 'Wälder und Böden',
    measure: 'Abholzung stoppen, Wälder und Moore wiederherstellen',
    share: 0.08,
    gases: { co2Fossil: 0, co2Land: 1, ch4: 0, longLived: 0 },
    residual: -0.6,
  },
  {
    id: 'abfall',
    name: 'Abfall',
    measure: 'Methan aus Deponien auffangen, weniger Müll deponieren',
    share: 0.04,
    gases: { co2Fossil: 0, co2Land: 0, ch4: 0.9, longLived: 0.1 },
    residual: 0.2,
  },
]

/**
 * CO₂ technisch aus der Luft holen und speichern (Gt je Jahr, wenn voll ausgebaut).
 * Ohne Entnahme bleibt ein Rest (vor allem aus der Landwirtschaft), und die Welt wird nie
 * ganz klimaneutral. Die IPCC-Pfade für 1,5–2 °C rechnen mit mehreren Gt je Jahr.
 */
export const REMOVAL_LEVELS = [0, 4, 6, 8] as const
export type RemovalLevel = (typeof REMOVAL_LEVELS)[number]

/** Zieljahr je Bereich; null = weiter wie bisher. */
export type TargetYears = Record<SectorId, number | null>

export interface Plan {
  targets: TargetYears
  /** Gt CO₂ je Jahr, die ab dem Jahr `removalYear` aus der Luft geholt werden. */
  removal: RemovalLevel
  removalYear: number
}

export interface Level {
  id: string
  name: string
  description: string
  plan: Plan
}

const allSectors = (year: number | null, overrides: Partial<TargetYears> = {}): TargetYears => ({
  strom: year,
  verkehr: year,
  industrie: year,
  gebaeude: year,
  foerderung: year,
  landwirtschaft: year,
  wald: year,
  abfall: year,
  ...overrides,
})

/**
 * Die vier Stufen. Wie warm es damit wird, steht bewusst nicht im Namen:
 * Das rechnet die App aus.
 */
export const LEVELS: readonly Level[] = [
  {
    id: 'weiter',
    name: 'Weiter wie bisher',
    description:
      'Die Welt macht weiter wie heute. Kohle, Öl und Gas bleiben die wichtigsten Energiequellen, Solar- und Windparks kommen nur langsam dazu. Der Ausstoß sinkt um etwa 0,5 % pro Jahr.',
    plan: { targets: allSectors(null), removal: 0, removalYear: 2060 },
  },
  {
    id: 'zusagen',
    name: 'Versprechen gehalten',
    description:
      'Alle Länder halten, was sie versprochen haben: Strom kommt bis 2050 aus Sonne, Wind und Wasser, Autos und Heizungen sind bis 2060 umgestellt.',
    plan: {
      targets: allSectors(2060, { strom: 2050, foerderung: 2050, wald: 2050, industrie: 2065, landwirtschaft: 2070 }),
      removal: 4,
      removalYear: 2070,
    },
  },
  {
    id: 'schnell',
    name: 'Schneller Umbau',
    description:
      'Die Welt beeilt sich: Ab 2040 kommt Strom nur noch aus erneuerbaren Energien. Heizungen und Autos folgen bis 2050, die Industrie bis 2055.',
    plan: {
      targets: allSectors(2050, { strom: 2040, foerderung: 2040, wald: 2040, gebaeude: 2045, industrie: 2055, landwirtschaft: 2060 }),
      removal: 6,
      removalYear: 2060,
    },
  },
  {
    id: 'sofort',
    name: 'Alles sofort',
    description:
      'Die Welt baut so schnell um, wie es technisch denkbar ist: Ab 2035 ist der Strom sauber, Verkehr und Heizen ab 2040, sogar die Industrie bis 2045.',
    plan: {
      targets: allSectors(2040, { strom: 2035, foerderung: 2035, wald: 2035, industrie: 2045, landwirtschaft: 2050 }),
      removal: 8,
      removalYear: 2050,
    },
  },
]

/** Ausstoß eines Bereichs in einem Jahr in Gt CO₂e (Faktor gegenüber 2024 × Anteil). */
export function sectorFactor(target: number | null, residual: number, year: number): number {
  const years = year - 2024
  if (target === null) return Math.pow(1 + CURRENT_TREND, years)
  if (year >= target) return residual
  const progress = years / (target - 2024)
  return 1 + (residual - 1) * progress
}

/** Ausbau der CO₂-Entnahme: gleichmäßig ab 2030 bis zum Zieljahr. */
export function removalIn(plan: Plan, year: number): number {
  const start = 2030
  if (plan.removal === 0 || year <= start) return 0
  if (year >= plan.removalYear) return plan.removal
  return (plan.removal * (year - start)) / (plan.removalYear - start)
}

/** Der Emissionspfad 2025–2100, aufgeteilt nach Gasen, für die Rechenkette. */
export function emissionPath(plan: Plan): YearEmissions[] {
  const fossilToday = SECTORS.reduce((sum, s) => sum + s.share * s.gases.co2Fossil, 0)
  const path: YearEmissions[] = []
  for (let year = START_YEAR; year <= END_YEAR; year++) {
    let co2Fossil = 0
    let co2Land = 0
    let ch4Co2e = 0
    let longLived = 0
    for (const s of SECTORS) {
      const amount = TOTAL_2024 * s.share * sectorFactor(plan.targets[s.id], s.residual, year)
      co2Fossil += amount * s.gases.co2Fossil
      co2Land += amount * s.gases.co2Land
      ch4Co2e += amount * s.gases.ch4
      longLived += amount * s.gases.longLived
    }
    path.push({
      year,
      co2Fossil,
      co2Land: co2Land - removalIn(plan, year),
      ch4: (ch4Co2e * 1000) / GWP100.ch4,
      longLived,
      // Schwefel-Aerosole entstehen beim Verbrennen von Kohle und Öl.
      aerosol: co2Fossil / (TOTAL_2024 * fossilToday),
    })
  }
  return path
}

/** Gesamtausstoß je Jahr in Gt CO₂e. */
export function totalPath(plan: Plan): { year: number; total: number }[] {
  return emissionPath(plan).map((e) => ({
    year: e.year,
    total: e.co2Fossil + e.co2Land + (e.ch4 * GWP100.ch4) / 1000 + e.longLived,
  }))
}

/** Erstes Jahr, in dem alle Treibhausgase zusammen bei netto null sind; null = nicht bis 2100. */
export function climateNeutralYear(plan: Plan): number | null {
  return totalPath(plan).find((p) => p.total <= 0)?.year ?? null
}
