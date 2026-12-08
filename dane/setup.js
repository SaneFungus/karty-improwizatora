// Setup sceny: gdzie i kim są dla siebie postaci, zależnie od liczby osób w scenie.
// Listy prowadzone tylko w tej aplikacji (na początku skopiowane z generatora strony
// Pracowni Improwizacji; od wersji 3 rozwijane osobno).
//
// DO PRZEJRZENIA: pozycje oznaczone [nowe] napisał Claude – wymagają redakcji autora.
//
// miejsca: min/max – dla ilu osób miejsce ma sens (brak = dowolnie).
// pary (2 osoby), trojki (3 osoby): role – rozdawane losowo osobom z obsady
//   (brak ról = relacja symetryczna, nikt nie dostaje osobnej roli).
// grupy (4 i więcej): kim jest cała grupa; do tego jedno napięcie między dwiema
//   losowymi osobami z obsady (lista napiecia).
// solo (1 osoba): sytuacja zamiast relacji.
//
// Relacja mówi KIM są postaci, miejsce mówi GDZIE są – relacja nie powinna sama
// ustalać miejsca, bo zderza się z wylosowanym. Gdy miejsce jest nieodłączne od
// relacji, wpisz je w polu miejsce: aplikacja nie losuje wtedy miejsca, tylko
// bierze to z relacji (np. { t: 'dwoje rodziców i wychowawca', miejsce: 'klasa podczas wywiadówki' }).
window.SETUP = {
  miejsca: [
    { t: 'przystanek PKS o świcie' },
    { t: 'poczekalnia u weterynarza' },
    { t: 'winda w bloku, która utknęła', max: 4 },
    { t: 'kulisy przed premierą' },
    { t: 'kolejka w urzędzie' },
    { t: 'dach kamienicy' },
    { t: 'ostatni wagon nocnego pociągu' },
    { t: 'kuchnia na weselu' },
    { t: 'szatnia na basenie' },
    { t: 'przymierzalnia w lumpeksie', max: 3 },
    { t: 'pusta sala gimnastyczna' },
    { t: 'las podczas grzybobrania' },
    { t: 'pralnia samoobsługowa' },
    { t: 'korytarz szpitala' },
    { t: 'camping nad jeziorem' },
    { t: 'biuro rzeczy znalezionych' },
    { t: 'tramwaj w godzinach szczytu' },
    { t: 'peron na dworcu głównym' },
    { t: 'galeria handlowa w sobotę' },
    { t: 'festiwal muzyczny pod sceną' },
    { t: 'trybuna na meczu' },
    { t: 'plaża w upalny weekend' },
    { t: 'lotnisko przy odwołanym locie' },
    { t: 'rynek w dzień targowy' },
    { t: 'poczekalnia na SOR-ze' },
    { t: 'kolejka do kasy przed świętami' },
    // [nowe] kameralne
    { t: 'kabina fotobudki na weselu', max: 3 },
    { t: 'łódka na środku jeziora', max: 3 },
    { t: 'samochód stojący w korku', max: 5 },
    { t: 'przedział sypialny w nocnym pociągu', max: 4 },
    { t: 'ławka w parku po zmroku', max: 3 },
    // [nowe] dla większej grupy
    { t: 'stół na rodzinnym obiedzie', min: 3 },
    { t: 'ognisko na obozie', min: 3 },
    { t: 'świetlica osiedlowa podczas zebrania', min: 4 },
    { t: 'autokar wycieczkowy w trasie', min: 3 }
  ],

  pary: [
    { t: 'rodzeństwo', role: ['starsze z rodzeństwa', 'młodsze z rodzeństwa'] },
    { t: 'była para' },
    { t: 'szef i stażysta', role: ['szef(owa)', 'stażysta(ka)'] },
    { t: 'sąsiedzi zza ściany' },
    { t: 'nauczyciel i dawny uczeń', role: ['nauczyciel(ka)', 'dawny uczeń / dawna uczennica'] },
    { t: 'dwoje nieznajomych' },
    { t: 'przyjaciele od podstawówki' },
    { t: 'teściowa i zięć', role: ['teściowa', 'zięć'] },
    { t: 'kelner i stały gość', role: ['kelner(ka)', 'stały gość'] },
    { t: 'dwoje konkurentów do tej samej nagrody' },
    { t: 'dawni przyjaciele po latach' },
    { t: 'rodzic i nastolatek', role: ['rodzic', 'nastolatek / nastolatka'] },
    { t: 'dwoje po pierwszej randce' },
    { t: 'wierzyciel i dłużnik', role: ['wierzyciel(ka)', 'dłużnik / dłużniczka'] },
    { t: 'wspólnicy po kłótni' },
    { t: 'kochankowie, którzy się ukrywają' },
    { t: 'autor plotki i jej bohater', role: ['autor(ka) plotki', 'bohater(ka) plotki'] },
    { t: 'starsza osoba i młody opiekun', role: ['starsza osoba', 'młody opiekun / młoda opiekunka'] },
    { t: 'dwoje rywali z dawnej szkoły' },
    { t: 'ktoś, kto kłamie, i ktoś, kto zaczyna się domyślać', role: ['kłamie', 'zaczyna się domyślać'] }
  ],

  // [nowe] cała lista
  trojki: [
    { t: 'para i dawna miłość jednej z tych osób', role: ['z pary', 'z pary', 'dawna miłość jednej osoby z pary'] },
    { t: 'rodzic i dwoje dorosłych dzieci', role: ['rodzic', 'starsze dziecko', 'młodsze dziecko'] },
    { t: 'współlokatorzy, z których jedno chce się wyprowadzić', role: ['współlokator(ka)', 'współlokator(ka)', 'chce się wyprowadzić, jeszcze tego nie powiedział(a)'] },
    { t: 'szef i dwoje pracowników walczących o awans', role: ['szef(owa)', 'kandydat(ka) do awansu', 'kandydat(ka) do awansu'] },
    { t: 'dwoje przyjaciół i nowa osoba w paczce', role: ['przyjaciel(ółka)', 'przyjaciel(ółka)', 'nowa osoba w paczce'] },
    { t: 'sprzedawca i para klientów, którzy nie mogą się zdecydować', miejsce: 'sklep meblowy tuż przed zamknięciem', role: ['sprzedawca / sprzedawczyni', 'klient(ka)', 'klient(ka)'] },
    { t: 'sprawca, poszkodowany i świadek drobnego wypadku', role: ['sprawca / sprawczyni', 'poszkodowany / poszkodowana', 'świadek'] },
    { t: 'rodzeństwo przy podziale spadku', role: ['najstarsze z rodzeństwa', 'środkowe z rodzeństwa', 'najmłodsze z rodzeństwa'] },
    { t: 'dwoje rodziców i wychowawca', miejsce: 'klasa szkolna podczas wywiadówki', role: ['rodzic', 'rodzic', 'wychowawca / wychowawczyni'] },
    { t: 'para na pierwszej randce i ktoś, kto zna jedną z tych osób', role: ['na randce', 'na randce', 'przypadkiem zna jedną osobę z pary'] },
    { t: 'byli członkowie zespołu, który się rozpadł', role: ['dawny lider / dawna liderka', 'członek / członkini zespołu', 'członek / członkini zespołu'] },
    { t: 'dwoje sąsiadów i zarządca budynku', role: ['sąsiad(ka)', 'sąsiad(ka)', 'zarządca / zarządczyni budynku'] },
    { t: 'mediator i dwie skłócone strony', role: ['mediator(ka)', 'strona sporu', 'strona sporu'] },
    { t: 'troje nieznajomych, którzy dostali ten sam list' },
    { t: 'pacjent, lekarz i ktoś z rodziny pacjenta', role: ['pacjent(ka)', 'lekarz / lekarka', 'bliska osoba pacjenta'] },
    { t: 'dwoje wspólników i inwestor', role: ['wspólnik / wspólniczka', 'wspólnik / wspólniczka', 'inwestor(ka)'] },
    { t: 'troje przyjaciół, z których jedno ma sekret', role: ['przyjaciel(ółka)', 'przyjaciel(ółka)', 'ma sekret przed resztą'] },
    { t: 'dziadek lub babcia, wnuk i jego nowa sympatia', role: ['babcia albo dziadek', 'wnuk / wnuczka', 'nowa sympatia wnuka'] }
  ],

  // [nowe] cała lista
  grupy: [
    'rodzina, która spędza razem święta',
    'zespół muzyczny po nieudanym koncercie',
    'pracownicy małej firmy w dniu zwolnień',
    'amatorska drużyna przed finałem',
    'przyjaciele w przeddzień ślubu jednego z nich',
    'sąsiedzi z jednej klatki schodowej, skłóceni o remont',
    'ekipa remontowa, która nie zdąży na czas',
    'uczestnicy kursu tańca towarzyskiego',
    'obsada spektaklu po próbie generalnej',
    'pasażerowie, których autobus się zepsuł',
    'komitet rodzicielski przed szkolnym festynem',
    'uczestnicy grupy wsparcia, którzy dopiero się poznają',
    'turyści z jednej wycieczki, którzy zgubili przewodnika',
    'rodzina tuż po odczytaniu testamentu',
    { t: 'załoga restauracji podczas kontroli sanepidu', miejsce: 'kuchnia restauracji' },
    'koło gospodyń przed konkursem na najlepsze pierogi',
    'dziennikarze lokalnej gazety, którym brakuje tematu na pierwszą stronę',
    'sąsiedzi szukający zaginionego kota'
  ],

  // [nowe] cała lista; dotyczy dwóch losowych osób z grupy
  napiecia: [
    'mają wspólny sekret, którego reszta nie zna',
    'jedna osoba jest winna drugiej pieniądze',
    'kiedyś byli parą, reszta o tym nie wie',
    'rywalizują o uznanie całej grupy',
    'jedna osoba podejrzewa drugą o kłamstwo',
    'pokłócili się tuż przed tą sceną',
    'jedna osoba chce odejść z grupy, druga ją zatrzymuje',
    'jedna osoba po cichu podkochuje się w drugiej',
    'oboje chcą tego samego miejsca w grupie',
    'jedna osoba zawiodła drugą i jeszcze tego nie naprawiła',
    'jedna osoba wie o drugiej coś kompromitującego',
    'zawarli tajny układ',
    'jedna osoba naśladuje drugą, a ta tego nie znosi',
    'jedna osoba kiedyś uratowała drugą',
    'nie odzywają się do siebie od tygodnia'
  ],

  // [nowe] cała lista; scena jednoosobowa
  solo: [
    'rozmowa przez telefon, której wolałby nie prowadzić',
    'próba ważnej przemowy przed lustrem',
    'nagrywa wiadomość głosową do dawnej miłości',
    'mówi do zwierzęcia, jedynego, które słucha',
    'ćwiczy toast na wesele najlepszego przyjaciela',
    'rozmawia z kimś, kogo już nie ma',
    'kłóci się z automatem, który zjadł monety',
    'czeka na wiadomość, która nie przychodzi',
    'tłumaczy się publiczności jak przed sądem',
    'uczy się roli tuż przed przesłuchaniem'
  ]
};
