// Składa talię kart z pliku Markdown do dane/talie/<id>.js.
// Użycie (z katalogu projektu):
//   node narzedzia/talia-z-markdown.js meyerhold            podgląd, nic nie zapisuje
//   node narzedzia/talia-z-markdown.js meyerhold --zapisz   zapis
//
// Jak musi wyglądać plik .md, żeby karta została rozpoznana:
//   ## Karty ...                 sekcja z kartami (nagłówek drugiego stopnia zaczyna się od "Karty")
//   ### 1. TYTUŁ / TYTUŁ         jedna karta (numer, kropka, tytuł)
//   **Cel:** Aby ...             cel karty = podpis pod tytułem (pokazywany też przy 3 impulsach)
//   *tekst kursywą*              albo: pierwsza linia kursywą = podpis pod tytułem (np. nazwa oryginalna)
//   **Nazwa pola:** treść        pole karty; pola przed listą i po liście pokazują się w tej kolejności
//   **Lista:**                   po tej linii punkty "- ..." to lista zachowań (z niej losowane są 3 impulsy)
// Inne części dokumentu (wstęp, zasady, tabele, źródła) są pomijane.
'use strict';
const fs = require('fs');
const path = require('path');

const KATALOG = path.join(__dirname, '..');

// Opis talii: plik źródłowy i dane, których nie ma w samym Markdownie.
const TALIE = {
  meyerhold: {
    // wersja oczyszczona dla aplikacji; pełny przewodnik dla prowadzącego zostaje w
    // 'Fast-food Meyerhold karty archetypów do improwizacji.md'
    plik: 'Fast-food Meyerhold - talia do aplikacji.md',
    nazwa: 'Fast-food Meyerhold',
    opis: 'Karty archetypów: funkcja postaci z tabeli emploi (1922) w formie list Johnstone\'a.',
    zrodlo: 'tabela emploi z 1922 r. (Meyerhold) i forma list Johnstone\'a; listy napisane na nowo',
    status: 'roboczy: listy po redakcji, do sprawdzenia na zajęciach',
    kategoria: 'emploi',
    kategorie: { emploi: 'Archetypy (emploi)' }
  },
  jung: {
    plik: 'Archetypy Junga - talia do aplikacji.md',
    nazwa: 'Archetypy Junga',
    opis: 'Dwanaście archetypów w popularnej wersji Mark i Pearson, rozwijającej pojęcie archetypu Junga.',
    zrodlo: 'C. G. Jung; lista dwunastu archetypów: M. Mark, C. S. Pearson (2001); listy napisane od nowa',
    status: 'roboczy: szkic list, do sprawdzenia na zajęciach',
    kategoria: 'archetyp',
    kategorie: { archetyp: 'Archetypy Junga' }
  },
  enneagram: {
    plik: 'Enneagram - talia do aplikacji.md',
    nazwa: 'Enneagram',
    opis: 'Dziewięć typów Enneagramu jako postaci do sceny.',
    zrodlo: 'typy Enneagramu (nazwy uproszczone); listy napisane od nowa',
    status: 'roboczy: szkic list, do sprawdzenia na zajęciach',
    kategoria: 'enneagram',
    kategorie: { enneagram: 'Typy Enneagramu' }
  },
  temperamenty: {
    plik: 'Cztery temperamenty - talia do aplikacji.md',
    nazwa: 'Cztery temperamenty',
    opis: 'Sangwinik, choleryk, melancholik i flegmatyk ze starożytnej teorii humorów.',
    zrodlo: 'Hipokrates, Galen; listy napisane od nowa',
    status: 'roboczy: szkic list, do sprawdzenia na zajęciach',
    kategoria: 'temperament',
    kategorie: { temperament: 'Temperamenty' }
  }
};

const id = process.argv[2];
const opis = TALIE[id];
if (!opis) {
  console.log('Podaj id talii: ' + Object.keys(TALIE).join(', '));
  process.exit(1);
}
const ZRODLO = path.join(KATALOG, opis.plik);
const CEL = path.join(KATALOG, 'dane', 'talie', id + '.js');

function bezFormatowania(t) {
  return t.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*(.+?)\*/g, '$1').replace(/_(.+?)_/g, '$1').trim();
}
function slug(t) {
  return t.split(/[\/(]/)[0].normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/gi, 'l')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
function zWielkiej(t) {
  // "SWAT / SWATKA (ZAŁATWIACZ)" -> "Swat / Swatka (załatwiacz)"
  return t.toLowerCase().split(' / ').map(function (c) { return c.charAt(0).toUpperCase() + c.slice(1); }).join(' / ');
}

const linie = fs.readFileSync(ZRODLO, 'utf8').split(/\r?\n/);
const karty = [];
let wKartach = false, k = null, wLiscie = false;
for (const surowa of linie) {
  const l = surowa.trim();
  if (/^## /.test(l)) { wKartach = /^## Karty/.test(l); k = null; continue; }
  if (!wKartach) continue;
  const n = l.match(/^### \d+\.\s+(.+)$/);
  if (n) {
    k = { id: slug(n[1]), tytul: zWielkiej(n[1]), kategoria: opis.kategoria, zachowania: [], przed: [], po: [] };
    karty.push(k); wLiscie = false; continue;
  }
  if (!k || !l) continue;
  if (/^\*[^*].*\*$/.test(l) && !k.podpis && !k.przed.length) { k.podpis = bezFormatowania(l); continue; }
  if (/^\*\*Lista:?\*\*:?$/.test(l)) { wLiscie = true; continue; }
  const cel = l.match(/^\*\*Cel:\*\*\s*(.+)$/);
  if (cel) { k.podpis = bezFormatowania(cel[1]); continue; }
  const pole = l.match(/^\*\*(.+?):\*\*\s*(.+)$/);
  if (pole) { (wLiscie || k.zachowania.length ? k.po : k.przed).push({ nazwa: pole[1].trim(), tekst: bezFormatowania(pole[2]) }); wLiscie = false; continue; }
  if (wLiscie && /^[-*] /.test(l)) { k.zachowania.push(bezFormatowania(l.slice(2))); continue; }
}

// sprawdzenie: unikalne id i sensowna długość listy
const problemy = [];
karty.forEach(function (x, i) {
  if (karty.findIndex(function (y) { return y.id === x.id; }) !== i) problemy.push(x.id + ': powtórzone id');
  if (x.zachowania.length < 3) problemy.push(x.id + ': mniej niż 3 zachowania (3 impulsy nie zadziałają)');
});

console.log('id'.padEnd(22) + 'tytuł'.padEnd(30) + 'zach.  pola przed / po');
karty.forEach(function (x) {
  console.log(x.id.padEnd(22) + x.tytul.padEnd(30) + String(x.zachowania.length).padEnd(7) + x.przed.length + ' / ' + x.po.length);
});
console.log('Razem kart: ' + karty.length + '  ->  ' + CEL);
if (problemy.length) { console.log('PROBLEMY:\n  ' + problemy.join('\n  ')); process.exit(1); }
if (!process.argv.includes('--zapisz')) { console.log('Podgląd. Dodaj --zapisz, aby zapisać.'); process.exit(0); }

karty.forEach(function (x) { if (!x.przed.length) delete x.przed; if (!x.po.length) delete x.po; });
const talia = {
  id: id, nazwa: opis.nazwa, opis: opis.opis, zrodlo: opis.zrodlo, status: opis.status,
  kategorie: opis.kategorie, karty: karty
};
const tresc = '// Talia złożona z pliku "' + opis.plik + '" (narzedzia/talia-z-markdown.js). Nie edytuj ręcznie:\n' +
  '// popraw plik .md i uruchom generator jeszcze raz.\n' +
  '(window.TALIE = window.TALIE || []).push(' + JSON.stringify(talia, null, 2) + ');\n';
fs.mkdirSync(path.dirname(CEL), { recursive: true });
fs.writeFileSync(CEL, tresc, { encoding: 'utf8' });
console.log('Zapisano.');
