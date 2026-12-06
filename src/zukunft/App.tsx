import { type CSSProperties, type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Backdrop } from './components/Backdrop.tsx'
import { CityPicker, type CitySelection } from './components/CityPicker.tsx'
import { Finale } from './components/Finale.tsx'
import { CitySeasons, SeasonCards } from './components/CitySeasons.tsx'
import { calm } from './components/device.ts'
import { EarthDetails } from './components/EarthDetails.tsx'
import { type EarthPath, EarthStory } from './components/EarthStory.tsx'
import { count, degrees } from './components/format.ts'
import { HeatScale } from './components/HeatScale.tsx'
import { InfoButton } from './components/InfoDialog.tsx'
import { MoneyStory } from './components/MoneyStory.tsx'
import { PressButton } from './components/PressButton.tsx'
import { RollingNumber } from './components/RollingNumber.tsx'
import { WorldPicker } from './components/WorldPicker.tsx'
import { loadExampleCity, loadLiveCity } from './data/cities.ts'
import {
  DAMAGED_ABOVE,
  MONEY_PHOTOS,
  nextTheme,
  type Photo,
  pickFossil,
  pickTheme,
  rememberTheme,
  type Theme,
} from './data/themes.ts'
import type { CityRecord } from './model/cityClimate.ts'
import { EARTH_LAST } from './model/earthStory.ts'
import { ageMessage, CLAIM, finaleSlides } from './model/messages.ts'
import { moneyBackdrop } from './model/moneyStory.ts'
import { CUSTOM, PATHS, pathName } from './model/paths.ts'
import { cityFuture, cityToday, HORIZONS, horizonAround, worldResult, type WorldResult } from './model/scenario.ts'
import { LEVELS, type Plan } from './model/sectors.ts'

const CURRENT_YEAR = new Date().getFullYear()
const LEVEL_RESULTS: Record<string, WorldResult> = Object.fromEntries(LEVELS.map((l) => [l.id, worldResult(l.plan)]))
const START_PLAN: Plan = LEVELS[2].plan

type HorizonChoice = '2050' | '2100' | 'alter'

const STEPS = ['Ort', 'Welt', 'Erde', 'Dein Ort'] as const

/**
 * Wechsel zwischen den Fragen: Die neue Frage federt von unten herein, die alte rutscht nach
 * oben weg; zurück geht es andersherum (siehe ::view-transition im CSS).
 * Ohne View Transitions oder mit „Bewegung reduzieren“ wechselt es einfach.
 * Die Namen für den Wechsel gelten nur, solange `data-richtung` gesetzt ist: Ein Element mit
 * Namen schneidet das Milchglas darin vom Foto ab, und es würde nichts mehr weichgezeichnet.
 */
let lastTransition: ViewTransition | undefined

function switchQuestion(dir: 1 | -1, update: () => void, after?: () => void) {
  const run = () => {
    flushSync(update)
    after?.()
  }
  if (!('startViewTransition' in document) || calm()) {
    run()
    return
  }
  const root = document.documentElement
  root.dataset.richtung = dir > 0 ? 'vor' : 'zurueck'
  const t = document.startViewTransition(run)
  lastTransition = t
  // Kommt der nächste Wechsel, bevor dieser fertig ist, wird er übersprungen: kein Fehler.
  t.ready.catch(() => {})
  t.finished
    .finally(() => {
      if (lastTransition === t) delete root.dataset.richtung
    })
    .catch(() => {})
}

/** „10 bis 20 Hitzetage im Jahr.“ – vom schnellsten Klimaschutz bis „weiter wie bisher“. */
function heatRange(low: number, high: number) {
  const [a, b] = [count(Math.min(low, high)), count(Math.max(low, high))]
  return a === b ? `${a} Hitzetage im Jahr.` : `${a} bis ${b} Hitzetage im Jahr.`
}

interface QuestionProps {
  index: number
  title: ReactNode
  lead: ReactNode
  children: ReactNode
  footer?: ReactNode
}

/** Eine Frage auf einer Milchglas-Karte über dem unscharfen Foto. */
function Question({ index, title, lead, children, footer }: QuestionProps) {
  return (
    <section className="question glass" aria-labelledby={`question-${index}`}>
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
  const [theme, setTheme] = useState(() => pickTheme())
  /** Motive, die in diesem Besuch schon dran waren: „Nochmal von vorn“ nimmt erst die anderen. */
  const seenThemes = useRef<Set<string>>(null)
  /** Das Motiv für „Nochmal von vorn“, schon beim Schluss gezogen, damit sein Foto vorlädt. */
  const [upcoming, setUpcoming] = useState<Theme | null>(null)
  /** Das Foto von eben, das nach „Nochmal von vorn“ über dem neuen Motiv ausblendet. */
  const [fading, setFading] = useState<Photo | null>(null)
  /** Foto beim Zähler im Geld-Teil: eine Raffinerie oder der Tagebau, beim Neustart ein anderes. */
  const [fossil, setFossil] = useState(() => pickFossil())
  const [started, setStarted] = useState(false)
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
  const [ended, setEnded] = useState(false)
  /** „Kann sich die Welt das leisten?“ ist geöffnet (gehört zu Frage 3), und welcher Schritt davon. */
  const [moneyOpen, setMoneyOpen] = useState(false)
  const [moneyStep, setMoneyStep] = useState(0)
  /**
   * Wo die Erde-Geschichte bzw. der Geld-Teil beginnt. `settle`: Man ist mit Schwung hineingescrollt,
   * dann hält die Raste kurz still, damit der Rest des Schwungs nicht gleich weiterblättert.
   */
  const [earthEntry, setEarthEntry] = useState({ at: 0, settle: false })
  const [moneySettle, setMoneySettle] = useState(false)
  /** Welcher Satz im Schluss gerade zu sehen ist. */
  const [finaleSlide, setFinaleSlide] = useState(0)

  function goTo(next: number) {
    switchQuestion(
      next >= step ? 1 : -1,
      () => {
        setEnded(false)
        setMoneyOpen(false)
        setEarthEntry({ at: 0, settle: false })
        setStep(next)
      },
      () => window.scrollTo({ top: 0 }),
    )
  }

  /** Weiter in den Geld-Teil, per Knopf oder einfach am Ende der Erde-Geschichte weitergescrollt. */
  function openMoney(byScroll = false) {
    switchQuestion(
      1,
      () => {
        setMoneyStep(0)
        setMoneySettle(byScroll)
        setMoneyOpen(true)
      },
      () => window.scrollTo({ top: 0 }),
    )
  }

  /** Zurück zur Erde-Geschichte, auf ihren letzten Schritt, von dem man gekommen ist. */
  function closeMoney(byScroll = false) {
    switchQuestion(-1, () => {
      setEarthEntry({ at: EARTH_LAST, settle: byScroll })
      setMoneyOpen(false)
    })
  }

  function seen() {
    seenThemes.current ??= new Set([theme.id])
    return seenThemes.current
  }

  function finish() {
    setEnded(true)
    setFinaleSlide(0)
    setUpcoming((u) => u ?? nextTheme(theme, seen()))
    window.scrollTo({ top: 0 })
  }

  /**
   * Alles zurück auf Anfang, für die nächste Person, mit einem neuen Motiv.
   * Das bisherige Foto blendet dabei weich über dem neuen aus.
   */
  function restart() {
    const next = upcoming ?? nextTheme(theme, seen())
    seen().add(next.id)
    rememberTheme(next)
    setFading(shownPhoto)
    window.setTimeout(() => setFading(null), 1600)
    setTheme(next)
    setUpcoming(null)
    setFossil((f) => pickFossil(Math.random, f))
    setFinaleSlide(0)
    setEnded(false)
    setStarted(false)
    setMoneyOpen(false)
    setStep(0)
    setSelection(null)
    setCity(null)
    setCityError(null)
    setLevelId(null)
    setCustom(START_PLAN)
    setHorizon('2100')
    setAge('')
    window.scrollTo({ top: 0 })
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
          switchQuestion(
            1,
            () => setStep((s) => (s === 0 ? 1 : s)),
            () => window.scrollTo({ top: 0 }),
          )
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
  const endWarming = chosen ? chosen.warming[chosen.warming.length - 1] : null
  const damaged = started && endWarming !== null && endWarming.best > DAMAGED_ABOVE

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
    /** Hitzetage je Weg für die Skala; den eigenen Weg nur, wenn er gewählt ist. */
    const paths = PATHS.filter((p) => p.id !== CUSTOM || p.id === levelId).map((p) => ({
      id: p.id,
      name: p.name,
      value: p.id === levelId ? future.best.hotDays : cityFuture(city, results[p.id], period.from, period.to).best.hotDays,
    }))
    return { today, future, current, fastest, paths }
  }, [city, chosen, levelId, results, period.from, period.to])

  /** Bis zu welcher Frage man schon springen darf. */
  const reachable = !city ? 0 : !chosen ? 1 : 3
  const cityName = city?.name ?? 'deinem Ort'
  const showResult = started && !ended && step === 3 && chosen && levelId
  const showEnd = started && ended && cityView !== null
  const showMoney = started && !ended && step === 2 && moneyOpen && chosen !== null
  const showEarth = started && !ended && step === 2 && !moneyOpen && chosen !== null && levelId !== null
  const screen = !started
    ? 'start'
    : showEnd
      ? 'end'
      : showResult
        ? 'result'
        : showMoney
          ? 'money'
          : showEarth
            ? 'earth'
            : 'question'

  /** Wege für die Erde-Geschichte: die vier Stufen, dazu der eigene, wenn er gewählt ist. */
  const earthPaths = useMemo<EarthPath[]>(
    () =>
      PATHS.filter((p) => p.id !== CUSTOM || p.id === levelId).map((p) => ({
        id: p.id,
        name: p.name,
        result: results[p.id],
      })),
    [levelId, results],
  )

  const slides = cityView
    ? finaleSlides({
        city: cityName,
        when: period.label,
        past: cityView.today.past.hotDays,
        present: cityView.today.present.hotDays,
        best: cityView.fastest.best.hotDays,
        current: cityView.current.best.hotDays,
      })
    : []
  /** Der letzte Satz vor dem Schlusswort („Danach.“) zeigt, was nach uns kommt: je nach Weg das Gegenbild. */
  const afterSlide = slides.length - 1

  /** Welches Foto hinter der App steht. Wechsel blenden weich über. */
  let shownPhoto: Photo = theme.photo
  if (showMoney) shownPhoto = moneyBackdrop(moneyStep, theme, fossil)
  else if (showEnd) shownPhoto = damaged && finaleSlide === afterSlide ? theme.damaged : theme.photo
  else if (damaged) shownPhoto = theme.damaged
  /**
   * Gegenbild schon beim Start laden, die Geld-Fotos ab Frage 3, das nächste Motiv im Schluss,
   * damit alles beim Umschalten sofort da ist.
   */
  const preloadPhotos: Photo[] = !started
    ? []
    : [
        theme.damaged,
        ...(step >= 2 ? [fossil, MONEY_PHOTOS.gasfackel, MONEY_PHOTOS.duerre] : []),
        ...(showEnd && upcoming ? [upcoming.photo] : []),
      ]

  const next = (label: string, disabled = false) => (
    <PressButton className="next" disabled={disabled} onPress={() => goTo(step + 1)}>
      {label} <span className="next-arrow" aria-hidden="true">→</span>
    </PressButton>
  )
  const back = (
    <button type="button" className="back" onClick={() => goTo(step - 1)}>
      <span aria-hidden="true">←</span> Zurück
    </button>
  )

  return (
    <div
      className="app"
      data-screen={screen}
      data-step={step}
      style={{ '--motiv': theme.accent } as CSSProperties}
    >
      <Backdrop theme={theme} shown={shownPhoto} preload={preloadPhotos} fading={fading} />

      <header className="topbar">
        <button
          type="button"
          className="brand"
          onClick={() => {
            setEnded(false)
            setStarted(false)
            window.scrollTo({ top: 0 })
          }}
        >
          Wozu Zukunft?
        </button>
        <InfoButton theme={theme} />
      </header>

      {!started && (
        <main className="start">
          <p className="start-place">{theme.photo.place}</p>
          <section className="start-card glass" aria-labelledby="start-title">
            <h1 id="start-title">{theme.headline}</h1>
            <p>{theme.sub}</p>
            <PressButton className="go" onPress={() => setStarted(true)}>
              Antippen und loslegen <span className="go-arrow" aria-hidden="true">→</span>
            </PressButton>
          </section>
        </main>
      )}

      {started && !showEnd && (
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
                  <span className="progress-label">{label}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
      )}

      {started && step === 0 && (
        <main className="stage">
          <Question
            index={0}
            title="Wo wirst du alt?"
            lead="Der Ort, an dem du wohnst. Die Stadt, in die du mal ziehen willst. Oder das Dorf deiner Großeltern. Such dir einen Ort aus, der dir etwas bedeutet."
            footer={city && !loading ? next(`Weiter mit ${city.name}`) : undefined}
          >
            <CityPicker selected={selection} onSelect={selectCity} busy={loading} />
            {loading && <p className="hint">Lade das Wetter seit 1961 …</p>}
            {cityError && <p className="error">{cityError}</p>}
          </Question>
        </main>
      )}

      {started && step === 1 && (
        <main className="stage">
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
        </main>
      )}

      {showMoney && (
        <MoneyStory
          theme={theme}
          fossil={fossil}
          cityName={cityName}
          settle={moneySettle}
          onStep={setMoneyStep}
          onBack={closeMoney}
          onDone={() => goTo(3)}
        />
      )}

      {showEarth && levelId && chosen && (
        // Kein Neustart, wenn im Fenster „Kurve genau ansehen“ ein anderer Weg gewählt wird:
        // Die Geschichte bleibt beim Schritt und zeigt den neuen Weg.
        <EarthStory
          key={earthEntry.at}
          paths={earthPaths}
          chosenId={levelId}
          photo={shownPhoto}
          startAt={earthEntry.at}
          settle={earthEntry.settle}
          details={
            <EarthDetails
              chosen={chosen}
              chosenName={chosenName}
              levelId={levelId}
              reference={LEVEL_RESULTS.weiter}
              onLevel={setLevelId}
            />
          }
          onBack={() => goTo(1)}
          onDone={openMoney}
        />
      )}

      {showResult && cityView && (
        <main className="result">
          <section className="rc-hero" aria-labelledby="question-3">
            <p className="rc-kicker">
              Frage 4 von 4 · Was passiert in {cityName}?
            </p>
            <h1 id="question-3" className="rc-title">
              {heatRange(cityView.fastest.best.hotDays, cityView.current.best.hotDays)}
            </h1>
            <p className="rc-sub">
              So viele werden es in {cityName}
              {period.label.startsWith('wenn') ? ` sein, ${period.label}` : ` ${period.label} sein`}. Welche Zahl es
              wird, entscheidet sich jetzt.
            </p>
            <p className={`rc-mine path-${levelId}`}>
              Mit deinem Weg „{chosenName}“:{' '}
              <strong>
                <RollingNumber value={cityView.future.best.hotDays} format={count} />
              </strong>
            </p>
          </section>

          <section className="glass rc-panel" aria-labelledby="rc-scale-title">
            <div className="rc-panel-head">
              <h2 id="rc-scale-title">Hitzetage im Jahr in {cityName}</h2>
              <p>Tage mit 30 °C und mehr, {period.label}. Tipp einen anderen Weg an.</p>
            </div>
            <HeatScale
              past={cityView.today.past.hotDays}
              present={cityView.today.present.hotDays}
              paths={cityView.paths}
              chosenId={levelId}
              open={[cityView.fastest.best.hotDays, cityView.current.best.hotDays]}
            />
            <div className="chips rc-paths" role="radiogroup" aria-label="Weg der Welt">
              {PATHS.map((p) => {
                const value = cityView.paths.find((v) => v.id === p.id)?.value
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="radio"
                    aria-checked={levelId === p.id}
                    className={`chip chip-small path-chip path-${p.id}`}
                    onClick={() => setLevelId(p.id)}
                  >
                    <span className="rc-path-name">{p.name}</span>
                    {value !== undefined && <span className="rc-path-value">{count(value)}</span>}
                  </button>
                )
              })}
            </div>
            <div className="rc-when">
              <div className="chips" role="radiogroup" aria-label="Zeitraum">
                {HORIZONS.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    role="radio"
                    aria-checked={horizon === h.id}
                    className="chip chip-small"
                    onClick={() => setHorizon(h.id)}
                  >
                    {h.label}
                  </button>
                ))}
                <button
                  type="button"
                  role="radio"
                  aria-checked={horizon === 'alter'}
                  className="chip chip-small"
                  disabled={!ageInfo}
                  onClick={() => setHorizon('alter')}
                >
                  wenn du 70 bist
                </button>
              </div>
              <label className="age">
                Wie alt bist du?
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
                <span className="hint">freiwillig, wird nicht gespeichert</span>
              </label>
            </div>
            {horizon === 'alter' && ageInfo && <p className="hint">{ageInfo.text}</p>}
          </section>

          <SeasonCards
            past={cityView.today.past}
            present={cityView.today.present}
            future={cityView.future}
            whenLabel={period.label}
          />

          <details className="glass rc-details">
            <summary>Alle Zahlen genau, mit Spannbreite</summary>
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
          </details>

          <div className="glass rc-nav result-nav">
            {back}
            <PressButton className="finale-link" onPress={finish}>
              <span className="finale-link-text">{CLAIM}</span>
              <span className="next-arrow" aria-hidden="true">
                →
              </span>
            </PressButton>
            <PressButton className="next next-quiet" onPress={() => goTo(1)}>
              Anderen Weg wählen
            </PressButton>
          </div>
          <p className="photo-caption">
            Bild: {damaged ? theme.damaged.place : theme.photo.place}.
            {damaged && ' Solche Bilder werden häufiger, wenn die Erde mehr als 2 °C wärmer wird.'}
          </p>
        </main>
      )}

      {showEnd && cityView && (
        <Finale
          claim={CLAIM}
          photoPlace={theme.photo.place}
          onRestart={restart}
          slides={slides}
          onSlide={setFinaleSlide}
          captions={
            damaged
              ? {
                  [afterSlide]: `Bild: ${theme.damaged.place}. Solche Bilder werden häufiger, wenn die Erde mehr als 2 °C wärmer wird.`,
                }
              : {}
          }
        />
      )}
    </div>
  )
}

