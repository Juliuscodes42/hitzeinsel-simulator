/**
 * Geld für Klimaschutz und für fossile Energie, weltweit, in Billionen US-Dollar pro Jahr.
 * Jede Zahl steht mit Jahr und Quelle hier, damit man sie nachprüfen kann.
 * Die Jahre unterscheiden sich (2023 bis 2025), weil wir jeweils die neueste veröffentlichte Zahl nehmen.
 */

export interface MoneyFigure {
  label: string
  detail: string
  /** Billionen US-Dollar pro Jahr */
  value: number
  year: number
  source: string
}

/** Investitionen in Erneuerbare, Netze, Speicher, Effizienz, Elektroautos und Kernkraft. */
export const CLEAN_TODAY: MoneyFigure = {
  label: 'Saubere Energie heute',
  detail: 'Wind, Sonne, Stromnetze, Speicher, Wärmepumpen, Elektroautos',
  value: 2.2,
  year: 2025,
  source: 'IEA, World Energy Investment 2025',
}

/** Netto-Null-Szenario der IEA (1,5 °C), Bedarf ab Anfang der 2030er-Jahre. */
export const CLEAN_NEEDED: MoneyFigure = {
  label: 'Nötig für 1,5 °C',
  detail: 'pro Jahr ab Anfang der 2030er-Jahre',
  value: 4.5,
  year: 2023,
  source: 'IEA, Net Zero Roadmap 2023',
}

export const FOSSIL_INVESTMENT: MoneyFigure = {
  label: 'Neue Öl-, Gas- und Kohleprojekte',
  detail: 'Bohrungen, Förderung, Kraftwerke',
  value: 1.1,
  year: 2025,
  source: 'IEA, World Energy Investment 2025',
}

/**
 * Hilfe für fossile Energie, je nach Zählweise. Jede Stufe enthält die vorige.
 * Stufe 3 ist kein ausgezahltes Geld, sondern Kosten, die nicht im Preis stecken (IWF: „implizite Subventionen“).
 */
export const FOSSIL_SUPPORT: MoneyFigure[] = [
  {
    label: 'Direkte Subventionen',
    detail: 'der Staat verbilligt Benzin, Heizöl und Gas oder verzichtet auf Steuern',
    value: 0.73,
    year: 2024,
    source: 'IWF, Fossil Fuel Subsidies Data 2025 (explizit)',
  },
  {
    label: 'Mit Staatsfirmen und Krediten',
    detail: 'dazu Geld von staatlichen Öl- und Gasfirmen und öffentliche Kredite, mindestens',
    value: 1.5,
    year: 2023,
    source: 'IISD, The Cost of Fossil Fuel Reliance (2024)',
  },
  {
    label: 'Mit Schäden, die niemand bezahlt',
    detail: 'dazu Krankheiten durch Abgase und Klimaschäden, die nicht im Preis stecken',
    value: 0.73 + 6.7,
    year: 2024,
    source: 'IWF, Fossil Fuel Subsidies Data 2025 (explizit + implizit)',
  },
]

/** Weltbevölkerung 2025, gerundet (Vereinte Nationen, World Population Prospects 2024). */
export const WORLD_POPULATION = 8.2e9

/** Was pro Jahr für 1,5 °C noch fehlt, in Billionen US-Dollar. */
export const cleanGap = () => CLEAN_NEEDED.value - CLEAN_TODAY.value

/** Billionen US-Dollar pro Jahr, umgerechnet auf US-Dollar pro Mensch und Tag. */
export const perPersonPerDay = (trillionsPerYear: number) => (trillionsPerYear * 1e12) / WORLD_POPULATION / 365
