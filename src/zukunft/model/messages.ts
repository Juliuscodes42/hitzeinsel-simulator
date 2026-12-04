/**
 * Botschaften: Aus den Zahlen werden Sätze, die man versteht und sich merkt.
 *
 * Die Sätze entstehen aus festen Textbausteinen mit den berechneten Zahlen (keine KI).
 * Regeln: konkret statt abstrakt, ehrlich bei Unsicherheit, ohne Schuldzuweisung,
 * und immer mit dem Unterschied, den die Entscheidung macht.
 */

import type { CityMetrics } from './cityClimate.ts'

export interface Message {
  /** Kurzer, starker Satz. */
  headline: string
  /** Ein bis zwei Sätze zur Erklärung. */
  detail: string
}

/** Ganze Zahl für Tage; unter 1 wird „weniger als ein“ daraus. */
export function days(value: number): string {
  if (value < 0.5) return 'fast keine'
  if (value < 1.5) return 'etwa einen'
  return `etwa ${Math.round(value)}`
}

/** Vielfaches in Worten, ohne zu übertreiben (2,5-fach = „mehr als doppelt so viele“). */
export function times(future: number, base: number): string | null {
  if (base < 1) return null
  const ratio = future / base
  if (ratio < 1.5) return null
  if (ratio < 1.85) return 'anderthalbmal so viele'
  const whole = Math.floor(ratio + 0.15)
  const word = whole === 2 ? 'doppelt' : whole === 3 ? 'dreimal' : whole === 4 ? 'viermal' : `${whole}-mal`
  return ratio - whole > 0.15 ? `mehr als ${word} so viele` : `${word} so viele`
}

const degrees = (value: number) => `${value.toFixed(1).replace('.', ',')}\u00a0°C`

/** Zeitangabe am Satzanfang: „Um 2100 hat …“ oder „Wenn du 70 bist, hat …“. */
export function lead(when: string): string {
  const upper = when.charAt(0).toUpperCase() + when.slice(1)
  return isClause(when) ? `${upper},` : upper
}

/** Zeitangabe mitten im Satz, als Nebensatz mit Kommas abgetrennt. */
export function inner(when: string): string {
  return isClause(when) ? `, ${when},` : ` ${when}`
}

const isClause = (when: string) => when.startsWith('wenn ')

export interface MessageInput {
  city: string
  past: CityMetrics
  present: CityMetrics
  /** Zukunft beim gewählten Weg. */
  chosen: CityMetrics
  /** Zukunft bei „weiter wie bisher“ (zum Vergleich). */
  current: CityMetrics
  /** Zukunft beim stärksten Klimaschutz (zum Vergleich). */
  best: CityMetrics
  /** Zeitraum in Worten, z. B. „um 2100“ oder „wenn du 70 bist“. */
  when: string
  chosenName: string
  neutralYear: number | null
}

export function cityMessages(input: MessageInput): Message[] {
  const { city, past, present, chosen, current, best, when } = input
  const messages: Message[] = []

  const factor = times(chosen.hotDays, present.hotDays)
  messages.push({
    headline: `${lead(when)} hat ${city} ${days(chosen.hotDays)} Hitzetage im Jahr.`,
    detail:
      `Früher (1961–1990) waren es ${days(past.hotDays)}, heute sind es ${days(present.hotDays)}` +
      (factor ? `. Das sind ${factor} wie heute.` : '.'),
  })

  const difference = current.hotDays - best.hotDays
  if (difference >= 1) {
    messages.push({
      headline: 'Es ist noch nicht entschieden.',
      detail:
        `Zwischen „weiter wie bisher“ und dem schnellsten Klimaschutz liegen${inner(when)} in ${city} ` +
        `${days(difference)} Hitzetage im Jahr. Den Unterschied macht, was jetzt beschlossen wird.`,
    })
  }

  const frostLost = past.frostDays - chosen.frostDays
  if (frostLost >= 5) {
    messages.push({
      headline: `Der Winter verliert ${days(frostLost)} Frosttage.`,
      detail:
        `Früher fror es in ${city} an ${days(past.frostDays)} Tagen im Jahr. ${lead(when)} sind es ${days(chosen.frostDays)}. ` +
        `Schnee gibt es dann an ${days(chosen.snowDays)} Tagen (früher ${days(past.snowDays)}).`,
    })
  }

  messages.push({
    headline: `Der heißeste Tag des Jahres: ${degrees(chosen.hottestDay)}.`,
    detail:
      `So heiß wird es${inner(when)} im Mittel am heißesten Tag jedes Jahres. Früher waren es ${degrees(past.hottestDay)}. ` +
      'Unsere Rückrechnung zeigt: Bei Hitze rechnet die Methode eher zu niedrig.',
  })

  return messages
}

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
