#!/usr/bin/env python3
"""Paleta, tipografía y ayudas de dibujo de las imágenes de Play Store.

La imagen para redes (og-image.jpg) ya no sale de acá: era de otra marca
(Space Grotesk, la casa como logo, «ImHomi» con i normal). Ahora la arma
tools/og/og.html con el logo, el titular y el teléfono reales del sitio, y la
fotografía `node tools/og/generar.mjs`.

gen_play_screens.py y gen_play_feature.py importan de acá BOLD, MEDIUM, MUTED,
TEXT, radial y wrap.
"""
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent

BOLD = HERE / "SpaceGrotesk-Bold.ttf"
MEDIUM = HERE / "SpaceGrotesk-Medium.ttf"

TEXT = "#FFFFFF"
MUTED = "#93AEB4"            # el navy de marca aclarado, no un gris neutro


# ------------------------------------------------------------------ auxiliares
def wrap(draw, text, font, maxw):
    lines, cur = [], ""
    for word in text.split():
        probe = f"{cur} {word}".strip()
        if not cur or draw.textlength(probe, font=font) <= maxw:
            cur = probe
        else:
            lines.append(cur)
            cur = word
    if cur:
        lines.append(cur)
    return lines


def radial(size, falloff=2.2):
    """Mascara circular con caida suave, construida chica y ampliada."""
    r = 256
    m = Image.new("L", (r, r), 0)
    px = m.load()
    c = (r - 1) / 2.0
    for y in range(r):
        for x in range(r):
            d = ((x - c) ** 2 + (y - c) ** 2) ** 0.5 / c
            px[x, y] = 0 if d >= 1 else int(255 * (1 - d) ** falloff)
    return m.resize(size, Image.BICUBIC)


if __name__ == "__main__":
    raise SystemExit("La imagen para redes se genera con: node tools/og/generar.mjs")
