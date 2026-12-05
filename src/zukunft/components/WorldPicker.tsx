import { useEffect, useRef, useState } from 'react'
import { CUSTOM, milestones, PATHS } from '../model/paths.ts'
import { type Plan, REMOVAL_LEVELS, type RemovalLevel, SECTORS, type SectorId } from '../model/sectors.ts'
import type { WorldResult } from '../model/scenario.ts'
import { RollingNumber } from './RollingNumber.tsx'

const TARGET_CHOICES = [2035, 2040, 2045, 2050, 2060, 2070, 2080, 2100] as const

const degrees = (v: number) => `${v.toFixed(1).replace('.', ',')}\u00a0°C`

interface Props {
  levelId: string | null
  onLevel: (id: string) => void
  results: Record<string, WorldResult>
  custom: Plan
  onCustom: (plan: Plan) => void
}

/** Was ein Weg konkret bedeutet, Jahr für Jahr. */
function Milestones({ plan }: { plan: Plan }) {
  const list = milestones(plan)
  if (list.length === 0) {
    return (
      <p className="milestones-none">
        Kein Bereich wird gezielt umgebaut. Kraftwerke, Autos und Heizungen laufen weiter mit Kohle, Öl und Gas.
      </p>
    )
  }
  return (
    <div className="milestones">
      <h3>Was konkret passiert</h3>
      <ol>
        {list.map((m) => (
          <li key={m.year}>
            <span className="milestone-year">bis {m.year}</span>
            <ul>
              {m.items.map((item) => (
                <li key={item.name}>
                  <strong>{item.name}:</strong> {item.measure}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  )
}

/**
 * Frage 2: Welchen Weg geht die Welt? Antippen klappt eine Karte auf und wählt den Weg,
 * nochmal Antippen klappt sie wieder zu (der Weg bleibt gewählt).
 * Die Farbe läuft von Rot (weiter wie bisher) bis Grün (alles sofort); siehe .path-<id> im CSS.
 */
export function WorldPicker({ levelId, onLevel, results, custom, onCustom }: Props) {
  const [openId, setOpenId] = useState<string | null>(levelId)
  /** Die gerade gewählte Karte hüpft kurz. */
  const [hop, setHop] = useState<string | null>(null)
  /** Die Temperatur rollt vom vorher gewählten Weg aus zum neuen Wert. */
  const [rollFrom, setRollFrom] = useState<number | null>(null)
  const endOf = (id: string) => results[id].warming[results[id].warming.length - 1].best
  const setTarget = (id: SectorId, value: string) =>
    onCustom({ ...custom, targets: { ...custom.targets, [id]: value === 'nie' ? null : Number(value) } })

  return (
    <div className="paths" role="group" aria-label="Weg der Welt">
      {PATHS.map((p, index) => {
        const open = openId === p.id
        const chosen = levelId === p.id
        const r = results[p.id]
        const end = r.warming[r.warming.length - 1]
        return (
          <div
            key={p.id}
            className={`path path-${p.id}`}
            data-open={open}
            data-chosen={chosen}
            data-hop={hop === p.id || undefined}
          >
            <button
              type="button"
              aria-expanded={open}
              className="path-head"
              onClick={() => {
                if (open) {
                  setOpenId(null)
                } else {
                  setOpenId(p.id)
                  setRollFrom(levelId && levelId !== p.id ? endOf(levelId) : null)
                  setHop(p.id)
                  onLevel(p.id)
                }
              }}
            >
              <span className="path-index">{index + 1}</span>
              <span className="path-name">{p.name}</span>
              {chosen && !open && <span className="path-chosen">gewählt</span>}
              <span className="path-chevron" aria-hidden="true">
                {open ? '–' : '+'}
              </span>
            </button>
            {open && (
              <div className="path-body">
                <p className="path-text">{p.description}</p>
                <div className="path-facts">
                  <span>
                    <strong>{r.neutralYear ?? 'nie'}</strong>
                    {r.neutralYear ? 'klimaneutral' : 'klimaneutral bis 2100'}
                  </span>
                  <span>
                    <RollingNumber value={end.best} from={rollFrom} format={degrees} className="path-temp" />
                    wärmer im Jahr 2100
                  </span>
                </div>
                {p.plan && <Milestones plan={p.plan} />}
                {p.id === CUSTOM && (
                  <div className="sectors">
                    {SECTORS.map((s) => (
                      <label key={s.id} className="sector">
                        <span className="sector-name">
                          {s.name} <span className="sector-share">{Math.round(s.share * 100)} % des Ausstoßes</span>
                        </span>
                        <span className="sector-measure">{s.measure}</span>
                        <select value={custom.targets[s.id] ?? 'nie'} onChange={(e) => setTarget(s.id, e.target.value)}>
                          <option value="nie">weiter wie bisher</option>
                          {TARGET_CHOICES.map((year) => (
                            <option key={year} value={year}>
                              umgebaut bis {year}
                            </option>
                          ))}
                        </select>
                      </label>
                    ))}
                    <label className="sector">
                      <span className="sector-name">CO₂ aus der Luft holen</span>
                      <span className="sector-measure">
                        CO₂ technisch auffangen und tief im Boden speichern. Ohne das bleibt ein Rest, vor allem aus der
                        Landwirtschaft, und die Welt wird nie ganz klimaneutral.
                      </span>
                      <select
                        value={custom.removal}
                        onChange={(e) => onCustom({ ...custom, removal: Number(e.target.value) as RemovalLevel })}
                      >
                        {REMOVAL_LEVELS.map((v) => (
                          <option key={v} value={v}>
                            {v === 0 ? 'gar nicht' : `${v} Mrd. Tonnen pro Jahr ab ${custom.removalYear}`}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

interface SwitchProps {
  levelId: string
  onLevel: (id: string) => void
}

/**
 * Kleiner Umschalter, um auf späteren Seiten einen anderen Weg auszuprobieren.
 * Auf dem Handy ist die Reihe seitlich scrollbar; der gewählte Weg wird dann ins Bild geschoben.
 */
export function PathSwitch({ levelId, onLevel }: SwitchProps) {
  const row = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = row.current
    const chip = el?.querySelector<HTMLElement>('[aria-checked="true"]')
    if (!el || !chip || el.scrollWidth <= el.clientWidth) return
    const offset = chip.getBoundingClientRect().left - el.getBoundingClientRect().left + el.scrollLeft
    el.scrollTo({ left: Math.max(0, offset - (el.clientWidth - chip.offsetWidth) / 2) })
  }, [levelId])

  return (
    <div className="path-switch">
      <span className="path-switch-label">Anderen Weg ausprobieren:</span>
      <div ref={row} className="chips" role="radiogroup" aria-label="Weg der Welt">
        {PATHS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={levelId === p.id}
            className={`chip chip-small path-chip path-${p.id}`}
            onClick={() => onLevel(p.id)}
          >
            {p.name}
          </button>
        ))}
      </div>
    </div>
  )
}
