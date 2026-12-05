import { type CSSProperties, type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { Photo } from '../data/themes.ts'
import {
  bandOutline,
  CHART_FIRST,
  CHART_LAST,
  CHART_MAX,
  CHART_MIN,
  EARTH_LAST,
  EARTH_STEPS,
  earthFacts,
  endRange,
  measuredSeries,
  pathLine,
  peaksEarly,
  type Point,
  spreadLabels,
} from '../model/earthStory.ts'
import { rubberBand } from '../model/moneyStory.ts'
import type { WorldResult } from '../model/scenario.ts'
import { WARMING_2024 } from '../model/warming.ts'
import { PressButton } from './PressButton.tsx'
import { RollingNumber } from './RollingNumber.tsx'
import { attachStepInput } from './stepInput.ts'

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
const coarse = () => window.matchMedia?.('(pointer: coarse)').matches ?? false

const de = (v: number, digits = 1) => v.toFixed(digits).replace('.', ',')
const deg = (v: number) => `${de(v)} °C`
/** Farbe der großen Zahl: grün bis 1,5 °C, orange bis 2 °C, darüber rot. */
const tone = (v: number) => (v > 2 ? 'ms-damage' : v > 1.5 ? 'ms-fossil' : 'ms-clean')

const PULL_CIRC = 2 * Math.PI * 17

export interface EarthPath {
  id: string
  name: string
  result: WorldResult
}

interface Card {
  id: number
  step: number
  dir: number
  leaving: boolean
}

interface StoryData {
  chosen: EarthPath
  /** Alle gezeigten Wege außer dem eigenen, vom wärmsten zum kühlsten. */
  others: EarthPath[]
  range: [number, number]
  dip: boolean
  /** Öffnet „Kurve genau ansehen“, wenn es das Fenster gibt. */
  onDetails?: () => void
}

/** Die fünf Sätze. */
function stepContent(step: number, s: StoryData): ReactNode {
  const f = earthFacts(s.chosen.result)
  switch (step) {
    case 0:
      return (
        <>
          <p className="ms-kick">Gemessen</p>
          <p className="ms-num">{deg(WARMING_2024)}</p>
          <h2>So viel wärmer ist die Erde schon als vor der Industrialisierung.</h2>
          <p className="ms-text">
            Gemessen seit 1850. Die dünne Linie ist jedes einzelne Jahr, die dicke das Mittel über elf Jahre.
          </p>
          <p className="ms-src">HadCRUT5, Met Office; Bezug 1850 bis 1900</p>
        </>
      )
    case 1:
      return (
        <>
          <p className="ms-kick">Die Grenzen</p>
          <p className="ms-num es-num-mid">1,5 und 2&nbsp;°C</p>
          <h2>Darauf haben sich 2015 in Paris fast alle Länder geeinigt.</h2>
          <p className="ms-text">
            Möglichst unter <b>1,5 °C</b> bleiben, auf keinen Fall über <b>2 °C</b>. Jedes Zehntelgrad mehr macht
            Hitzewellen, Dürren und Starkregen häufiger.
          </p>
          <p className="ms-src">Übereinkommen von Paris 2015; Weltklimarat IPCC 2021</p>
        </>
      )
    case 2:
      return (
        <>
          <p className={`ms-kick es-kick path-${s.chosen.id}`}>Dein Weg: {s.chosen.name}</p>
          <p className={`ms-num ${tone(f.end)}`}>
            <RollingNumber value={f.end} from={WARMING_2024} format={deg} />
          </p>
          <h2>So warm wird die Erde bis 2100.</h2>
          <p className="ms-text">
            Wahrscheinlich zwischen <b>{deg(f.low)}</b> und <b>{deg(f.high)}</b>. Das zeigt die helle Fläche.
            {peaksEarly(f) &&
              ` Am wärmsten wird es um ${Math.round(f.peakYear / 5) * 5} mit ${deg(f.peak)}, danach sinkt es wieder.`}
          </p>
        </>
      )
    case 3:
      return (
        <>
          <p className="ms-kick">Die anderen Wege</p>
          <p className="ms-num es-num-mid">
            {de(s.range[0])} bis {deg(s.range[1])}
          </p>
          <h2>Welche Zahl es wird, ist noch offen.</h2>
          <ul className="es-others">
            {s.others.map((p) => (
              <li key={p.id} className={`path-${p.id}`}>
                {p.name} <b>{deg(earthFacts(p.result).end)}</b>
              </li>
            ))}
          </ul>
          {s.dip && (
            <p className="ms-meta">
              Bei schnellem Klimaschutz steigt die Kurve erst noch kurz an: Kohle und Öl erzeugen auch Dunst, der die Erde
              kühlt. Fällt er weg, zeigt sich die Erwärmung, die er versteckt hat.
            </p>
          )}
          {s.onDetails && (
            <p className="es-more-row">
              <button type="button" className="es-more" onClick={s.onDetails}>
                Kurve genau ansehen <span aria-hidden="true">→</span>
              </button>
            </p>
          )}
        </>
      )
    default:
      return f.neutralYear ? (
        <>
          <p className="ms-kick">Klimaneutral</p>
          <p className="ms-num ms-clean">{f.neutralYear}</p>
          <h2>Ab dann kommt unterm Strich kein Treibhausgas mehr dazu.</h2>
          <p className="ms-text">
            Heute sind es <b>{de(f.emitNow, 0)} Milliarden Tonnen</b> im Jahr. Erst bei null hört die Erde ungefähr auf,
            wärmer zu werden.
          </p>
        </>
      ) : (
        <>
          <p className="ms-kick">Klimaneutral</p>
          <p className="ms-num ms-damage">nie</p>
          <h2>Bei deinem Weg kommen auch 2100 noch Treibhausgase dazu.</h2>
          <p className="ms-text">
            <b>{de(f.emitEnd, 0)} Milliarden Tonnen</b> im Jahr, heute sind es {de(f.emitNow, 0)}. Solange etwas
            dazukommt, wird es weiter wärmer.
          </p>
        </>
      )
  }
}

interface ChartProps {
  w: number
  h: number
  cur: number
  paths: readonly EarthPath[]
  chosenId: string
}

/**
 * Die Grafik baut sich Schritt für Schritt auf: erst die Messung, dann die Grenzen, dann dein Weg
 * mit seinem Bereich, dann die anderen Wege. Im letzten Schritt zeigt sie, ab wann jeder Weg klimaneutral ist.
 */
function EarthChart({ w, h, cur, paths, chosenId }: ChartProps) {
  if (w < 40 || h < 40) return null
  const narrow = w < 440
  const m = { l: 30, r: narrow ? 46 : 138, t: 14, b: 22 }
  const iw = Math.max(10, w - m.l - m.r)
  const ih = Math.max(10, h - m.t - m.b)
  const X = (year: number) => m.l + ((year - CHART_FIRST) / (CHART_LAST - CHART_FIRST)) * iw
  const Y = (v: number) => m.t + ((CHART_MAX - Math.min(CHART_MAX, Math.max(CHART_MIN, v))) / (CHART_MAX - CHART_MIN)) * ih
  const line = (pts: readonly Point[]) => 'M' + pts.map(([a, b]) => `${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join('L')
  const g = (from: number, to: number, draw = false) =>
    `es-g${cur >= from && cur <= to ? ' is-on' : ''}${draw ? ' es-draw' : ''}`

  const { yearly, smooth } = measuredSeries()
  const chosen = paths.find((p) => p.id === chosenId)!
  const others = paths.filter((p) => p.id !== chosenId)
  const right = w - m.r

  // Beschriftungen bei 2100: im Schritt „Dein Weg“ an ihrer Stelle, bei allen Wegen auseinandergeschoben.
  const natural = paths.map((p) => Y(earthFacts(p.result).end) + 4)
  const spread = spreadLabels(natural, narrow ? 14 : 31,h - m.b - (narrow ? 0 : 14))
  const tag = (p: EarthPath, i: number) => {
    const end = earthFacts(p.result).end
    const shift = cur >= 3 ? spread[i] - natural[i] : 0
    const mine = p.id === chosenId
    return (
      <g key={p.id} className={`${g(mine ? 2 : 3, 3)} path-${p.id}`}>
        <circle className="es-end" cx={X(CHART_LAST)} cy={Y(end)} r={mine ? 6 : 4.5} />
        <g className="es-tag" style={{ transform: `translateY(${shift}px)` }}>
          <text className={`es-tag-value${mine ? ' is-mine' : ''}`} x={X(CHART_LAST) + 10} y={natural[i]}>
            {deg(end)}
          </text>
          {!narrow && (
            <text className="es-tag-name" x={X(CHART_LAST) + 10} y={natural[i] + 14}>
              {mine ? 'Dein Weg' : p.name}
            </text>
          )}
        </g>
      </g>
    )
  }

  // Klimaneutral: eine Zeile je Weg, von heute bis zu dem Jahr, ab dem nichts mehr dazukommt.
  const rows = [...paths].sort((a, b) => earthFacts(a.result).end - earthFacts(b.result).end)
  const top = m.t + 34
  const rowH = Math.min(82, (h - top - m.b - 8) / rows.length)
  const x0 = m.l
  const x1 = w - (narrow ? 34 : 70)
  const xs = (year: number) => x0 + ((Math.min(2100, year) - 2025) / 75) * (x1 - x0)

  return (
    <svg width={w} height={h} aria-hidden="true">
      <g className={g(0, 3)}>
        {[0, 1, 2, 3].map((v) => (
          <g key={v}>
            <line className="es-grid" x1={m.l} x2={right} y1={Y(v)} y2={Y(v)} />
            <text className="es-axis" x={m.l - 6} y={Y(v) + 4} textAnchor="end">
              {v}°
            </text>
          </g>
        ))}
        {(narrow ? [1900, 2000, 2100] : [1900, 1950, 2000, 2050, 2100]).map((y) => (
          <text key={y} className="es-axis" x={X(y)} y={h - 5} textAnchor="middle">
            {y}
          </text>
        ))}
      </g>

      <g className={g(1, 3)}>
        <rect className="es-zone-hot" x={m.l} y={m.t} width={iw} height={Math.max(0, Y(2) - m.t)} />
        <rect className="es-zone-warm" x={m.l} y={Y(2)} width={iw} height={Math.max(0, Y(1.5) - Y(2))} />
        <line className="es-limit es-limit-15" x1={m.l} x2={right} y1={Y(1.5)} y2={Y(1.5)} />
        <line className="es-limit es-limit-2" x1={m.l} x2={right} y1={Y(2)} y2={Y(2)} />
        <text className="es-limit-label es-limit-15" x={m.l + 6} y={Y(1.5) + 14}>
          Pariser Ziel 1,5 °C
        </text>
        <text className="es-limit-label es-limit-2" x={m.l + 6} y={Y(2) - 6}>
          Obergrenze 2 °C
        </text>
      </g>

      <g className={g(0, 3, true)}>
        <path className="es-ln es-measured" pathLength={1} d={line(yearly)} />
        <path className="es-ln es-smooth" pathLength={1} d={line(smooth)} />
      </g>

      <g className={g(3, 3, true)}>
        {others.map((p) => (
          <path key={p.id} className={`es-ln es-line path-${p.id}`} pathLength={1} d={line(pathLine(p.result))} />
        ))}
      </g>
      <g className={g(2, 3)}>
        <path className={`es-band path-${chosen.id}`} d={`${line(bandOutline(chosen.result))}Z`} />
      </g>
      <g className={g(2, 3, true)}>
        <path className={`es-ln es-line es-line-mine path-${chosen.id}`} pathLength={1} d={line(pathLine(chosen.result))} />
      </g>
      {paths.map(tag)}

      <g className={g(0, 3)}>
        <circle className="es-today" cx={X(2024)} cy={Y(WARMING_2024)} r={5} />
        <text className="es-today-label" x={X(2024) - 8} y={Y(WARMING_2024) - 10} textAnchor="end">
          heute
        </text>
      </g>

      <g className={g(4, 4, true)}>
        <text className="es-rows-title" x={x0} y={m.t + 12}>
          Ab wann ist die Welt klimaneutral?
        </text>
        {[2050, 2075, 2100].map((y) => (
          <line key={y} className="es-grid" x1={xs(y)} x2={xs(y)} y1={top} y2={h - m.b} />
        ))}
        {[2025, 2050, 2075, 2100].map((y) => (
          <text key={y} className="es-axis" x={xs(y)} y={h - 5} textAnchor="middle">
            {y}
          </text>
        ))}
        {rows.map((p, i) => {
          const yv = top + (i + 0.62) * rowH
          const n = p.result.neutralYear
          const xe = xs(n ?? 2100)
          const mine = p.id === chosenId
          return (
            <g key={p.id} className={`es-row path-${p.id}${mine ? ' is-mine' : ''}`}>
              <text className="es-row-name" x={x0} y={yv - 11}>
                {mine ? `${p.name} · dein Weg` : p.name}
              </text>
              <path className="es-ln es-row-bar" pathLength={1} d={`M${x0},${yv}H${xe}`} />
              {n ? (
                <>
                  <circle className="es-row-end" cx={xe} cy={yv} r={7} />
                  <text className="es-row-year" x={xe + 12} y={yv + 5}>
                    {n}
                  </text>
                </>
              ) : (
                <>
                  <path className="es-row-arrow" d={`M${xe + 3},${yv - 7}l10,7l-10,7z`} />
                  <text className="es-row-never" x={xe - 2} y={yv - 11} textAnchor="end">
                    nie
                  </text>
                </>
              )}
            </g>
          )
        })}
      </g>
    </svg>
  )
}

interface Props {
  /** Alle Wege, die gezeigt werden (die vier Stufen, dazu der eigene, wenn er gewählt ist). */
  paths: readonly EarthPath[]
  chosenId: string
  /** Foto hinter der Seite, für die Bildunterschrift. */
  photo: Photo
  /** Mit welchem Schritt es losgeht: 0, oder der letzte, wenn man aus dem Geld-Teil zurückkommt. */
  startAt?: number
  /** Gerade mit Schwung hereingescrollt: kurz stillhalten, damit der Rest des Schwungs nicht weiterblättert. */
  settle?: boolean
  /** Inhalt für „Kurve genau ansehen“: ausführliche Kurve, Ausstoß und Wege-Umschalter. */
  details?: ReactNode
  onBack: () => void
  /** Weiter in den Geld-Teil: per Knopf, oder `byScroll`, wenn man am letzten Schritt weiterscrollt. */
  onDone: (byScroll?: boolean) => void
}

/**
 * „Was passiert mit der Erde?“ als Schritt-Geschichte, mit derselben Raste wie der Geld-Teil.
 * Wer am letzten Schritt weiterscrollt, landet ohne Bruch bei „Kann sich die Welt das leisten?“.
 */
export function EarthStory({ paths, chosenId, photo, startAt = 0, settle = false, details, onBack, onDone }: Props) {
  const first = Math.min(EARTH_LAST, Math.max(0, startAt))
  const [cur, setCur] = useState(first)
  const [cards, setCards] = useState<Card[]>([{ id: 0, step: first, dir: 1, leaving: false }])
  const [size, setSize] = useState({ w: 0, h: 0 })
  const root = useRef<HTMLElement>(null)
  const fig = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const pullRing = useRef<SVGCircleElement>(null)
  const engine = useRef<{ go: (dir: -1 | 1) => void } | null>(null)
  const detailsDialog = useRef<HTMLDialogElement>(null)
  const detailsTitle = useId()
  const done = useRef(onDone)

  useLayoutEffect(() => {
    done.current = onDone
  }, [onDone])

  useEffect(() => {
    const el = fig.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const host = root.current
    if (!host) return
    const reduce = calm()
    let step = first
    let cardId = 0

    function pull(amount: number, dir: -1 | 0 | 1) {
      const c = card.current
      if (c) {
        const px = rubberBand(amount, dir) * 0.55
        c.style.transform = px ? `translateY(${-px}px)` : ''
        c.style.opacity = px ? String(1 - Math.min(0.45, Math.abs(px) / 200)) : ''
      }
      if (pullRing.current) pullRing.current.setAttribute('stroke-dashoffset', String(PULL_CIRC * (1 - Math.min(1, amount))))
    }

    function commit(dir: -1 | 1) {
      pull(0, 0)
      const next = step + dir
      if (next > EARTH_LAST) {
        done.current(true)
        return
      }
      if (next < 0) return
      step = next
      const leaving = cardId
      cardId += 1
      const id = cardId
      setCur(next)
      setCards((list) => [
        ...list.map((c) => (c.id === leaving ? { ...c, dir, leaving: true } : c)),
        { id, step: next, dir, leaving: false },
      ])
      window.setTimeout(() => setCards((list) => list.filter((c) => c.id !== leaving)), 600)
      if (coarse() && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(8)
    }

    if (pullRing.current) pullRing.current.setAttribute('stroke-dasharray', String(PULL_CIRC))
    pull(0, 0)
    const input = attachStepInput(host, { pull, commit }, reduce, settle ? 900 : 0)
    host.querySelector<HTMLElement>('.ms-stage')?.focus({ preventScroll: true })
    engine.current = { go: input.go }
    return () => {
      engine.current = null
      input.dispose()
    }
    // Startschritt und Schwung zählen nur beim Öffnen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const chosen = paths.find((p) => p.id === chosenId) ?? paths[0]
  const others = paths
    .filter((p) => p.id !== chosen.id)
    .sort((a, b) => earthFacts(b.result).end - earthFacts(a.result).end)
  const data: StoryData = {
    chosen,
    others,
    range: endRange(paths.map((p) => p.result)),
    dip: paths.some((p) => peaksEarly(earthFacts(p.result))),
    onDetails: details ? () => detailsDialog.current?.showModal() : undefined,
  }
  const coarseInput = coarse()

  return (
    <main className="ms es" ref={root} data-step={cur}>
      <header className="ms-top">
        <p className="ms-kicker">Frage 3 von 4 · Was passiert mit der Erde?</p>
      </header>

      <section
        className="ms-stage glass"
        tabIndex={0}
        aria-label={`Was passiert mit der Erde? Schritt ${cur + 1} von ${EARTH_STEPS}. Weiter mit Scrollen, Wischen oder den Pfeiltasten.`}
      >
        <div className="ms-copy" aria-live="polite">
          {cards.map((c) => (
            <div
              key={c.id}
              ref={c.leaving ? undefined : card}
              className={`ms-card ${c.leaving ? 'is-leaving' : 'is-entering'}`}
              style={{ '--dir': c.dir } as CSSProperties}
              aria-hidden={c.leaving || undefined}
            >
              {stepContent(c.step, data)}
            </div>
          ))}
        </div>
        <div className="es-fig" ref={fig}>
          <EarthChart w={size.w} h={size.h} cur={cur} paths={paths} chosenId={chosen.id} />
        </div>
      </section>

      <footer className="ms-foot">
        <div className="ms-foot-start">
          <button type="button" className="back ms-back" onClick={onBack}>
            <span aria-hidden="true">←</span> <span className="ms-back-text">Zurück</span>
          </button>
          <ol className="ms-dots" aria-hidden="true">
            {Array.from({ length: EARTH_STEPS }, (_, i) => (
              <li key={i} className={i === cur ? 'is-on' : i < cur ? 'is-done' : undefined} />
            ))}
          </ol>
        </div>
        <button type="button" className="ms-pull" onClick={() => engine.current?.go(1)} aria-label="Nächster Schritt">
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <circle className="ms-pull-bg" cx="20" cy="20" r="17" />
            <circle ref={pullRing} className="ms-pull-ring" cx="20" cy="20" r="17" />
            <path className="ms-pull-arrow" d="M14 17l6 6 6-6" />
          </svg>
          <span>{coarseInput ? 'Wischen' : 'Scrollen'}</span>
        </button>
        <span className="ms-skip">
          <PressButton className={`next${cur === EARTH_LAST ? ' is-ready' : ''}`} onPress={() => onDone()}>
            Kann sich die Welt das leisten? <span className="next-arrow" aria-hidden="true">→</span>
          </PressButton>
        </span>
      </footer>
      <p className="ms-credit">Bild: {photo.place}</p>

      {details && (
        <dialog
          ref={detailsDialog}
          className="info-dialog es-details"
          aria-labelledby={detailsTitle}
          onClick={(e) => {
            if (e.target === e.currentTarget) e.currentTarget.close()
          }}
        >
          <div className="info-content">
            <div className="info-header">
              <h2 id={detailsTitle}>Die Kurve genau</h2>
              <button
                type="button"
                className="info-close"
                onClick={() => detailsDialog.current?.close()}
                aria-label="Schließen"
              >
                ×
              </button>
            </div>
            {details}
          </div>
        </dialog>
      )}
    </main>
  )
}
