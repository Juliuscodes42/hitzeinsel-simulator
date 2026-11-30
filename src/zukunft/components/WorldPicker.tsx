import { LEVELS, type Plan, REMOVAL_LEVELS, type RemovalLevel, SECTORS, type SectorId } from '../model/sectors.ts'
import type { WorldResult } from '../model/scenario.ts'

export const CUSTOM = 'eigen'

const TARGET_CHOICES = [2035, 2040, 2045, 2050, 2060, 2070, 2080, 2100] as const

interface Props {
  levelId: string
  onLevel: (id: string) => void
  results: Record<string, WorldResult>
  custom: Plan
  onCustom: (plan: Plan) => void
}

const neutralText = (year: number | null) => (year ? `klimaneutral ${year}` : 'nie klimaneutral')
const degrees = (v: number) => `${v.toFixed(1).replace('.', ',')} °C`

/** Schritt 1: Wie stark schützt die Welt das Klima? */
export function WorldPicker({ levelId, onLevel, results, custom, onCustom }: Props) {
  const setTarget = (id: SectorId, value: string) =>
    onCustom({ ...custom, targets: { ...custom.targets, [id]: value === 'nie' ? null : Number(value) } })

  return (
    <div className="world-picker">
      <div className="levels" role="radiogroup" aria-label="Klimaschutz-Stufe">
        {LEVELS.map((level) => {
          const r = results[level.id]
          const end = r.warming[r.warming.length - 1]
          return (
            <button
              key={level.id}
              type="button"
              role="radio"
              aria-checked={levelId === level.id}
              className={`level level-${level.id}`}
              aria-label={`${level.name}: ${neutralText(r.neutralYear)}, 2100 ${degrees(end.best)}`}
              onClick={() => onLevel(level.id)}
            >
              <span className="level-name">{level.name}</span>
              <span className="level-text">{level.description}</span>
              <span className="level-facts">
                <span>{neutralText(r.neutralYear)}</span>
                <span>2100: {degrees(end.best)}</span>
              </span>
            </button>
          )
        })}
      </div>

      <details className="fold" open={levelId === CUSTOM}>
        <summary>
          <span className="fold-title">Selbst einstellen: Bis wann ist jeder Bereich umgebaut?</span>
          {levelId === CUSTOM && <span className="fold-note">{neutralText(results[CUSTOM].neutralYear)}</span>}
        </summary>
        <div className="fold-body">
          <p className="hint">
            Die Stufen oben sind Voreinstellungen dieser Bereiche. Wähle für jeden Bereich, bis wann er weltweit
            umgebaut ist. Die Prozente zeigen den Anteil an allen Treibhausgasen heute.
          </p>
          <div className="sectors">
            {SECTORS.map((s) => (
              <label key={s.id} className="sector">
                <span className="sector-name">
                  {s.name} <span className="sector-share">{Math.round(s.share * 100)} %</span>
                </span>
                <span className="sector-measure">{s.measure}</span>
                <select
                  value={custom.targets[s.id] ?? 'nie'}
                  onChange={(e) => {
                    setTarget(s.id, e.target.value)
                    onLevel(CUSTOM)
                  }}
                >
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
                Landwirtschaft.
              </span>
              <select
                value={custom.removal}
                onChange={(e) => {
                  onCustom({ ...custom, removal: Number(e.target.value) as RemovalLevel })
                  onLevel(CUSTOM)
                }}
              >
                {REMOVAL_LEVELS.map((v) => (
                  <option key={v} value={v}>
                    {v === 0 ? 'gar nicht' : `${v} Mrd. Tonnen pro Jahr ab ${custom.removalYear}`}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </details>
    </div>
  )
}
