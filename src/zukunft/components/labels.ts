/**
 * Bricht einen Namen an Leerzeichen in Zeilen mit höchstens maxChars Zeichen um,
 * damit er rechts neben die Grafik passt („Schneller Umbau“ → „Schneller“, „Umbau“).
 */
export function wrapWords(text: string, maxChars: number): string[] {
  const lines: string[] = []
  for (const word of text.split(' ')) {
    const current = lines[lines.length - 1]
    if (current !== undefined && current.length + 1 + word.length <= maxChars) {
      lines[lines.length - 1] = `${current} ${word}`
    } else {
      lines.push(word)
    }
  }
  return lines
}

export interface LabelBox {
  /** Wo die Beschriftung hingehört (Mitte), in Pixeln. */
  x: number
  /** Breite der Beschriftung in Pixeln. */
  width: number
}

export interface LabelPlace {
  /** Linker Rand in Pixeln, so verschoben, dass nichts über den Rand ragt. */
  left: number
  /** Zeile: 0 direkt an der Skala, 1 eine Zeile weiter weg … */
  row: number
}

/**
 * Verteilt Beschriftungen auf Zeilen, damit sie sich nicht überdecken.
 * Eine Beschriftung darf ein Stück zur Seite rücken, solange ihr Punkt noch unter ihr liegt
 * (mindestens `edge` Pixel vom Rand); erst wenn das nicht reicht, kommt sie eine Zeile weiter.
 * Die Reihenfolge der Eingabe ist die Wichtigkeit: Was vorne steht, sucht sich zuerst einen Platz.
 */
export function placeLabels(boxes: readonly LabelBox[], total: number, gap = 8, edge = 10): LabelPlace[] {
  const rows: [number, number][][] = []
  return boxes.map(({ x, width }) => {
    const centred = x - width / 2
    const slack = Math.max(0, width / 2 - edge)
    const inside = (left: number) => Math.min(Math.max(0, left), Math.max(0, total - width))
    // Ganz am Rand geht beides nicht: Dann bleibt sie im Bild, auch wenn der Punkt nicht mehr darunter liegt.
    let lowest = Math.max(0, centred - slack)
    let highest = Math.min(Math.max(0, total - width), centred + slack)
    if (lowest > highest) lowest = highest = inside(centred)
    const preferred = Math.min(Math.max(lowest, centred), highest)
    const fits = (row: [number, number][], left: number) =>
      left >= lowest - 0.01 &&
      left <= highest + 0.01 &&
      row.every(([a, b]) => left + width + gap <= a + 0.01 || b + gap <= left + 0.01)
    for (let r = 0; ; r++) {
      const row = (rows[r] ??= [])
      const candidates = [preferred, ...row.flatMap(([a, b]) => [b + gap, a - gap - width])]
        .filter((left) => fits(row, left))
        .sort((p, q) => Math.abs(p - preferred) - Math.abs(q - preferred))
      if (candidates.length > 0) {
        row.push([candidates[0], candidates[0] + width])
        return { left: candidates[0], row: r }
      }
    }
  })
}

/** Runde Obergrenze und Abstand der Striche für eine Skala von 0 bis etwas über maxValue. */
export function scaleSteps(maxValue: number): { max: number; step: number } {
  const target = Math.max(maxValue * 1.08, 1)
  for (const step of [0.5, 1, 2, 5, 10, 20, 25, 50, 100]) {
    const max = Math.ceil(target / step) * step
    if (max / step <= 6) return { max, step }
  }
  return { max: Math.ceil(target / 100) * 100, step: 100 }
}
