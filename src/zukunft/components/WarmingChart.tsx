import { GLOBAL_LAST_YEAR, globalAnomaly, globalSmoothed } from '../model/cityClimate.ts'
import type { WorldResult } from '../model/scenario.ts'

const W = 640
const H = 300
const PAD = { left: 44, right: 16, top: 16, bottom: 32 }
const X0 = 1950
const X1 = 2100
const Y0 = 0
const Y1 = 3.5

const x = (year: number) => PAD.left + ((year - X0) / (X1 - X0)) * (W - PAD.left - PAD.right)
const y = (value: number) => H - PAD.bottom - ((value - Y0) / (Y1 - Y0)) * (H - PAD.top - PAD.bottom)

const line = (points: [number, number][]) =>
  points.map(([px, py], i) => `${i === 0 ? 'M' : 'L'}${x(px).toFixed(1)},${y(py).toFixed(1)}`).join(' ')

interface Props {
  chosen: WorldResult
  /** Zum Vergleich gestrichelt: „weiter wie bisher“. */
  reference?: WorldResult
}

/** Erwärmung der Erde: gemessen bis heute, danach berechnet für den gewählten Weg. */
export function WarmingChart({ chosen, reference }: Props) {
  const observed: [number, number][] = []
  const smooth: [number, number][] = []
  for (let year = X0; year <= GLOBAL_LAST_YEAR; year++) {
    observed.push([year, globalAnomaly(year)])
    smooth.push([year, globalSmoothed(year)])
  }
  const band =
    line(chosen.warming.map((p) => [p.year, p.high])) +
    ' ' +
    [...chosen.warming]
      .reverse()
      .map((p) => `L${x(p.year).toFixed(1)},${y(p.low).toFixed(1)}`)
      .join(' ') +
    ' Z'
  const end = chosen.warming[chosen.warming.length - 1]

  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Erwärmung der Erde bis 2100: ${end.best.toFixed(1)} °C im Jahr 2100`}>
        {[0, 1, 2, 3].map((v) => (
          <g key={v}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} className="grid" />
            <text x={PAD.left - 8} y={y(v) + 4} className="axis" textAnchor="end">
              {v} °C
            </text>
          </g>
        ))}
        {[1.5, 2].map((v) => (
          <g key={v}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} className="goal" />
            <text x={PAD.left + 4} y={y(v) - 4} className="goal-label">
              {v.toString().replace('.', ',')} °C
            </text>
          </g>
        ))}
        {[1950, 2000, 2024, 2050, 2100].map((year) => (
          <text key={year} x={x(year)} y={H - 10} className="axis" textAnchor="middle">
            {year === 2024 ? 'heute' : year}
          </text>
        ))}
        <line x1={x(2024)} x2={x(2024)} y1={PAD.top} y2={H - PAD.bottom} className="today" />

        <path d={line(observed)} className="observed" />
        <path d={line(smooth)} className="observed-smooth" />
        {reference && reference !== chosen && (
          <path d={line(reference.warming.map((p) => [p.year, p.best]))} className="reference" />
        )}
        <path d={band} className="band" />
        <path d={line(chosen.warming.map((p) => [p.year, p.best]))} className="projection" />
        <circle cx={x(2100)} cy={y(end.best)} r={4} className="projection-dot" />
      </svg>
      <figcaption>
        Gemessen bis 2024 (HadCRUT5, dünn: einzelne Jahre), danach berechnet. Fläche: wahrscheinlicher Bereich.
        {reference && reference !== chosen && ' Gestrichelt: weiter wie bisher.'}
      </figcaption>
    </figure>
  )
}

interface EmissionProps {
  chosen: WorldResult
  reference?: WorldResult
}

const EW = 640
const EH = 160
const EY1 = 60
const EY0 = -10
const ex = (year: number) => PAD.left + ((year - 2025) / (2100 - 2025)) * (EW - PAD.left - PAD.right)
const ey = (value: number) => EH - 28 - ((value - EY0) / (EY1 - EY0)) * (EH - 12 - 28)

/** Ausstoß aller Treibhausgase pro Jahr. */
export function EmissionChart({ chosen, reference }: EmissionProps) {
  const path = (r: WorldResult) =>
    r.emissions.map((p, i) => `${i === 0 ? 'M' : 'L'}${ex(p.year).toFixed(1)},${ey(p.total).toFixed(1)}`).join(' ')
  const area = `${path(chosen)} L${ex(2100)},${ey(0)} L${ex(2025)},${ey(0)} Z`
  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${EW} ${EH}`} role="img" aria-label="Ausstoß aller Treibhausgase pro Jahr bis 2100">
        {[0, 20, 40, 60].map((v) => (
          <g key={v}>
            <line x1={PAD.left} x2={EW - PAD.right} y1={ey(v)} y2={ey(v)} className={v === 0 ? 'zero' : 'grid'} />
            <text x={PAD.left - 8} y={ey(v) + 4} className="axis" textAnchor="end">
              {v}
            </text>
          </g>
        ))}
        {[2025, 2050, 2075, 2100].map((year) => (
          <text key={year} x={ex(year)} y={EH - 8} className="axis" textAnchor="middle">
            {year}
          </text>
        ))}
        <path d={area} className="emission-area" />
        {reference && reference !== chosen && <path d={path(reference)} className="reference" />}
        <path d={path(chosen)} className="emission-line" />
        {chosen.neutralYear && (
          <g>
            <circle cx={ex(chosen.neutralYear)} cy={ey(0)} r={5} className="neutral-dot" />
            <text x={ex(chosen.neutralYear)} y={ey(0) - 10} className="neutral-label" textAnchor="middle">
              klimaneutral {chosen.neutralYear}
            </text>
          </g>
        )}
      </svg>
      <figcaption>Ausstoß aller Treibhausgase der Welt in Milliarden Tonnen CO₂-Äquivalent pro Jahr.</figcaption>
    </figure>
  )
}
