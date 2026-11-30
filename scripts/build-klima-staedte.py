"""
Lädt die täglichen Wetterdaten 1940-2024 der Beispielstädte aus dem Open-Meteo-Archiv
(ERA5-Reanalyse, Lizenz CC BY 4.0) und speichert sie kompakt in public/klima/<id>.json.
So laufen die Beispielstädte auch ohne Internet und ohne das Archiv zu belasten.

Werte sind mal 10 als ganze Zahlen gespeichert (0,1 °C bzw. 0,1 mm).
Aufruf:  python scripts/build-klima-staedte.py
"""

import json
import pathlib
import time
import urllib.parse
import urllib.request

STAEDTE = [
    {"id": "elmshorn", "name": "Elmshorn", "lat": 53.7536, "lon": 9.6526},
    {"id": "berlin", "name": "Berlin", "lat": 52.5200, "lon": 13.4050},
    {"id": "muenchen", "name": "München", "lat": 48.1372, "lon": 11.5755},
]
ERSTES, LETZTES = 1940, 2024
ZIEL = pathlib.Path(__file__).resolve().parent.parent / "public" / "klima"


def abschnitt(stadt, von, bis):
    parameter = urllib.parse.urlencode({
        "latitude": stadt["lat"], "longitude": stadt["lon"],
        "start_date": f"{von}-01-01", "end_date": f"{bis}-12-31",
        "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum",
        "timezone": "Europe/Berlin",
    })
    with urllib.request.urlopen(f"https://archive-api.open-meteo.com/v1/archive?{parameter}", timeout=120) as a:
        return json.load(a)["daily"]


def zehntel(werte):
    return [None if w is None else round(w * 10) for w in werte]


for stadt in STAEDTE:
    tage, tmax, tmin, regen = [], [], [], []
    for von in range(ERSTES, LETZTES + 1, 20):
        teil = abschnitt(stadt, von, min(von + 19, LETZTES))
        tage += teil["time"]
        tmax += teil["temperature_2m_max"]
        tmin += teil["temperature_2m_min"]
        regen += teil["precipitation_sum"]
        time.sleep(15)  # Archiv schonen
    assert tage[0] == f"{ERSTES}-01-01" and tage[-1] == f"{LETZTES}-12-31", tage[-1]
    daten = {
        **stadt,
        "quelle": "Open-Meteo.com, ERA5-Reanalyse (Copernicus/ECMWF), CC BY 4.0",
        "start": tage[0],
        "tmax": zehntel(tmax),
        "tmin": zehntel(tmin),
        "precip": zehntel(regen),
    }
    ZIEL.mkdir(parents=True, exist_ok=True)
    (ZIEL / f"{stadt['id']}.json").write_text(json.dumps(daten, separators=(",", ":")), "utf-8")
    print(stadt["name"], len(tage), "Tage")
