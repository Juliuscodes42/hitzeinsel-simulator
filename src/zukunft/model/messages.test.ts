import { describe, expect, it } from 'vitest'
import { ageMessage, finaleSlides, inner } from './messages.ts'

describe('Botschaften', () => {
  it('setzt Kommas bei „wenn du 70 bist“', () => {
    expect(inner('um 2050')).toBe(' um 2050')
    expect(inner('wenn du 70 bist')).toBe(', wenn du 70 bist,')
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
