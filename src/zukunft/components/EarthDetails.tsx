import type { WorldResult } from '../model/scenario.ts'
import { EmissionChart, WarmingChart } from './WarmingChart.tsx'
import { PathSwitch } from './WorldPicker.tsx'

interface Props {
  chosen: WorldResult
  chosenName: string
  levelId: string
  /** „Weiter wie bisher“, als gestrichelte Vergleichslinie. */
  reference: WorldResult
  onLevel: (id: string) => void
}

/**
 * Inhalt von „Kurve genau ansehen“ auf der Erde-Seite: die ausführliche Kurve mit Zeitraum und Zoom,
 * die Erklärung dazu, der Ausstoß und der Umschalter für einen anderen Weg.
 */
export function EarthDetails({ chosen, chosenName, levelId, reference, onLevel }: Props) {
  return (
    <>
      <WarmingChart chosen={chosen} chosenName={chosenName} reference={reference} />

      <div className="explain">
        <h3>So liest du die Grafik</h3>
        <ul>
          <li>
            <span className="key key-measured" aria-hidden="true" /> <strong>Grau</strong> ist gemessen: die Temperatur
            der ganzen Erde seit 1850. Die dünne Linie zeigt jedes einzelne Jahr, die dicke das Mittel über elf Jahre.
          </li>
          <li>
            <span className="key key-chosen" aria-hidden="true" /> <strong>Orange</strong> ist berechnet: dein Weg ab
            heute. Die helle Fläche zeigt, wie weit es wahrscheinlich nach oben oder unten gehen kann.
          </li>
          {levelId !== 'weiter' && (
            <li>
              <span className="key key-reference" aria-hidden="true" /> <strong>Gestrichelt</strong> ist „Weiter wie
              bisher“, zum Vergleich.
            </li>
          )}
          <li>
            Die Linien bei <strong>1,5 °C</strong> und <strong>2 °C</strong> sind die Grenzen, auf die sich fast alle
            Länder 2015 in Paris geeinigt haben.
          </li>
          <li>
            <strong>Überraschung:</strong> Bei schnellem Klimaschutz wird es in den ersten Jahren kurz etwas wärmer als
            bei „Weiter wie bisher“. Kohle- und Ölverbrennung erzeugen nämlich auch Dunst, der die Erde etwas kühlt.
            Fällt er weg, zeigt sich die Erwärmung, die er versteckt hat. Danach bremst der Klimaschutz die Erwärmung
            deutlich.
          </li>
        </ul>
      </div>

      <EmissionChart chosen={chosen} chosenName={chosenName} reference={reference} />
      <PathSwitch levelId={levelId} onLevel={onLevel} />
    </>
  )
}
