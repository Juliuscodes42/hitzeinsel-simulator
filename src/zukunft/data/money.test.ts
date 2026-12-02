import { describe, expect, it } from 'vitest'
import { CLEAN_NEEDED, CLEAN_TODAY, cleanGap, FOSSIL_SUPPORT, perPersonPerDay } from './money.ts'

describe('Geld für Klimaschutz', () => {
  it('Lücke bis 1,5 °C ist etwa 2,3 Billionen Dollar pro Jahr', () => {
    expect(cleanGap()).toBeCloseTo(2.3, 5)
    expect(CLEAN_NEEDED.value).toBeGreaterThan(CLEAN_TODAY.value)
  })

  it('die Lücke sind etwa 75 US-Cent pro Mensch und Tag', () => {
    const dollars = perPersonPerDay(cleanGap())
    expect(dollars).toBeGreaterThan(0.7)
    expect(dollars).toBeLessThan(0.8)
  })

  it('jede Stufe der fossilen Hilfe enthält die vorige', () => {
    for (let i = 1; i < FOSSIL_SUPPORT.length; i++) {
      expect(FOSSIL_SUPPORT[i].value).toBeGreaterThan(FOSSIL_SUPPORT[i - 1].value)
    }
  })

  it('jede Zahl hat Jahr und Quelle', () => {
    for (const f of [CLEAN_TODAY, CLEAN_NEEDED, ...FOSSIL_SUPPORT]) {
      expect(f.year).toBeGreaterThanOrEqual(2023)
      expect(f.source.length).toBeGreaterThan(5)
    }
  })
})
