// Wyciąga karty z oryginalnej aplikacji (zrodlo/oryginal.html) do dane/karty.js.
// Użycie (z katalogu projektu):
//   node narzedzia/wyciagnij-karty.js            podgląd, nic nie zapisuje
//   node narzedzia/wyciagnij-karty.js --zapisz   zapis
'use strict';
const fs = require('fs');
const path = require('path');

const KATALOG = path.join(__dirname, '..');
const ZRODLO = path.join(KATALOG, 'zrodlo', 'oryginal.html');
const CEL = path.join(KATALOG, 'dane', 'karty.js');

const html = fs.readFileSync(ZRODLO, 'utf8');
const start = html.indexOf('const CARDS_DATA = [');
if (start < 0) throw new Error('Nie znaleziono CARDS_DATA w ' + ZRODLO);
const poczatekTablicy = html.indexOf('[', start);
// Szukamy pasującego nawiasu zamykającego (z pominięciem tekstu w stringach).
let glebokosc = 0, koniec = -1, wStringu = null;
for (let i = poczatekTablicy; i < html.length; i++) {
  const z = html[i];
  if (wStringu) {
    if (z === '\\') { i++; continue; }
    if (z === wStringu) wStringu = null;
    continue;
  }
  if (z === '\'' || z === '"' || z === '`') { wStringu = z; continue; }
  if (z === '[') glebokosc++;
  if (z === ']') { glebokosc--; if (glebokosc === 0) { koniec = i; break; } }
}
const karty = new Function('return ' + html.slice(poczatekTablicy, koniec + 1))();

const wynik = karty.map(k => ({
  id: k.id,
  tytul: k.title,
  podtytul: k.subtitle,
  kategoria: k.category,
  zachowania: k.behaviors,
}));

console.log('id'.padEnd(26) + 'kategoria'.padEnd(12) + 'zachowań');
wynik.forEach(k => console.log(k.id.padEnd(26) + k.kategoria.padEnd(12) + k.zachowania.length));
console.log('Razem kart: ' + wynik.length + '  ->  ' + CEL);

if (!process.argv.includes('--zapisz')) {
  console.log('Podgląd. Dodaj --zapisz, aby zapisać.');
  process.exit(0);
}

const tresc = '// Karty wyciągnięte z zrodlo/oryginal.html (narzedzia/wyciagnij-karty.js).\n' +
  '// Źródło treści: materiał „Fastfood Stanisławski – Karty”.\n' +
  'window.KARTY = ' + JSON.stringify(wynik, null, 2) + ';\n';
fs.writeFileSync(CEL, tresc, { encoding: 'utf8' });
console.log('Zapisano.');
