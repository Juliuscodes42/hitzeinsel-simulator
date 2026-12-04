import { useEffect, useRef, useState } from 'react'
import type { Slide } from '../model/messages.ts'
import { PressButton } from './PressButton.tsx'

interface Props {
  slides: Slide[]
  claim: string
  photoPlace: string
  onRestart: () => void
  /** Meldet, welcher Satz gerade zu sehen ist (der hinterste, falls zwei halb zu sehen sind). */
  onSlide?: (index: number) => void
  /** Bildunterschrift für einzelne Sätze, z. B. wenn dahinter das Gegenbild steht. */
  captions?: Readonly<Record<number, string>>
}

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/**
 * Der Schluss: ein Satz pro Bildschirm. Beim Wischen rastet jeder Satz ein und wird
 * eingeblendet, sobald er zur Hälfte zu sehen ist. Am Ende steht das Schlusswort.
 */
export function Finale({ slides, claim, photoPlace, onRestart, onSlide, captions = {} }: Props) {
  const root = useRef<HTMLElement>(null)
  const [shown, setShown] = useState<ReadonlySet<number>>(() => new Set([0]))

  useEffect(() => {
    const sections = [...(root.current?.querySelectorAll<HTMLElement>('.fn-slide') ?? [])]
    if (typeof IntersectionObserver === 'undefined') {
      setShown(new Set(sections.map((_, i) => i)))
      return
    }
    const observer = new IntersectionObserver(
      (entries) =>
        setShown((prev) => {
          const next = new Set(prev)
          for (const entry of entries) {
            const index = sections.indexOf(entry.target as HTMLElement)
            if (entry.isIntersecting) next.add(index)
            else next.delete(index)
          }
          return next
        }),
      { threshold: 0.45 },
    )
    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (shown.size) onSlide?.(Math.max(...shown))
  }, [shown, onSlide])

  const goOn = (index: number) => {
    const target = root.current?.querySelectorAll<HTMLElement>('.fn-slide')[index + 1]
    target?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' })
  }

  const total = slides.length
  return (
    <main className="finale" ref={root} aria-labelledby="end-title">
      <h1 id="end-title" className="visually-hidden">
        Zum Schluss
      </h1>
      {slides.map((slide, i) => (
        <section key={slide.title} className={`fn-slide${shown.has(i) ? ' is-in' : ''}`}>
          <div className="fn-in">
            <p className="fn-kicker">
              {i + 1} von {total}
            </p>
            <p className={`fn-key${slide.key.length > 7 ? ' fn-key-long' : ''}`} aria-hidden="true">
              {slide.key}
            </p>
            <h2>{slide.title}</h2>
            <p className="fn-text">{slide.text}</p>
          </div>
          <button type="button" className="fn-next" onClick={() => goOn(i)}>
            weiter <span aria-hidden="true">↓</span>
          </button>
          {captions[i] && <p className="fn-place">{captions[i]}</p>}
        </section>
      ))}
      <section className={`fn-slide fn-last${shown.has(total) ? ' is-in' : ''}`}>
        <div className="fn-in">
          <p className="fn-kicker">Zum Schluss</p>
          <h2>{claim}</h2>
          <p className="fn-thanks">Vielen Dank für deine Teilnahme!</p>
          <PressButton className="go" onPress={onRestart}>
            Nochmal von vorn <span className="go-arrow" aria-hidden="true">↺</span>
          </PressButton>
        </div>
        <p className="fn-place">Bild: {photoPlace}</p>
      </section>
    </main>
  )
}
