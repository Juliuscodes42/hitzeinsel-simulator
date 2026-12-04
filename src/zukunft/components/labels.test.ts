import { describe, expect, it } from 'vitest'
import { placeLabels, scaleSteps, wrapWords } from './labels.ts'

describe('wrapWords', () => {
  it('bricht lange Namen an Leerzeichen um', () => {
    expect(wrapWords('Schneller Umbau', 11)).toEqual(['Schneller', 'Umbau'])
    expect(wrapWords('Weiter wie bisher', 11)).toEqual(['Weiter wie', 'bisher'])
  })

  it('lässt kurze Namen in einer Zeile', () => {
    expect(wrapWords('Eigener Weg', 11)).toEqual(['Eigener Weg'])
    expect(wrapWords('Schneller Umbau', 15)).toEqual(['Schneller Umbau'])
  })

  it('schneidet ein einzelnes langes Wort nicht ab', () => {
    expect(wrapWords('Versprechen gehalten', 8)).toEqual(['Versprechen', 'gehalten'])
  })
})

describe('placeLabels', () => {
  it('lässt weit auseinander liegende Beschriftungen in der ersten Zeile', () => {
    expect(placeLabels([{ x: 100, width: 60 }, { x: 400, width: 60 }], 600)).toEqual([
      { left: 70, row: 0 },
      { left: 370, row: 0 },
    ])
  })

  it('rückt eine Beschriftung zur Seite, solange ihr Punkt noch darunter liegt', () => {
    const [a, b] = placeLabels([{ x: 300, width: 80 }, { x: 380, width: 120 }], 600)
    expect(a).toEqual({ left: 260, row: 0 })
    expect(b).toEqual({ left: 348, row: 0 })
  })

  it('schiebt eine Beschriftung eine Zeile weiter, wenn Rücken nicht reicht', () => {
    const [a, b, c] = placeLabels([{ x: 300, width: 120 }, { x: 310, width: 120 }, { x: 500, width: 60 }], 600)
    expect(a.row).toBe(0)
    expect(b.row).toBe(1)
    expect(c.row).toBe(0)
  })

  it('gibt der ersten Beschriftung den Platz an der Skala, auch wenn sie weiter rechts liegt', () => {
    const [first, second] = placeLabels([{ x: 310, width: 120 }, { x: 300, width: 120 }], 600)
    expect(first.row).toBe(0)
    expect(second.row).toBe(1)
  })

  it('hält Beschriftungen am Rand innerhalb der Fläche', () => {
    const [left, right] = placeLabels([{ x: 5, width: 80 }, { x: 590, width: 80 }], 600)
    expect(left.left).toBe(0)
    expect(right.left).toBe(520)
  })
})

describe('scaleSteps', () => {
  it('wählt runde Striche mit etwas Luft nach oben', () => {
    expect(scaleSteps(20)).toEqual({ max: 25, step: 5 })
    expect(scaleSteps(3.2)).toEqual({ max: 4, step: 1 })
    expect(scaleSteps(44)).toEqual({ max: 50, step: 10 })
  })

  it('kommt mit fast null zurecht', () => {
    expect(scaleSteps(0)).toEqual({ max: 1, step: 0.5 })
  })
})
