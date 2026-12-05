"""Nachgeschärfte Hochformat-Fotos für die Fotoansicht im Geld-Teil auf dem Handy.

Auf dem Handy füllt die Fotoansicht den ganzen Bildschirm mit dem Hochformat-Ausschnitt.
Dabei wird das Foto etwas vergrößert; leichtes Nachschärfen (Unscharf maskieren) gleicht das aus.

Liest die Negativbilder (Gegenbilder der Motive und Geld-Fotos) aus src/zukunft/data/themes.ts,
nimmt jeweils den größten Hochformat-Ausschnitt (bilder/<datei>-hoch-<breite>.jpg) und schreibt
bilder/<datei>-hoch-scharf.jpg.

Aufruf im Projektordner:  python scripts/build-scharf.py
"""

import re
import sys
from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
THEMES = ROOT / 'src' / 'zukunft' / 'data' / 'themes.ts'
BILDER = ROOT / 'public' / 'bilder'

# Stärke des Nachschärfens bei 1000 Pixel Breite; größere Bilder bekommen einen passend größeren Radius.
RADIUS_1000 = 1.3
PERCENT = 90
THRESHOLD = 4


def negative_files(source: str) -> list[str]:
    damaged = re.findall(r"damaged:\s*\{\s*file:\s*'([^']+)'", source)
    money_block = source[source.index('export const MONEY_PHOTOS') : source.index('} as const satisfies')]
    money = re.findall(r"file:\s*'([^']+)'", money_block)
    return sorted(set(damaged + money))


def largest_tall(name: str) -> Path:
    candidates = []
    for path in BILDER.glob(f'{name}-hoch-*.jpg'):
        width = path.stem.rsplit('-', 1)[-1]
        if width.isdigit():
            candidates.append((int(width), path))
    if not candidates:
        sys.exit(f'Kein Hochformat-Ausschnitt für {name}')
    return max(candidates)[1]


def main() -> None:
    names = negative_files(THEMES.read_text(encoding='utf-8'))
    for name in names:
        source = largest_tall(name)
        with Image.open(source) as image:
            rgb = image.convert('RGB')
            radius = RADIUS_1000 * rgb.width / 1000
            sharp = rgb.filter(ImageFilter.UnsharpMask(radius=radius, percent=PERCENT, threshold=THRESHOLD))
            target = BILDER / f'{name}-hoch-scharf.jpg'
            sharp.save(target, quality=85, optimize=True, progressive=True)
        print(f'{target.name}: {sharp.width} x {sharp.height}, {target.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
