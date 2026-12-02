/** Die Wege, aus denen man wählen kann: die vier Stufen und der eigene Weg. */

import { LEVELS, type Plan, SECTORS } from './sectors.ts'

export const CUSTOM = 'eigen'

export const PATHS = [
  ...LEVELS.map((l) => ({ id: l.id, name: l.name, description: l.description, plan: l.plan as Plan | null })),
  {
    id: CUSTOM,
    name: 'Eigener Weg',
    description: 'Du legst fest, bis wann Strom, Verkehr, Heizen und die anderen Bereiche weltweit umgebaut sind.',
    plan: null as Plan | null,
  },
]

export const pathName = (id: string) => PATHS.find((p) => p.id === id)?.name ?? id

export interface MilestoneItem {
  name: string
  measure: string
}

export interface Milestone {
  year: number
  items: MilestoneItem[]
}

/**
 * Was ein Weg konkret bedeutet: bis wann welcher Bereich umgebaut ist, nach Jahren sortiert.
 * Bereiche ohne Zieljahr (weiter wie bisher) tauchen nicht auf.
 */
export function milestones(plan: Plan): Milestone[] {
  const byYear = new Map<number, MilestoneItem[]>()
  const add = (year: number, item: MilestoneItem) => byYear.set(year, [...(byYear.get(year) ?? []), item])
  for (const s of SECTORS) {
    const year = plan.targets[s.id]
    if (year !== null) add(year, { name: s.name, measure: s.measure })
  }
  if (plan.removal > 0) {
    add(plan.removalYear, {
      name: 'CO₂ aus der Luft holen',
      measure: `ab 2030 Anlagen bauen, bis dahin ${plan.removal} Mrd. Tonnen pro Jahr auffangen und tief im Boden speichern`,
    })
  }
  return [...byYear.entries()].sort(([a], [b]) => a - b).map(([year, items]) => ({ year, items }))
}
