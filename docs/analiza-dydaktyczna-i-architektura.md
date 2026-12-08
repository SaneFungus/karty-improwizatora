# Karty Improwizatora i Rzutnik Sceniczny: dydaktyka i architektura

Analiza z 2026-12-05. Każde stwierdzenie o działaniu programów sprawdzone w kodzie:
- **Karty** – pliki tego repozytorium (`plik:linia`).
- **Rzutnik** – `Downloads\programy\rzutnik_sceniczny_generator_scen_i_projekcji.html` (podaję `R:linia`).

Ocena pedagogiczna (co ćwiczenie rozwija, co jest łatwe, a co trudne) to **moja propozycja do Twojej weryfikacji**, nie fakt z kodu.

---

## 1. Czemu służy każda aplikacja

### Karty Improwizatora: „co robię”

**Mechanizm:** aktor dostaje listę konkretnych, zewnętrznych zachowań do wykonania, np. przy karcie „Wysoki Status”: „Bądź bardziej zrelaksowany i nieruchomy od partnera”, „Zwlekaj z reakcją” ([karty.js](../dane/karty.js)).

| Element | Co ćwiczy | Gdzie w kodzie |
|---|---|---|
| Karty statusu (2) | transakcje statusowe: podnoszenie i obniżanie siebie i partnera | [karty.js](../dane/karty.js), kategoria `status` |
| Karty relacji i intencji (4) | działanie wobec partnera: uprzykrzyć, uprzyjemnić, pokazać, że nudny, zyskać sympatię | kategoria `relation` |
| Archetypy i cechy (11) | zbudowanie postaci od zewnątrz: ciało, tempo, nawyki | kategoria `archetype` |
| Uwodzenie (2) | intencja wobec partnera | kategoria `seduction` |
| **3 impulsy** zamiast całej karty | mała dawka: 3 losowe zachowania zamiast ok. 20 | [app.js:165](../assets/app.js:165), [app.js:543](../assets/app.js:543) |
| Setup: miejsce + relacja (+ role) | ramę sceny: „gdzie” i „kim jesteśmy dla siebie” | [app.js:479-509](../assets/app.js:479) |
| Napięcie przy 4+ osobach | ukryty konflikt dwóch osób w grupie | [app.js:485-492](../assets/app.js:485) |
| Grupa: pary wysoki/niski status | ćwiczenie statusowe dla całej sali naraz | [app.js:763-765](../assets/app.js:763) |
| Minutnik | ramę czasową, krótkie formy | [app.js:658-709](../assets/app.js:658) |
| Archiwum, zdjęcia, CSV | dokumentację do badań i refleksji po zajęciach | [archiwum.js:170-223](../assets/archiwum.js:170) |

**Dydaktycznie:** to narzędzie *outside-in*. Daje aktorowi odpowiedź na „co mam teraz zrobić?”, więc obniża lęk początkującego. Uczy, że postać i relacja biorą się z konkretnych czynności.
**Czego brakuje:** nie ma poziomów. To prowadzący sam decyduje, czy daje 3 impulsy czy całą kartę, solo czy grupę. Aplikacja nie podpowiada kolejności ćwiczeń.

### Rzutnik Sceniczny: „jak widzę ciebie” i „ile mi wolno pokazać”

**Mechanizm:** aktor dostaje własny archetyp (kim jestem, R:351-460) i **filtr na każdego partnera** (jak go traktuję, R:743-760). Filtr jest celowo losowany inaczej niż prawdziwy archetyp partnera, żeby obrazy się rozjeżdżały (R:752-753). Na to nakłada się **poziom swobody okazywania uczuć** w danym miejscu (R:491-599).

| Element | Co ćwiczy | Gdzie w kodzie |
|---|---|---|
| Własny archetyp (12) | wewnętrzną motywację postaci | R:351-460 |
| Filtr na partnera („jest dla mnie…”) | grę partnerem: postać powstaje z tego, jak traktuję drugiego | R:743-760, R:1088-1142 |
| Sexy / Smelly / Stupid | klasyczne, mocne i proste filtry | R:463-488 |
| Poziom swobody: niska / średnia / wysoka + zasada społeczna | **podtekst**: rozdźwięk między tym, co czuję, a tym, co wypada pokazać | R:491-599, R:709-716 |
| Kolejka „każdy z każdym” | stopniowe wchodzenie osób: solo → para → trójka → kwartet | R:870-971 |
| Tajna karta aktora | prywatność zadania, partner nie zna mojego filtru | R:1247-1283 |
| Side-coaching: „Podbij napięcie” | interwencję prowadzącego w trakcie sceny | R:602-609, R:1333 |
| „Pęknięcie projekcji” | punkt kulminacyjny: zdjęcie maski, przemianę | R:611-617 |

**Dydaktycznie:** to narzędzie *inside-out* i relacyjne. Uczy, że to partner „robi” mi postać, i że emocja potrzebuje oporu (konwencji), żeby była ciekawa. Ma **wbudowaną progresję liczby osób**, ale nie trudności treści: od pierwszej sceny działa wszystko naraz.
**Uwaga do autorstwa:** pula opisana jako „12 Archetypów (Johnstone)” (R:146) odpowiada 12 archetypom Mark i Pearson (na podstawie Junga). Warto to sprostować przed użyciem ze studentami.

### Jedno zdanie

Karty uczą **działania** (zewnętrznie, konkretnie), Rzutnik uczy **percepcji i podtekstu** (wewnętrznie, relacyjnie). Razem dają pełną drogę: od „robię czynność” do „gram partnera przez filtr, pod presją konwencji”.

---

## 2. Dźwignie trudności

To są „pokrętła”, którymi można stopniować ćwiczenie. Kolumna „jest w” mówi, który program już to ma.

| Dźwignia | Łatwiej | Trudniej | Jest w |
|---|---|---|---|
| Ilość instrukcji | 3 impulsy | cała karta (ok. 20 zachowań) | Karty |
| Liczba osób | solo | 4+ | oba |
| Rama sceny | brak setupu | miejsce + relacja + role + napięcie | Karty |
| Źródło postaci | zewnętrzne czynności | filtr na partnera + własny archetyp | Rzutnik |
| Liczba filtrów naraz | 1 filtr na 1 partnera | 3 różne filtry w kwartecie, przełączane | Rzutnik |
| Swoboda uczuć | wysoka (można powiedzieć wszystko) | niska (wszystko w podtekście) | Rzutnik |
| Ingerencja prowadzącego | brak | side-coaching, pęknięcie | Rzutnik |
| Czas | krótki (30 s–1 min) | długi, liczony na plusie | Karty |

**Obciążenie uwagi aktora** (moja ocena): w kwartecie Rzutnika aktor trzyma w głowie 4 rzeczy naraz (swój archetyp + 3 filtry, R:1157-1193). To dużo jak na początek i dlatego ten poziom powinien być na końcu drabiny.

---

## 3. Propozycja drabiny: od najłatwiejszego do najtrudniejszego

```mermaid
flowchart TD
    P1["P1 · Solo + 3 impulsy<br/>ciało i jedna czynność"]
    P2["P2 · Pary statusowe<br/>wysoki ↔ niski"]
    P3["P3 · Para + miejsce + relacja<br/>rama sceny, role"]
    P4["P4 · Para, filtr tylko u jednej osoby<br/>gram partnera"]
    P5["P5 · Para, filtry wzajemne<br/>dwa rozjechane obrazy"]
    P6["P6 · Para + niska swoboda uczuć<br/>podtekst"]
    P7["P7 · Wchodzi trzecia osoba<br/>przełączanie filtrów, role trójki"]
    P8["P8 · Grupa 4+<br/>napięcie, side-coaching, pęknięcie"]
    P1 --> P2 --> P3 --> P4 --> P5 --> P6 --> P7 --> P8

    classDef karty fill:#e6f0ff,stroke:#3b6fd8,color:#111
    classDef rzutnik fill:#fff1e0,stroke:#d98a1f,color:#111
    classDef oba fill:#eaf7ea,stroke:#3a9a3a,color:#111
    class P1,P2,P3 karty
    class P4,P5,P6 rzutnik
    class P7,P8 oba
```

Kolory: niebieski = już jest w Kartach, pomarańczowy = jest tylko w Rzutniku, zielony = potrzebne elementy z obu.

| Poziom | Czego uczy | Skąd | Na telefonie dziś |
|---|---|---|---|
| P1 | zaufanie do jednej konkretnej czynności | Karty: „3 impulsy”, scena solo | **tak** |
| P2 | status jako coś, co się wymienia | Karty: Grupa → „Pary: wysoki i niski status” | **tak** |
| P3 | rama: gdzie, kim dla siebie jesteśmy | Karty: setup sceny z rolami | **tak** |
| P4 | postać rodzi się z traktowania partnera | Rzutnik (trzeba okroić do jednego filtru) | nie, do dodania |
| P5 | słuchanie i reagowanie na cudzy filtr | Rzutnik: scena dwójkowa | nie, do dodania |
| P6 | podtekst, emocja pod konwencją | Rzutnik: poziom swobody „niska” | nie, do dodania |
| P7 | zmiana zachowania zależnie od adresata | Rzutnik: kolejka; Karty: trójki z rolami | częściowo (role tak, filtry nie) |
| P8 | prowadzenie złożonej sceny, kulminacja | Karty: napięcie; Rzutnik: side-coaching | częściowo (napięcie tak) |

---

## 4. Czy to da się zrobić na telefonie

**Tak.** Logika Rzutnika jest lekka: to losowanie z list i proste tabele. Do rozwiązania są trzy sprawy:

1. **Tajność filtrów.** Na jednym telefonie prowadzący widzi wszystko. Możliwości:
   - **druk na MX10**: każdy aktor dostaje własny pasek ze swoim filtrem. To już działa w Kartach ([app.js:593](../assets/app.js:593));
   - „podaj telefon”: ekran zasłonięty, aktor dotyka swojej litery i widzi tylko swoją kartę;
   - (później) kod QR z treścią karty do zeskanowania własnym telefonem, też bez internetu.
2. **Układ ekranu.** Rzutnik to panel na szeroki ekran (R:174, siatka 12 kolumn). Na telefonie trzeba go rozłożyć na kroki: sytuacja → obsada → scena.
3. **Brak internetu.** Rzutnik pobiera wygląd i czcionki z sieci (R:8-12), więc offline się rozsypie. Przy przeniesieniu do Kart ten problem znika, bo Karty mają własny styl.

Bonus dla badań: jeśli poziom (P1–P8), filtry i komendy side-coachingu trafią do archiwum, CSV pokaże, jak grupa przechodziła przez drabinę.

---

## 5. Architektura: Karty Improwizatora

### 5.1 Pliki i moduły

Strona ładuje skrypty w stałej kolejności ([index.html:184-189](../index.html:184)). Każdy plik wystawia jeden obiekt w `window`, a `app.js` z nich korzysta.

```mermaid
flowchart LR
    subgraph Strona["index.html · widoki i okna"]
      V1["Karty"]
      V2["Grupa"]
      V3["Archiwum"]
      V4["Tryb sceny"]
      V5["Okno drukarki"]
    end

    subgraph Dane["dane/ · treść"]
      K["karty.js<br/>window.KARTY<br/>19 kart, 404 zachowania"]
      S["setup.js<br/>window.SETUP<br/>miejsca, pary, trójki,<br/>grupy, napięcia, solo"]
    end

    subgraph Moduly["assets/ · logika"]
      I["ikony.js<br/>window.Ikony"]
      D["drukarka.js<br/>window.Drukarka"]
      AR["archiwum.js<br/>window.Archiwum"]
      APP["app.js<br/>sterowanie interfejsem"]
    end

    subgraph Telefon["pamięć telefonu"]
      LS["localStorage ki_*<br/>ulubione, motyw,<br/>drukarka, minutnik, grupa"]
      IDB["IndexedDB<br/>zajęcia · sceny · zdjęcia"]
      SW["sw.js<br/>kopia plików offline"]
    end

    BT["Drukarka MX10<br/>Bluetooth"]

    K --> APP
    S --> APP
    I --> APP
    D --> APP
    AR --> APP
    APP --> Strona
    APP <--> LS
    AR <--> IDB
    D <--> BT
    SW -.-> Strona
```

| Plik | Rola | Najważniejsze funkcje |
|---|---|---|
| [app.js](../assets/app.js) | cały interfejs | widoki [77](../assets/app.js:77), karty [121](../assets/app.js:121), okno karty [165](../assets/app.js:165), scena [393](../assets/app.js:393), setup [454-522](../assets/app.js:454), minutnik [658-709](../assets/app.js:658), grupa [749](../assets/app.js:749), archiwum [795](../assets/app.js:795) |
| [archiwum.js](../assets/archiwum.js) | baza na urządzeniu, zdjęcia, eksport | baza [9](../assets/archiwum.js:9), zmniejszanie zdjęć [78](../assets/archiwum.js:78), ZIP [112](../assets/archiwum.js:112), eksport [170](../assets/archiwum.js:170) |
| [drukarka.js](../assets/drukarka.js) | Bluetooth i składanie wydruku | łączenie [78](../assets/drukarka.js:78), wysyłanie [134](../assets/drukarka.js:134), kropkowanie zdjęć [232](../assets/drukarka.js:232), układ [268](../assets/drukarka.js:268) |
| [sw.js](../sw.js) | praca bez internetu | kopia plików w wersji 3 |

### 5.2 Model danych (archiwum)

```mermaid
erDiagram
    ZAJECIA ||--o{ SCENY : "zawiera"
    ZAJECIA ||--o{ ZDJECIA : "zawiera"
    SCENY ||--o{ ZDJECIA : "ma"
    ZAJECIA {
      string id
      string data
      string nazwa "grupa / nazwa zajęć"
      string utworzono
    }
    SCENY {
      string id
      string zajeciaId
      int nr
      string start
      string koniec
      int minutnik
      string notatka
      object setup "miejsce, relacja, napiecie, liczba"
      array sklad "gracz, karta, impulsy, rola, napiecie"
    }
    ZDJECIA {
      string id
      string zajeciaId
      string scenaId
      int nrZdjecia
      string czas
      blob blob "1280 px, bez GPS"
      int szer
      int wys
    }
```

Pola sceny: [app.js:398-402](../assets/app.js:398); skład: [app.js:420-426](../assets/app.js:420).

### 5.3 Przebieg jednej sceny

```mermaid
sequenceDiagram
    actor P as Prowadzący
    participant APP as app.js
    participant SET as setup.js
    participant AR as Archiwum (IndexedDB)
    participant DR as Drukarka MX10

    P->>APP: „Zagraj scenę” (karta / grupa / nowa scena)
    APP->>AR: zajęcia z dzisiaj (utwórz, jeśli brak)
    APP->>AR: zapisz nową scenę (nr, start, skład)
    P->>APP: „Losuj setup”
    APP->>SET: lista według liczby osób (solo / para / trójka / grupa)
    SET-->>APP: relacja + role, miejsce pasujące do liczby osób, napięcie przy 4+
    APP->>AR: zapisz setup
    opt druk dla aktorów
      P->>APP: „Drukuj”
      APP->>DR: karty obsady albo zdjęcie z podpisem
    end
    P->>APP: Start minutnika (ekran nie gaśnie)
    P->>APP: Zdjęcie / Notatka
    APP->>AR: zdjęcie zmniejszone, bez GPS
    P->>APP: „Zakończ”
    APP->>AR: zapisz koniec, notatkę
    Note over AR: później: eksport ZIP z CSV do Excela
```

---

## 6. Architektura: Rzutnik Sceniczny

### 6.1 Budowa pliku

Jeden plik HTML, 1400 linii. Wygląd pochodzi z internetu (Tailwind i Google Fonts, R:8-12). Brak zapisu: wszystko żyje w jednym obiekcie `state` (R:630-647) i znika po odświeżeniu. Przyciski wywołują funkcje bezpośrednio z HTML (`onclick`).

```mermaid
flowchart TB
    NET["Internet: Tailwind CDN,<br/>Google Fonts (R:8-12)"] -.-> UI

    subgraph UI["Ekran (HTML)"]
      H["Nagłówek: Widok Pedagoga / Ukryty,<br/>Losuj wszystko (R:75-87)"]
      K1["Krok 1: Sytuacja + filtr swobody (R:95-131)"]
      K2["Krok 2: Obsada 1–4, pula filtrów (R:134-171)"]
      K3["Krok 3: Kolejka scen + aktywna scena,<br/>stoper, side-coaching (R:174-264)"]
      M1["Okno: tajna karta aktora (R:268-301)"]
      M2["Okno: własna sytuacja (R:304-339)"]
    end

    subgraph DANE["Dane w kodzie (R:351-625)"]
      A["ARCHETYPES ×12"]
      J["JOHNSTONE_CLASSICS ×3"]
      SI["SITUATIONS ×17<br/>niska 6 · średnia 6 · wysoka 5"]
      T["TWISTS: napięcie ×6, pęknięcie ×5"]
      AM["ACTOR_META: A, B, C, D"]
    end

    ST[("state (R:630)<br/>actorCount, freedomFilter,<br/>filterPool, privacyMode,<br/>currentSituation, actors,<br/>projections[od][do],<br/>scenes, activeSceneIndex,<br/>completedSceneIds")]

    DANE --> F
    subgraph F["Funkcje"]
      F1["rollSituation (709)"]
      F2["rollAllProjections (743)"]
      F3["rebuildTimeline (870)"]
      F4["renderActiveScene (1024)"]
      F5["openSecretModal (1247)"]
      F6["showDirectorTwist (1333)"]
      F7["toggleTimer (1350)"]
    end
    UI -- "onclick" --> F
    F <--> ST
    F --> UI
```

### 6.2 Macierz projekcji

Każdy aktor ma filtr na każdego innego: przy 4 osobach to 12 filtrów (R:747-756).

```mermaid
flowchart LR
    A((A)) -- "filtr A→B" --> B((B))
    B -- "filtr B→A" --> A
    A -- "A→C" --> C((C))
    C -- "C→A" --> A
    B -- "B→C" --> C
    C -- "C→B" --> B
    D((D)) -. "D↔A, D↔B, D↔C" .- A
```

### 6.3 Kolejka scen „każdy z każdym”

Zbudowana w `rebuildTimeline` (R:870-971). Sceny zbiorowe można wyłączyć (R:184).

```mermaid
flowchart LR
    S1["1 · Solo A"] --> S2["2 · A↔B"]
    S2 --> S3["3 · B↔C"] --> S4["4 · C↔A"] --> S5["5 · Trio ABC"]
    S5 --> S6["6 · A↔D"] --> S7["7 · B↔D"] --> S8["8 · C↔D"] --> S9["9 · Kwartet"]
```

### 6.4 Uwagi techniczne

- Imię aktora jest wstawiane w pole bez zabezpieczenia (R:849). Imię z cudzysłowem rozbije to pole. Przy przenoszeniu trzeba użyć zabezpieczenia jak `esc()` w Kartach ([app.js:15](../assets/app.js:15)).
- Stoper liczy tylko w górę, bez sygnału końca (R:1350-1365).
- Limit 4 osób wynika z czterech kolorów A–D (R:620-625), nie z pedagogiki.

---

## 7. Porównanie budowy

| | Karty | Rzutnik |
|---|---|---|
| Pliki | 6 skryptów + dane w osobnych plikach | 1 plik, dane w kodzie |
| Wygląd | własny CSS, offline | Tailwind z internetu |
| Zapis | localStorage + IndexedDB | brak |
| Treść edytowalna | tak, osobne pliki `dane/` | tylko w kodzie |
| Docelowy ekran | telefon | laptop / rzutnik |
| Druk, zdjęcia, eksport | tak | nie |

**Wniosek architektoniczny:** Karty mają szkielet, który Rzutnik musiałby dopiero zbudować (dane osobno, zapis, offline, druk). Rzutnik wnosi **treść i mechanikę** (filtry, poziom swobody, kolejka, side-coaching). Naturalny kierunek: listy Rzutnika jako nowy plik `dane/projekcje.js` i rozszerzenie `setup.js`, a mechanika jako opcja trybu sceny.
