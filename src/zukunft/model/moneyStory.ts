/**
 * Rechenteil für „Kann sich die Welt das leisten?“: Zahlen, Ringdiagramm, Federn und
 * das Einrasten beim Scrollen. Ohne React und ohne Bildschirm, damit man es testen kann.
 */
import { CLEAN_NEEDED, CLEAN_TODAY, FOSSIL_INVESTMENT, FOSSIL_SUPPORT } from '../data/money.ts'
import { MONEY_PHOTOS, type Photo, type Theme } from '../data/themes.ts'

/** Billionen US-Dollar pro Jahr für Kohle, Öl und Gas: neue Projekte plus direkte Subventionen. */
export const FOSSIL = FOSSIL_INVESTMENT.value + FOSSIL_SUPPORT[0].value
/** Schäden, die nicht im Preis stecken (IWF: implizite Subventionen), Billionen US-Dollar pro Jahr. */
export const DAMAGE = FOSSIL_SUPPORT[2].value - FOSSIL_SUPPORT[0].value
/** US-Dollar pro Sekunde, die weltweit in Kohle, Öl und Gas fließen. */
export const RATE = (FOSSIL * 1e12) / (365 * 24 * 3600)
/** Der Zähler springt alle so viele Sekunden weiter. */
export const TICK_SECONDS = 10

/** Anteil der Lücke bis 1,5 °C, den das fossile Geld füllen würde. */
export const filledShare = () => FOSSIL / (CLEAN_NEEDED.value - CLEAN_TODAY.value)

const fmt = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 })

/** „1.234.567“ */
export const dollars = (v: number) => fmt.format(Math.round(v))

/** Kurz für die kleine Anzeige oben: „580.289 $“ oder „1,16 Mio. $“. */
export function compactDollars(v: number) {
  if (v < 1e6) return `${dollars(v)} $`
  return `${(v / 1e6).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Mio. $`
}

/** „3:07“ */
export function minutes(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// ---------- Ringdiagramm ----------

/** Außen- und Innenradius des Rings, Mitte des Rings (für Beschriftungen). */
export const R = 170
export const R_INNER = 118
export const R_MID = 144
/** Winkel in Grad: was schon fließt, und das fossile Stück, beides gemessen am Bedarf (voller Kreis). */
export const ANGLE_CLEAN = (360 * CLEAN_TODAY.value) / CLEAN_NEEDED.value
export const ANGLE_FOSSIL = (360 * FOSSIL) / CLEAN_NEEDED.value
/** Radius der Schadensscheibe: Fläche im Verhältnis zum vollen Kreis wie 6,7 zu 4,5. */
export const R_DAMAGE = R * Math.sqrt(DAMAGE / CLEAN_NEEDED.value)

const rad = (deg: number) => ((deg - 90) * Math.PI) / 180

/** Punkt auf dem Kreis, 0° oben, im Uhrzeigersinn. */
export function polar(deg: number, radius: number): [number, number] {
  return [radius * Math.cos(rad(deg)), radius * Math.sin(rad(deg))]
}

/** SVG-Pfad für ein Ringstück von a0 bis a1 (Grad). Leer, wenn es zu klein ist. */
export function ringPath(a0: number, a1: number) {
  if (a1 - a0 <= 0.05) return ''
  const end = Math.min(a1, a0 + 359.9)
  const big = end - a0 > 180 ? 1 : 0
  const [x0, y0] = polar(a0, R)
  const [x1, y1] = polar(end, R)
  const [x2, y2] = polar(end, R_INNER)
  const [x3, y3] = polar(a0, R_INNER)
  const n = (v: number) => Math.round(v * 100) / 100
  return `M${n(x0)} ${n(y0)}A${R} ${R} 0 ${big} 1 ${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}A${R_INNER} ${R_INNER} 0 ${big} 0 ${n(x3)} ${n(y3)}Z`
}

/** Mitte des fossilen Stücks, wenn es in der Lücke sitzt, und die Richtung nach außen. */
const MID = ANGLE_CLEAN + ANGLE_FOSSIL / 2
export const PIECE_CENTER = polar(MID, R_MID)
const OUT = polar(MID, 1)

/** Alles, was sich im Diagramm bewegt. Jeder Wert hängt an einer eigenen Feder. */
export interface ChartState {
  /** Grüner Bogen (schon da) in Grad */
  green: number
  /** Gestrichelte Lücke sichtbar (0–1) */
  slot: number
  /** Größe des fossilen Stücks (0–1) */
  size: number
  /** Versatz des fossilen Stücks nach außen und seine Drehung */
  fx: number
  fy: number
  frot: number
  /** Farbe des Stücks: 0 = orange (fossil), 1 = hellgrün (umgelenkt) */
  fcol: number
  /** Radius der Schadensscheibe */
  dmg: number
  /** Größe und Deckkraft des ganzen Rings */
  scale: number
  op: number
  /** Uhr um den Zähler (0–1) */
  clock: number
}

const outside = (d: number, rot: number) => ({ fx: OUT[0] * d, fy: OUT[1] * d, frot: rot })
const inside = { fx: 0, fy: 0, frot: 0, fcol: 1 }
const BASE: ChartState = { green: ANGLE_CLEAN, slot: 1, size: 1, fcol: 0, dmg: 0, scale: 1, op: 1, clock: 0, ...outside(82, -12) }

/** Wie das Diagramm bei jedem der sieben Schritte aussieht. */
export const CHART_STATES: readonly ChartState[] = [
  { ...BASE, green: 0, slot: 0, size: 0, scale: 0.88, op: 0, clock: 1 },
  { ...BASE, size: 0 },
  { ...BASE },
  { ...BASE, ...inside },
  { ...BASE, ...inside, dmg: R_DAMAGE, scale: 0.9 },
  { ...BASE, ...inside, dmg: R_DAMAGE, scale: 0.78, op: 0.2 },
  { ...BASE, ...outside(96, -24), size: 0.92, scale: 0.94 },
]

export const STEP_COUNT = CHART_STATES.length

/**
 * Foto hinter jedem Schritt: Bei Kohle, Öl, Gas und Schäden zeigt es, was sie anrichten,
 * bei „Kein Geld der Welt bringt das zurück“ das Gegenbild des Motivs, sonst das Motiv selbst.
 * Beim Zähler (Schritt 0) steht `fossil`, eine der Raffinerien aus FOSSIL_PHOTOS, die pro Besuch wechselt.
 * Beim zweiten fossilen Schritt steht immer die Gasfackel.
 */
export function moneyBackdrop(step: number, theme: Theme, fossil: Photo = MONEY_PHOTOS.raffinerie): Photo {
  const photos = [fossil, theme.photo, MONEY_PHOTOS.gasfackel, theme.photo, MONEY_PHOTOS.duerre, theme.damaged, theme.photo]
  return photos[step] ?? theme.photo
}

/** Ziel beim Ziehen: ein Stück (höchstens 30 %) auf den nächsten Schritt zu. */
export function pulledState(step: number, dir: -1 | 1, pull: number): ChartState {
  const a = CHART_STATES[step]
  const b = CHART_STATES[step + dir]
  if (!b || pull <= 0) return a
  const t = Math.min(1, pull) * 0.3
  const out = { ...a }
  for (const key of Object.keys(a) as (keyof ChartState)[]) out[key] = a[key] + (b[key] - a[key]) * t
  return out
}

// ---------- Federn ----------

export interface Spring {
  v: number
  target: number
  vel: number
  /** Steifigkeit: je höher, desto schneller */
  k: number
  /** Ohne Nachschwingen (z. B. für Zahlen und Deckkraft) */
  critical: boolean
}

export const spring = (v: number, k = 170, critical = false): Spring => ({ v, target: v, vel: 0, k, critical })

/** Dämpfung im Verhältnis zur kritischen: 0,4 schwingt sichtbar, aber nur kurz nach („normal“). */
export const WOBBLE = 0.4

/**
 * Bewegt eine Feder um dt Sekunden weiter, in kleinen Schritten (240 pro Sekunde),
 * damit auch steife Federn stabil bleiben. Gibt zurück, ob sie noch in Bewegung ist.
 */
export function stepSpring(s: Spring, dt: number, wobble = WOBBLE) {
  const n = Math.max(1, Math.ceil(dt * 240))
  const h = dt / n
  const c = (s.critical ? 1 : wobble) * 2 * Math.sqrt(s.k)
  for (let i = 0; i < n; i++) {
    const a = -s.k * (s.v - s.target) - c * s.vel
    s.vel += a * h
    s.v += s.vel * h
  }
  const eps = Math.max(1e-3, Math.abs(s.target) * 1e-6)
  if (Math.abs(s.v - s.target) > eps || Math.abs(s.vel) > eps) return true
  s.v = s.target
  s.vel = 0
  return false
}

// ---------- Einrasten ----------

/**
 * Wie viel Scrollen ein Schritt braucht („leicht“): 80 Pixel mit dem Mausrad, also ein Raster,
 * und ein Zehntel der Bildschirmhöhe beim Wischen.
 */
export const WHEEL_PER_STEP = 80
export const DRAG_PER_STEP = 0.1
/** Nach dem Einrasten so lange Pause; jedes weitere Scroll-Ereignis verlängert sie, höchstens bis LOCK_MAX. */
export const LOCK_MS = 420
export const LOCK_EXTEND_MS = 110
export const LOCK_MAX_MS = 1400
/** So schnell verfällt angesammeltes Scrollen, wenn man innehält. */
export const DECAY_MS = 450

export interface Detent {
  raw: number
  last: number
  lockStart: number
  lockUntil: number
}

export const detent = (): Detent => ({ raw: 0, last: 0, lockStart: 0, lockUntil: 0 })

export interface WheelResult {
  /** Wie weit es schon zieht (0 bis unter 1) und in welche Richtung */
  pull: number
  dir: -1 | 0 | 1
  /** ±1: jetzt einrasten */
  commit: -1 | 0 | 1
}

const sign = (v: number) => (v > 0 ? 1 : v < 0 ? -1 : 0)

/**
 * Ein Mausrad- oder Touchpad-Ereignis. Bewegung sammelt sich, bis sie für einen Schritt reicht;
 * dann rastet es ein und hält kurz still. So überspringt auch ein kräftiger Schwung nur einen Schritt.
 */
export function wheel(d: Detent, delta: number, now: number, perStep = WHEEL_PER_STEP): WheelResult {
  if (!delta) return { pull: 0, dir: 0, commit: 0 }
  if (now < d.lockUntil) {
    d.lockUntil = Math.min(d.lockStart + LOCK_MAX_MS, Math.max(d.lockUntil, now + LOCK_EXTEND_MS))
    d.last = now
    d.raw = 0
    return { pull: 0, dir: 0, commit: 0 }
  }
  d.raw *= Math.exp(-(now - d.last) / DECAY_MS)
  d.last = now
  if (sign(delta) !== sign(d.raw)) d.raw = 0
  d.raw += delta
  const pull = Math.abs(d.raw) / perStep
  const dir = sign(d.raw) as -1 | 1
  if (pull >= 1) {
    lock(d, now)
    return { pull: 0, dir, commit: dir }
  }
  return { pull, dir, commit: 0 }
}

/** Nach einem Schritt kurz sperren. */
export function lock(d: Detent, now: number, ms = LOCK_MS) {
  d.raw = 0
  d.lockStart = now
  d.lockUntil = now + ms
}

/** Wie stark der aktuelle Satz beim Ziehen nachgibt (Pixel): erst leicht, dann immer zäher. */
export const rubberBand = (pull: number, dir: number) => dir * 80 * (1 - Math.exp(-1.6 * pull))
