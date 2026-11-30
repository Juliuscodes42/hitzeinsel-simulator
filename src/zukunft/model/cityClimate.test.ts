import { describe, expect, it } from 'vitest'
import berlin from '../../../public/klima/berlin.json'
import elmshorn from '../../../public/klima/elmshorn.json'
import muenchen from '../../../public/klima/muenchen.json'
import {
  cityMetrics,
  type CompactCity,
  FACTOR_PERIOD,
  fromCompact,
  fromOpenMeteo,
  globalMean,
  hindcast,
  METRIC_KEYS,
  PAST,
  PRESENT,
  projectCity,
  regression,
  germanyFactors,
  seasonOf,
} from './cityClimate.ts'


const FILES: Record<string, CompactCity> = { elmshorn, berlin, muenchen }
const load = (id: string) => fromCompact(FILES[id])

/** Ein künstliches Jahr: jeden Tag dieselben Werte. */
function constantYear(tmax: number, tmin: number, precip = 0) {
  const time: string[] = []
  for (let d = new Date(Date.UTC(2001, 0, 1)); d.getUTCFullYear() === 2001; d.setUTCDate(d.getUTCDate() + 1)) {
    time.push(d.toISOString().slice(0, 10))
  }
  return fromOpenMeteo('Test', 0, 0, {
    time,
    temperature_2m_max: time.map(() => tmax),
    temperature_2m_min: time.map(() => tmin),
    precipitation_sum: time.map(() => precip),
  })
}

describe('Kennzahlen', () => {
  it('zählt Hitzetage und Tropennächte', () => {
    const m = cityMetrics(constantYear(31, 21), 2001, 2001)
    expect(m.hotDays).toBe(365)
    expect(m.tropicalNights).toBe(365)
    expect(m.frostDays).toBe(0)
    expect(m.hottestDay).toBe(31)
  })

  it('zählt Frost, Eistage und Schnee', () => {
    const m = cityMetrics(constantYear(-1, -5, 2), 2001, 2001)
    expect(m.frostDays).toBe(365)
    expect(m.iceDays).toBe(365)
    expect(m.snowDays).toBe(365)
    expect(m.coldestNight).toBe(-5)
  })

  it('verschiebt jede Jahreszeit getrennt', () => {
    const shift = { winter: 0, fruehling: 0, sommer: 2, herbst: 0 }
    const m = cityMetrics(constantYear(29, 10), 2001, 2001, shift)
    expect(m.hotDays).toBe(92) // Juni, Juli, August
  })

  it('ordnet Monate den Jahreszeiten zu', () => {
    expect([12, 1, 2].map(seasonOf)).toEqual(['winter', 'winter', 'winter'])
    expect(seasonOf(7)).toBe('sommer')
  })
})

describe('Regression', () => {
  it('findet eine exakte Gerade', () => {
    const f = regression([0, 1, 2, 3], [1, 3, 5, 7])
    expect(f.slope).toBeCloseTo(2, 10)
    expect(f.error).toBeCloseTo(0, 10)
  })
})

describe('Faktor Deutschland zu Welt (DWD 1881–2024)', () => {
  it('liegt in jeder Jahreszeit über 1: Land erwärmt sich schneller als die Erde', () => {
    const f = germanyFactors(FACTOR_PERIOD.from, FACTOR_PERIOD.to)
    for (const factor of Object.values(f)) {
      expect(factor.slope).toBeGreaterThan(1.2)
      expect(factor.slope).toBeLessThan(2.2)
      expect(factor.error).toBeLessThan(0.5)
    }
  })
})

describe('Beispielstädte (echte Daten)', () => {
  for (const id of ['elmshorn', 'berlin', 'muenchen']) {
    const rec = load(id)

    it(`${id}: Daten lückenlos 1940–2024`, () => {
      expect(rec.year[0]).toBe(1940)
      expect(rec.year[rec.year.length - 1]).toBe(2024)
      expect(rec.tmax.some(Number.isNaN)).toBe(false)
    })

    it(`${id}: heute wärmer als früher`, () => {
      const past = cityMetrics(rec, PAST.from, PAST.to)
      const now = cityMetrics(rec, PRESENT.from, PRESENT.to)
      expect(now.hotDays).toBeGreaterThan(past.hotDays)
      expect(now.frostDays).toBeLessThan(past.frostDays)
    })

    it(`${id}: bei heutiger Erderwärmung kommt „heute“ heraus`, () => {
      const f = germanyFactors(FACTOR_PERIOD.from, FACTOR_PERIOD.to)
      const same = projectCity(rec, f, globalMean(PRESENT.from, PRESENT.to))
      expect(same).toEqual(cityMetrics(rec, PRESENT.from, PRESENT.to))
    })
  }
})

// Ausgabe für die Dokumentation: Vorhersage 1995–2024 aus 1961–1990 gegen Beobachtung
describe('Rückrechnung für die Dokumentation', () => {
  it('druckt die Rückrechnung', () => {
    const fmt = (shift: Record<string, number>) =>
      Object.entries(shift).map(([s, v]) => `${s} ${v.toFixed(2)}`).join(', ')
    for (const id of ['elmshorn', 'berlin', 'muenchen']) {
      const h = hindcast(load(id))
      console.log(`${id}: globale Änderung ${h.globalChange.toFixed(2)} °C`)
      console.log('  gemessen   ', fmt(h.perfect.shift))
      console.log('  bis 1994   ', fmt(h.outOfSample.shift))
      console.log('  App        ', fmt(h.app.shift))
      console.table(
        Object.fromEntries(
          METRIC_KEYS.map((k) => [
            k,
            {
              früher: h.unchanged[k].toFixed(1),
              'gemessen verschoben': h.perfect.predicted[k].toFixed(1),
              'Faktor bis 1994': h.outOfSample.predicted[k].toFixed(1),
              'Faktor App': h.app.predicted[k].toFixed(1),
              beobachtet: h.observed[k].toFixed(1),
            },
          ]),
        ),
      )
    }
  })
})
