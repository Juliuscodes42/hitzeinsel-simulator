/** Zahlen so, wie man sie auf Deutsch schreibt. */

/** Mit Komma statt Punkt: 1.5 → „1,5“. */
export const comma = (v: number, digits = 1) => v.toFixed(digits).replace('.', ',')

/** „1,5 °C“, mit geschütztem Leerzeichen, damit Zahl und Einheit in einer Zeile bleiben. */
export const degrees = (v: number, digits = 1) => `${comma(v, digits)} °C`

/** Für Tage: unter 10 mit einer Stelle nach dem Komma („2,3“), sonst ganz („18“). */
export const count = (v: number) => (v < 10 ? comma(v) : Math.round(v).toString())
