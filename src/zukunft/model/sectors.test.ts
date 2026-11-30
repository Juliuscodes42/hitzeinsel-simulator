import { describe, expect, it } from 'vitest'
import {
  climateNeutralYear,
  emissionPath,
  LEVELS,
  sectorFactor,
  SECTORS,
  totalPath,
  TOTAL_2024,
} from './sectors.ts'
import { meanWarming, simulateWarming, totalCo2e, warmingIn } from './warming.ts'

const level = (id: string) => LEVELS.find((l) => l.id === id)!.plan

describe('Bereiche', () => {
  it('ergeben zusammen alle Treibhausgase', () => {
    expect(SECTORS.reduce((sum, s) => sum + s.share, 0)).toBeCloseTo(1, 6)
    for (const s of SECTORS) {
      const g = s.gases
      expect(g.co2Fossil + g.co2Land + g.ch4 + g.longLived).toBeCloseTo(1, 6)
    }
  })

  it('beginnt 2025 fast beim heutigen Ausstoß', () => {
    const first = totalPath(level('weiter'))[0]
    expect(first.total).toBeGreaterThan(TOTAL_2024 * 0.99)
    expect(first.total).toBeLessThanOrEqual(TOTAL_2024)
  })

  it('verteilt die Gase in plausiblen Mengen', () => {
    const e = emissionPath(level('weiter'))[0]
    // Global Carbon Budget 2024: 41,6 Gt CO₂; Global Methane Budget: etwa 350–390 Mt Methan
    expect(e.co2Fossil + e.co2Land).toBeGreaterThan(38)
    expect(e.co2Fossil + e.co2Land).toBeLessThan(46)
    expect(e.ch4).toBeGreaterThan(320)
    expect(e.ch4).toBeLessThan(400)
    expect(totalCo2e(e)).toBeCloseTo(totalPath(level('weiter'))[0].total, 6)
  })

  it('sinkt bis zum Zieljahr auf den Rest und bleibt dort', () => {
    expect(sectorFactor(2050, 0.1, 2024)).toBe(1)
    expect(sectorFactor(2050, 0.1, 2037)).toBeCloseTo(0.55, 6)
    expect(sectorFactor(2050, 0.1, 2050)).toBe(0.1)
    expect(sectorFactor(2050, 0.1, 2080)).toBe(0.1)
  })
})

describe('Stufen', () => {
  const results = LEVELS.map((l) => ({
    id: l.id,
    neutral: climateNeutralYear(l.plan),
    warming: simulateWarming(emissionPath(l.plan)),
  }))

  it('werden mit mehr Klimaschutz früher klimaneutral', () => {
    expect(results[0].neutral).toBeNull()
    const years = results.slice(1).map((r) => r.neutral!)
    expect(years.every((y) => y !== null)).toBe(true)
    expect(years[0]).toBeGreaterThan(years[1])
    expect(years[1]).toBeGreaterThan(years[2])
  })

  it('werden mit mehr Klimaschutz weniger warm', () => {
    const late = results.map((r) => meanWarming(r.warming, 2081, 2100))
    for (let i = 1; i < late.length; i++) expect(late[i]).toBeLessThan(late[i - 1])
  })

  it('„Weiter wie bisher“ landet bei der Erwärmung heutiger Politik (2,6–3,1 °C)', () => {
    // UNEP Emissions Gap Report 2024: 3,1 °C; Climate Action Tracker: 2,7 °C
    const in2100 = warmingIn(results[0].warming, 2100).best
    expect(in2100).toBeGreaterThan(2.6)
    expect(in2100).toBeLessThan(3.1)
  })

  it('druckt die Stufen für die Dokumentation', () => {
    console.table(
      results.map((r) => ({
        Stufe: r.id,
        klimaneutral: r.neutral ?? 'nie',
        '2050': warmingIn(r.warming, 2050).best.toFixed(2),
        Höchstwert: Math.max(...r.warming.map((p) => p.best)).toFixed(2),
        '2100': warmingIn(r.warming, 2100).best.toFixed(2),
        '2100 Bereich': `${warmingIn(r.warming, 2100).low.toFixed(1)}–${warmingIn(r.warming, 2100).high.toFixed(1)}`,
      })),
    )
  })
})
