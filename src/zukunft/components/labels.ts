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
