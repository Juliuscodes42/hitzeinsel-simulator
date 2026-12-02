import { describe, expect, it } from 'vitest'
import { pickTheme, THEMES } from './themes.ts'

function memoryStore(initial: Record<string, string> = {}) {
  const data = { ...initial }
  return {
    data,
    getItem: (key: string) => data[key] ?? null,
    setItem: (key: string, value: string) => {
      data[key] = value
    },
  }
}

describe('Motive', () => {
  it('hat sechs Motive mit Bild, Gegenbild und Bildnachweis', () => {
    expect(THEMES).toHaveLength(6)
    for (const t of THEMES) {
      for (const p of [t.photo, t.damaged]) {
        expect(p.author).not.toBe('')
        expect(p.license).toMatch(/^CC/)
        expect(p.url).toMatch(/^https:\/\/commons\.wikimedia\.org\//)
      }
    }
  })

  it('zieht ein Motiv und merkt es sich für den Besuch', () => {
    const store = memoryStore()
    const first = pickTheme(store, () => 0.5)
    expect(first).toBe(THEMES[3])
    expect(pickTheme(store, () => 0)).toBe(first)
  })

  it('zieht neu, wenn nichts oder Unsinn gespeichert ist', () => {
    expect(pickTheme(memoryStore({ 'wozu-zukunft-motiv': 'mond' }), () => 0)).toBe(THEMES[0])
    expect(pickTheme(null, () => 0.999)).toBe(THEMES[5])
  })

  it('kommt ohne lesbaren Speicher aus', () => {
    const broken = {
      getItem: () => {
        throw new Error('blockiert')
      },
      setItem: () => {
        throw new Error('blockiert')
      },
    }
    expect(pickTheme(broken, () => 0.2)).toBe(THEMES[1])
  })
})
