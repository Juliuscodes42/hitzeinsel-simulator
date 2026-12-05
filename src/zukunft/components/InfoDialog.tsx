import { useRef } from 'react'
import { MONEY_PHOTOS, type Theme } from '../data/themes.ts'

/** Knopf oben rechts: öffnet „So rechnen wir“ mit Methode, Quellen und Bildnachweis. */
export function InfoButton({ theme }: { theme: Theme }) {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button type="button" className="info-button glass" onClick={() => dialog.current?.showModal()}>
        <span aria-hidden="true">i</span> <span className="info-button-text">So rechnen wir</span>
      </button>
      <dialog
        ref={dialog}
        className="info-dialog"
        aria-labelledby="info-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close()
        }}
      >
        <div className="info-content">
          <div className="info-header">
            <h2 id="info-title">So rechnen wir</h2>
            <button type="button" className="info-close" onClick={() => dialog.current?.close()} aria-label="Schließen">
              ×
            </button>
          </div>
          <ol className="method">
            <li>
              <strong>Was die Welt tut:</strong> Die Treibhausgase der Welt (57,7 Mrd. Tonnen CO₂-Äquivalent im Jahr
              2024) sind auf acht Bereiche verteilt. Jeder sinkt bis zu seinem Zieljahr auf einen kleinen Rest. Ohne
              Zieljahr sinkt er nur langsam weiter, wie heute.
            </li>
            <li>
              <strong>Was mit der Erde passiert:</strong> Jede Billion Tonnen CO₂ erwärmt die Erde um etwa 0,45 °C
              (Weltklimarat IPCC). Methan, Lachgas und der kühlende Dunst aus Kohle und Öl rechnen wir mit ein. Mit den
              Emissionen der IPCC-Szenarien trifft unsere Rechnung die Ergebnisse des IPCC bis 3 °C auf 0,2 °C genau.
            </li>
            <li>
              <strong>Was in deinem Ort passiert:</strong> Deutschland hat sich seit 1881 je Grad Erderwärmung um etwa
              1,4 bis 1,7 °C erwärmt (Deutscher Wetterdienst). Um so viel verschieben wir jeden Tag der Jahre
              1995–2024 aus dem Wetterarchiv.
            </li>
            <li>
              <strong>Was es kostet:</strong> Die Geldzahlen rechnen wir nicht selbst aus, sondern übernehmen sie aus
              Berichten der Internationalen Energieagentur (IEA), des Internationalen Währungsfonds (IWF), des IISD und
              von IRENA, jeweils die neueste Zahl (2023 bis 2025). Für Kohle, Öl und Gas zählen wir nur neue Projekte
              (1,1 Billionen $) und direkte Subventionen (0,73 Billionen $), also die vorsichtigste Zahl. Zählt man
              Geld staatlicher Öl- und Gasfirmen und öffentliche Kredite dazu, sind es mindestens 1,5 Billionen $ an
              Hilfen (IISD). Die 6,7 Billionen $ Schäden sind kein ausgezahltes Geld, sondern Kosten von Abgasen und
              Klimaschäden, die nicht im Preis stecken (IWF). Der Zähler rechnet 1,8 Billionen $ im Jahr gleichmäßig
              auf jede Sekunde um. Erst investieren, dann sparen: 2024 waren 91 % der neuen Wind- und Solarparks
              günstiger als das billigste neue Kohle- oder Gaskraftwerk (IRENA). Laut Weltklimarat ist der Nutzen, die
              Erwärmung auf 2 °C zu begrenzen, in den meisten Studien größer als die Kosten.
            </li>
            <li>
              <strong>Stimmt das?</strong> Wir haben aus 1961–1990 die Jahre 1995–2024 vorhergesagt. Frost- und
              Schneetage passen gut. Hitzetage sind in Wirklichkeit stärker gestiegen als vorhergesagt: Bei Hitze sind
              unsere Zukunftszahlen eher zu niedrig.
            </li>
          </ol>
          <h3>Quellen</h3>
          <ul className="sources">
            <li>IPCC AR6, Arbeitsgruppe I (2021): TCRE, Szenarien, Tabelle SPM.1</li>
            <li>Forster et al. 2025: Indicators of Global Climate Change 2024</li>
            <li>Smith et al. 2021: GWP* für Methan</li>
            <li>UNEP Emissions Gap Report 2024 und 2025</li>
            <li>RCMIP-Szenarien (Nicholls et al. 2020)</li>
            <li>HadCRUT5, Met Office Hadley Centre</li>
            <li>IEA: World Energy Investment 2025; Net Zero Roadmap 2023</li>
            <li>IWF: Underpriced and Overused, Fossil Fuel Subsidies Data 2025 Update</li>
            <li>IISD: The Cost of Fossil Fuel Reliance (2024)</li>
            <li>IRENA: Renewable Power Generation Costs in 2024</li>
            <li>Lelieveld et al. 2023, The BMJ: Todesfälle durch Luftverschmutzung aus fossilen Brennstoffen</li>
            <li>IPCC AR6, Arbeitsgruppe III (2022): Kosten und Nutzen des Klimaschutzes</li>
            <li>Deutscher Wetterdienst, Gebietsmittel Deutschland</li>
            <li>
              Wetterdaten:{' '}
              <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
                Open-Meteo.com
              </a>{' '}
              (ERA5, CC BY 4.0); Ortssuche: OpenStreetMap/Nominatim
            </li>
          </ul>
          <h3>Fotos</h3>
          <p className="sources-note">
            Bei jedem Besuch und nach „Nochmal von vorn“ zeigt die App ein anderes Motiv. Wird die Erde auf deinem Weg
            mehr als 2 °C wärmer, wechselt das Foto zum Gegenbild. Bei „Kann sich die Welt das leisten?“ zeigen Fotos,
            was Kohle, Öl und Gas anrichten; das erste wechselt ebenfalls.
          </p>
          <ul className="sources">
            {[theme.photo, theme.damaged, ...Object.values(MONEY_PHOTOS)].map((p) => (
              <li key={p.file}>
                {p.place}:{' '}
                <a href={p.url} target="_blank" rel="noreferrer">
                  {p.title}
                </a>
                , {p.author}, {p.license}, Wikimedia Commons
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  )
}
