import { type PointerEvent, useEffect, useRef, useState } from 'react'
import { wrapWords } from './labels.ts'
import { GLOBAL_LAST_YEAR, globalAnomaly, globalSmoothed } from '../model/cityClimate.ts'
import type { WorldResult } from '../model/scenario.ts'
import { WARMING_2024, type WarmingPoint } from '../model/warming.ts'
import { useWidth } from './useWidth.ts'

/* ---------- Grundmaße ---------- */

const FIRST = 1850
const LAST = 2100
const MIN_SPAN = 12
/** Zeilenabstand der kleinen Namen rechts neben der Grafik. */
const SMALL_LINE = 13
/** Geschätzte Breite eines Zeichens im Werte-Kasten (12px-Schrift), eher großzügig. */
const TIP_CHAR = 6.2

const degrees = (v: number, digits = 1) => `${v.toFixed(digits).replace('.', ',')}\u00a0°C`

/** Feste Ausschnitte zum Antippen. */
const PRESETS: { label: string; range: [number, number] }[] = [
  { label: 'Alles seit 1850', range: [1850, 2100] },
  { label: 'Seit 1950', range: [1950, 2100] },
  { label: 'Dein Leben', range: [2000, 2100] },
  { label: 'Die nächsten 30 Jahre', range: [2015, 2060] },
]

function niceStep(span: number, targets: number[], maxTicks = 7): number {
  return targets.find((step) => span / step <= maxTicks) ?? targets[targets.length - 1]
}

const clampRange = (from: number, to: number): [number, number] => {
  let span = Math.min(LAST - FIRST, Math.max(MIN_SPAN, to - from))
  let a = from
  if (a < FIRST) a = FIRST
  if (a + span > LAST) a = LAST - span
  span = Math.min(span, LAST - a)
  return [a, a + span]
}

interface Props {
  chosen: WorldResult
  chosenName: string
  /** Zum Vergleich gestrichelt: „weiter wie bisher“. */
  reference?: WorldResult
}

interface Series {
  measured: [number, number][]
  smooth: [number, number][]
}

let measuredCache: Series | undefined
function measuredSeries(): Series {
  if (!measuredCache) {
    const measured: [number, number][] = []
    const smooth: [number, number][] = []
    for (let year = FIRST; year <= GLOBAL_LAST_YEAR; year++) {
      measured.push([year, globalAnomaly(year)])
      smooth.push([year, globalSmoothed(year)])
    }
    measuredCache = { measured, smooth }
  }
  return measuredCache
}

/**
 * Erwärmung der Erde: gemessen bis heute, danach berechnet für den gewählten Weg.
 * Zoomen: Ausschnitt-Knöpfe, Plus/Minus, Strg + Mausrad. Verschieben: ziehen.
 * Antippen oder Überfahren zeigt die Werte eines Jahres.
 */
export function WarmingChart({ chosen, chosenName, reference }: Props) {
  const [range, setRange] = useState<[number, number]>([1950, 2100])
  const [hoverYear, setHoverYear] = useState<number | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const boxRef = useRef<HTMLElement>(null)
  const width = useWidth(boxRef)
  const W = Math.round(Math.min(760, Math.max(300, width)))
  const narrow = W < 520
  const H = narrow ? Math.round(W * 0.9) : 340
  const PAD = { left: narrow ? 42 : 52, right: narrow ? 82 : 128, top: 34, bottom: 40 }
  const labelChars = narrow ? 12 : 19
  const drag = useRef<{ x: number; range: [number, number]; moved: boolean } | null>(null)
  const [from, to] = range
  const { measured, smooth } = measuredSeries()
  const showReference = reference && reference !== chosen

  /* ---------- Maßstab: y passt sich dem sichtbaren Ausschnitt an ---------- */
  const visible = (points: [number, number][]) => points.filter(([y]) => y >= from - 1 && y <= to + 1).map(([, v]) => v)
  const values = [
    ...visible(measured),
    ...visible(chosen.warming.map((p) => [p.year, p.high])),
    ...visible(chosen.warming.map((p) => [p.year, p.low])),
    ...(showReference ? visible(reference.warming.map((p) => [p.year, p.best])) : []),
  ]
  const yMin = Math.floor((Math.min(...values) - 0.05) * 4) / 4
  const yMax = Math.max(yMin + 1, Math.ceil((Math.max(...values, to >= 2030 ? 2 : -Infinity) + 0.15) * 2) / 2)

  const plotW = W - PAD.left - PAD.right
  const plotH = H - PAD.top - PAD.bottom
  const x = (year: number) => PAD.left + ((year - from) / (to - from)) * plotW
  const y = (v: number) => PAD.top + plotH - ((v - yMin) / (yMax - yMin)) * plotH
  const path = (pts: [number, number][]) =>
    pts.map(([px, py], i) => `${i === 0 ? 'M' : 'L'}${x(px).toFixed(1)},${y(py).toFixed(1)}`).join(' ')

  const yStep = niceStep(yMax - yMin, [0.25, 0.5, 1], Math.max(3, Math.floor(plotH / 36)))
  const yTicks: number[] = []
  for (let v = Math.ceil(yMin / yStep) * yStep; v <= yMax + 1e-9; v += yStep) yTicks.push(Math.round(v * 100) / 100)
  const xStep = niceStep(to - from, [5, 10, 20, 25, 50, 100], Math.max(2, Math.floor(plotW / 56)))
  const xTicks: number[] = []
  for (let year = Math.ceil(from / xStep) * xStep; year <= to; year += xStep) xTicks.push(year)

  const band =
    path(chosen.warming.map((p) => [p.year, p.high])) +
    ' ' +
    [...chosen.warming]
      .reverse()
      .map((p) => `L${x(p.year).toFixed(1)},${y(p.low).toFixed(1)}`)
      .join(' ') +
    ' Z'

  /* ---------- Beschriftung am Ende der Linien ---------- */
  const endYear = Math.min(to, 2100)
  const pointAt = (pts: WarmingPoint[], year: number) => pts.find((p) => p.year === Math.round(year)) ?? pts[pts.length - 1]
  const labels: { lines: string[]; value: number; className: string }[] = []
  if (endYear > 2024) {
    labels.push({ lines: wrapWords(chosenName, labelChars), value: pointAt(chosen.warming, endYear).best, className: 'label-chosen' })
    if (showReference)
      labels.push({ lines: wrapWords('Weiter wie bisher', labelChars), value: pointAt(reference.warming, endYear).best, className: 'label-reference' })
  }
  const labelY = labels.map((l) => y(l.value))
  if (labelY.length === 2) {
    // Die obere Beschriftung braucht Platz für Zahl und alle Namenszeilen, bevor die untere beginnt.
    const up = labelY[0] < labelY[1] ? 0 : 1
    const needed = 30 + (labels[up].lines.length - 1) * SMALL_LINE
    const gap = labelY[1 - up] - labelY[up]
    if (gap < needed) {
      labelY[up] -= (needed - gap) / 2
      labelY[1 - up] += (needed - gap) / 2
    }
  }

  /* ---------- Bedienung ---------- */
  const yearAt = (clientX: number) => {
    const rect = svgRef.current!.getBoundingClientRect()
    const svgX = ((clientX - rect.left) / rect.width) * W
    return from + ((svgX - PAD.left) / plotW) * (to - from)
  }

  const zoom = (factor: number, center = (from + to) / 2) => {
    const span = (to - from) * factor
    const share = (center - from) / (to - from)
    setRange(clampRange(center - span * share, center - span * share + span))
  }

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      const rect = svg.getBoundingClientRect()
      const svgX = ((event.clientX - rect.left) / rect.width) * W
      setRange(([a, b]) => {
        const center = a + ((svgX - PAD.left) / plotW) * (b - a)
        const span = (b - a) * (event.deltaY > 0 ? 1.2 : 1 / 1.2)
        const share = (center - a) / (b - a)
        return clampRange(center - span * share, center - span * share + span)
      })
    }
    svg.addEventListener('wheel', onWheel, { passive: false })
    return () => svg.removeEventListener('wheel', onWheel)
  }, [W, PAD.left, plotW])

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    drag.current = { x: event.clientX, range, moved: false }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const d = drag.current
    if (d && Math.abs(event.clientX - d.x) > 4) {
      d.moved = true
      const rect = svgRef.current!.getBoundingClientRect()
      const years = ((event.clientX - d.x) / rect.width) * W * ((d.range[1] - d.range[0]) / plotW)
      setRange(clampRange(d.range[0] - years, d.range[1] - years))
      setHoverYear(null)
      return
    }
    const year = Math.round(yearAt(event.clientX))
    setHoverYear(year >= from && year <= to ? year : null)
  }
  const onPointerUp = () => {
    drag.current = null
  }

  /* ---------- Werte des gewählten Jahres ---------- */
  let tooltip: { year: number; lines: string[]; value: number } | null = null
  if (hoverYear !== null) {
    if (hoverYear <= GLOBAL_LAST_YEAR) {
      const v = globalAnomaly(hoverYear)
      tooltip = {
        year: hoverYear,
        value: v,
        lines: [`gemessen: ${degrees(v, 2)}`, `geglättet: ${degrees(globalSmoothed(hoverYear), 2)}`],
      }
    } else {
      const p = pointAt(chosen.warming, hoverYear)
      const lines = [`${chosenName}: ${degrees(p.best)}`, `wahrscheinlich ${degrees(p.low)} bis ${degrees(p.high)}`]
      if (showReference) lines.push(`Weiter wie bisher: ${degrees(pointAt(reference.warming, hoverYear).best)}`)
      tooltip = { year: hoverYear, value: p.best, lines }
    }
  }

  const todayVisible = 2024 >= from && 2024 <= to
  const tipX = tooltip ? x(tooltip.year) : 0
  const tipLeft = tipX > PAD.left + plotW * 0.6
  // Der Kasten bleibt immer ganz in der Grafik: lange Zeilen werden umbrochen, der Kasten an den Rand geschoben.
  const tipMaxW = Math.min(240, W - 8)
  const tipLines = tooltip ? tooltip.lines.flatMap((line) => wrapWords(line, Math.floor((tipMaxW - 24) / TIP_CHAR))) : []
  const tipW = Math.min(tipMaxW, Math.max(...tipLines.map((l) => l.length), 4) * TIP_CHAR + 24)
  const tipBoxX = Math.min(Math.max(tipLeft ? tipX - 12 - tipW : tipX + 12, 4), W - 4 - tipW)

  return (
    <figure className="chart warming-chart" ref={boxRef}>
      <div className="chart-tools" role="group" aria-label="Ausschnitt der Grafik">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            className="chip chip-small"
            aria-pressed={from === p.range[0] && to === p.range[1]}
            onClick={() => setRange(p.range)}
          >
            {p.label}
          </button>
        ))}
        <span className="zoom-buttons">
          <button type="button" className="chip chip-small" onClick={() => zoom(1 / 1.5)} aria-label="Hineinzoomen">
            +
          </button>
          <button type="button" className="chip chip-small" onClick={() => zoom(1.5)} aria-label="Herauszoomen">
            −
          </button>
        </span>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Erwärmung der Erde von ${Math.round(from)} bis ${Math.round(to)}. ${chosenName}: ${degrees(chosen.warming[chosen.warming.length - 1].best)} im Jahr 2100.`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={() => {
          setHoverYear(null)
          drag.current = null
        }}
      >
        <defs>
          <clipPath id="plot-area">
            <rect x={PAD.left} y={PAD.top - 4} width={plotW} height={plotH + 8} />
          </clipPath>
        </defs>

        <text x={PAD.left - 34} y={14} className="axis-title">
          {narrow ? 'wärmer als 1850–1900, in °C' : 'So viel wärmer als vor der Industrialisierung (1850–1900), in °C'}
        </text>
        {yTicks.map((v) => (
          <g key={v}>
            <line x1={PAD.left} x2={PAD.left + plotW} y1={y(v)} y2={y(v)} className={v === 0 ? 'zero' : 'grid'} />
            <text x={PAD.left - 8} y={y(v) + 4} className="axis" textAnchor="end">
              {v.toString().replace('.', ',')}°
            </text>
          </g>
        ))}
        {xTicks.map((year) => (
          <text key={year} x={x(year)} y={H - PAD.bottom + 20} className="axis" textAnchor="middle">
            {year}
          </text>
        ))}

        <g clipPath="url(#plot-area)">
          {[1.5, 2].map((v) =>
            v > yMin && v < yMax ? (
              <g key={v}>
                <line x1={PAD.left} x2={PAD.left + plotW} y1={y(v)} y2={y(v)} className="goal" />
                <text x={PAD.left + 6} y={y(v) - 5} className="goal-label">
                  {narrow ? `Paris ${v.toString().replace('.', ',')}\u00a0°C` : v === 1.5 ? 'Pariser Ziel: 1,5 °C' : 'Obergrenze laut Paris: 2 °C'}
                </text>
              </g>
            ) : null,
          )}
          {todayVisible && <line x1={x(2024)} x2={x(2024)} y1={PAD.top} y2={PAD.top + plotH} className="today" />}
          <path d={path(measured)} className="observed" />
          <path d={path(smooth)} className="observed-smooth" />
          {showReference && <path d={path(reference.warming.map((p) => [p.year, p.best]))} className="reference" />}
          <path d={band} className="band" />
          <path d={path(chosen.warming.map((p) => [p.year, p.best]))} className="projection" />
          {todayVisible && (
            <g>
              <circle cx={x(2024)} cy={y(WARMING_2024)} r={5} className="today-dot" />
              <text x={x(2024) + 8} y={y(WARMING_2024) + 20} className="today-label">
                heute {degrees(WARMING_2024)}
              </text>
            </g>
          )}
        </g>

        {labels.map((l, i) => (
          <g key={l.className}>
            <circle cx={x(endYear)} cy={y(l.value)} r={4} className={`${l.className}-dot`} />
            <text x={PAD.left + plotW + 8} y={labelY[i] + 4} className={l.className}>
              {degrees(l.value)}
            </text>
            <text y={labelY[i] + 17} className="label-small">
              {l.lines.map((line, j) => (
                <tspan key={`${j}-${line}`} x={PAD.left + plotW + 8} dy={j === 0 ? 0 : SMALL_LINE}>
                  {line}
                </tspan>
              ))}
            </text>
          </g>
        ))}

        {tooltip && (
          <g className="tooltip" pointerEvents="none">
            <line x1={tipX} x2={tipX} y1={PAD.top} y2={PAD.top + plotH} className="tooltip-line" />
            <circle cx={tipX} cy={y(tooltip.value)} r={4} className="tooltip-dot" />
            <g transform={`translate(${tipBoxX} ${PAD.top + 6})`}>
              <rect width={tipW} height={22 + tipLines.length * 17} rx={8} className="tooltip-box" />
              <text x={12} y={18} className="tooltip-year">
                {tooltip.year}
              </text>
              {tipLines.map((line, i) => (
                <text key={`${i}-${line}`} x={12} y={36 + i * 17} className="tooltip-text">
                  {line}
                </text>
              ))}
            </g>
          </g>
        )}
      </svg>
      <p className="chart-help">
        Tippe oder fahre über die Grafik, um die Werte eines Jahres zu sehen. Ziehen verschiebt, Plus und Minus zoomen
        (am Computer auch Strg + Mausrad).
      </p>
    </figure>
  )
}

/* ---------- Ausstoß ---------- */

const EY1 = 60
const EY0 = -10
const LINE_HEIGHT = 15


interface EmissionProps {
  chosen: WorldResult
  chosenName: string
  reference?: WorldResult
}

/** Ausstoß aller Treibhausgase pro Jahr. */
export function EmissionChart({ chosen, chosenName, reference }: EmissionProps) {
  const boxRef = useRef<HTMLElement>(null)
  const EW = Math.round(Math.min(760, Math.max(300, useWidth(boxRef))))
  const narrow = EW < 520
  const EH = narrow ? 200 : 190
  const EPAD = { left: 42, right: narrow ? 92 : 128, top: 24, bottom: 36 }
  const chosenLines = wrapWords(chosenName, narrow ? 11 : 15)
  const ex = (year: number) => EPAD.left + ((year - 2025) / (2100 - 2025)) * (EW - EPAD.left - EPAD.right)
  const ey = (value: number) => EPAD.top + ((EY1 - value) / (EY1 - EY0)) * (EH - EPAD.top - EPAD.bottom)
  const path = (r: WorldResult) =>
    r.emissions.map((p, i) => `${i === 0 ? 'M' : 'L'}${ex(p.year).toFixed(1)},${ey(p.total).toFixed(1)}`).join(' ')
  const area = `${path(chosen)} L${ex(2100)},${ey(0)} L${ex(2025)},${ey(0)} Z`
  const showReference = reference && reference !== chosen
  const last = (r: WorldResult) => r.emissions[r.emissions.length - 1].total
  return (
    <figure className="chart" ref={boxRef}>
      <svg viewBox={`0 0 ${EW} ${EH}`} role="img" aria-label="Ausstoß aller Treibhausgase der Welt pro Jahr bis 2100">
        {[0, 20, 40, 60].map((v) => (
          <g key={v}>
            <line x1={EPAD.left} x2={EW - EPAD.right} y1={ey(v)} y2={ey(v)} className={v === 0 ? 'zero' : 'grid'} />
            <text x={EPAD.left - 8} y={ey(v) + 4} className="axis" textAnchor="end">
              {v}
            </text>
          </g>
        ))}
        {[2025, 2050, 2075, 2100].map((year) => (
          <text key={year} x={ex(year)} y={EH - 12} className="axis" textAnchor="middle">
            {year}
          </text>
        ))}
        <path d={area} className="emission-area" />
        {showReference && <path d={path(reference)} className="reference" />}
        <path d={path(chosen)} className="emission-line" />
        <text
          x={EW - EPAD.right + 8}
          y={ey(last(chosen)) + 4 - ((chosenLines.length - 1) * LINE_HEIGHT) / 2}
          className={narrow ? 'label-chosen label-narrow' : 'label-chosen'}
        >
          {chosenLines.map((line, i) => (
            <tspan key={`${i}-${line}`} x={EW - EPAD.right + 8} dy={i === 0 ? 0 : LINE_HEIGHT}>
              {line}
            </tspan>
          ))}
        </text>
        {showReference && (
          <text x={EW - EPAD.right + 8} y={ey(last(reference)) + 4} className="label-reference">
            {narrow ? 'Wie bisher' : 'Weiter wie bisher'}
          </text>
        )}
        {chosen.neutralYear && (
          <g>
            <circle cx={ex(chosen.neutralYear)} cy={ey(0)} r={5} className="neutral-dot" />
            <text x={ex(chosen.neutralYear)} y={ey(0) - 10} className="neutral-label" textAnchor="middle">
              klimaneutral {chosen.neutralYear}
            </text>
          </g>
        )}
      </svg>
      <figcaption>
        Ausstoß aller Treibhausgase der Welt in Milliarden Tonnen CO₂-Äquivalent pro Jahr. Unter null heißt: Es wird
        mehr CO₂ aus der Luft geholt als ausgestoßen.
      </figcaption>
    </figure>
  )
}
