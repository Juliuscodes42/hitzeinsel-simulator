import { describe, expect, it } from 'vitest'
import { milestones } from './paths.ts'
import { LEVELS } from './sectors.ts'

const level = (id: string) => LEVELS.find((l) => l.id === id)!.plan

describe('Meilensteine der Wege', () => {
  it('„Weiter wie bisher“ baut nichts gezielt um', () => {
    expect(milestones(level('weiter'))).toEqual([])
  })

  it('„Alles sofort“ beginnt 2035 mit sauberem Strom und ist 2050 fertig', () => {
    const list = milestones(level('sofort'))
    expect(list[0].year).toBe(2035)
    expect(list[0].items.map((i) => i.name)).toContain('Strom')
    expect(list.at(-1)!.year).toBe(2050)
  })

  it('nennt jeden Bereich genau einmal und die CO₂-Entnahme dazu', () => {
    for (const id of ['zusagen', 'schnell', 'sofort']) {
      const names = milestones(level(id)).flatMap((m) => m.items.map((i) => i.name))
      expect(names).toHaveLength(9)
      expect(new Set(names).size).toBe(9)
      expect(names).toContain('CO₂ aus der Luft holen')
    }
  })

  it('sortiert nach Jahr', () => {
    const years = milestones(level('zusagen')).map((m) => m.year)
    expect(years).toEqual([...years].sort((a, b) => a - b))
  })
})
