import { describe, expect, it } from 'vitest'
import ssp from '../data/sspEmissions.json'
import { GWP100, meanWarming, simulateWarming, WARMING_2024, type YearEmissions } from './warming.ts'

type Series = [number, number][]

/** Lineare Interpolation einer Reihe [Jahr, Wert]. */
function at(series: Series, year: number): number {
  for (let i = 1; i < series.length; i++) {
    const [y0, v0] = series[i - 1]
    const [y1, v1] = series[i]
    if (year >= y0 && year <= y1) return v0 + ((v1 - v0) * (year - y0)) / (y1 - y0)
  }
  throw new Error(`Jahr ${year} außerhalb der Reihe`)
}

/** Ein SSP-Szenario als lückenloser Pfad 2025–2100 (F-Gase fehlen, sie sind klein). */
function sspPath(name: keyof typeof ssp.szenarien): YearEmissions[] {
  const s = ssp.szenarien[name] as unknown as Record<string, Series>
  const so2Today = at(s.so2, 2024)
  const path: YearEmissions[] = []
  for (let year = 2025; year <= 2100; year++) {
    path.push({
      year,
      co2Fossil: at(s.co2Fossil, year),
      co2Land: at(s.co2Land, year),
      ch4: at(s.ch4, year),
      longLived: (at(s.n2o, year) * GWP100.n2o) / 1000,
      aerosol: at(s.so2, year) / so2Today,
    })
  }
  return path
}

/**
 * Erwärmung laut IPCC AR6 WGI, Tabelle SPM.1 (Bestwert und sehr wahrscheinlicher Bereich),
 * gegenüber 1850–1900.
 */
const IPCC_SPM1 = {
  ssp119: { mid: [1.6, 1.2, 2.0], late: [1.4, 1.0, 1.8] },
  ssp126: { mid: [1.7, 1.3, 2.2], late: [1.8, 1.3, 2.4] },
  ssp245: { mid: [2.0, 1.6, 2.5], late: [2.7, 2.1, 3.5] },
  ssp370: { mid: [2.1, 1.7, 2.6], late: [3.6, 2.8, 4.6] },
  ssp585: { mid: [2.4, 1.9, 3.0], late: [4.4, 3.3, 5.7] },
} as const

describe('Rechenkette Emissionen → Erwärmung', () => {
  it('beginnt bei der heutigen Erwärmung', () => {
    const points = simulateWarming(sspPath('ssp245'))
    expect(points[0]).toMatchObject({ year: 2024, best: WARMING_2024 })
  })

  it('verlangt einen lückenlosen Pfad', () => {
    const path = sspPath('ssp245')
    expect(() => simulateWarming([path[0], path[2]])).toThrow(/lückenhaft/)
  })

  it('erwärmt mehr, je mehr ausgestoßen wird', () => {
    const late = (name: keyof typeof IPCC_SPM1) => meanWarming(simulateWarming(sspPath(name)), 2081, 2100)
    expect(late('ssp119')).toBeLessThan(late('ssp126'))
    expect(late('ssp126')).toBeLessThan(late('ssp245'))
    expect(late('ssp245')).toBeLessThan(late('ssp370'))
    expect(late('ssp370')).toBeLessThan(late('ssp585'))
  })

  // Hauptprüfung: Die Emissionen der IPCC-Szenarien laufen durch unsere Kette.
  // Für die Szenarien, die unsere Stufen abdecken (bis etwa 3 °C), muss das Ergebnis
  // höchstens 0,3 °C vom Bestwert des IPCC abweichen.
  for (const name of ['ssp119', 'ssp126', 'ssp245'] as const) {
    it(`trifft ${name} aus IPCC AR6 auf 0,3 °C genau`, () => {
      const points = simulateWarming(sspPath(name))
      const ipcc = IPCC_SPM1[name]
      expect(Math.abs(meanWarming(points, 2041, 2060) - ipcc.mid[0])).toBeLessThanOrEqual(0.3)
      expect(Math.abs(meanWarming(points, 2081, 2100) - ipcc.late[0])).toBeLessThanOrEqual(0.3)
    })
  }

  // Bekannte Grenze: Bei sehr hohen Emissionen rechnet die Kette um etwa 0,4 °C zu hoch
  // (die Erwärmung wächst dort nicht mehr ganz linear mit dem CO₂, und GWP* ist für stark
  // steigendes Methan nur grob). Das Ergebnis bleibt im sehr wahrscheinlichen Bereich des IPCC.
  // Unsere Stufen reichen nur bis etwa 3 °C, dort gilt die genaue Prüfung oben.
  for (const name of ['ssp370', 'ssp585'] as const) {
    it(`überschätzt ${name} etwas, bleibt aber im IPCC-Bereich`, () => {
      const late = meanWarming(simulateWarming(sspPath(name)), 2081, 2100)
      const ipcc = IPCC_SPM1[name]
      expect(late).toBeGreaterThan(ipcc.late[0])
      expect(late).toBeLessThanOrEqual(ipcc.late[2])
    })
  }
})

// Ausgabe für die Dokumentation: npx vitest run src/zukunft/model/warming.test.ts
describe('Tabelle für die Dokumentation', () => {
  it('druckt den Vergleich mit dem IPCC', () => {
    const rows = (Object.keys(IPCC_SPM1) as (keyof typeof IPCC_SPM1)[]).map((name) => {
      const points = simulateWarming(sspPath(name))
      return {
        Szenario: name,
        'unsere 2041–60': meanWarming(points, 2041, 2060).toFixed(2),
        'IPCC 2041–60': IPCC_SPM1[name].mid[0],
        'unsere 2081–2100': meanWarming(points, 2081, 2100).toFixed(2),
        'IPCC 2081–2100': IPCC_SPM1[name].late[0],
      }
    })
    console.table(rows)
    expect(rows).toHaveLength(5)
  })
})
