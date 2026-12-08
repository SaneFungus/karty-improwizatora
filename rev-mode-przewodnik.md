# Zasady działania skilla `rev-mode` (Universal Reviewer Mode)

Dokument opisuje zarówno **procedurę działania skilla** (jak agent integruje go z projektem), jak i **dokładną mechanikę modułu** `reviewer-overlay.js` w przeglądarce.

- Definicja skilla: [SKILL.md](file:///C:/Users/Admin/.gemini/config/skills/rev-mode/SKILL.md)
- Szablon modułu nakładki: [reviewer-overlay.js](file:///C:/Users/Admin/.gemini/config/skills/rev-mode/resources/reviewer-overlay.js)

---

## 1. Po co istnieje `rev-mode` i na czym polega

`rev-mode` to uniwersalna nakładka „trybu recenzenta” do testowania aplikacji webowych (szczególnie na telefonie / PWA, ale też na komputerze). Pozwala:
1. włączyć dyskretny tryb zbierania uwag bez zaśmiecania interfejsu zwykłym użytkownikom,
2. **zamrozić kliknięcia** i wskazać palcem lub myszą konkretny element na ekranie,
3. zapisać uwagę z automatycznie zebranym kontekstem technicznym (widok, otwarty modal, motyw, rozdzielczość, selektor CSS, wymiary elementu),
4. wyeksportować gotowy raport w **Markdown**, który można od razu wkleić asystentowi AI do wdrożenia poprawek.

### Kluczowe założenia architektoniczne
- **Zero zależności zewnętrznych** — czysty JavaScript (ES module), działa w Vanilla JS, Zero-Build PWA, React, Vite, Vue, Next.js i Svelte.
- **Pełna izolacja w Shadow DOM** — cały interfejs nakładki (pływający przycisk, modal, baner wskazywania, powiadomienia toast) renderuje się w `attachShadow({ mode: 'open' })` z `:host { all: initial; }`. Dzięki temu style nakładki nie gryzą się z Tailwindem ani stylami aplikacji, a style aplikacji nie psują nakładki.
- **Oddzielna pamięć w `localStorage`** — stan aktywacji i notatki są przechowywane pod własnym prefiksem (`storagePrefix`), więc nigdy nie mieszają się z danymi ani kopiami zapasowymi samej aplikacji.

---

## 2. Cykl pracy w `rev-mode`

```mermaid
flowchart TD
    A["Aplikacja działa normalnie (rev-mode wyłączony)"] --> B{"Wyzwalacz aktywacji"}
    B -->|"Przytrzymanie 3 s (#app-version-btn)"| C["Włączenie trybu recenzenta"]
    B -->|"Parametr URL (?review=1)"| C
    B -->|"Skrót Ctrl+Shift+. / Cmd+Shift+."| C
    C --> D["Pojawia się pływający przycisk 'Uwagi (N)'"]
    D --> E["Otwarcie okna Trybu recenzenta"]
    E -->|"Klik: Wskaż element"| F["Zamrożenie UI (capture phase)"]
    F -->|"Dotknięcie elementu"| G["Podświetlenie + odczyt metadanych DOM"]
    G --> E
    E -->|"Wpisanie tekstu + Zapisz uwagę"| H["Zapis w localStorage (z kontekstem aplikacji)"]
    H --> E
    E -->|"Kopiuj dla AI / Udostępnij / Pobierz .md"| I["Gotowy raport Markdown dla AI"]
```

---

## 3. Jak działa sam skill (5-krokowa procedura integracji)

Gdy wywołasz `/rev-mode` w dowolnym projekcie webowym, skill nakazuje przejść przez 5 kroków:

1. **Inspekcja projektu hosta** — rozpoznanie stacku (Vite/React/PWA/statyczny HTML), źródła numeru wersji (`package.json`, stała w kodzie itp.), sposobu śledzenia widoku/modali/motywu oraz ograniczeń (np. lista pre-cache w `sw.js`, ścisły TypeScript).
2. **Dodanie modułu nakładki** — skopiowanie `reviewer-overlay.js` do projektu (np. `src/dev/reviewer-overlay.js` w projektach budowanych lub `js/reviewer-overlay.js` w projektach bez builda; w projektach TypeScript ze `strict: true` także dodanie pliku deklaracji `.d.ts`).
3. **Podpięcie bezpiecznych wyzwalaczy** — zapewnienie co najmniej jednej ścieżki uruchomienia, której zwykły użytkownik nie włączy przypadkiem (na mobile zalecany jest przycisk wersji `#app-version-btn` o strefie dotyku min. `44×44 px` z `user-select: none`).
4. **Napisanie adaptera `getAppContext()`** — jednorazowa inicjalizacja `initReviewerOverlay(...)` na starcie aplikacji z funkcją zwracającą aktualny stan aplikacji (widok, podwidok, otwarte modale, motyw itp.).
5. **Weryfikacja** — uruchomienie builda/testów/typechecku i upewnienie się, że tryb jest domyślnie wyłączony, wyzwalacze działają, wskazywanie blokuje kliknięcia pod spodem, a eksport generuje czysty Markdown.

---

## 4. Wyzwalacze aktywacji i zapamiętywanie stanu

Nakładka na czystym starcie jest **zawsze wyłączona** (nie montuje nawet węzła Shadow DOM, dopóki nie zostanie aktywowana). Można ją uruchomić na trzy sposoby:

| Wyzwalacz | Domyślne ustawienie | Jak działa |
| :--- | :--- | :--- |
| **Przytrzymanie na mobile / PWA** | `triggerSelector: null` (podpina się np. `#app-version-btn`), `holdDurationMs: 3000`, `holdMoveTolerancePx: 14` | Nasłuchuje `pointerdown` i odlicza 3 s. Przesunięcie palca o więcej niż `14 px`, puszczenie (`pointerup`/`pointercancel`/`pointerleave`) przerywa odliczanie. Po uruchomieniu wibruje (`[30, 50, 30]`), blokuje menu kontekstowe (`contextmenu`) oraz przypadkowy `click` po puszczeniu palca. |
| **Parametr w adresie URL** | `urlParam: 'review'` (`?review=1`) | Jeśli w query stringu jest `review=1`, tryb włącza się automatycznie przy starcie (po cichu, bez toasta). |
| **Skrót klawiszowy (desktop)** | `enableHotkey: true` | `Ctrl + Shift + .` (Windows/Linux) lub `Cmd + Shift + .` (macOS) przełącza tryb włączony/wyłączony. |

### Pamięć w `localStorage`
Domyślny prefiks to `rev_mode_<slug_nazwy_aplikacji>` (można nadpisać przez `storagePrefix`, np. `kompas_rev`):
- `<prefix>_active` — `'1'` lub `'0'` (czy tryb ma pozostać włączony po odświeżeniu strony),
- `<prefix>_notes` — tablica JSON ze wszystkimi zapisanymi uwagami.

---

## 5. Mechanika „Wskaż element” (zamrażanie aplikacji)

Po kliknięciu **„Wskaż element”** w oknie modalnym:
1. Okno modalne zamyka się, pływający przycisk `Uwagi` znika, a na dole pojawia się ostrzegawczy pasek: *„Tryb wskazywania: dotknij element”* z przyciskiem **Anuluj**.
2. Nakładka rejestruje globalne listenery na `document` w **fazie przechwytywania (`capture = true`)**:
   - `click` → `onPickerClick`,
   - `change` i `submit` → `onPickerBlock`.
3. Ponieważ faza `capture` wykonuje się **zanim** zdarzenie dotrze do komponentów aplikacji (React, formularze, linki), wywołania `preventDefault()`, `stopPropagation()` i `stopImmediatePropagation()` całkowicie zamrażają aplikację — kliknięty przycisk nie wykona swojej akcji.
4. Kliknięcia w samą nakładkę (np. przycisk *Anuluj*) są rozpoznawane przez `composedPath().includes(hostEl)` i przepuszczane normalnie.
5. **Dociąganie celu (`INTERACTIVE_SELECTOR`):** jeśli użytkownik trafi np. w `<span>` lub ikonę `<svg>` wewnątrz przycisku, nakładka sprawdza `e.target.closest(...)` dla:
   `button, a, input, select, textarea, summary, label, [role="button"], [role="tab"], [role="dialog"], [data-action], [data-change-action], [data-testid]`. Jeśli brak — bierze bezpośrednio kliknięty element.
6. Wybrany element dostaje chwilowe obramowanie `3px solid #e0af68` (`outline-offset: 2px`) na `220 ms` (z zapamiętaniem i przywróceniem wcześniejszego `outline`), urządzenie wibruje (`25 ms`), tryb wskazywania się wyłącza i okno uwag otwiera się z podpiętym elementem.

### Jakie dane o elemencie zbiera `describeElement(el)`
- **`tag`** — nazwa znacznika HTML (np. `button`, `div`),
- **`id`** — `#id` jeśli element ma atrybut `id`,
- **`selector`** — skrócony selektor CSS do maksymalnie **4 poziomów w górę** (zatrzymuje się na pierwszym elemencie z `#id`; bierze maks. 2 klasy na poziom, odfiltrowując klasy stanowe `active`, `open`, `selected`, `focus`, `hover`),
- **`attrs`** — wartości niepustych atrybutów: `data-testid`, `data-action`, `data-change-action`, `data-view`, `data-tab`, `role`, `name`, `type`, `aria-label`,
- **`text`** — pierwsze **80 znaków** z `innerText` (lub fallback: `aria-label` → `title` → `placeholder`), ze znormalizowanymi białymi znakami,
- **`rect`** — zaokrąglone wymiary `w × h` w pikselach oraz odległość od góry ekranu `y` (`getBoundingClientRect()`).

---

## 6. Zbieranie kontekstu i format raportu Markdown

W momencie otwierania okna i zapisywania uwagi wywoływane jest `captureContext()`, które łączy:
- **dane automatyczne:** `timestamp` (ISO), `appName`, `appVersion`, `url` (`pathname + hash`), `displayMode` (`pwa-standalone` albo `browser`), `viewport` (`szerokość×wysokość @DPRx`), `scrollY`,
- **dane z adaptera `getAppContext()`:**
  - pola specjalne `view`, `subview` i `modals` (tablica nazw) trafiają do lokalizacji każdej uwagi w formacie `view → subview → [modal1, modal2]`,
  - wszystkie pozostałe pola (np. `theme`, `mode`, `cardMode`) trafiają do linii `Środowisko:` w nagłówku raportu.

### Struktura wygenerowanego raportu Markdown
```markdown
### Uwagi z <appName> v<appVersion>
Środowisko: <browser|pwa-standalone> | <W×H @DPRx> | <pozostałe pola z getAppContext>

1. **[<lokalizacja> | scrollY: <Y> | <HH:MM>] `<#id lub selektor>` (<atrybuty>)**
   Tekst: "<fragment tekstu>" | Rozmiar: <W>×<H> px (y=<Y>)
   Uwaga: <treść wpisana przez recenzenta>

2. **[<lokalizacja> | <HH:MM>] (uwaga ogólna do widoku)**
   Uwaga: <treść uwagi bez wskazanego elementu>
```

### Trzy sposoby eksportu z okna modalnego
- **Kopiuj dla AI** — kopiuje Markdown przez `navigator.clipboard.writeText(md)`.
- **Udostępnij** — wywołuje systemowe `navigator.share({ title, text: md })` (przycisk ukrywa się automatycznie, jeśli przeglądarka nie obsługuje Web Share API).
- **Pobierz `.md`** — generuje `Blob` i pobiera plik `<slug-aplikacji>-uwagi-v<wersja>.md`.

---

## 7. Pełna referencja API (`initReviewerOverlay`)

### Opcje konfiguracyjne
| Parametr | Typ | Domyślnie | Opis |
| :--- | :--- | :--- | :--- |
| `appName` | `string` | `document.title` lub `'Web App'` | Nazwa aplikacji w raporcie i nazwie pobieranego pliku. |
| `appVersion` | `string` | `'0.0.0'` | Wersja aplikacji wyświetlana w nagłówku modalu i raporcie. |
| `storagePrefix` | `string` | `'rev_mode_<slug>'` | Prefiks kluczy w `localStorage`. |
| `triggerSelector` | `string \| null` | `null` | Selektor CSS przycisku do 3-sekundowego przytrzymania (np. `'#app-version-btn'`). |
| `holdDurationMs` | `number` | `3000` | Czas przytrzymania w ms wymagany do przełączenia trybu. |
| `holdMoveTolerancePx` | `number` | `14` | Maksymalne przesunięcie palca (w px), zanim przytrzymanie zostanie anulowane. |
| `urlParam` | `string` | `'review'` | Nazwa parametru query string aktywującego tryb (`?<urlParam>=1`). |
| `enableHotkey` | `boolean` | `true` | Włącza skrót `Ctrl+Shift+.` / `Cmd+Shift+.`. |
| `zIndex` | `number` | `2147483000` | Bazowy `z-index` elementów nakładki (FAB, baner `+1`, modal `+2`, toast `+3`). |
| `getAppContext` | `() => object` | `null` | Adapter zwracający bieżący stan aplikacji (`view`, `subview`, `modals`, pola własne). |
| `onNotify` | `(msg: string) => void` | `null` | Opcjonalny własny system powiadomień (domyślnie wbudowany toast w Shadow DOM na `3.8 s`). |
| `onHaptic` | `(pattern) => void` | `null` | Opcjonalna własna obsługa wibracji (domyślnie `navigator.vibrate`). |

### Zwracany kontroler
Wywołanie `const rev = initReviewerOverlay(...)` zwraca obiekt z 4 metodami do ewentualnego sterowania z kodu:
- `rev.enable()` — włącza tryb recenzenta,
- `rev.disable()` — wyłącza tryb, zamyka modal i wyłącza picker,
- `rev.toggle()` — przełącza stan,
- `rev.open()` — otwiera okno modalne z notatkami.

---

## 8. Ważne szczegóły w różnych technologiach

- **React 19 (`StrictMode`):** `useEffect` w trybie deweloperskim uruchamia się dwukrotnie. Należy zabezpieczyć `initReviewerOverlay(...)` flagą na poziomie modułu, żeby nie podpiąć podwójnych listenerów, a aktualny stan Reacta przekazywać do `getAppContext()` przez `useRef` (tak zostało to zrobione w [App.tsx](file:///C:/Users/Admin/Documents/GitHub/Inne_projekty/AT/PLUTCHIK-KOMPAS/src/App.tsx)).
- **PWA i Service Worker:**
  - W klasycznych PWA z oddzielnymi plikami `.js` trzeba dopisać `reviewer-overlay.js` do tablicy pre-cache w `sw.js` i podbić nazwę cache.
  - W projektach budowanych przez `vite-plugin-singlefile` (jak *Kompas Emocji*) nakładka zostaje wbudowana w `dist/index.html`, więc `sw.js` nie wymaga dodatkowego wpisu.
- **Motyw kolorystyczny samej nakładki:** Shadow DOM automatycznie dopasowuje własne zmienne (`--rev-bg`, `--rev-surface`, `--rev-text` itd.) do systemowego `@media (prefers-color-scheme: light)`.
