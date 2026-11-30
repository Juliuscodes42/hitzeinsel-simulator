import { useEffect, useMemo, useState } from 'react'
import { CityPicker, type CitySelection } from './components/CityPicker.tsx'
import { CitySeasons } from './components/CitySeasons.tsx'
import { EmissionChart, WarmingChart } from './components/WarmingChart.tsx'
import { CUSTOM, WorldPicker } from './components/WorldPicker.tsx'
import { EXAMPLE_CITIES, loadExampleCity, loadLiveCity } from './data/cities.ts'
import type { CityRecord } from './model/cityClimate.ts'
import { ageMessage, CLAIM, cityMessages } from './model/messages.ts'
import { cityFuture, cityToday, HORIZONS, horizonAround, worldResult, type WorldResult } from './model/scenario.ts'
import { LEVELS, type Plan } from './model/sectors.ts'

const CURRENT_YEAR = new Date().getFullYear()
const LEVEL_RESULTS: Record<string, WorldResult> = Object.fromEntries(LEVELS.map((l) => [l.id, worldResult(l.plan)]))
const START_PLAN: Plan = LEVELS[2].plan

type HorizonChoice = '2050' | '2100' | 'alter'

const degrees = (v: number) => `${v.toFixed(1).replace('.', ',')} °C`

export default function App() {
  const [selection, setSelection] = useState<CitySelection>({ kind: 'example', id: EXAMPLE_CITIES[0].id })
  const [city, setCity] = useState<CityRecord | null>(null)
  const [cityError, setCityError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const [levelId, setLevelId] = useState<string>(LEVELS[0].id)
  const [custom, setCustom] = useState<Plan>(START_PLAN)
  const [horizon, setHorizon] = useState<HorizonChoice>('2100')
  const [age, setAge] = useState('')

  function selectCity(next: CitySelection) {
    setSelection(next)
    setLoading(true)
    setCityError(null)
  }

  useEffect(() => {
    const controller = new AbortController()
    const load =
      selection.kind === 'example' ? loadExampleCity(selection.id) : loadLiveCity(selection.hit, controller.signal)
    load
      .then((rec) => {
        if (!controller.signal.aborted) setCity(rec)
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
  const chosen = results[levelId]
  const chosenName = levelId === CUSTOM ? 'dein eigener Weg' : LEVELS.find((l) => l.id === levelId)!.name

  const ageInfo = ageMessage(Number(age), CURRENT_YEAR)
  const period =
    horizon === 'alter' && ageInfo
      ? { ...horizonAround(ageInfo.year), label: ageInfo.year >= 2100 ? 'um 2100' : 'wenn du 70 bist' }
      : HORIZONS.find((h) => h.id === (horizon === 'alter' ? '2100' : horizon))!

  const cityView = useMemo(() => {
    if (!city) return null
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

  const cityName = city?.name ?? '…'
  const end = chosen.warming[chosen.warming.length - 1]

  return (
    <div className="page">
      <header className="hero">
        <p className="kicker">Jugend forscht 2027</p>
        <h1>Wozu Zukunft?</h1>
        <p className="lead">Wie Sommer und Winter in deiner Stadt werden – und wer das entscheidet.</p>
        <p className="claim">{CLAIM}</p>
      </header>

      <main>
        <section className="step" aria-labelledby="step-city">
          <h2 id="step-city">
            <span className="step-number">1</span> Deine Stadt
          </h2>
          <CityPicker selected={selection} onSelect={selectCity} busy={loading} />
          {loading && <p className="hint">Lade Wetterdaten seit 1961 …</p>}
          {cityError && <p className="error">{cityError}</p>}
        </section>

        <section className="step" aria-labelledby="step-world">
          <h2 id="step-world">
            <span className="step-number">2</span> Was die Welt tut
          </h2>
          <WorldPicker levelId={levelId} onLevel={setLevelId} results={results} custom={custom} onCustom={setCustom} />
        </section>

        <section className="step" aria-labelledby="step-earth">
          <h2 id="step-earth">
            <span className="step-number">3</span> Was mit der Erde passiert
          </h2>
          <div className="facts">
            <div className="fact">
              <span className="fact-value">{chosen.neutralYear ?? 'nie'}</span>
              <span className="fact-label">klimaneutral (alle Treibhausgase)</span>
            </div>
            <div className="fact">
              <span className="fact-value">{degrees(chosen.peak)}</span>
              <span className="fact-label">höchste Erwärmung</span>
            </div>
            <div className="fact">
              <span className="fact-value">{degrees(end.best)}</span>
              <span className="fact-label">
                im Jahr 2100 (wahrscheinlich {degrees(end.low)} bis {degrees(end.high)})
              </span>
            </div>
          </div>
          <div className="charts">
            <WarmingChart chosen={chosen} reference={LEVEL_RESULTS.weiter} />
            <EmissionChart chosen={chosen} reference={LEVEL_RESULTS.weiter} />
          </div>
        </section>

        <section className="step" aria-labelledby="step-city-future">
          <h2 id="step-city-future">
            <span className="step-number">4</span> Was in {cityName} passiert
          </h2>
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
                {cityView.messages.map((m) => (
                  <article key={m.headline} className="message">
                    <h3>{m.headline}</h3>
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
                früher = 1961–1990, heute = 1995–2024, {period.label} = Mittel {period.from}–{period.to} bei „{chosenName}“
                (Erderwärmung {degrees(cityView.future.warming.best)}). Kleine Zahl: wahrscheinlicher Bereich.
                Die Wetterdaten sind über etwa 25 km gemittelt; mitten in der Stadt ist es nachts wärmer.
              </p>
            </>
          )}
        </section>

        <section className="step about" aria-labelledby="step-about">
          <h2 id="step-about">So rechnen wir</h2>
          <ol className="method">
            <li>
              <strong>Was die Welt tut:</strong> Die Treibhausgase der Welt (57,7 Mrd. Tonnen CO₂-Äquivalent im Jahr
              2024) sind auf acht Bereiche verteilt. Jeder sinkt bis zu seinem Zieljahr auf einen kleinen Rest.
            </li>
            <li>
              <strong>Was mit der Erde passiert:</strong> Jede Billion Tonnen CO₂ erwärmt die Erde um etwa 0,45 °C
              (Weltklimarat IPCC). Methan, Lachgas und der kühlende Dunst aus Kohle und Öl rechnen wir mit ein. Mit den
              Emissionen der IPCC-Szenarien trifft unsere Rechnung die Ergebnisse des IPCC auf 0,2 °C genau.
            </li>
            <li>
              <strong>Was in der Stadt passiert:</strong> Deutschland hat sich seit 1881 im Sommer um etwa 1,6 °C je
              Grad Erderwärmung erwärmt (Deutscher Wetterdienst). Um so viel verschieben wir jeden Tag der Jahre
              1995–2024 aus dem Wetterarchiv.
            </li>
            <li>
              <strong>Stimmt das?</strong> Wir haben aus 1961–1990 die Jahre 1995–2024 vorhergesagt. Frost- und
              Schneetage passen gut. Hitzetage sind in Wirklichkeit stärker gestiegen als vorhergesagt: Bei Hitze sind
              unsere Zukunftszahlen eher zu niedrig.
            </li>
          </ol>
          <p className="sources">
            Quellen: IPCC AR6 (2021); Forster et al. 2025 (Indicators of Global Climate Change 2024); Smith et al.
            2021 (GWP*); UNEP Emissions Gap Report 2024/2025; RCMIP-Szenarien (Nicholls et al. 2020); HadCRUT5 (Met
            Office); DWD Gebietsmittel; Wetterdaten:{' '}
            <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
              Open-Meteo.com
            </a>{' '}
            (ERA5, CC BY 4.0); Ortssuche: OpenStreetMap/Nominatim.
          </p>
        </section>
      </main>

      <footer className="footer">
        <p>
          Ein Jugend-forscht-Projekt. Unser früheres Projekt, der{' '}
          <a href="./stadtplanung.html">Hitzeinsel-Simulator für Stadtviertel</a>, ist weiter erreichbar.
        </p>
      </footer>
    </div>
  )
}
