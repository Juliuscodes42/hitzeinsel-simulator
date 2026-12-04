import type { CityMetrics } from '../model/cityClimate.ts'
import type { CityFuture } from '../model/scenario.ts'

type Key = keyof CityMetrics

interface Row {
  key: Key
  label: string
  hint: string
  unit: 'days' | 'degrees'
}

const SUMMER: Row[] = [
  { key: 'hotDays', label: 'Hitzetage', hint: 'mindestens 30 °C', unit: 'days' },
  { key: 'summerDays', label: 'Sommertage', hint: 'mindestens 25 °C', unit: 'days' },
  { key: 'tropicalNights', label: 'Tropennächte', hint: 'nachts nicht unter 20 °C', unit: 'days' },
  { key: 'hottestDay', label: 'Heißester Tag', hint: 'in °C, im Mittel der Jahre', unit: 'degrees' },
]

const WINTER: Row[] = [
  { key: 'frostDays', label: 'Frosttage', hint: 'nachts unter 0 °C', unit: 'days' },
  { key: 'iceDays', label: 'Eistage', hint: 'den ganzen Tag unter 0 °C', unit: 'days' },
  { key: 'snowDays', label: 'Schneetage', hint: 'Niederschlag bei Frost', unit: 'days' },
  { key: 'coldestNight', label: 'Kälteste Nacht', hint: 'in °C, im Mittel der Jahre', unit: 'degrees' },
]

function format(value: number, unit: Row['unit']): string {
  if (unit === 'degrees') return value.toFixed(1).replace('.', ',')
  return value < 10 ? value.toFixed(1).replace('.', ',') : Math.round(value).toString()
}

interface Props {
  past: CityMetrics
  present: CityMetrics
  future: CityFuture
  whenLabel: string
}

function Table({ title, rows, kind, past, present, future, whenLabel }: Props & { title: string; rows: Row[]; kind: string }) {
  return (
    <section className={`season season-${kind}`} aria-label={title}>
      <h3>{title}</h3>
      <table>
        <thead>
          <tr>
            <th scope="col">
              <span className="visually-hidden">Kennzahl</span>
            </th>
            <th scope="col">früher</th>
            <th scope="col">heute</th>
            <th scope="col">{whenLabel}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const a = future.low[row.key]
            const b = future.high[row.key]
            return (
              <tr key={row.key}>
                <th scope="row">
                  {row.label}
                  <span className="row-hint">
                    {row.hint}
                    {row.unit === 'days' && ', pro Jahr'}
                  </span>
                </th>
                <td>{format(past[row.key], row.unit)}</td>
                <td>{format(present[row.key], row.unit)}</td>
                <td className="future">
                  <strong>{format(future.best[row.key], row.unit)}</strong>
                  {format(Math.min(a, b), row.unit) !== format(Math.max(a, b), row.unit) && (
                    <span className="range">
                      {format(Math.min(a, b), row.unit)} bis {format(Math.max(a, b), row.unit)}
                    </span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}

/** Sommer und Winter nebeneinander: früher, heute, Zukunft. */
export function CitySeasons(props: Props) {
  return (
    <div className="seasons">
      <Table {...props} title="Sommer" rows={SUMMER} kind="summer" />
      <Table {...props} title="Winter" rows={WINTER} kind="winter" />
    </div>
  )
}

interface CardRow {
  key: Key
  label: string
  unit: Row['unit']
}

const SUMMER_CARDS: CardRow[] = [
  { key: 'summerDays', label: 'Sommertage', unit: 'days' },
  { key: 'tropicalNights', label: 'Tropennächte', unit: 'days' },
  { key: 'hottestDay', label: 'heißester Tag', unit: 'degrees' },
]

const WINTER_CARDS: CardRow[] = [
  { key: 'frostDays', label: 'Frosttage', unit: 'days' },
  { key: 'snowDays', label: 'Schneetage', unit: 'days' },
  { key: 'coldestNight', label: 'kälteste Nacht', unit: 'degrees' },
]

function Card({ title, rows, kind, past, present, future, whenLabel }: Props & { title: string; rows: CardRow[]; kind: string }) {
  return (
    <section className={`glass season-card season-card-${kind}`} aria-label={title}>
      <h2>{title}</h2>
      <dl>
        {rows.map((row) => (
          <div key={row.key}>
            <dt>{row.label}</dt>
            <dd className="season-card-value">
              {format(future.best[row.key], row.unit)}
              {row.unit === 'degrees' && <small>°C</small>}
            </dd>
            <dd className="season-card-chain">
              {format(past[row.key], row.unit)} → {format(present[row.key], row.unit)} →{' '}
              {format(future.best[row.key], row.unit)}
              <br />
              früher → heute → {whenLabel}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** Sommer warm, Winter kalt: je drei große Zahlen für den gewählten Weg, darunter früher und heute. */
export function SeasonCards(props: Props) {
  return (
    <div className="season-cards">
      <Card {...props} title="Sommer" rows={SUMMER_CARDS} kind="summer" />
      <Card {...props} title="Winter" rows={WINTER_CARDS} kind="winter" />
    </div>
  )
}
