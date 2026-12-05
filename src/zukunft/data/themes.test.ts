import { describe, expect, it } from 'vitest'
import {
  FOSSIL_PHOTOS,
  MONEY_PHOTOS,
  MONEY_SHOWN,
  nextTheme,
  photoSharp,
  pickFossil,
  pickTheme,
  rememberTheme,
  THEMES,
} from './themes.ts'

/** Alle nachgeschärften Fotos, die im Ordner liegen (nur die Namen, geladen wird nichts). */
const SHARP_FILES = Object.keys(import.meta.glob('../../../public/bilder/*-hoch-scharf.jpg')).map((p) =>
  p.slice(p.lastIndexOf('/') + 1),
)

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
  it('hat zwölf Motive mit Bild, Gegenbild und Bildnachweis', () => {
    expect(THEMES).toHaveLength(12)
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
      expect(present).toContain(`/public/bilder/${p.file}-klein.jpg`)
    }
  })

  it('zieht ein Motiv und merkt es sich für den Besuch', () => {
    const store = memoryStore()
    const first = pickTheme(store, () => 0.5)
    expect(first).toBe(THEMES[6])
    expect(pickTheme(store, () => 0)).toBe(first)
  })

  it('zieht neu, wenn nichts oder Unsinn gespeichert ist', () => {
    expect(pickTheme(memoryStore({ 'wozu-zukunft-motiv': 'mond' }), () => 0)).toBe(THEMES[0])
    expect(pickTheme(null, () => 0.999)).toBe(THEMES[11])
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
    expect(pickTheme(broken, () => 0.2)).toBe(THEMES[2])
  })

  it('nimmt bei „Nochmal von vorn“ ein anderes Motiv, erst die noch nicht gesehenen', () => {
    const current = THEMES[0]
    const seen = new Set(THEMES.slice(0, 10).map((t) => t.id))
    for (const r of [0, 0.5, 0.999]) {
      const next = nextTheme(current, seen, () => r)
      expect(next).not.toBe(current)
      expect(seen.has(next.id)).toBe(false)
    }
    const all = new Set(THEMES.map((t) => t.id))
    for (const r of [0, 0.5, 0.999]) expect(nextTheme(current, all, () => r)).not.toBe(current)
  })

  it('merkt sich das neue Motiv auch nach dem Neuladen', () => {
    const store = memoryStore()
    rememberTheme(THEMES[7], store)
    expect(pickTheme(store, () => 0)).toBe(THEMES[7])
  })

  it('wechselt das Foto beim Zähler und nimmt auf Wunsch ein anderes', () => {
    expect(FOSSIL_PHOTOS).toContain(pickFossil(() => 0.5))
    for (const except of FOSSIL_PHOTOS) {
      for (const r of [0, 0.5, 0.999]) expect(pickFossil(() => r, except)).not.toBe(except)
    }
  })

  it('hat für jedes Negativbild eine nachgeschärfte Fassung fürs Handy', () => {
    const negatives = [...THEMES.map((t) => t.damaged), ...Object.values(MONEY_PHOTOS)]
    for (const photo of negatives) {
      const file = photoSharp(photo).slice('./bilder/'.length)
      expect(SHARP_FILES, file).toContain(file)
    }
  })

  it('zeigt beim Zähler eine Raffinerie oder den Tagebau, die Gasfackel kommt danach immer', () => {
    expect(FOSSIL_PHOTOS).toEqual([MONEY_PHOTOS.tuerkei, MONEY_PHOTOS.raffinerie, MONEY_PHOTOS.kohle])
    expect(MONEY_SHOWN).toContain(MONEY_PHOTOS.kohle)
    expect(FOSSIL_PHOTOS).not.toContain(MONEY_PHOTOS.gasfackel)
    expect(MONEY_SHOWN).toContain(MONEY_PHOTOS.gasfackel)
    expect(new Set(MONEY_SHOWN).size).toBe(MONEY_SHOWN.length)
  })
})
