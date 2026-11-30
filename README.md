# Wozu Zukunft? – Das Klima deiner Stadt

Web-App, die zeigt, wie Sommer und Winter in einer deutschen Stadt um 2050 und 2100
werden – je nachdem, wie stark die Welt das Klima schützt. Ein Jugend forscht-Projekt
(Wettbewerbsrunde 2027, Motto „Wozu Zukunft? Finde deine Antwort“).

Die Startseite (`index.html`) ist die neue Klima-Zukunft-App. Die frühere App, der
Hitzeinsel-Simulator für Stadtviertel, liegt unter `stadtplanung.html`.
Idee und Bauplan: `docs/ideas/klima-zukunft.md`.

## Starten

```bash
npm install
npm run dev
```

Tests laufen mit `npm test`. Meldet Windows PowerShell, dass Skripte
deaktiviert sind, stattdessen `npm.cmd test` bzw. `npm.cmd run dev` verwenden.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `src/zukunft/model` | Klima-Zukunft: Bereiche → Emissionen → Erwärmung → Stadt, mit Tests |
| `src/zukunft/components` | Oberfläche der Klima-Zukunft-App |
| `src/zukunft/data` | Globale Temperatur (HadCRUT5), DWD-Jahreszeiten, SSP-Prüfdaten, Städtesuche |
| `public/klima` | Tägliches Wetter 1940–2024 der Beispielstädte (ERA5 über Open-Meteo) |
| `scripts/build-klima-daten.py` | Erzeugt globale Temperatur, DWD-Reihen und SSP-Prüfdaten neu |
| `scripts/build-klima-staedte.py` | Lädt das Wetter der Beispielstädte neu |
| `src/model` | Hitzeinsel-Simulator: Physik-Modell, unabhängig von der Oberfläche |
| `src/components` | Bausteine der Oberfläche |
| `src/data` | Materialwerte mit Quellen, Beispielorte |
| `docs/dokumentation.md` | Ausführliche Projektdokumentation im Aufbau einer Jugend-forscht-Arbeit |
| `docs/expertenfragen` | Fragen an Fachleute, E-Mail-Vorlage, Antworten |
| `docs/quellen.md` | Quellenliste für Formeln und Daten |
| `scripts/build-places.ts` | Erzeugt die Beispielorte samt Landsat-Messwerten neu (`node scripts/build-places.ts`) |

## Fahrplan

1. Projektgerüst und Veröffentlichung ✓
2. Physik-Modell (dynamische Energiebilanz) mit Tests ✓
3. Interaktives 20×20-Raster mit Reglern und Maßnahmen ✓
4. 24-Stunden-Diagramm, Kennzahlen, Formel-Fenster ✓
5. Echte Orte: Luftbild, OpenStreetMap, eigene Drohnenbilder ✓
6. Aktuelles Wetter als Startwerte ✓
7. Optimierer für Maßnahmen ✓
8. Vergleich mit Satelliten-Oberflächentemperaturen, Offline-Beispielorte ✓
9. Version 2 (siehe `docs/ideas/hitzeinsel-v2.md`):
   1. °C statt K, Meer und Wasserflächen erkennen ✓
   2. Wetter je Region: typischer Hitzetag und KOSTRA-Starkregen ✓
   3. Bilderkennung mit 2-m-Zellen, Lernen aus Beispielpunkten, Genauigkeit ✓
   4. Mehr Maßnahmen mit belegten Kosten ✓ (siehe docs/kosten.md)
   5. Budget mit Folgekosten, Förderung und Zielvorgabe ✓
10. Optional: KI-Erklärtext

## Raster korrigieren

OpenStreetMap kennt nicht jede Fläche. Im Schritt „Ausgangslage" unter „Flächen korrigieren" lässt sich ein Raster
nach dem Luftbild nachzeichnen und als Korrektur speichern. Die Korrektur gilt
zunächst nur im Browser dieses Geräts.

Damit sie für alle Besucher gilt: „Alle Korrekturen herunterladen", die Datei
`corrections.json` nach `src/data/corrections.json` kopieren (ersetzen) und
committen. Der Vergleich mit den Satellitenmessungen rechnet dann für diese
Orte zusätzlich mit dem korrigierten Raster.
