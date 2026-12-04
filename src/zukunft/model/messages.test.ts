import { describe, expect, it } from 'vitest'
import type { CityMetrics } from './cityClimate.ts'
import { ageMessage, cityMessages, days, finaleSlides, inner, lead, times } from './messages.ts'

const metrics = (hotDays: number, frostDays: number): CityMetrics => ({
  hotDays,
  summerDays: hotDays * 4,
  tropicalNights: 0,
  hottestDay: 30 + hotDays / 10,
  frostDays,
  iceDays: frostDays / 4,
  coldestNight: -10,
  snowDays: frostDays / 8,
  summerMean: 17,
  winterMean: 1,
})

describe('Botschaften', () => {
  it('schreibt Tage verständlich', () => {
    expect(days(0.2)).toBe('fast keine')
    expect(days(1)).toBe('etwa einen')
    expect(days(7.6)).toBe('etwa 8')
  })

  it('nennt Vielfache erst ab anderthalbfach', () => {
    expect(times(12, 10)).toBeNull()
    expect(times(16, 10)).toBe('anderthalbmal so viele')
    expect(times(20, 10)).toBe('doppelt so viele')
    expect(times(25, 10)).toBe('mehr als doppelt so viele')
    expect(times(29, 10)).toBe('dreimal so viele')
    expect(times(30, 10)).toBe('dreimal so viele')
    expect(times(5, 0.5)).toBeNull()
  })

  it('setzt Kommas bei „wenn du 70 bist“', () => {
    expect(lead('um 2100')).toBe('Um 2100')
    expect(lead('wenn du 70 bist')).toBe('Wenn du 70 bist,')
    expect(inner('um 2050')).toBe(' um 2050')
    expect(inner('wenn du 70 bist')).toBe(', wenn du 70 bist,')
  })

  it('erzählt Hitze, Unterschied der Wege, Winter und heißesten Tag', () => {
    const messages = cityMessages({
      city: 'Berlin',
      past: metrics(2, 87),
      present: metrics(8, 75),
      chosen: metrics(20, 50),
      current: metrics(20, 50),
      best: metrics(11, 64),
      when: 'wenn du 70 bist',
      chosenName: 'Weiter wie bisher',
      neutralYear: null,
    })
    expect(messages.map((m) => m.headline)).toEqual([
      'Wenn du 70 bist, hat Berlin etwa 20 Hitzetage im Jahr.',
      'Es ist noch nicht entschieden.',
      'Der Winter verliert etwa 37 Frosttage.',
      'Der heißeste Tag des Jahres: 32,0 °C.',
    ])
    expect(messages[0].detail).toContain('Das sind mehr als doppelt so viele wie heute.')
    expect(messages[1].detail).toContain('liegen, wenn du 70 bist, in Berlin etwa 9 Hitzetage')
    // ohne Schuldzuweisung
    for (const m of messages) expect(`${m.headline} ${m.detail}`).not.toMatch(/schuld/i)
  })

  it('rechnet das Jahr aus, in dem man 70 ist', () => {
    expect(ageMessage(15, 2026)).toEqual({ year: 2081, text: 'Im Jahr 2081 bist du 70.' })
    expect(ageMessage(1, 2026)).toEqual({ year: 2095, text: 'Im Jahr 2095 bist du 70.' })
    expect(ageMessage(80, 2026)).toBeNull()
    expect(ageMessage(Number.NaN, 2026)).toBeNull()
  })
})

describe('finaleSlides', () => {
  const berlin = { city: 'Berlin', past: 2.3, present: 7.7, best: 10.2, current: 19.6 }

  it('setzt die Zahlen der Stadt in die Merksätze', () => {
    const slides = finaleSlides({ ...berlin, when: 'um 2100' })
    expect(slides.map((s) => s.key)).toEqual(['Du.', 'Jetzt.', '2 → 8 → 20', 'Danach.'])
    expect(slides[1].text).toBe(
      'Ob Berlin um 2100 eher 10 oder 20 Hitzetage im Jahr hat, entscheidet sich in den nächsten Jahren. Also in deiner Zeit.',
    )
    expect(slides[2].text).toBe('Hitzetage im Jahr in Berlin: früher 2, heute 8, um 2100 je nach Weg 10 bis 20.')
  })

  it('setzt Kommas um „wenn du 70 bist“', () => {
    const slides = finaleSlides({ ...berlin, when: 'wenn du 70 bist' })
    expect(slides[1].text).toMatch(/^Ob Berlin, wenn du 70 bist, eher 10 oder 20 Hitzetage/)
    expect(slides[2].text).toBe('Hitzetage im Jahr in Berlin: früher 2, heute 8, wenn du 70 bist, je nach Weg 10 bis 20.')
  })

  it('zeigt kleine Zahlen mit Komma und kommt ohne Spanne aus', () => {
    const slides = finaleSlides({ city: 'Kiel', when: 'um 2050', past: 0.2, present: 0.6, best: 1.1, current: 1.3 })
    expect(slides[2].key).toBe('0,2 → 0,6 → 1')
    expect(slides[1].text).toMatch(/^Wie heiß es in Kiel um 2050 wird, entscheidet/)
    expect(slides[2].text).toBe('Hitzetage im Jahr in Kiel: früher 0,2, heute 0,6, um 2050 etwa 1.')
  })
})
