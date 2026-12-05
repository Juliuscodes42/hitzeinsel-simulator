import { detent, DRAG_PER_STEP, lock, wheel } from '../model/moneyStory.ts'

export interface StepHandlers {
  /** Wie weit es gerade zieht (0 bis unter 1) und wohin. 0 und 0 heißt: losgelassen. */
  pull: (amount: number, dir: -1 | 0 | 1) => void
  /** Einen Schritt weiter (1) oder zurück (−1). */
  commit: (dir: -1 | 1) => void
  /**
   * Wird vor jeder Eingabe gefragt. Gibt es true zurück, ist die Eingabe schon verbraucht,
   * zum Beispiel weil sie nur die Foto-Ansicht schließt. Dann bewegt sich nichts.
   */
  intercept?: () => boolean
}

export interface StepInput {
  /** Für Knöpfe und Tasten: kurz anziehen, dann einrasten. */
  go: (dir: -1 | 1) => void
  dispose: () => void
}

const NEXT_KEYS = new Set(['ArrowDown', 'PageDown'])
const PREV_KEYS = new Set(['ArrowUp', 'PageUp'])

/**
 * Scrollen, Wischen und Pfeiltasten gehen von Schritt zu Schritt statt über die Seite.
 * Bewegung sammelt sich, bis sie für einen Schritt reicht; dann rastet es ein und hält kurz still.
 * So überspringt auch ein kräftiger Schwung auf dem Touchpad nur einen Schritt.
 * Gemeinsam für Erde, Geld-Teil und Schluss.
 * `startLocked`: so lange (ms) erst einmal stillhalten, z. B. wenn man gerade mit Schwung
 * aus der Erde in den Geld-Teil gescrollt ist; sonst blättert der Rest des Schwungs gleich weiter.
 */
export function attachStepInput(el: HTMLElement, h: StepHandlers, reduce: boolean, startLocked = 0): StepInput {
  const d = detent()
  if (startLocked > 0) lock(d, performance.now(), startLocked)
  let idle = 0
  let drag: { id: number; y0: number; y: number; t: number; v: number } | null = null

  const release = () => {
    d.raw = 0
    h.pull(0, 0)
  }
  /** Eingabe, die nur etwas schließt: danach kurz sperren, damit der Rest des Schwungs nicht weiterblättert. */
  const swallowed = () => {
    if (!h.intercept?.()) return false
    lock(d, performance.now(), 600)
    return true
  }

  function go(dir: -1 | 1) {
    const now = performance.now()
    if (now < d.lockUntil) return
    lock(d, now, 380)
    h.pull(0.85, dir)
    window.setTimeout(() => h.commit(dir), reduce ? 0 : 110)
  }

  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || (e.target as Element | null)?.closest?.('dialog')) return
    e.preventDefault()
    if (swallowed()) return
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1)
    const r = wheel(d, delta, performance.now())
    if (r.commit) h.commit(r.commit)
    else if (r.dir) h.pull(r.pull, r.dir)
    window.clearTimeout(idle)
    idle = window.setTimeout(release, 420)
  }

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || (e.target as Element).closest('button, a, input, label, summary, dialog, [data-no-step]')) return
    if (swallowed()) return
    drag = { id: e.pointerId, y0: e.clientY, y: e.clientY, t: performance.now(), v: 0 }
    try {
      el.setPointerCapture(e.pointerId)
    } catch {
      // Zeiger schon weg: Dann zieht es eben ohne Festhalten.
    }
  }
  const onMove = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return
    const now = performance.now()
    drag.v = 0.7 * drag.v + 0.3 * ((drag.y - e.clientY) / Math.max(1, now - drag.t))
    drag.y = e.clientY
    drag.t = now
    if (now < d.lockUntil) {
      drag.y0 = e.clientY
      return
    }
    const raw = drag.y0 - e.clientY
    const amount = Math.abs(raw) / (window.innerHeight * DRAG_PER_STEP)
    const dir = Math.sign(raw) as -1 | 0 | 1
    if (amount >= 1 && dir) {
      lock(d, now, 380)
      h.commit(dir)
      drag.y0 = e.clientY
    } else h.pull(amount, dir)
  }
  const onUp = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return
    const raw = drag.y0 - drag.y
    const flick = Math.abs(drag.v) > 0.45 && Math.abs(raw) > 28 && Math.sign(drag.v) === Math.sign(raw)
    const now = performance.now()
    drag = null
    if (flick && now >= d.lockUntil) {
      lock(d, now, 300)
      h.commit(Math.sign(raw) as -1 | 1)
    } else release()
  }

  const onKey = (e: KeyboardEvent) => {
    const t = e.target as Element | null
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
    if (t?.closest?.('dialog, input, textarea, select')) return
    const space = e.key === ' ' && !t?.closest?.('button')
    const next = NEXT_KEYS.has(e.key) || (space && !e.shiftKey)
    const prev = PREV_KEYS.has(e.key) || (space && e.shiftKey)
    if (!next && !prev && e.key !== 'Escape') return
    if (swallowed()) {
      e.preventDefault()
      return
    }
    if (e.key === 'Escape') return
    e.preventDefault()
    go(next ? 1 : -1)
  }

  window.addEventListener('wheel', onWheel, { passive: false })
  window.addEventListener('keydown', onKey)
  el.addEventListener('pointerdown', onDown)
  el.addEventListener('pointermove', onMove)
  el.addEventListener('pointerup', onUp)
  el.addEventListener('pointercancel', onUp)

  return {
    go,
    dispose() {
      window.clearTimeout(idle)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKey)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
    },
  }
}
