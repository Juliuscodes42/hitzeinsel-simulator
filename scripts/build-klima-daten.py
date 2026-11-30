"""
Baut die festen Datendateien der Klima-Zukunft-App.

1. Globale Mitteltemperatur je Jahr (HadCRUT5, Met Office) relativ zu 1850-1900.
2. Jahreszeiten-Mitteltemperatur Deutschlands 1881-2024 (DWD, Gebietsmittel).
3. Emissionen der IPCC-Szenarien SSP1-1.9 bis SSP5-8.5 (RCMIP, Nicholls et al.),
   nur als Prüfdaten für den Test der Rechenkette.

Aufruf:  python scripts/build-klima-daten.py
Die Rohdateien werden in einen Zwischenordner geladen und nicht ins Repository gelegt.
"""

import csv
import io
import json
import pathlib
import urllib.request

ZIEL = pathlib.Path(__file__).resolve().parent.parent / "src" / "zukunft" / "data"

HADCRUT = (
    "https://www.metoffice.gov.uk/hadobs/hadcrut5/data/HadCRUT.5.0.2.0/analysis/"
    "diagnostics/HadCRUT.5.0.2.0.analysis.summary_series.global.annual.csv"
)
DWD = (
    "https://opendata.dwd.de/climate_environment/CDC/regional_averages_DE/seasonal/"
    "air_temperature_mean/regional_averages_tm_{}.txt"
)
RCMIP = (
    "https://raw.githubusercontent.com/OMS-NetZero/FAIR/v1.6.4/fair/SSPs/data/"
    "rcmip-emissions-annual-means-4-0-0-ssp-only.csv"
)


def laden(url: str) -> str:
    with urllib.request.urlopen(url, timeout=120) as antwort:
        roh = antwort.read()
    try:
        return roh.decode("utf-8-sig")
    except UnicodeDecodeError:
        return roh.decode("latin-1")  # DWD-Dateien


def globale_temperatur() -> None:
    zeilen = list(csv.reader(io.StringIO(laden(HADCRUT))))[1:]
    werte = {int(z[0]): float(z[1]) for z in zeilen if z and z[1]}
    basis = sum(werte[j] for j in range(1850, 1901)) / 51
    jahre = sorted(j for j in werte if j >= 1850)
    # 2025 ist bei Erstellung noch nicht vollständig: nur abgeschlossene Jahre.
    jahre = [j for j in jahre if j <= 2024]
    daten = {
        "quelle": "HadCRUT5 (HadCRUT.5.0.2.0), Met Office Hadley Centre, Open Government Licence",
        "bezug": "Abweichung vom Mittel 1850-1900 in °C",
        "ersterJahrgang": jahre[0],
        "werte": [round(werte[j] - basis, 3) for j in jahre],
    }
    (ZIEL / "globalTemperature.json").write_text(json.dumps(daten, ensure_ascii=False), "utf-8")


def deutschland_jahreszeiten() -> None:
    namen = {"winter": "winter", "fruehling": "spring", "sommer": "summer", "herbst": "autumn"}
    ergebnis = {
        "quelle": "Deutscher Wetterdienst, Gebietsmittel Deutschland (CDC regional_averages_DE), CC BY 4.0",
        "bezug": "Mitteltemperatur der Jahreszeit in °C; Winter 1882 = Dezember 1881 bis Februar 1882",
        "jahreszeiten": {},
    }
    for schluessel, name in namen.items():
        zeilen = [z.strip().split(";") for z in laden(DWD.format(name)).splitlines()]
        spalte = zeilen[1].index("Deutschland")
        werte = {int(z[0]): float(z[spalte]) for z in zeilen[2:] if z and z[0].isdigit()}
        ergebnis["jahreszeiten"][schluessel] = [[j, w] for j, w in sorted(werte.items()) if j <= 2024]
    (ZIEL / "germanySeasons.json").write_text(json.dumps(ergebnis, ensure_ascii=False), "utf-8")


def ssp_emissionen() -> None:
    zeilen = list(csv.DictReader(io.StringIO(laden(RCMIP))))
    variablen = {
        "co2Fossil": ("Emissions|CO2|MAGICC Fossil and Industrial", 1 / 1000),  # Mt -> Gt CO2
        "co2Land": ("Emissions|CO2|MAGICC AFOLU", 1 / 1000),
        "ch4": ("Emissions|CH4", 1.0),  # Mt CH4
        "n2o": ("Emissions|N2O", 1 / 1000),  # kt -> Mt N2O
        "so2": ("Emissions|Sulfur", 1.0),  # Mt SO2
    }
    jahre = list(range(2000, 2015)) + list(range(2015, 2101, 5))
    ergebnis = {"quelle": "RCMIP v4.0.0 (Nicholls et al. 2020), über das FaIR-Repository", "szenarien": {}}
    for szenario in ["ssp119", "ssp126", "ssp245", "ssp370", "ssp585"]:
        reihen = {}
        for schluessel, (variable, faktor) in variablen.items():
            zeile = next(
                z for z in zeilen
                if z["Scenario"] == szenario and z["Region"] == "World" and z["Variable"] == variable
            )
            reihen[schluessel] = [
                [j, round(float(zeile[str(j)]) * faktor, 3)] for j in jahre if zeile[str(j)]
            ]
        ergebnis["szenarien"][szenario] = reihen
    (ZIEL / "sspEmissions.json").write_text(json.dumps(ergebnis, ensure_ascii=False), "utf-8")


if __name__ == "__main__":
    ZIEL.mkdir(parents=True, exist_ok=True)
    globale_temperatur()
    deutschland_jahreszeiten()
    ssp_emissionen()
    print("fertig:", ZIEL)
