import { describe, expect, it } from 'vitest'
import { wrapWords } from './labels.ts'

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
