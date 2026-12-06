import { type CSSProperties, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { photoSharp, photoSources, photoThumb, type Photo, type Theme } from '../data/themes.ts'
import {
  ANGLE_CLEAN,
  ANGLE_FOSSIL,
  CHART_STATES,
  type ChartState,
  compactDollars,
  dollars,
  minutes,
  moneyBackdrop,
  PIECE_CENTER,
  polar,
  pulledState,
  R,
  R_MID,
  RATE,
  ringPath,
  rubberBand,
  spring,
  type Spring,
  STEP_COUNT,
  stepSpring,
  TICK_SECONDS,
} from '../model/moneyStory.ts'
import { calm, coarse } from './device.ts'
import { PressButton } from './PressButton.tsx'
import { attachStepInput } from './stepInput.ts'

/** Ab hier zählt der Zähler: seit die Seite geladen wurde. */
const OPENED = Date.now()

const LAST = STEP_COUNT - 1
const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

/** Farbe der Welle, die beim Einrasten durch den Ring läuft. */
const RIPPLE: readonly (string | null)[] = [null, '#7cc98a', '#ff9166', '#b5e8c0', '#ff6b4a', null, '#ff9166']
const ORANGE = [255, 145, 102]
const GREEN = [181, 232, 192]
const mix = (t: number) => `rgb(${ORANGE.map((v, i) => Math.round(v + (GREEN[i] - v) * t)).join(' ')})`

/** Das ganze Foto quer, für die Foto-Ansicht im Hochformat (dort zeigt der Hintergrund nur einen Ausschnitt). */
function wideSources(photo: Photo) {
  const { src, srcSet } = photoSources(photo)
  return { src, srcSet, sizes: '100vw' }
}

const CLOCK_R = 150
const CLOCK_CIRC = 2 * Math.PI * CLOCK_R
const PULL_CIRC = 2 * Math.PI * 17

interface Center {
  big: string
  size: number
  lines: [string, string]
  tone?: 'fossil' | 'clean' | 'damage'
}

const NEEDED: Center = { big: '4,5', size: 72, lines: ['Billionen $ im Jahr', 'wären nötig'] }
const CENTERS: readonly (Center | null)[] = [
  {
    big: `+${dollars(RATE * TICK_SECONDS)} $`,
    size: 34,
    lines: [`alle ${TICK_SECONDS} Sekunden`, 'in Kohle, Öl und Gas'],
    tone: 'fossil',
  },
  NEEDED,
  NEEDED,
  { big: 'fast 80 %', size: 44, lines: ['der Lücke', 'wären gefüllt'], tone: 'clean' },
  { big: '6,7', size: 72, lines: ['Billionen $', 'Schäden im Jahr'], tone: 'damage' },
  null,
  { big: '1,8', size: 72, lines: ['Billionen $ im Jahr', 'fließen weg'], tone: 'fossil' },
]

const LEGEND: readonly { steps: readonly number[]; swatch: string; text: string }[] = [
  { steps: [1, 2, 3, 4, 6], swatch: 'clean', text: 'schon da: 2,2' },
  { steps: [1, 2, 6], swatch: 'slot', text: 'fehlt: 2,3' },
  { steps: [2], swatch: 'fossil', text: 'Kohle, Öl, Gas: 1,8' },
  { steps: [3, 4], swatch: 'moved', text: 'umgelenkt: 1,8' },
  { steps: [4], swatch: 'damage', text: 'Schäden: 6,7' },
  { steps: [6], swatch: 'fossil', text: 'fließt weg: 1,8' },
]
const LEGEND_UNIT_STEPS = [1, 2, 3, 4, 6]

/** Die sieben Sätze. Zähler und Uhrzeit füllt die Animation direkt ins Dokument. */
function stepContent(step: number, cityName: string): ReactNode {
  switch (step) {
    case 0:
      return (
        <>
          <p className="ms-kick">Seit du diese Seite geöffnet hast</p>
          <p className="ms-num ms-fossil">
            <span data-money aria-hidden="true">
              0
            </span>
            <small aria-hidden="true"> $</small>
            <span className="visually-hidden">ein Betrag, der jede Sekunde um rund 58.000 $ wächst,</span>
          </p>
          <h2>sind in Kohle, Öl und Gas geflossen.</h2>
          <p className="ms-text">
            In neue Bohrungen, Minen und Kraftwerke und in Subventionen, weltweit: <b>rund 58.000 $ jede Sekunde.</b>
          </p>
          <p className="ms-meta">
            <span aria-hidden="true">
              Du bist seit <b data-elapsed>0:00</b> min hier.{' '}
            </span>
            <span className="ms-src">IEA 2025, IWF 2025</span>
          </p>
        </>
      )
    case 1:
      return (
        <>
          <p className="ms-kick">Für 1,5 °C</p>
          <p className="ms-num">
            2,3<small> Billionen $</small>
          </p>
          <h2>fehlen jedes Jahr für saubere Energie.</h2>
          <p className="ms-text">
            Nötig wären <b>4,5 Billionen $</b> im Jahr für Wind, Sonne, Netze und Speicher. <b>2,2 Billionen</b>{' '}
            fließen schon.
          </p>
          <p className="ms-src">IEA World Energy Investment 2025, Net Zero Roadmap 2023</p>
        </>
      )
    case 2:
      return (
        <>
          <p className="ms-kick">Gleichzeitig</p>
          <p className="ms-num ms-fossil">
            1,8<small> Billionen $</small>
          </p>
          <h2>fließen jedes Jahr in Kohle, Öl und Gas.</h2>
          <p className="ms-text">
            <b>1,1 Billionen</b> in neue Öl-, Gas- und Kohleprojekte, <b>0,7 Billionen</b> als Subventionen. Dein
            Zähler von eben ist ein Teil davon.
          </p>
          <p className="ms-src">IEA 2025; IWF 2025 (direkte Subventionen 2024)</p>
        </>
      )
    case 3:
      return (
        <>
          <p className="ms-kick">Umgelenkt</p>
          <p className="ms-num ms-clean">fast 80&nbsp;%</p>
          <h2>der Lücke wären damit gefüllt.</h2>
          <p className="ms-text">
            Dann fehlten nur noch <b>0,5 Billionen $</b> im Jahr. Das Geld müsste nicht erst gefunden werden. Es müsste
            nur woandershin fließen.
          </p>
        </>
      )
    case 4:
      return (
        <>
          <p className="ms-kick">Die Rechnung, die niemand bezahlt</p>
          <p className="ms-num ms-damage">
            6,7<small> Billionen $</small>
          </p>
          <h2>Schäden entstehen jedes Jahr durch Abgase und Klimawandel.</h2>
          <p className="ms-text">
            Sie stecken nicht im Preis von Benzin, Gas und Kohle. Das ist <b>mehr als alles, was für Klimaschutz nötig
            wäre.</b>
          </p>
          <p className="ms-src">IWF, Fossil Fuel Subsidies 2025 (implizite Subventionen 2024)</p>
        </>
      )
    case 5:
      return (
        <>
          <p className="ms-kick">Manches kann man gar nicht bezahlen</p>
          <h2>Kein Geld der Welt bringt das zurück:</h2>
          <ul className="ms-lost">
            <li>
              <b>Rund 5 Millionen Menschen sterben jedes Jahr früher,</b> weil sie Abgase von Kohle, Öl und Gas
              einatmen.<span>Lelieveld u. a. 2023, The BMJ</span>
            </li>
            <li>
              <b>Gletscher, die jetzt schmelzen,</b> wachsen erst in Jahrhunderten nach.
              <span>Weltklimarat IPCC 2021</span>
            </li>
            <li>
              <b>Der Meeresspiegel steigt noch Jahrhunderte weiter.</b>
              <span>Weltklimarat IPCC 2021</span>
            </li>
            <li>
              <b>Ausgestorbene Tiere und Pflanzen</b> kommen nicht zurück.
            </li>
          </ul>
        </>
      )
    default:
      return (
        <>
          <p className="ms-say1">Das Geld ist&nbsp;da.</p>
          <p className="ms-say2">Es fließt zu einem großen Teil in die andere Richtung.</p>
          <p className="ms-text">Was das für {cityName} bedeutet, siehst du jetzt.</p>
        </>
      )
  }
}

interface Card {
  id: number
  step: number
  dir: number
  leaving: boolean
}

interface Props {
  theme: Theme
  /** Foto beim Zähler (wechselt von Besuch zu Besuch). */
  fossil: Photo
  cityName: string
  /** Mit Schwung aus der Erde-Geschichte hereingescrollt: kurz stillhalten. */
  settle?: boolean
  /** Meldet den aktuellen Schritt, damit das Foto dahinter wechseln kann. */
  onStep: (step: number) => void
  /** Zurück zur Erde: per Knopf, oder `byScroll`, wenn man im ersten Schritt nach oben scrollt. */
  onBack: (byScroll?: boolean) => void
  onDone: () => void
}

/**
 * „Kann sich die Welt das leisten?“ in sieben Schritten. Man scrollt (oder wischt) nicht über die
 * Seite, sondern von Satz zu Satz: Der Satz gibt beim Ziehen etwas nach, dann rastet der nächste
 * ein, und das Ringdiagramm federt in seine neue Form. Überspringen geht nur mit dem Knopf unten.
 */
export function MoneyStory({ theme, fossil, cityName, settle = false, onStep, onBack, onDone }: Props) {
  const [cur, setCur] = useState(0)
  /** Foto-Ansicht: Die Karte fällt weg, das Negativbild steht frei. */
  const [peek, setPeek] = useState(false)
  /** In der Fotoansicht auf dem Handy: das ganze Querformat statt des bildschirmfüllenden Ausschnitts. */
  const [whole, setWhole] = useState(false)
  const peekOpen = useRef(false)
  const chip = useRef<HTMLButtonElement>(null)
  const peekBack = useRef<HTMLButtonElement>(null)
  const [cards, setCards] = useState<Card[]>([{ id: 0, step: 0, dir: 1, leaving: false }])
  const root = useRef<HTMLElement>(null)
  const chart = useRef<SVGSVGElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const pullRing = useRef<SVGCircleElement>(null)
  const skip = useRef<HTMLSpanElement>(null)
  const engine = useRef<{ go: (dir: -1 | 1) => void; refresh: () => void } | null>(null)
  const back = useRef(onBack)

  useLayoutEffect(() => {
    back.current = onBack
  }, [onBack])

  useEffect(() => onStep(cur), [cur, onStep])

  /** Beim Öffnen der Foto-Ansicht auf „Zurück zum Text“, beim Schließen wieder auf den Foto-Knopf. */
  useEffect(() => {
    if (peekOpen.current === peek) return
    peekOpen.current = peek
    ;(peek ? peekBack.current : chip.current)?.focus({ preventScroll: true })
  }, [peek])

  useEffect(() => {
    const host = root.current
    const svg = chart.current
    if (!host || !svg) return
    const el: HTMLElement = host
    const part = <T extends Element>(name: string) => svg.querySelector<T>(`[data-part="${name}"]`)!
    const p = {
      donut: part<SVGGElement>('donut'),
      green: part<SVGPathElement>('green'),
      slot: part<SVGPathElement>('slot'),
      piece: part<SVGGElement>('piece'),
      piecePath: part<SVGPathElement>('piece-path'),
      dmgDisc: part<SVGCircleElement>('damage'),
      tGreen: part<SVGTextElement>('t-green'),
      tSlot: part<SVGTextElement>('t-slot'),
      tRest: part<SVGTextElement>('t-rest'),
      tDmg: part<SVGTextElement>('t-damage'),
      clock: part<SVGGElement>('clock'),
      clockArc: part<SVGCircleElement>('clock-arc'),
      ripples: part<SVGGElement>('ripples'),
    }
    const reduce = calm()
    const start = CHART_STATES[0]
    const V: Record<keyof ChartState | 'tilt', Spring> = {
      green: spring(start.green, 110),
      slot: spring(start.slot, 160),
      size: spring(start.size, 230),
      fx: spring(start.fx, 120),
      fy: spring(start.fy, 120),
      frot: spring(-14, 120),
      fcol: spring(start.fcol, 80, true),
      dmg: spring(start.dmg, 90),
      scale: spring(start.scale, 140),
      op: spring(start.op, 110, true),
      clock: spring(start.clock, 120, true),
      tilt: spring(0, 220),
    }
    const money = spring(0, 55, true)
    const pullS = spring(0, 420, true)
    const springs = [...Object.values(V), money, pullS]
    let step = 0
    let cardId = 0
    let raf = 0
    let last = 0
    let pull = 0

    const set = (node: Element, attr: string, value: string | number) => node.setAttribute(attr, String(value))

    function draw() {
      const v = (k: keyof typeof V) => V[k].v
      set(p.donut, 'transform', `rotate(${v('tilt')}) scale(${Math.max(0, v('scale'))})`)
      p.donut.style.opacity = String(clamp01(v('op')))
      set(p.green, 'd', ringPath(0.8, Math.max(0.8, v('green') - 0.8)))
      p.slot.style.opacity = String(clamp01(v('slot')))
      const size = Math.max(0, v('size'))
      const [cx, cy] = PIECE_CENTER
      p.piece.style.display = size < 0.01 ? 'none' : ''
      set(p.piece, 'transform', `translate(${cx + v('fx')} ${cy + v('fy')}) rotate(${v('frot')}) scale(${size}) translate(${-cx} ${-cy})`)
      set(p.piecePath, 'fill', mix(clamp01(v('fcol'))))
      const away = Math.hypot(v('fx'), v('fy'))
      p.tGreen.style.opacity = String(clamp01((v('green') - ANGLE_CLEAN * 0.7) / (ANGLE_CLEAN * 0.3)))
      p.tSlot.style.opacity = String(clamp01(v('slot')) * clamp01((away - 10) / 30 + (1 - size)))
      p.tRest.style.opacity = String(clamp01(size) * clamp01(1 - away / 20))
      set(p.dmgDisc, 'r', Math.max(0, v('dmg')))
      p.tDmg.style.opacity = String(clamp01((v('dmg') - R - 8) / 20))
      p.clock.style.opacity = String(clamp01(v('clock')))
      const total = dollars(money.v)
      const short = compactDollars(money.v)
      el.querySelectorAll('[data-money]').forEach((n) => (n.textContent = total))
      el.querySelectorAll('[data-mini]').forEach((n) => (n.textContent = short))
      const c = card.current
      if (c) {
        c.style.transform = pullS.v ? `translateY(${-pullS.v * 0.55}px)` : ''
        c.style.opacity = pullS.v ? String(1 - Math.min(0.45, Math.abs(pullS.v) / 200)) : ''
      }
      if (pullRing.current) set(pullRing.current, 'stroke-dashoffset', PULL_CIRC * (1 - clamp01(pull)))
    }

    function frame(now: number) {
      const dt = Math.min(0.064, (now - last) / 1000)
      last = now
      let moving = false
      for (const s of springs) {
        if (reduce) {
          s.v = s.target
          s.vel = 0
        } else if (stepSpring(s, dt)) moving = true
      }
      draw()
      raf = moving ? requestAnimationFrame(frame) : 0
    }
    const wake = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }

    /** Ziele der Federn: der Schritt selbst, beim Ziehen ein Stück auf den nächsten zu. */
    function aim(dir: -1 | 0 | 1 = 0, amount = 0) {
      const can = dir !== 0 && amount > 0 && step + dir >= 0 && step + dir <= LAST
      const target = can ? pulledState(step, dir as -1 | 1, amount) : CHART_STATES[step]
      for (const k of Object.keys(target) as (keyof ChartState)[]) V[k].target = target[k]
      V.tilt.target = can ? dir * Math.min(1, amount) * 7 : 0
      wake()
    }

    function setPull(amount: number, dir: -1 | 0 | 1) {
      pull = Math.min(1, amount)
      pullS.target = rubberBand(amount, dir)
      aim(dir, amount)
    }
    function shake() {
      const s = skip.current
      if (!s) return
      s.classList.remove('is-shaking')
      void s.offsetWidth
      s.classList.add('is-shaking')
    }

    function ripple(color: string | null) {
      if (reduce || !color) return
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
      set(c, 'r', R)
      set(c, 'class', 'ms-ripple')
      set(c, 'stroke', color)
      p.ripples.append(c)
      window.setTimeout(() => c.remove(), 1100)
    }

    function commit(dir: -1 | 1) {
      pull = 0
      pullS.v = pullS.target = pullS.vel = 0
      const next = step + dir
      if (next < 0 || next > LAST) {
        aim()
        if (next > LAST) shake()
        // Im ersten Schritt nach oben: ohne Bruch zurück zur Erde-Geschichte.
        else back.current(true)
        return
      }
      const old = card.current
      if (old) {
        old.style.transform = ''
        old.style.opacity = ''
      }
      step = next
      aim()
      const leaving = cardId
      cardId += 1
      const id = cardId
      setCur(next)
      setCards((list) => [
        ...list.map((c) => (c.id === leaving ? { ...c, dir, leaving: true } : c)),
        { id, step: next, dir, leaving: false },
      ])
      window.setTimeout(() => setCards((list) => list.filter((c) => c.id !== leaving)), 600)
      if (dir > 0) ripple(RIPPLE[next])
      if (coarse() && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(8)
    }

    /**
     * Zähler: springt alle 10 Sekunden, jeweils auf volle 10 Sekunden seit dem Öffnen der Seite.
     * Betrag und angezeigte Zeit gehören immer zum selben Zeitpunkt, damit man nachrechnen kann.
     * Die Uhr rundherum zeigt, wann der nächste Sprung kommt.
     */
    set(p.clockArc, 'stroke-dasharray', CLOCK_CIRC)
    set(p.clockArc, 'stroke-dashoffset', CLOCK_CIRC)
    p.clockArc.style.setProperty('--circ', String(CLOCK_CIRC))
    let seconds = 0
    let ticker = 0
    const elapsed = () => {
      const text = minutes(seconds * 1000)
      el.querySelectorAll('[data-elapsed]').forEach((n) => (n.textContent = text))
    }
    function tick() {
      const ms = Date.now() - OPENED
      const k = Math.floor(ms / (TICK_SECONDS * 1000))
      seconds = k >= 1 ? k * TICK_SECONDS : Math.floor(ms / 1000)
      money.target = RATE * seconds
      wake()
      elapsed()
      const arc = p.clockArc
      arc.style.animation = 'none'
      void arc.getBoundingClientRect()
      const into = ms / 1000 - k * TICK_SECONDS
      arc.style.animation = reduce ? 'none' : `ms-clockfill ${TICK_SECONDS}s linear ${-into}s forwards`
      ticker = window.setTimeout(tick, (k + 1) * TICK_SECONDS * 1000 - ms + 20)
    }

    if (pullRing.current) set(pullRing.current, 'stroke-dasharray', PULL_CIRC)
    aim()
    tick()
    const input = attachStepInput(
      el,
      {
        pull: setPull,
        commit,
        intercept: () => {
          if (!peekOpen.current) return false
          setPeek(false)
          return true
        },
      },
      reduce,
      settle ? 900 : 0,
    )
    el.querySelector<HTMLElement>('.ms-stage')?.focus({ preventScroll: true })
    engine.current = {
      go: input.go,
      refresh: () => {
        draw()
        elapsed()
      },
    }

    return () => {
      engine.current = null
      cancelAnimationFrame(raf)
      window.clearTimeout(ticker)
      input.dispose()
    }
    // Der Schwung zählt nur beim Öffnen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Neuer Satz im Dokument: Zähler und Uhrzeit gleich eintragen, nicht erst beim nächsten Bild. */
  useLayoutEffect(() => engine.current?.refresh(), [cards])

  const center = CENTERS[cur]
  const photo = moneyBackdrop(cur, theme, fossil)
  /** Negativbild hinter diesem Schritt (nicht das Motiv selbst): Dann gibt es den Foto-Knopf. */
  const negative = photo.file !== theme.photo.file
  const portrait = peek && (window.matchMedia?.('(orientation: portrait)').matches ?? false)
  const [gx, gy] = polar(ANGLE_CLEAN / 2, R_MID)
  const [sx, sy] = polar(ANGLE_CLEAN + (360 - ANGLE_CLEAN) / 2, R_MID)
  const restFrom = ANGLE_CLEAN + ANGLE_FOSSIL
  const [rx, ry] = polar(restFrom + (360 - restFrom) / 2, R_MID)
  const [px, py] = PIECE_CENTER

  return (
    <main className={`ms${peek ? ' is-peeking' : ''}`} ref={root} data-step={cur}>
      <header className="ms-top">
        <p className="ms-kicker">Frage 3 von 4 · Kann sich die Welt das leisten?</p>
        <p className={`ms-mini${cur > 0 ? ' is-on' : ''}`} aria-hidden="true">
          <span className="ms-live" />
          <span>
            <b data-mini>0 $</b>
            <span className="ms-mini-rest"> in Kohle, Öl und Gas, seit du hier bist</span>
          </span>
        </p>
      </header>

      <section
        className="ms-stage glass"
        tabIndex={0}
        aria-label={`Kann sich die Welt das leisten? Schritt ${cur + 1} von ${STEP_COUNT}. Weiter mit Scrollen, Wischen oder den Pfeiltasten.`}
        inert={peek}
      >
        {negative && (
          <button
            key={photo.file}
            ref={chip}
            type="button"
            className="ms-chip"
            onClick={() => {
              setWhole(false)
              setPeek(true)
            }}
            aria-label={`Foto ansehen: ${photo.place}`}
          >
            <img src={photoThumb(photo)} alt="" />
            <span aria-hidden="true">Foto ansehen</span>
          </button>
        )}
        <div className="ms-copy" aria-live="polite">
          {cards.map((c) => (
            <div
              key={c.id}
              ref={c.leaving ? undefined : card}
              className={`ms-card ${c.leaving ? 'is-leaving' : 'is-entering'}`}
              style={{ '--dir': c.dir } as CSSProperties}
              aria-hidden={c.leaving || undefined}
            >
              {stepContent(c.step, cityName)}
            </div>
          ))}
        </div>

        <div className="ms-viz" aria-hidden="true">
          <svg ref={chart} viewBox="-270 -270 540 540">
            {/* Auf dem Handy wird alles um die Mitte vergrößert (CSS), der Rand des Bildes ist dort Luft. */}
            <g className="ms-zoom">
              <g data-part="ripples" />
              <g data-part="clock">
                <circle className="ms-clock-track" r={CLOCK_R} />
                <circle data-part="clock-arc" className="ms-clock-arc" r={CLOCK_R} transform="rotate(-90)" />
              </g>
              <g data-part="donut">
                <circle data-part="damage" className="ms-damage-disc" r="0" />
                <text data-part="t-damage" className="ms-label ms-label-damage" x="0" y="232">
                  6,7 Billionen $ Schäden
                </text>
                <circle className="ms-ring-track" r={R_MID} />
                <path data-part="green" className="ms-green" />
                <path data-part="slot" className="ms-slot" d={ringPath(ANGLE_CLEAN + 0.8, 360 - 0.8)} />
                <text data-part="t-green" className="ms-label" x={gx} y={gy}>
                  2,2
                </text>
                <text data-part="t-slot" className="ms-label ms-label-light" x={sx} y={sy}>
                  2,3
                </text>
                <text data-part="t-rest" className="ms-label ms-label-light" x={rx} y={ry}>
                  0,5
                </text>
                <g data-part="piece">
                  <path data-part="piece-path" d={ringPath(ANGLE_CLEAN + 0.8, ANGLE_CLEAN + ANGLE_FOSSIL - 0.8)} />
                  <text className="ms-label" x={px} y={py}>
                    1,8
                  </text>
                </g>
              </g>
              {center && (
                <g key={cur} className="ms-center">
                  <text className={`ms-big${center.tone ? ` ms-${center.tone}` : ''}`} y="-6" style={{ fontSize: center.size }}>
                    {center.big}
                  </text>
                  <text className="ms-small" y="30">
                    {center.lines[0]}
                  </text>
                  <text className="ms-small" y="30" dy="1.3em">
                    {center.lines[1]}
                  </text>
                </g>
              )}
            </g>
          </svg>
          <ul className="ms-legend">
            {LEGEND.filter((l) => l.steps.includes(cur)).map((l) => (
              <li key={l.text}>
                <span className={`ms-swatch ms-swatch-${l.swatch}`} />
                {l.text}
              </li>
            ))}
            {LEGEND_UNIT_STEPS.includes(cur) && <li className="ms-unit">in Billionen $ pro Jahr</li>}
          </ul>
        </div>
      </section>

      <footer className="ms-foot" inert={peek}>
        <div className="ms-foot-start">
          <button type="button" className="back ms-back" onClick={() => onBack()}>
            <span aria-hidden="true">←</span> <span className="ms-back-text">Zurück</span>
          </button>
          <ol className="ms-dots" aria-hidden="true">
            {CHART_STATES.map((_, i) => (
              <li key={i} className={i === cur ? 'is-on' : i < cur ? 'is-done' : undefined} />
            ))}
          </ol>
        </div>
        <button
          type="button"
          className="ms-pull"
          disabled={cur === LAST}
          onClick={() => engine.current?.go(1)}
          aria-label="Nächster Schritt"
        >
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <circle className="ms-pull-bg" cx="20" cy="20" r="17" />
            <circle ref={pullRing} className="ms-pull-ring" cx="20" cy="20" r="17" />
            <path className="ms-pull-arrow" d="M14 17l6 6 6-6" />
          </svg>
          <span>{cur === LAST ? 'Geschafft' : coarse() ? 'Wischen' : 'Scrollen'}</span>
        </button>
        <span className="ms-skip" ref={skip}>
          <PressButton className={`next${cur === LAST ? ' is-ready' : ''}`} onPress={onDone}>
            Was passiert in {cityName}? <span className="next-arrow" aria-hidden="true">→</span>
          </PressButton>
        </span>
      </footer>
      <p className="ms-credit">Bild: {photo.place}</p>

      <div
        className="ms-peek"
        inert={!peek}
        onClick={(e) => {
          if (!(e.target as Element).closest('.ms-peek-bar')) setPeek(false)
        }}
      >
        {/* Hochformat: Der nachgeschärfte Ausschnitt füllt den Bildschirm; auf Wunsch das ganze Querformat darüber. */}
        {portrait && <img className="ms-peek-photo ms-peek-fill" alt="" src={photoSharp(photo)} />}
        {portrait && whole && <img className="ms-peek-photo" alt="" {...wideSources(photo)} />}
        <div className="ms-peek-bar" data-no-step role="group" aria-label="Foto">
          <p className="ms-peek-text">
            <b>{photo.place}</b>
            <span>{photo.about ?? 'So kann es aussehen, wenn die Erde wärmer wird.'}</span>
            <small>
              Foto: {photo.author} · {photo.license}
            </small>
          </p>
          <span className="ms-peek-actions">
            {portrait && (
              <button type="button" className="ms-peek-mode" aria-pressed={whole} onClick={() => setWhole((w) => !w)}>
                {whole ? 'Bildschirm füllen' : 'Ganzes Foto'}
              </button>
            )}
            <button ref={peekBack} type="button" className="ms-peek-back" onClick={() => setPeek(false)}>
              Zurück zum Text
            </button>
          </span>
        </div>
      </div>
    </main>
  )
}
