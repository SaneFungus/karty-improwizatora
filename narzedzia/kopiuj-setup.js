// Kopiuje listy miejsc i relacji z generatora strony Pracowni Improwizacji
// (impro/dane/kategorie.js, DANE.generator) do dane/setup.js.
// Użycie (z katalogu projektu):
//   node narzedzia/kopiuj-setup.js            podgląd, nic nie zapisuje
//   node narzedzia/kopiuj-setup.js --zapisz   zapis
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ZRODLO = 'C:/Users/Admin/Documents/_AKADEMIA/strona/impro/dane/kategorie.js';
const CEL = path.join(__dirname, '..', 'dane', 'setup.js');

const kontekst = { window: {} }; kontekst.window = kontekst;
vm.runInNewContext(fs.readFileSync(ZRODLO, 'utf8'), kontekst);
const g = kontekst.DANE.generator;
const setup = { miejsca: g.miejsca, relacje: g.relacje };

console.log('lista'.padEnd(10) + 'pozycji');
Object.keys(setup).forEach(k => console.log(k.padEnd(10) + setup[k].length));
console.log('->  ' + CEL);
if (!process.argv.includes('--zapisz')) { console.log('Podgląd. Dodaj --zapisz, aby zapisać.'); process.exit(0); }

fs.writeFileSync(CEL, '// Setup sceny: listy z generatora strony Pracowni Improwizacji (narzedzia/kopiuj-setup.js).\n' +
  'window.SETUP = ' + JSON.stringify(setup, null, 2) + ';\n', { encoding: 'utf8' });
console.log('Zapisano.');
