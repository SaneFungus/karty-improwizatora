// Próbka losowań setupu – do oceny, czy połączenia dają się zagrać.
// Tylko czyta dane/setup.js i wypisuje wyniki; niczego nie zapisuje.
// Ta sama zasada co w assets/app.js (losujMiejsce, losujRelacje, losujNapiecie).
// Użycie (z katalogu projektu):
//   node narzedzia/probka-setupu.js          8 losowań dla każdej obsady 1–5
//   node narzedzia/probka-setupu.js 20       20 losowań
'use strict';
const path = require('path');
global.window = {};
require(path.join(__dirname, '..', 'dane', 'setup.js'));
const S = window.SETUP;

const ILE = parseInt(process.argv[2], 10) || 8;
const IMIONA = ['Ania', 'Bartek', 'Celina', 'Darek', 'Ela'];
const losowy = t => t[Math.floor(Math.random() * t.length)];
const tasuj = t => { const a = t.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function losuj(n) {
  const obsada = IMIONA.slice(0, n);
  const miejsca = S.miejsca.filter(m => (!m.min || n >= m.min) && (!m.max || n <= m.max));
  const lista = (n === 1 ? S.solo : n === 2 ? S.pary : n === 3 ? S.trojki : S.grupy)
    .map(x => typeof x === 'string' ? { t: x } : x);
  const r = losowy(lista);
  const w = { miejsce: r.miejsce ? r.miejsce + ' (z relacji)' : losowy(miejsca).t, relacja: r.t, role: '', napiecie: '' };
  if (n >= 4) w.napiecie = tasuj(obsada).slice(0, 2).join(' i ') + ': ' + losowy(S.napiecia);
  if (r.role) { const role = tasuj(r.role); w.role = obsada.map((o, i) => o + ' – ' + role[i]).join('; '); }
  return w;
}

for (let n = 1; n <= 5; n++) {
  console.log('\n=== ' + n + (n === 1 ? ' osoba' : ' osoby/osób') + ' ===');
  for (let i = 0; i < ILE; i++) {
    const w = losuj(n);
    console.log((i + 1 + '.').padEnd(4) + w.miejsce + '  |  ' + w.relacja +
      (w.role ? '  |  ' + w.role : '') + (w.napiecie ? '  |  ' + w.napiecie : ''));
  }
}
