"""Rysuje ikony aplikacji (assets/ikony/): fioletowy kwadrat z maską teatralną.

Uzycie (z katalogu projektu):
    python narzedzia/generuj-ikony.py          tabela plikow, nic nie zapisuje
    python narzedzia/generuj-ikony.py --zapisz zapis
"""
import os
import sys

from PIL import Image, ImageDraw

KATALOG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "ikony")
PLIKI = [  # (nazwa, rozmiar, maskable)
    ("ikona-512.png", 512, False),
    ("ikona-192.png", 192, False),
    ("ikona-maskable-512.png", 512, True),
    ("apple-touch-icon.png", 180, True),
    ("favicon-32.png", 32, False),
]
GORA = (79, 70, 229)
DOL = (124, 58, 237)


def rysuj(maskable, n=1024):
    obraz = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    tlo = Image.new("RGBA", (n, n))
    px = tlo.load()
    for y in range(n):
        for x in range(n):
            t = (x + y) / (2 * n)
            px[x, y] = tuple(int(GORA[i] + (DOL[i] - GORA[i]) * t) for i in range(3)) + (255,)
    maska = Image.new("L", (n, n), 0)
    d = ImageDraw.Draw(maska)
    if maskable:
        d.rectangle((0, 0, n, n), fill=255)
    else:
        d.rounded_rectangle((0, 0, n - 1, n - 1), radius=int(n * 0.22), fill=255)
    obraz.paste(tlo, (0, 0), maska)

    # maska teatralna (jak ikona w nagłówku), mniejsza w wersji maskable
    s = n * (0.55 if maskable else 0.68)
    x0, y0 = (n - s) / 2, (n - s) / 2 + s * 0.02
    d = ImageDraw.Draw(obraz)
    biel = (255, 255, 255, 255)
    szer = s * 0.82
    lx = x0 + (s - szer) / 2
    gora = y0 + s * 0.12
    # kształt: prostokąt u góry + półkole u dołu
    d.rectangle((lx, gora, lx + szer, gora + s * 0.41), fill=biel)
    d.pieslice((lx, gora, lx + szer, gora + s * 0.80), 0, 180, fill=biel)
    # oczy i usta (wycięte kolorem tła)
    kol = (95, 64, 233, 255)
    r = s * 0.075
    for cx in (lx + szer * 0.3, lx + szer * 0.7):
        cy = gora + s * 0.28
        d.ellipse((cx - r, cy - r * 0.8, cx + r, cy + r * 0.8), fill=kol)
    d.arc((lx + szer * 0.3, gora + s * 0.32, lx + szer * 0.7, gora + s * 0.58), 20, 160, fill=kol, width=int(s * 0.06))
    return obraz


print("%-28s %s" % ("plik", "rozmiar"))
for nazwa, rozm, mask in PLIKI:
    print("%-28s %dx%d%s" % (os.path.normpath(os.path.join(KATALOG, nazwa)), rozm, rozm, "  (maskable)" if mask else ""))
if "--zapisz" not in sys.argv:
    sys.exit("Podglad. Dodaj --zapisz, aby wygenerowac.")

wzory = {False: rysuj(False), True: rysuj(True)}
for nazwa, rozm, mask in PLIKI:
    wzory[mask].resize((rozm, rozm), Image.LANCZOS).save(os.path.join(KATALOG, nazwa), optimize=True)
print("Zapisano.")
