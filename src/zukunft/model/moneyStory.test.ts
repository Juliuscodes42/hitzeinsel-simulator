import { describe, expect, it } from 'vitest'
import { MONEY_PHOTOS, THEMES } from '../data/themes.ts'
import {
  ANGLE_CLEAN,
  ANGLE_FOSSIL,
  CHART_STATES,
  compactDollars,
  DAMAGE,
  detent,
  dollars,
  filledShare,
  FOSSIL,
  LOCK_MAX_MS,
  minutes,
  moneyBackdrop,
  pulledState,
  R,
  R_DAMAGE,
  RATE,
  ringPath,
  spring,
  stepSpring,
  wheel,
} from './moneyStory.ts'

describe('Zahlen im Geld-Teil', () => {
  it('rund 1,8 Billionen $ im Jahr, also etwa 58.000 $ pro Sekunde', () => {
    expect(FOSSIL).toBeCloseTo(1.83, 5)
    expect(RATE).toBeGreaterThan(57_000)
    expect(RATE).toBeLessThan(59_000)
  })

  it('das fossile Geld füllt fast 80 % der Lücke', () => {
    expect(filledShare()).toBeGreaterThan(0.75)
    expect(filledShare()).toBeLessThan(0.8)
  })

  it('Schäden 6,7 Billionen $ im Jahr', () => {
    expect(DAMAGE).toBeCloseTo(6.7, 5)
  })

  it('schreibt Beträge und Zeit auf Deutsch', () => {
    expect(dollars(580_289.4)).toBe('580.289')
    expect(compactDollars(580_289)).toBe('580.289 $')
    expect(compactDollars(1_160_578)).toBe('1,16 Mio. $')
    expect(minutes(187_400)).toBe('3:07')
    expect(minutes(-5)).toBe('0:00')
  })
})

describe('Ringdiagramm', () => {
  it('Grün und das fossile Stück passen in den vollen Kreis', () => {
    expect(ANGLE_CLEAN).toBeCloseTo(176, 0)
    expect(ANGLE_CLEAN + ANGLE_FOSSIL).toBeLessThan(360)
  })

  it('Schadensscheibe hat 6,7/4,5 der Kreisfläche', () => {
    expect((R_DAMAGE / R) ** 2).toBeCloseTo(DAMAGE / 4.5, 5)
  })

  it('zeichnet Ringstücke und lässt winzige weg', () => {
    expect(ringPath(0, 0.01)).toBe('')
    expect(ringPath(0, 90)).toMatch(/^M0 -170A170 170 0 0 1 170 0L118 0A118 118 0 0 0 0 -118Z$/)
    expect(ringPath(0, 360)).toContain(' 0 1 1 ')
  })

  it('hat sieben Schritte, das Stück sitzt beim Umlenken in der Lücke', () => {
    expect(CHART_STATES).toHaveLength(7)
    expect(CHART_STATES[2].fx).not.toBe(0)
    expect(CHART_STATES[3]).toMatchObject({ fx: 0, fy: 0, fcol: 1 })
  })

  it('zieht beim Scrollen höchstens 30 % zum nächsten Schritt', () => {
    const a = CHART_STATES[2]
    const b = CHART_STATES[3]
    const half = pulledState(2, 1, 0.5)
    expect(half.fx).toBeCloseTo(a.fx + (b.fx - a.fx) * 0.15, 5)
    expect(pulledState(2, 1, 5).fx).toBeCloseTo(a.fx + (b.fx - a.fx) * 0.3, 5)
    expect(pulledState(0, -1, 0.5)).toBe(CHART_STATES[0])
  })
})

describe('Federn', () => {
  it('kommen am Ziel zur Ruhe', () => {
    const s = spring(0, 170)
    s.target = 100
    let moving = true
    for (let i = 0; i < 300 && moving; i++) moving = stepSpring(s, 1 / 60)
    expect(moving).toBe(false)
    expect(s.v).toBe(100)
  })

  it('schwingen mit Wackeln über das Ziel, kritisch gedämpft nicht', () => {
    const wobbly = spring(0, 170)
    const calm = spring(0, 170, true)
    wobbly.target = calm.target = 1
    let maxWobbly = 0
    let maxCalm = 0
    for (let i = 0; i < 120; i++) {
      stepSpring(wobbly, 1 / 60)
      stepSpring(calm, 1 / 60)
      maxWobbly = Math.max(maxWobbly, wobbly.v)
      maxCalm = Math.max(maxCalm, calm.v)
    }
    expect(maxWobbly).toBeGreaterThan(1.1)
    expect(maxCalm).toBeLessThanOrEqual(1 + 1e-6)
  })
})

describe('Einrasten beim Scrollen', () => {
  it('ein Mausrad-Raster reicht für einen Schritt', () => {
    expect(wheel(detent(), 100, 1000).commit).toBe(1)
    expect(wheel(detent(), -100, 1000).commit).toBe(-1)
  })

  it('ein kleiner Ruck zieht nur an', () => {
    const r = wheel(detent(), 40, 1000)
    expect(r.commit).toBe(0)
    expect(r.pull).toBeCloseTo(0.5, 5)
    expect(r.dir).toBe(1)
  })

  it('ein langer Touchpad-Schwung springt nur einen Schritt weiter', () => {
    const d = detent()
    let steps = 0
    // 1,2 Sekunden lang alle 16 ms 25 Pixel, wie beim Wischen mit Schwung
    for (let t = 0; t < 1200; t += 16) steps += wheel(d, 25, 1000 + t).commit
    expect(steps).toBe(1)
  })

  it('die Pause endet spätestens nach 1,4 Sekunden', () => {
    const d = detent()
    let steps = 0
    for (let t = 0; t <= 3000; t += 16) steps += wheel(d, 25, 1000 + t).commit
    expect(steps).toBe(Math.floor(3000 / LOCK_MAX_MS) + 1)
  })

  it('kleine Bewegungen verfallen, wenn man innehält', () => {
    const d = detent()
    wheel(d, 60, 1000)
    expect(wheel(d, 30, 3000).commit).toBe(0)
  })

  it('Richtungswechsel fängt von vorn an', () => {
    const d = detent()
    wheel(d, 70, 1000)
    const r = wheel(d, -20, 1010)
    expect(r.dir).toBe(-1)
    expect(r.commit).toBe(0)
  })
})

describe('Fotos hinter den Schritten', () => {
  it('zeigt bei Kohle, Öl, Gas und Schäden die Negativbilder', () => {
    const theme = THEMES[0]
    expect(moneyBackdrop(0, theme)).toBe(MONEY_PHOTOS.raffinerie)
    expect(moneyBackdrop(0, theme, MONEY_PHOTOS.tuerkei)).toBe(MONEY_PHOTOS.tuerkei)
    expect(moneyBackdrop(1, theme)).toBe(theme.photo)
    expect(moneyBackdrop(2, theme)).toBe(MONEY_PHOTOS.gasfackel)
    expect(moneyBackdrop(2, theme, MONEY_PHOTOS.tuerkei)).toBe(MONEY_PHOTOS.gasfackel)
    expect(moneyBackdrop(4, theme)).toBe(MONEY_PHOTOS.duerre)
    expect(moneyBackdrop(5, theme)).toBe(theme.damaged)
    expect(moneyBackdrop(6, theme)).toBe(theme.photo)
  })
})
