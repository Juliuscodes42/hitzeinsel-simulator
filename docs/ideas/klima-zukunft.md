# Wozu Zukunft? – Das Klima deiner Stadt

Neuausrichtung des Projekts zum Jugend-forscht-Motto 2027 „Wozu Zukunft? Finde deine Antwort“.
Stand: 30.11.2026. Der Name der App ist noch offen.

## Problem Statement

Wie können wir allen Generationen verständlich zeigen, wie Sommer und Winter in ihrer Stadt
werden – und dass es von den Entscheidungen abhängt, die jetzt getroffen werden?

## Recommended Direction

Eine Kette in vier Schritten:

1. Klimaschutz-Stufen oder einzelne Maßnahmen anklicken.
2. Die App zeigt die weltweiten Treibhausgase (alle, in CO₂-Äquivalenten) und das Jahr der Klimaneutralität.
3. Daraus folgt die Erwärmung der Erde (IPCC-Kohlenstoffbudget, TCRE).
4. Daraus folgen Sommer und Winter in der Stadt 2050 und 2100.

Dazu kommt ein getrenntes Risiko-Szenario „Atlantikströmung reißt ab“.

Jede Zahl wird in eine verständliche Botschaft übersetzt, mit Spannweite und ohne Schuldzuweisung:
**„Was heute entschieden wird, erleben wir noch selbst.“** Wo es bessere Daten gibt (IPCC, DWD),
übernehmen wir sie. Unsere Eigenleistung ist die Kette, ihre Überprüfung und die Übersetzung in Botschaften.

## Key Assumptions to Validate

- [ ] **Unsere Kette trifft die IPCC-Szenarien.** Die Emissionen der SSP-Szenarien durch die Kette schicken und mit der Erwärmung aus IPCC AR6 (Tabelle SPM.1) vergleichen.
- [ ] **Die Verschiebungs-Methode trifft Hitze- und Frosttage.** Test an der Vergangenheit: aus 1961–1990 die Jahre 1995–2024 vorhersagen.
- [ ] **Unsere Kette liegt nahe am DWD-Klimaatlas.** Vergleich für drei Szenarien.
- [ ] **Es gibt veröffentlichte Werte für die Folgen eines AMOC-Abrisses**, möglichst für Deutschland und nach Jahreszeit.
- [ ] **Die Anteile der Maßnahmen an allen Treibhausgasen sind belegt** (UNEP Emissions Gap Report, Our World in Data).
- [ ] **Die Botschaften werden verstanden.** 5 Leute verschiedenen Alters probieren die App, wir notieren, was hängen bleibt.

## MVP Scope

1. **Stadt wählen:** Beispielstädte Elmshorn, Berlin und München (auch ohne Internet), andere Städte über die Suche.
2. **Früher (1961–1990) und heute (1995–2024):** Sommer- und Winter-Kennzahlen aus echten Wetterdaten.
3. **Vier Klimaschutz-Stufen** mit dem Jahr der Klimaneutralität. Aufklappbar 8 Bereiche (Maßnahmen) mit Zieljahr.
4. **Ergebnis 2050 und 2100:** Erwärmung der Erde als Kurve, Sommer und Winter der Stadt mit Spannweite, Botschaften (optional mit Alter).
5. **Schalter „Was, wenn die Atlantikströmung abreißt?“**, deutlich als Risiko markiert.
6. **Formeln und Quellen.**
7. **Überprüfung:** Vergleich mit IPCC-Szenarien, Test an der Vergangenheit, Vergleich mit dem DWD.

## Not Doing (and Why)

- **Eigenes Klima- oder Ozeanmodell:** Das können nur Rechenzentren. Wir übernehmen veröffentlichte Werte und prüfen sie.
- **Den AMOC-Abriss in die normalen Ergebnisse mischen:** Er ist unsicher und würde die Hauptbotschaft verwischen.
- **Einzelne Alltagstaten** („Ich fahre Rad“): Die Wirkung ist zu klein, um sie anzuzeigen, und würde entmutigen. Maßnahmen gelten immer für die ganze Welt.
- **Stadtplanung, Flächen, Optimierer, Bilderkennung:** Die alte App bleibt unter `stadtplanung.html` erreichbar, gehört aber nicht zum Beitrag.
- **Stürme und Meeresspiegel:** Dafür bräuchte es eigene Methoden. Höchstens im Ausblick.
- **Genaue Unterschiede zwischen Nachbarstädten:** Die Wetterdaten (ERA5) sind auf etwa 25 km gemittelt.

## Open Questions

- Name der App.
- Winterniederschlag in der Zukunft: Dafür brauchen wir die Änderung je Grad aus dem IPCC-Atlas (Region WCE). Die Seite blockt automatische Abrufe; die Werte müssen von Hand aus <https://interactive-atlas.ipcc.ch> übernommen werden.
- Folgen eines AMOC-Abrisses für Deutschland: Die Studie van Westen & Baatsen (2025) nennt Werte für London, Paris, Oslo, aber nicht für Deutschland. Das PDF der Studie und ihre interaktive Karte prüfen.

---

# Bauplan

Die neue App wird die Startseite. Die bisherige Hitzeinsel-App zieht nach `stadtplanung.html` um und
bleibt vollständig erhalten. Jede Phase endet mit grünen Tests und einem eigenen Commit.

## Rechenweg (Entscheidungen)

| Schritt | Methode | Quelle |
|---|---|---|
| Emissionen heute | 8 Bereiche mit Anteil an den weltweiten Treibhausgasen (57,7 Gt CO₂e, 2024) und ihrer Zusammensetzung aus CO₂, Methan, Lachgas/F-Gasen | UNEP Emissions Gap Report 2024/2025, Global Carbon Budget |
| Zukunft der Emissionen | Jeder Bereich sinkt linear bis zu seinem Zieljahr auf einen Rest (Landwirtschaft bleibt teilweise, Wälder können CO₂ aufnehmen). Ohne Zieljahr: weiter wie bisher (−0,5 %/Jahr) | eigene Vereinfachung |
| Klimaneutralität | erstes Jahr, in dem die Summe aller Gase (CO₂e, GWP100) ≤ 0 ist | IPCC-Definition „net zero GHG“ |
| Erwärmung der Erde | Erwärmung 2024 (1,36 °C, menschengemacht) + TCRE × kumulierte CO₂-Wärme-Äquivalente | IPCC AR6: TCRE 0,45 °C je 1000 Gt CO₂ (wahrscheinlich 0,27–0,63); Forster et al. 2025 |
| Methan | kurzlebig: GWP* (4,53·E(t) − 4,25·E(t−20)) × GWP100 | Smith et al. 2021 |
| Lachgas, F-Gase | langlebig: wie CO₂ mit GWP100 | IPCC AR6 |
| Aerosole | Weniger Kohle und Öl = weniger kühlender Dunst: bis zu 0,4 °C zusätzliche Erwärmung, anteilig zum Rückgang der fossilen Verbrennung | IPCC AR6 SPM A.1.3 |
| Stadt | Delta-Methode: jeder Tag 1995–2024 wird um *Faktor (Jahreszeit) × Erwärmung der Erde seit dem Bezugszeitraum* verschoben | Wetterdaten ERA5 (Open-Meteo), HadCRUT5 |
| Faktor Stadt zu Welt | lineare Regression der Jahreszeiten-Mitteltemperatur der Stadt auf die globale Temperatur (geglättet), 1940–2024 | eigene Auswertung; Vergleich mit IPCC-Atlas offen |

## Phasen

| # | Phase | Ergebnis | Prüfung |
|---|---|---|---|
| 0 | Umbau der Seitenstruktur | neue Startseite, alte App unter `stadtplanung.html` | Build, beide Seiten laden |
| 1 | Daten-Grundlage | HadCRUT5-Jahreswerte, SSP-Emissionen (RCMIP) als Prüfdaten, Kennwerte mit Quellen | Quellen in `docs/quellen.md` |
| 2 | Rechenkern Welt | Bereiche → Gase → Erwärmung, Jahr der Klimaneutralität, 4 Stufen | Test: SSP-Szenarien treffen IPCC AR6 SPM.1 (±0,3 °C) |
| 3 | Rechenkern Stadt | Kennzahlen früher/heute, Faktor Stadt zu Welt, Delta-Methode 2050/2100 | Test an der Vergangenheit (1961–1990 → 1995–2024) |
| 4 | Oberfläche (MVP) | Stadtwahl, Stufen, Kurve, Sommer- und Winterkarten | Browser, Handybreite, Hell/Dunkel |
| 5 | Botschaften | Sätze aus Textbausteinen, Alterseingabe | Leute verschiedenen Alters fragen |
| 6 | Maßnahmen im Detail | 8 Bereiche aufklappbar mit Zieljahr | Summe = Stufe, Tests |
| 7 | AMOC-Risiko | eigener Schalter mit Werten aus Studien | Quellen geprüft |
| 8 | Überprüfung und Formeln | Abschnitt „Stimmt das?“ und Formel-Fenster | DWD-Vergleich |
| 9 | Dokumentation | `docs/dokumentation.md` auf das neue Projekt umstellen | – |

## Stand und erste Ergebnisse (30.11.2026)

Phasen 0–4 sind gebaut, Teile von Phase 5 (Botschaften, Alter) auch.

**Prüfung 1: Rechenkette gegen IPCC AR6, Tabelle SPM.1.** Die Emissionen der SSP-Szenarien (RCMIP)
laufen durch unsere Kette. Keine Größe wurde angepasst. Test: `src/zukunft/model/warming.test.ts`.

| Szenario | unsere 2041–60 | IPCC 2041–60 | unsere 2081–2100 | IPCC 2081–2100 |
|---|---|---|---|---|
| SSP1-1.9 | 1,65 | 1,6 | 1,61 | 1,4 |
| SSP1-2.6 | 1,84 | 1,7 | 1,96 | 1,8 |
| SSP2-4.5 | 2,08 | 2,0 | 2,78 | 2,7 |
| SSP3-7.0 | 2,28 | 2,1 | 3,99 | 3,6 |
| SSP5-8.5 | 2,48 | 2,4 | 4,82 | 4,4 |

Bis etwa 3 °C weicht die Kette höchstens 0,2 °C ab, darüber rechnet sie etwa 0,4 °C zu hoch,
bleibt aber im sehr wahrscheinlichen Bereich des IPCC.

**Prüfung 2: Faktor Stadt zu Welt.** Aus den Daten einer einzelnen Stadt (1940–1994) ist der Faktor
viel zu unsicher (Sommer 0,4 ± 0,9). Die DWD-Reihe für Deutschland ab 1881 ergibt je Grad Erderwärmung:
Winter 1,71 ± 0,38, Frühling 1,41 ± 0,21, Sommer 1,64 ± 0,17, Herbst 1,48 ± 0,19. Vor 1994 lag er nur
bei etwa 1, seit 1950 bei etwa 2: Die Erwärmung Deutschlands hat sich beschleunigt.

**Prüfung 3: Rückrechnung 1961–1990 → 1995–2024** (`src/zukunft/model/cityClimate.test.ts`, Ausgabe mit
`npx vitest run src/zukunft/model/cityClimate.test.ts --silent=false`).

| Berlin | früher | gemessen verschoben | Faktor bis 1994 | Faktor App | beobachtet |
|---|---|---|---|---|---|
| Hitzetage | 2,3 | 5,3 | 3,5 | 4,2 | 7,7 |
| Sommertage | 22,3 | 34,0 | 27,8 | 30,5 | 38,9 |
| Frosttage | 87,0 | 67,0 | 77,8 | 71,3 | 75,2 |
| Eistage | 26,1 | 17,5 | 22,9 | 19,6 | 16,4 |
| Schneetage | 10,5 | 6,6 | 8,9 | 7,4 | 6,4 |

Frost-, Eis- und Schneetage trifft die Delta-Methode gut. Hitzetage unterschätzt sie, sogar wenn man
die tatsächlich gemessene Erwärmung der Stadt einsetzt („gemessen verschoben“). Das heißt, die heißen
Tage sind stärker gestiegen als der Sommer-Mittelwert. Die Zukunftswerte für Hitze sind deshalb eher zu
niedrig, und die App sagt das. Elmshorn und München zeigen dasselbe Bild.

**Nächste Schritte:** Abschnitt „Stimmt das?“ mit diesen Tabellen in der App (Phase 8);
Extremwert-Korrektur prüfen (z. B. Quantil-Delta-Methode); Winterniederschlag und AMOC-Werte aus den
Studien (offene Fragen oben); Botschaften mit Menschen verschiedenen Alters testen.
