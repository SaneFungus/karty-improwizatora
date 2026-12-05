"""Podbija numer wersji plików (?v=N w index.html i WERSJA w sw.js).

Po co: przeglądarki i service worker trzymają stare CSS/JS. Nowy numer = nowe adresy,
więc telefony pobiorą świeże pliki. Uruchom przed każdą publikacją zmian w assets/ lub dane/.

Uzycie (z katalogu projektu):
    python narzedzia/bump-wersji.py          podgląd, nic nie zapisuje
    python narzedzia/bump-wersji.py --zapisz zapis
"""
import io
import os
import re
import sys

KATALOG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
INDEX = os.path.join(KATALOG, "index.html")
SW = os.path.join(KATALOG, "sw.js")


def czytaj(p):
    with io.open(p, encoding="utf-8", newline="") as f:
        return f.read()


def zapisz(p, t):
    with io.open(p, "w", encoding="utf-8", newline="") as f:
        f.write(t)


html, sw = czytaj(INDEX), czytaj(SW)
stara = int(re.search(r"var WERSJA = (\d+);", sw).group(1))
nowa = stara + 1
html2, n = re.subn(r"\?v=\d+", "?v=%d" % nowa, html)
sw2 = re.sub(r"var WERSJA = \d+;", "var WERSJA = %d;" % nowa, sw)

print("%-14s %s" % ("plik", "zmiana"))
print("%-14s %d adresow ?v=: -> ?v=%d" % ("index.html", n, nowa))
print("%-14s WERSJA %d -> %d" % ("sw.js", stara, nowa))
if "--zapisz" not in sys.argv:
    sys.exit("Podglad. Dodaj --zapisz, aby zapisac.")
zapisz(INDEX, html2)
zapisz(SW, sw2)
print("Zapisano wersje %d." % nowa)
