import { useLayoutEffect, useRef } from 'react'

interface Props {
  value: number
  format: (v: number) => string
  /** Beim ersten Zeigen von hier aus loslaufen, z. B. vom Wert des vorher gewählten Wegs. */
  from?: number | null
  className?: string
}

/** Kritisch gedämpfte Feder: läuft zügig an und kommt ohne Nachschwingen an, damit die Zahl lesbar bleibt. */
const OMEGA = 9
const settle = (t: number) => 1 - (1 + OMEGA * t) * Math.exp(-OMEGA * t)

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/**
 * Eine Zahl, die zu ihrem neuen Wert rollt statt zu springen.
 * Der Text wird direkt gesetzt, nicht über React, damit nicht jedes Bild neu gerendert wird.
 */
export function RollingNumber({ value, format, from, className }: Props) {
  const el = useRef<HTMLSpanElement>(null)
  const shown = useRef<number | null>(null)

  useLayoutEffect(() => {
    const node = el.current
    if (!node) return
    const start = shown.current ?? from ?? value
    const delta = value - start
    const done = () => {
      shown.current = value
      node.textContent = format(value)
    }
    if (Math.abs(delta) < 1e-9 || calm()) {
      done()
      return
    }
    node.textContent = format(start)
    const t0 = performance.now()
    let raf = requestAnimationFrame(function frame(now) {
      const t = (now - t0) / 1000
      if (t >= 0.9) {
        done()
        return
      }
      shown.current = start + delta * settle(t)
      node.textContent = format(shown.current)
      raf = requestAnimationFrame(frame)
    })
    return () => cancelAnimationFrame(raf)
    // `from` zählt nur beim ersten Mal; `format` darf bei jedem Rendern neu sein.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  return <span ref={el} className={className} />
}
