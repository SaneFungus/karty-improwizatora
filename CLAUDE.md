# Karty Improwizatora

Aplikacja na zajęcia z improwizacji (po polsku): karty postaci i zachowań
„Fastfood Stanisławski”, tryb sceny z minutnikiem, losowanie dla grupy,
druk na drukarce termicznej Bluetooth (MX10), archiwum scen i zdjęć do badań.
Statyczna strona: HTML + CSS + zwykły JS, bez budowania i bez bibliotek z internetu
(działa offline jako aplikacja na telefonie).

## Struktura
- `index.html` – szkielet widoków (Karty, Grupa, Archiwum, tryb sceny, okna).
- `assets/app.js` – logika interfejsu; `assets/style.css` – style.
- `assets/drukarka.js` – Web Bluetooth + protokół drukarek MX/GB („cat printer”), składanie wydruku z tekstu.
- `assets/archiwum.js` – IndexedDB (zajęcia, sceny, zdjęcia), zmniejszanie zdjęć, eksport ZIP.
- `assets/ikony.js` – ikony SVG wbudowane w kod.
- `dane/talie/*.js` – talie kart; każdy plik dopisuje się do `window.TALIE` (nazwa, kategorie, źródło, status praw,
  karty). Nie edytować ręcznie – są generowane:
  - `stanislawski.js` z `zrodlo/oryginal.html` przez `narzedzia/wyciagnij-karty.js`,
  - `meyerhold.js` z pliku `Fast-food Meyerhold - talia do aplikacji.md` przez `narzedzia/talia-z-markdown.js meyerhold`
    (zasady pisania list są na górze tego pliku; pełny przewodnik dla prowadzącego, z nazwami rosyjskimi
    i polami filtr/status/na opór, to `Fast-food Meyerhold karty archetypów … .md` – aplikacja go nie czyta)
    (format pliku .md opisany na górze generatora; nową talię dopisuje się w jego tabeli TALIE).
  - Nowa talia = nowy plik w `dane/talie/` + linia `<script>` w `index.html` + wpis w `sw.js`.
  - Karta: `id, tytul, kategoria, zachowania[]` (z nich 3 impulsy) oraz opcjonalnie `podtytul`, `podpis`,
    `przed[]` / `po[]` (pola `{nazwa, tekst}` pokazywane nad i pod listą).
- `dane/setup.js` – `window.SETUP`: miejsca (z min/max osób) i relacje zależne od liczby
  osób w scenie (solo, pary, trojki, grupy + napiecia). Prowadzone tylko tutaj, ręcznie
  (dawniej kopiowane z generatora strony impro – już nie). Pozycje `[nowe]` czekają na redakcję autora.
- `sw.js`, `manifest.webmanifest` – tryb offline i instalacja na telefonie.

## Etapy
1. Lokalnie, bez chmury (zrobione 2026-12-05, druk tekstu i zdjęć sprawdzony na MX10).
2. Chmura: logowanie, wspólny bank kart, archiwum zdjęć (plan: Supabase, region UE).
3. Płatny dostęp – dopiero po ustaleniu praw do treści kart.

## Zasady pracy
- Przed publikacją zmian w `assets/` lub `dane/`: `python narzedzia/bump-wersji.py --zapisz`.
- Po zmianie JS: `node --check assets/app.js` (i pozostałych plików).
- Podgląd: `python -m http.server` (Web Bluetooth wymaga https albo localhost).
- Zdjęcia studentów to dane osobowe (RODO): tylko lokalnie lub w prywatnym archiwum, nigdy publicznie.
- Nie commituj ani nie pushuj bez wyraźnej prośby.
- Tekst dla studentów: prosty język, bez żargonu.
