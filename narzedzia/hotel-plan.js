// Szkic: plan spotkań dla gry „Hotel” (dokument: „Hotel - szkic gry.md”).
// Tylko wypisuje tabele do sprawdzenia na papierze; niczego nie zapisuje.
// Użycie: node narzedzia/hotel-plan.js [od] [do]   (domyślnie 3 10)
//
// Osoby siedzą w kręgu: A, B, C, ... Każda jest powiązana z sąsiadem z prawej
// (A–B, B–C, ..., ostatnia–A). Każde powiązanie ma swoją „wspólną rzecz”.
//
// Akt I:  każde powiązanie z kręgu grane raz (para sąsiadów).
// Akt II: osoby z przeciwnych stron kręgu (jeszcze się nie spotkały)
//         + trójki: para sąsiadów i ktoś z naprzeciwka.
//         Przy 3 osobach nie ma „przeciwnej strony” – pary grają drugi raz.
// Kolejność scen w każdym akcie dobierana tak, żeby jak najmniej osób
// grało dwie sceny pod rząd.

'use strict';

var LITERY = 'ABCDEFGHIJKL';

function nazwa(scena) {
  return scena.map(function (i) { return LITERY[i]; }).join(' + ');
}

function wspolne(a, b) {
  return a.filter(function (x) { return b.indexOf(x) !== -1; }).length;
}

// Najlepsza kolejność: najmniej „powtórek” (osoba w dwóch scenach pod rząd).
// Pierwsza scena zostaje na miejscu (akt zaczyna się od A–B).
function ulozKolejnosc(sceny) {
  var najlepsza = null, najlepszyKoszt = Infinity;
  var uzyte = sceny.map(function () { return false; });
  var droga = [0];
  uzyte[0] = true;
  var kroki = 0;
  function szukaj(koszt) {
    if (++kroki > 2e6 || koszt >= najlepszyKoszt) return;
    if (droga.length === sceny.length) {
      najlepszyKoszt = koszt;
      najlepsza = droga.slice();
      return;
    }
    var ostatnia = sceny[droga[droga.length - 1]];
    for (var i = 0; i < sceny.length; i++) {
      if (uzyte[i]) continue;
      uzyte[i] = true;
      droga.push(i);
      szukaj(koszt + wspolne(ostatnia, sceny[i]));
      droga.pop();
      uzyte[i] = false;
    }
  }
  szukaj(0);
  return { sceny: najlepsza.map(function (i) { return sceny[i]; }), powtorki: najlepszyKoszt };
}

function plan(n) {
  var akt1 = [];
  for (var i = 0; i < n; i++) akt1.push([i, (i + 1) % n]);

  var akt2 = [];
  var pol = Math.floor(n / 2);
  if (n === 3) {
    akt2 = akt1.map(function (s) { return s.slice(); });
  } else if (n % 2 === 1) {
    // nieparzyście: każdy spotyka osobę z przeciwnej strony (każdy gra 2 razy)
    for (i = 0; i < n; i++) akt2.push([i, (i + pol) % n]);
  } else {
    // parzyście: pary naprzeciw siebie + trójki (para sąsiadów i ktoś z naprzeciwka)
    for (i = 0; i < pol; i++) akt2.push([i, i + pol]);
    for (i = 0; i < n; i += 2) akt2.push([i, (i + 1) % n, (i + pol) % n]);
  }

  return { akt1: ulozKolejnosc(akt1), akt2: ulozKolejnosc(akt2) };
}

var od = parseInt(process.argv[2], 10) || 3;
var doN = parseInt(process.argv[3], 10) || 10;

for (var n = od; n <= doN; n++) {
  var p = plan(n);
  var wszystkich = p.akt1.sceny.length + p.akt2.sceny.length + 1;
  console.log('\n### ' + n + ' osób (' + LITERY.slice(0, n).split('').join(', ') + ')');
  console.log('Akt I:  ' + p.akt1.sceny.map(nazwa).join(' | ') +
    (p.akt1.powtorki ? '   [powtórki pod rząd: ' + p.akt1.powtorki + ']' : ''));
  console.log('ZWROT');
  console.log('Akt II: ' + p.akt2.sceny.map(nazwa).join(' | ') +
    (p.akt2.powtorki ? '   [powtórki pod rząd: ' + p.akt2.powtorki + ']' : ''));
  console.log('Finał:  wszyscy');
  console.log('Scen razem: ' + wszystkich + ' (po 3 min ≈ ' + wszystkich * 3 + ' min gry)');

  // kontrola: każdy gra w akcie I i w akcie II
  [p.akt1, p.akt2].forEach(function (akt, k) {
    for (var o = 0; o < n; o++) {
      var gra = akt.sceny.some(function (s) { return s.indexOf(o) !== -1; });
      if (!gra) console.log('  UWAGA: ' + LITERY[o] + ' nie gra w akcie ' + (k ? 'II' : 'I'));
    }
  });
}
