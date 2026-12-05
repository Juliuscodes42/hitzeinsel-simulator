import { type CSSProperties, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { placeLabels, scaleSteps } from './labels.ts'
import { useWidth } from './useWidth.ts'

export interface ScalePath {
  id: string
  name: string
  value: number
}

interface Props {
  /** Hitzetage 1961–1990. */
  past: number
  /** Hitzetage 1995–2024. */
  present: number
  /** Hitzetage im gewählten Zeitraum, je Weg. */
  paths: ScalePath[]
  chosenId: string
  /** Was noch offen ist: vom schnellsten Klimaschutz bis „weiter wie bisher“. */
  open: [number, number]
}

interface Label {
  key: string
  side: 'above' | 'below'
  value: number
  className: string
  content: ReactNode
}

/** Unter dieser Breite stehen unter der Skala nur „Dein Weg“, die anderen Wege in der Liste darunter. */
const COMPACT_BELOW = 520

const count = (v: number) => (v < 10 ? v.toFixed(1).replace('.', ',') : Math.round(v).toString())
const tick = (v: number, step: number) => (step < 1 ? v.toFixed(1).replace('.', ',') : String(v))

/**
 * Der Wegweiser: ein Strahl mit den Hitzetagen früher, heute und bei jedem Weg.
 * Die gestrichelte Spanne ist das, was noch nicht entschieden ist.
 */
export function HeatScale({ past, present, paths, chosenId, open }: Props) {
  const area = useRef<HTMLDivElement>(null)
  const nodes = useRef(new Map<string, HTMLElement>())
  const width = useWidth(area, 0)
  const [measured, setMeasured] = useState<{ total: number; widths: Record<string, number> }>({
    total: 0,
    widths: {},
  })
  const [fontsLoaded, setFontsLoaded] = useState(0)
  /**
   * Beschriftungen, die schon an ihrem Platz standen. Nur sie gleiten zu einer neuen Stelle;
   * neue erscheinen gleich am richtigen Platz, statt hereinzurutschen.
   */
  const [settled, setSettled] = useState<ReadonlySet<string>>(() => new Set())

  const { max, step } = scaleSteps(Math.max(past, present, ...paths.map((p) => p.value)))
  const share = (v: number) => Math.min(Math.max(v, 0), max) / max
  const percent = (v: number) => `${(share(v) * 100).toFixed(3)}%`
  const compact = measured.total > 0 && measured.total < COMPACT_BELOW

  // Erst die anderen Wege von links nach rechts, dann „Dein Weg“: Er ist ohnehin am größten Punkt zu erkennen
  // und darf deshalb auch eine Zeile tiefer stehen, mittig unter seinem Punkt.
  const chosen = paths.find((p) => p.id === chosenId)
  const ordered = [...paths].sort((a, b) => (a.id === chosenId ? 1 : b.id === chosenId ? -1 : a.value - b.value))
  const labels: Label[] = [
    { key: 'past', side: 'above', value: past, className: 'hs-old', content: label('früher', past) },
    { key: 'present', side: 'above', value: present, className: 'hs-now', content: label('heute', present) },
    {
      key: 'open',
      side: 'above',
      value: (open[0] + open[1]) / 2,
      className: 'hs-open',
      content: 'noch offen',
    },
    ...ordered
      .filter((p) => !compact || p.id === chosenId)
      .map<Label>((p) => ({
        // „Dein Weg“ behält seinen Schlüssel, so gleitet die Beschriftung beim Umschalten mit dem Punkt mit.
        key: p.id === chosenId ? 'me' : p.id,
        side: 'below',
        value: p.value,
        className: `path-${p.id}${p.id === chosenId ? ' hs-me' : ''}`,
        content: (
          <>
            {p.id === chosenId && <small>Dein Weg</small>}
            {label(p.name, p.value)}
          </>
        ),
      })),
  ]

  // Breiten messen, bevor gezeichnet wird; so landet jede Beschriftung gleich am richtigen Platz.
  // Neu messen, wenn sich Text, Breite der Fläche oder die Schrift ändert.
  const signature = labels.map((l) => `${l.key}:${l.className}:${count(l.value)}`).join('|')
  useLayoutEffect(() => {
    const total = area.current?.clientWidth ?? 0
    const widths: Record<string, number> = {}
    nodes.current.forEach((el, key) => {
      widths[key] = el.offsetWidth
    })
    setMeasured((prev) =>
      prev.total === total &&
      Object.keys(widths).length === Object.keys(prev.widths).length &&
      Object.entries(widths).every(([k, w]) => prev.widths[k] === w)
        ? prev
        : { total, widths },
    )
  }, [signature, width, fontsLoaded])

  // Mit Absicht erst nach dem Zeichnen: Eine neue Beschriftung soll einmal ohne Gleiten an ihrem Platz
  // stehen, erst danach bekommt sie „is-settled“ und gleitet bei späteren Wechseln.
  useEffect(() => {
    const keys = measured.total > 0 ? Object.keys(measured.widths) : []
    // oxlint-disable-next-line react/set-state-in-effect
    setSettled((prev) => (keys.length === prev.size && keys.every((k) => prev.has(k)) ? prev : new Set(keys)))
  }, [measured])

  // Die Schrift kommt manchmal erst nach dem ersten Zeichnen; dann noch einmal messen.
  useEffect(() => {
    let alive = true
    document.fonts?.ready.then(() => alive && setFontsLoaded((n) => n + 1))
    return () => {
      alive = false
    }
  }, [])

  const places = new Map<string, { left: number; row: number }>()
  const rows = { above: 1, below: 1 }
  for (const side of ['above', 'below'] as const) {
    const items = labels.filter((l) => l.side === side)
    const placed = placeLabels(
      items.map((l) => ({ x: share(l.value) * measured.total, width: measured.widths[l.key] ?? 0 })),
      measured.total,
      10,
    )
    items.forEach((l, i) => {
      places.set(l.key, placed[i])
      rows[side] = Math.max(rows[side], placed[i].row + 1)
    })
  }

  const description =
    `Hitzetage im Jahr: früher ${count(past)}, heute ${count(present)}. ` +
    paths.map((p) => `${p.name}${p.id === chosenId ? ' (dein Weg)' : ''}: ${count(p.value)}`).join(', ') +
    '.'

  return (
    <div
      className="heat-scale"
      role="img"
      aria-label={description}
      style={{ '--above': rows.above, '--below': rows.below } as CSSProperties}
    >
      <div className="hs-area" ref={area}>
        <div className="hs-track" aria-hidden="true">
          <span className="hs-band" style={{ left: percent(open[0]), width: percent(open[1] - open[0]) }} />
          {[
            { key: 'past', value: past, className: 'hs-old' },
            { key: 'present', value: present, className: 'hs-now' },
            ...paths.map((p) => ({ key: p.id, value: p.value, className: `path-${p.id}` })),
          ].map((d) => (
            <span key={d.key} className={`hs-dot ${d.className}`} style={{ left: percent(d.value) }} />
          ))}
          {chosen && <span className={`hs-pin path-${chosen.id}`} style={{ left: percent(chosen.value) }} />}
        </div>
        {labels.map((l) => {
          const place = places.get(l.key) ?? { left: 0, row: 0 }
          const known = measured.total > 0 && l.key in measured.widths
          return (
            <span
              key={l.key}
              aria-hidden="true"
              ref={(el) => {
                if (el) nodes.current.set(l.key, el)
                else nodes.current.delete(l.key)
              }}
              className={`hs-label hs-${l.side} ${l.className}${settled.has(l.key) ? ' is-settled' : ''}`}
              style={
                {
                  left: known ? `${place.left}px` : percent(l.value),
                  visibility: known ? undefined : 'hidden',
                  '--r': place.row,
                } as CSSProperties
              }
            >
              {l.content}
            </span>
          )
        })}
      </div>
      <div className="hs-axis" aria-hidden="true">
        {Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step).map((v) => (
          <span key={v} style={{ left: percent(v) }}>
            {tick(v, step)}
          </span>
        ))}
      </div>
    </div>
  )
}

function label(name: string, value: number) {
  return (
    <>
      <span className="hs-name">{name}</span>
      <b>{count(value)}</b>
    </>
  )
}
