import { useRef } from 'react'

/** Knopf oben rechts: öffnet „So rechnen wir“ mit Methode und Quellen. */
export function InfoButton() {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button type="button" className="info-button" onClick={() => dialog.current?.showModal()}>
        <span aria-hidden="true">i</span> So rechnen wir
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
            <li>Deutscher Wetterdienst, Gebietsmittel Deutschland</li>
            <li>
              Wetterdaten:{' '}
              <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
                Open-Meteo.com
              </a>{' '}
              (ERA5, CC BY 4.0); Ortssuche: OpenStreetMap/Nominatim
            </li>
          </ul>
        </div>
      </dialog>
    </>
  )
}
