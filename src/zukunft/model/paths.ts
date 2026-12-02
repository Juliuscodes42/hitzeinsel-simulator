/** Die Wege, aus denen man wählen kann: die vier Stufen und der eigene Weg. */

import { LEVELS } from './sectors.ts'

export const CUSTOM = 'eigen'

export const PATHS = [
  ...LEVELS.map((l) => ({ id: l.id, name: l.name, description: l.description })),
  {
    id: CUSTOM,
    name: 'Eigener Weg',
    description: 'Du legst fest, bis wann Strom, Verkehr, Heizen und die anderen Bereiche weltweit umgebaut sind.',
  },
]

export const pathName = (id: string) => PATHS.find((p) => p.id === id)?.name ?? id
