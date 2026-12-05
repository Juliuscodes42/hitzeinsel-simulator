/**
 * Botschaften: Aus den Zahlen werden Sätze, die man versteht und sich merkt.
 *
 * Die Sätze entstehen aus festen Textbausteinen mit den berechneten Zahlen (keine KI).
 * Regeln: konkret statt abstrakt, ehrlich bei Unsicherheit, ohne Schuldzuweisung,
 * und immer mit dem Unterschied, den die Entscheidung macht.
 */

/** Zeitangabe mitten im Satz, als Nebensatz mit Kommas abgetrennt. */
export function inner(when: string): string {
  return isClause(when) ? `, ${when},` : ` ${when}`
}

const isClause = (when: string) => when.startsWith('wenn ')

/** Die Leitbotschaft der App. */
export const CLAIM = 'Was heute entschieden wird, erleben wir noch selbst.'

/** Satz zum Alter: Wann ist man wie alt? */
export function ageMessage(age: number, currentYear: number): { year: number; text: string } | null {
  if (!Number.isFinite(age) || age < 1 || age > 110) return null
  const year70 = currentYear - age + 70
  if (year70 > 2100) return { year: 2100, text: `2100 bist du ${2100 - currentYear + age} Jahre alt.` }
  if (year70 <= currentYear) return null
  return { year: year70, text: `Im Jahr ${year70} bist du 70.` }
}

/** Ein Merksatz für den Schluss: ein großes Stichwort, ein Satz, eine Erklärung. */
export interface Slide {
  key: string
  title: string
  text: string
}

/** Zahl für Merksätze: ganze Zahlen, unter 1 mit einer Stelle nach dem Komma („0,4“). */
export function roughly(value: number): string {
  return value < 0.95 ? value.toFixed(1).replace('.', ',') : String(Math.round(value))
}

export interface FinaleInput {
  city: string
  /** Zeitraum in Worten, z. B. „um 2100“ oder „wenn du 70 bist“. */
  when: string
  /** Hitzetage 1961–1990 und 1995–2024. */
  past: number
  present: number
  /** Hitzetage im Zeitraum beim schnellsten Klimaschutz und bei „weiter wie bisher“. */
  best: number
  current: number
}

/** Die vier Merksätze vor dem Schlusswort, mit den Zahlen der gewählten Stadt. */
export function finaleSlides({ city, when, past, present, best, current }: FinaleInput): Slide[] {
  const low = roughly(Math.min(best, current))
  const high = roughly(Math.max(best, current))
  const later = isClause(when) ? `${when},` : when
  return [
    {
      key: 'Du.',
      title: 'Deine Entscheidungen zählen.',
      text: 'Wie du lebst, was du wählst und wo du mitredest, bestimmt den Weg mit.',
    },
    {
      key: 'Jetzt.',
      title: 'Noch ist nichts entschieden.',
      text:
        (low === high
          ? `Wie heiß es in ${city}${inner(when)} wird,`
          : `Ob ${city}${inner(when)} eher ${low} oder ${high} Hitzetage im Jahr hat,`) +
        ' entscheidet sich in den nächsten Jahren. Also in deiner Zeit.',
    },
    {
      key: `${roughly(past)} → ${roughly(present)} → ${high}`,
      title: 'Das Wetter ändert sich spürbar.',
      text:
        `Hitzetage im Jahr in ${city}: früher ${roughly(past)}, heute ${roughly(present)}, ${later} ` +
        (low === high ? `etwa ${low}.` : `je nach Weg ${low} bis ${high}.`),
    },
    {
      key: 'Danach.',
      title: 'Wer nach uns kommt, profitiert.',
      text: 'Jeder Wald, den wir schützen, und jede Tonne CO₂, die wir einsparen, hilft der Generation nach uns.',
    },
  ]
}
