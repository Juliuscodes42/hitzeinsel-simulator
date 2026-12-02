import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { CityPicker, type CitySelection } from './components/CityPicker.tsx'
import { CitySeasons } from './components/CitySeasons.tsx'
import { InfoButton } from './components/InfoDialog.tsx'
import { EmissionChart, WarmingChart } from './components/WarmingChart.tsx'
import { PathSwitch, WorldPicker } from './components/WorldPicker.tsx'
import { loadExampleCity, loadLiveCity } from './data/cities.ts'
import type { CityRecord } from './model/cityClimate.ts'
import { ageMessage, CLAIM, cityMessages } from './model/messages.ts'
import { CUSTOM, pathName } from './model/paths.ts'
import { cityFuture, cityToday, HORIZONS, horizonAround, worldResult, type WorldResult } from './model/scenario.ts'
import { LEVELS, type Plan } from './model/sectors.ts'

const CURRENT_YEAR = new Date().getFullYear()
const LEVEL_RESULTS: Record<string, WorldResult> = Object.fromEntries(LEVELS.map((l) => [l.id, worldResult(l.plan)]))
const START_PLAN: Plan = LEVELS[2].plan

type HorizonChoice = '2050' | '2100' | 'alter'

const STEPS = ['Ort', 'Welt', 'Erde', 'Dein Ort'] as const

const degrees = (v: number) => `${v.toFixed(1).replace('.', ',')} °C`

interface QuestionProps {
  index: number
  title: ReactNode
  lead: ReactNode
  children: ReactNode
  footer?: ReactNode
}

function Question({ index, title, lead, children, footer }: QuestionProps) {
  return (
    <section className="question" aria-labelledby={`question-${index}`}>
      <p className="question-kicker">
        Frage {index + 1} von {STEPS.length}
      </p>
      <h1 id={`question-${index}`} className="question-title">
        {title}
      </h1>
      <p className="question-lead">{lead}</p>
      <div className="question-body">{children}</div>
      {footer && <div className="question-nav">{footer}</div>}
    </section>
  )
}

export default function App() {
  const [step, setStep] = useState(0)
  const [selection, setSelection] = useState<CitySelection | null>(null)
  const [city, setCity] = useState<CityRecord | null>(null)
  const [cityError, setCityError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const advanceAfterLoad = useRef(false)

  const [levelId, setLevelId] = useState<string | null>(null)
  const [custom, setCustom] = useState<Plan>(START_PLAN)
  const [horizon, setHorizon] = useState<HorizonChoice>('2100')
  const [age, setAge] = useState('')

  function goTo(next: number) {
    setStep(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function selectCity(next: CitySelection) {
    setSelection(next)
    setLoading(true)
    setCityError(null)
    advanceAfterLoad.current = true
  }

  useEffect(() => {
    if (!selection) return
    const controller = new AbortController()
    const load =
      selection.kind === 'example' ? loadExampleCity(selection.id) : loadLiveCity(selection.hit, controller.signal)
    load
      .then((rec) => {
        if (controller.signal.aborted) return
        setCity(rec)
        if (advanceAfterLoad.current) {
          advanceAfterLoad.current = false
          setStep((s) => (s === 0 ? 1 : s))
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted) setCityError(e instanceof Error ? e.message : 'Laden fehlgeschlagen.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [selection])

  const results = useMemo<Record<string, WorldResult>>(
    () => ({ ...LEVEL_RESULTS, [CUSTOM]: worldResult(custom) }),
    [custom],
  )
  const chosen = levelId ? results[levelId] : null
  const chosenName = levelId ? pathName(levelId) : ''

  const ageInfo = ageMessage(Number(age), CURRENT_YEAR)
  const period =
    horizon === 'alter' && ageInfo
      ? { ...horizonAround(ageInfo.year), label: ageInfo.year >= 2100 ? 'um 2100' : 'wenn du 70 bist' }
      : HORIZONS.find((h) => h.id === (horizon === 'alter' ? '2100' : horizon))!

  const cityView = useMemo(() => {
    if (!city || !chosen) return null
    const today = cityToday(city)
    const future = cityFuture(city, chosen, period.from, period.to)
    const current = cityFuture(city, LEVEL_RESULTS.weiter, period.from, period.to)
    const fastest = cityFuture(city, LEVEL_RESULTS.sofort, period.from, period.to)
    const messages = cityMessages({
      city: city.name,
      past: today.past,
      present: today.present,
      chosen: future.best,
      current: current.best,
      best: fastest.best,
      when: period.label,
      chosenName,
      neutralYear: chosen.neutralYear,
    })
    return { today, future, messages }
  }, [city, chosen, period.from, period.to, period.label, chosenName])

  /** Bis zu welcher Frage man schon springen darf. */
  const reachable = !city ? 0 : !chosen ? 1 : 3
  const cityName = city?.name ?? 'deinem Ort'

  const next = (label: string, disabled = false) => (
    <button type="button" className="next" disabled={disabled} onClick={() => goTo(step + 1)}>
      {label} <span aria-hidden="true">→</span>
    </button>
  )
  const back = (
    <button type="button" className="back" onClick={() => goTo(step - 1)}>
      <span aria-hidden="true">←</span> Zurück
    </button>
  )

  return (
    <div className="page">
      <header className="topbar">
        <button type="button" className="brand" onClick={() => goTo(0)}>
          Wozu Zukunft?
        </button>
        <InfoButton />
      </header>

      <nav className="progress" aria-label="Fortschritt">
        <ol>
          {STEPS.map((label, i) => (
            <li key={label}>
              <button
                type="button"
                aria-current={step === i ? 'step' : undefined}
                data-done={i < step}
                disabled={i > reachable}
                onClick={() => goTo(i)}
              >
                <span className="progress-dot">{i + 1}</span>
                <span className="progress-label">{label}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <main>
        {step === 0 && (
          <Question
            index={0}
            title="Wo wirst du alt?"
            lead="Der Ort, an dem du wohnst. Die Stadt, in die du mal ziehen willst. Oder das Dorf deiner Großeltern. Such dir einen Ort aus, der dir etwas bedeutet. Wir zeigen dir, wie sich Sommer und Winter dort anfühlen werden."
            footer={city && !loading ? next(`Weiter mit ${city.name}`) : undefined}
          >
            <CityPicker selected={selection} onSelect={selectCity} busy={loading} />
            {loading && <p className="hint">Lade das Wetter seit 1961 …</p>}
            {cityError && <p className="error">{cityError}</p>}
          </Question>
        )}

        {step === 1 && (
          <Question
            index={1}
            title="Welchen Weg geht die Welt?"
            lead="Stell dir vor, du darfst entscheiden, für alle Länder gleichzeitig. Tipp einen Weg an und sieh, was er bedeutet."
            footer={
              <>
                {back}
                {next('Was passiert mit der Erde?', !chosen)}
              </>
            }
          >
            <WorldPicker levelId={levelId} onLevel={setLevelId} results={results} custom={custom} onCustom={setCustom} />
          </Question>
        )}

        {step === 2 && chosen && levelId && (
          <Question
            index={2}
            title="Was passiert mit der Erde?"
            lead={
              <>
                Bei „{chosenName}“ wird die Erde bis 2100 um <strong>{degrees(chosen.warming[chosen.warming.length - 1].best)}</strong>{' '}
                wärmer als vor der Industrialisierung. Heute sind es schon {degrees(1.36)}.
              </>
            }
            footer={
              <>
                {back}
                {next(`Was passiert in ${cityName}?`)}
              </>
            }
          >
            <div className="facts">
              <div className="fact">
                <span className="fact-value">{chosen.neutralYear ?? 'nie'}</span>
                <span className="fact-label">klimaneutral (alle Treibhausgase)</span>
              </div>
              <div className="fact">
                <span className="fact-value">{degrees(chosen.peak)}</span>
                <span className="fact-label">höchste Erwärmung bis 2100</span>
              </div>
              <div className="fact">
                <span className="fact-value">{degrees(chosen.warming[chosen.warming.length - 1].best)}</span>
                <span className="fact-label">
                  im Jahr 2100, wahrscheinlich {degrees(chosen.warming[chosen.warming.length - 1].low)} bis{' '}
                  {degrees(chosen.warming[chosen.warming.length - 1].high)}
                </span>
              </div>
            </div>

            <WarmingChart chosen={chosen} chosenName={chosenName} reference={LEVEL_RESULTS.weiter} />

            <div className="explain">
              <h2>So liest du die Grafik</h2>
              <ul>
                <li>
                  <span className="key key-measured" aria-hidden="true" /> <strong>Grau</strong> ist gemessen: die
                  Temperatur der ganzen Erde seit 1850. Die dünne Linie zeigt jedes einzelne Jahr, die dicke das Mittel
                  über elf Jahre.
                </li>
                <li>
                  <span className="key key-chosen" aria-hidden="true" /> <strong>Orange</strong> ist berechnet: dein Weg
                  ab heute. Die helle Fläche zeigt, wie weit es wahrscheinlich nach oben oder unten gehen kann.
                </li>
                <li>
                  <span className="key key-reference" aria-hidden="true" /> <strong>Gestrichelt</strong> ist „Weiter wie
                  bisher“, zum Vergleich.
                </li>
                <li>
                  Die Linien bei <strong>1,5 °C</strong> und <strong>2 °C</strong> sind die Grenzen, auf die sich fast
                  alle Länder 2015 in Paris geeinigt haben.
                </li>
                <li>
                  <strong>Überraschung:</strong> Bei schnellem Klimaschutz wird es in den ersten Jahren kurz etwas
                  wärmer als bei „weiter wie bisher“. Kohle- und Ölverbrennung erzeugen nämlich auch Dunst, der die Erde
                  etwas kühlt. Fällt er weg, zeigt sich die Erwärmung, die er versteckt hat. Danach bremst der
                  Klimaschutz die Erwärmung deutlich.
                </li>
              </ul>
            </div>

            <EmissionChart chosen={chosen} chosenName={chosenName} reference={LEVEL_RESULTS.weiter} />
            <PathSwitch levelId={levelId} onLevel={setLevelId} />
          </Question>
        )}

        {step === 3 && chosen && levelId && (
          <Question
            index={3}
            title={`Was passiert in ${cityName}?`}
            lead="Das ist kein Wetterbericht für morgen. Es ist der Wetterbericht für dein Leben."
            footer={
              <>
                {back}
                <button type="button" className="next next-quiet" onClick={() => goTo(1)}>
                  Anderen Weg wählen
                </button>
              </>
            }
          >
            <div className="horizon">
              <div className="chips" role="radiogroup" aria-label="Zeitraum">
                {HORIZONS.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    role="radio"
                    aria-checked={horizon === h.id}
                    className="chip"
                    onClick={() => setHorizon(h.id)}
                  >
                    {h.label}
                  </button>
                ))}
                <button
                  type="button"
                  role="radio"
                  aria-checked={horizon === 'alter'}
                  className="chip"
                  disabled={!ageInfo}
                  onClick={() => setHorizon('alter')}
                >
                  wenn du 70 bist
                </button>
              </div>
              <label className="age">
                Wie alt bist du? <span className="hint">(freiwillig, wird nicht gespeichert)</span>
                <input
                  type="number"
                  min={1}
                  max={110}
                  inputMode="numeric"
                  value={age}
                  onChange={(e) => {
                    setAge(e.target.value)
                    if (ageMessage(Number(e.target.value), CURRENT_YEAR)) setHorizon('alter')
                  }}
                />
              </label>
              {horizon === 'alter' && ageInfo && <p className="hint">{ageInfo.text}</p>}
            </div>

            {cityView && (
              <>
                <div className="messages">
                  {cityView.messages.map((m, i) => (
                    <article key={m.headline} className={`message${i === 0 ? ' message-lead' : ''}`}>
                      <h2>{m.headline}</h2>
                      <p>{m.detail}</p>
                    </article>
                  ))}
                </div>
                <CitySeasons
                  past={cityView.today.past}
                  present={cityView.today.present}
                  future={cityView.future}
                  whenLabel={period.label}
                />
                <p className="hint">
                  früher = 1961–1990, heute = 1995–2024, {period.label} = Mittel {period.from}–{period.to} bei „
                  {chosenName}“ (Erderwärmung {degrees(cityView.future.warming.best)}). Kleine Zahl: wahrscheinlicher
                  Bereich. Die Wetterdaten sind über etwa 25 km gemittelt; mitten in der Stadt ist es nachts wärmer.
                </p>
              </>
            )}
            <PathSwitch levelId={levelId} onLevel={setLevelId} />
            <p className="claim">{CLAIM}</p>
          </Question>
        )}
      </main>

      <footer className="footer">
        <p>
          Ein Jugend-forscht-Projekt 2027. Unser früheres Projekt, der{' '}
          <a href="./stadtplanung.html">Hitzeinsel-Simulator für Stadtviertel</a>, ist weiter erreichbar.
        </p>
      </footer>
    </div>
  )
}
