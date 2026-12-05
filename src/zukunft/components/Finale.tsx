import { type CSSProperties, useEffect, useRef, useState } from 'react'
import type { Slide } from '../model/messages.ts'
import { PressButton } from './PressButton.tsx'
import { attachStepInput } from './stepInput.ts'

interface Props {
  slides: Slide[]
  claim: string
  photoPlace: string
  onRestart: () => void
  /** Meldet, welcher Satz gerade zu sehen ist. */
  onSlide?: (index: number) => void
  /** Bildunterschrift für einzelne Sätze, z. B. wenn dahinter das Gegenbild steht. */
  captions?: Readonly<Record<number, string>>
}

interface Card {
  id: number
  index: number
  /** 1: kam von unten (weiter), −1: kam von oben (zurück). */
  dir: -1 | 1
  leaving: boolean
}

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/**
 * Der Schluss: ein Satz pro Bildschirm. Wie im Geld-Teil rastet jeder Ruck genau einen
 * Satz weiter, auch mit viel Schwung auf dem Touchpad. Der neue Satz federt herein, der alte
 * rutscht in Leserichtung weg. Am Ende steht das Schlusswort.
 */
export function Finale({ slides, claim, photoPlace, onRestart, onSlide, captions = {} }: Props) {
  const total = slides.length
  const root = useRef<HTMLElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const engine = useRef<{ go: (dir: -1 | 1) => void } | null>(null)
  const [cur, setCur] = useState(0)
  const [cards, setCards] = useState<Card[]>([{ id: 0, index: 0, dir: 1, leaving: false }])

  useEffect(() => {
    const el = root.current
    if (!el) return
    let at = 0
    let born = 0
    const reduce = calm()

    /** Beim Ziehen geht der Satz ein Stück mit, beim Loslassen federt er zurück. */
    const pull = (amount: number, dir: -1 | 0 | 1) => {
      const s = inner.current?.style
      if (!s || reduce) return
      s.transition = amount ? 'transform 0.12s ease-out, opacity 0.12s ease-out' : ''
      s.transform = amount ? `translateY(${-dir * Math.min(1, amount) * 34}px)` : ''
      s.opacity = amount ? String(1 - Math.min(1, amount) * 0.3) : ''
    }

    const commit = (dir: -1 | 1) => {
      const next = at + dir
      if (next < 0 || next > total) {
        pull(0, 0)
        return
      }
      at = next
      const id = ++born
      setCur(next)
      setCards((cs) => [
        ...cs.filter((c) => !c.leaving).map((c) => ({ ...c, dir, leaving: true })),
        { id, index: next, dir, leaving: false },
      ])
      window.setTimeout(() => setCards((cs) => cs.filter((c) => !c.leaving || c.id >= id)), 700)
    }

    const input = attachStepInput(el, { pull, commit }, reduce)
    engine.current = { go: input.go }
    el.focus({ preventScroll: true })
    return () => {
      engine.current = null
      input.dispose()
    }
  }, [total])

  useEffect(() => {
    onSlide?.(cur)
  }, [cur, onSlide])

  /** Inhalt eines Satzes. Nur der aktuelle (`live`) bekommt die Ziehbewegung. */
  function slide(index: number, live: boolean) {
    if (index === total) {
      return (
        <>
          <div className="fn-in" ref={live ? inner : undefined}>
            <p className="fn-kicker">Zum Schluss</p>
            <h2>{claim}</h2>
            <p className="fn-thanks">Vielen Dank für deine Teilnahme!</p>
            <PressButton className="go" onPress={onRestart}>
              Nochmal von vorn <span className="go-arrow" aria-hidden="true">↺</span>
            </PressButton>
          </div>
          <p className="fn-place">Bild: {photoPlace}</p>
        </>
      )
    }
    const s = slides[index]
    return (
      <>
        <div className="fn-in" ref={live ? inner : undefined}>
          <p className="fn-kicker">
            {index + 1} von {total}
          </p>
          <p className={`fn-key${s.key.length > 7 ? ' fn-key-long' : ''}`} aria-hidden="true">
            {s.key}
          </p>
          <h2>{s.title}</h2>
          <p className="fn-text">{s.text}</p>
        </div>
        <button type="button" className="fn-next" onClick={() => engine.current?.go(1)}>
          weiter <span aria-hidden="true">↓</span>
        </button>
        {captions[index] && <p className="fn-place">{captions[index]}</p>}
      </>
    )
  }

  return (
    <main
      className="finale"
      ref={root}
      tabIndex={-1}
      aria-labelledby="end-title"
      aria-describedby="end-hint"
    >
      <h1 id="end-title" className="visually-hidden">
        Zum Schluss
      </h1>
      <p id="end-hint" className="visually-hidden">
        Weiter mit Scrollen, Wischen oder den Pfeiltasten.
      </p>
      <div className="fn-deck" aria-live="polite">
        {cards.map((c) => (
          <section
            key={c.id}
            className={`fn-slide${c.index === total ? ' fn-last' : ''} ${c.leaving ? 'is-leaving' : 'is-entering'}`}
            style={{ '--dir': c.dir } as CSSProperties}
            aria-hidden={c.leaving || undefined}
            inert={c.leaving}
          >
            {slide(c.index, !c.leaving)}
          </section>
        ))}
      </div>
      <ol className="fn-dots" aria-hidden="true">
        {Array.from({ length: total + 1 }, (_, i) => (
          <li key={i} className={i === cur ? 'is-on' : i < cur ? 'is-done' : undefined} />
        ))}
      </ol>
    </main>
  )
}
