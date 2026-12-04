import { describe, expect, it } from 'vitest'
import { MONEY_PHOTOS, pickTheme, THEMES } from './themes.ts'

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
  it('hat neun Motive mit Bild, Gegenbild und Bildnachweis', () => {
    expect(THEMES).toHaveLength(9)
    const photos = [...THEMES.flatMap((t) => [t.photo, t.damaged]), ...Object.values(MONEY_PHOTOS)]
    for (const p of photos) {
      expect(p.author).not.toBe('')
      expect(p.license).toMatch(/^(CC|Public Domain)/)
      expect(p.url).toMatch(/^https:\/\/commons\.wikimedia\.org\//)
      expect(p.wide.length).toBeGreaterThan(0)
      expect(p.tall.length).toBeGreaterThan(0)
    }
    expect(new Set(photos.map((p) => p.file)).size).toBe(photos.length)
    expect(new Set(THEMES.map((t) => t.id)).size).toBe(THEMES.length)
  })

  it('findet jede Bildgröße im Ordner public/bilder', () => {
    const present = new Set(Object.keys(import.meta.glob('/public/bilder/*.jpg')))
    const photos = [...THEMES.flatMap((t) => [t.photo, t.damaged]), ...Object.values(MONEY_PHOTOS)]
    for (const p of photos) {
      for (const w of p.wide) expect(present).toContain(`/public/bilder/${p.file}-${w}.jpg`)
      for (const w of p.tall) expect(present).toContain(`/public/bilder/${p.file}-hoch-${w}.jpg`)
    }
  })

  it('zieht ein Motiv und merkt es sich für den Besuch', () => {
    const store = memoryStore()
    const first = pickTheme(store, () => 0.5)
    expect(first).toBe(THEMES[4])
    expect(pickTheme(store, () => 0)).toBe(first)
  })

  it('zieht neu, wenn nichts oder Unsinn gespeichert ist', () => {
    expect(pickTheme(memoryStore({ 'wozu-zukunft-motiv': 'mond' }), () => 0)).toBe(THEMES[0])
    expect(pickTheme(null, () => 0.999)).toBe(THEMES[8])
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
