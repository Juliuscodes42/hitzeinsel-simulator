import { describe, expect, it } from 'vitest'
import { LEVELS } from './sectors.ts'
import { worldResult } from './scenario.ts'
import {
  bandOutline,
  CHART_FIRST,
  CHART_MAX,
  CHART_MIN,
  earthFacts,
  endRange,
  measuredSeries,
  pathLine,
  peaksEarly,
  spreadLabels,
} from './earthStory.ts'

const result = (id: string) => worldResult(LEVELS.find((l) => l.id === id)!.plan)

describe('Erde als Schritt-Geschichte', () => {
  it('misst ab 1850 und passt in den Bereich der Grafik', () => {
    const { yearly, smooth } = measuredSeries()
    expect(yearly[0][0]).toBe(CHART_FIRST)
    expect(smooth).toHaveLength(yearly.length)
    for (const [, v] of yearly) {
      expect(v).toBeGreaterThan(CHART_MIN)
      expect(v).toBeLessThan(CHART_MAX)
    }
  })

  it('liest Endwert, Gipfel und Klimaneutralität aus dem Weg', () => {
    const weiter = earthFacts(result('weiter'))
    expect(weiter.end).toBeGreaterThan(2.5)
    expect(weiter.low).toBeLessThan(weiter.end)
    expect(weiter.high).toBeGreaterThan(weiter.end)
    expect(weiter.neutralYear).toBeNull()
    expect(weiter.emitEnd).toBeGreaterThan(0)
    expect(peaksEarly(weiter)).toBe(false)

    const sofort = earthFacts(result('sofort'))
    expect(sofort.neutralYear).not.toBeNull()
    expect(sofort.peak).toBeGreaterThanOrEqual(sofort.end)
    expect(peaksEarly(sofort)).toBe(true)
    expect(sofort.peakYear).toBeLessThan(2090)
  })

  it('startet jede Linie heute und schließt die Fläche', () => {
    const r = result('zusagen')
    const line = pathLine(r)
    expect(line[0][0]).toBe(2024)
    expect(line[line.length - 1][0]).toBe(2100)
    const band = bandOutline(r)
    expect(band).toHaveLength(r.warming.length * 2)
    expect(band[0][0]).toBe(band[band.length - 1][0])
  })

  it('reicht von „Alles sofort“ bis „Weiter wie bisher“', () => {
    const [lo, hi] = endRange(LEVELS.map((l) => worldResult(l.plan)))
    expect(lo).toBeCloseTo(earthFacts(result('sofort')).end, 5)
    expect(hi).toBeCloseTo(earthFacts(result('weiter')).end, 5)
  })

  it('schiebt Beschriftungen auseinander, ohne die Reihenfolge zu ändern', () => {
    expect(spreadLabels([100, 10, 104, 108], 10)).toEqual([100, 10, 110, 120])
    expect(spreadLabels([50, 55], 20, 60)).toEqual([40, 60])
    expect(spreadLabels([], 10)).toEqual([])
  })
})
