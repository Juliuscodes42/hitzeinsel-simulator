import type { CSSProperties } from 'react'
import {
  CLEAN_NEEDED,
  CLEAN_TODAY,
  cleanGap,
  FOSSIL_INVESTMENT,
  FOSSIL_SUPPORT,
  type MoneyFigure,
  perPersonPerDay,
} from '../data/money.ts'

/** Alle Balken haben denselben Maßstab, damit man die Größen direkt vergleichen kann. */
const MAX = Math.max(CLEAN_NEEDED.value, ...FOSSIL_SUPPORT.map((f) => f.value))

const trillions = (v: number) => v.toFixed(1).replace('.', ',')
const share = (v: number) => `${((v / MAX) * 100).toFixed(2)}%`

type Kind = 'clean' | 'fossil' | 'damage'

function Bar({ figure, kind, filled }: { figure: MoneyFigure; kind: Kind; filled?: number }) {
  return (
    <li className={`money-row money-${kind}`}>
      <span className="money-label">
        <strong>{figure.label}</strong>
        <span className="money-detail">
          {figure.detail} · Stand {figure.year}
        </span>
      </span>
      <span className="money-track" aria-hidden="true">
        {filled === undefined ? (
          <span className="money-fill" style={{ '--w': share(figure.value) } as CSSProperties} />
        ) : (
          <>
            <span className="money-fill" style={{ '--w': share(filled) } as CSSProperties} />
            <span className="money-gap" style={{ '--w': share(figure.value - filled) } as CSSProperties} />
          </>
        )}
      </span>
      <span className="money-value">{trillions(figure.value)}</span>
    </li>
  )
}

/** Frage 3: Was Klimaschutz kostet und wie viel Geld heute in Kohle, Öl und Gas fließt. */
export function MoneyBlock() {
  const gap = cleanGap()
  const cents = Math.round(perPersonPerDay(gap) * 100 / 5) * 5
  const support = FOSSIL_SUPPORT

  return (
    <section className="money" aria-labelledby="money-title">
      <h2 id="money-title">Kann sich die Welt das leisten?</h2>
      <p className="money-unit">Weltweit, in Billionen US-Dollar pro Jahr</p>

      <h3>Für Klimaschutz</h3>
      <ul className="money-bars">
        <Bar figure={CLEAN_TODAY} kind="clean" />
        <Bar figure={CLEAN_NEEDED} kind="clean" filled={CLEAN_TODAY.value} />
      </ul>
      <p className="money-note">
        Der gestrichelte Teil fehlt noch: etwa <strong>{trillions(gap)} Billionen Dollar</strong> im Jahr. Auf alle
        Menschen verteilt sind das
        rund <strong>{cents} US-Cent pro Kopf und Tag</strong>.
      </p>

      <h3>Für Kohle, Öl und Gas</h3>
      <ul className="money-bars">
        <Bar figure={FOSSIL_INVESTMENT} kind="fossil" />
        {support.map((f, i) => (
          <Bar key={f.label} figure={f} kind={i === support.length - 1 ? 'damage' : 'fossil'} />
        ))}
      </ul>
      <p className="money-note">
        Je nachdem, was man mitzählt, unterstützt die Welt Kohle, Öl und Gas mit {trillions(support[0].value)} bis{' '}
        {trillions(support[support.length - 1].value)} Billionen Dollar im Jahr. Die größte Zahl ist kein ausgezahltes
        Geld, sondern eine Rechnung, die später andere bezahlen.
      </p>

      <div className="money-takeaway">
        <p>
          <strong>Das Geld ist da.</strong> Es fließt heute nur zum großen Teil in die andere Richtung.
        </p>
        <p>
          <strong>Erst investieren, dann sparen.</strong> Wind und Sonne schicken keine Rechnung für Brennstoff. 2024
          waren 91 % der neuen Wind- und Solarparks günstiger als das billigste neue Kohle- oder Gaskraftwerk. Während
          des Umbaus kann Strom eine Zeit lang teurer werden, auf Dauer ist der schnelle Weg der günstigste.
        </p>
      </div>
      <p className="money-sources">Quellen: IEA, IWF, IISD, IRENA (2023 bis 2025). Mehr unter „So rechnen wir“.</p>
    </section>
  )
}
