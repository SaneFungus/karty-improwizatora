// Drukarka termiczna Bluetooth z rodziny "cat printer" (MX10, MX05, MX06, GB01, GT01…).
// Działa przez Web Bluetooth: Chrome/Edge na Androidzie i komputerze, strona z https lub localhost.
//
// Protokół (opisany przez społeczność, m.in. projekty NaitLee/Cat-Printer i WerWolv/catprinter):
// pakiet = 51 78 | komenda | 00 | długość (2 bajty, little endian) | dane | CRC8(dane) | FF
// Szerokość druku 384 punkty = 48 bajtów na linię, punkt czarny = bit 1, najmłodszy bit = lewy punkt.
(function () {
  'use strict';

  var SZEROKOSC = 384;
  var USLUGI = [0xae30, 0xaf30];
  var ZAPIS = 0xae01;
  var POWIADOMIENIA = 0xae02;

  var CRC = (function () {
    var t = [];
    for (var i = 0; i < 256; i++) {
      var c = i;
      for (var j = 0; j < 8; j++) c = (c & 0x80) ? ((c << 1) ^ 0x07) & 0xff : (c << 1) & 0xff;
      t.push(c);
    }
    return t;
  })();
  function crc8(dane) {
    var c = 0;
    for (var i = 0; i < dane.length; i++) c = CRC[(c ^ dane[i]) & 0xff];
    return c;
  }
  function pakiet(komenda, dane) {
    dane = dane || [];
    var p = new Uint8Array(8 + dane.length);
    p.set([0x51, 0x78, komenda, 0x00, dane.length & 0xff, (dane.length >> 8) & 0xff], 0);
    p.set(dane, 6);
    p[6 + dane.length] = crc8(dane);
    p[7 + dane.length] = 0xff;
    return p;
  }
  function le16(n) { return [n & 0xff, (n >> 8) & 0xff]; }

  var K = {
    rysujLinie: 0xa2,
    stan: 0xa3,
    jakosc: 0xa4,
    krata: 0xa6,
    wysuw: 0xa1,
    aktualizuj: 0xa9,
    energia: 0xaf,
    zastosujEnergie: 0xbe,
    predkosc: 0xbd
  };
  var KRATA_START = [0xaa, 0x55, 0x17, 0x38, 0x44, 0x5f, 0x5f, 0x5f, 0x44, 0x38, 0x2c];
  var KRATA_KONIEC = [0xaa, 0x55, 0x17, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x17];

  var CIEMNOSC = {
    jasno: { energia: 8000, predkosc: 40 },
    srednio: { energia: 16000, predkosc: 32 },
    ciemno: { energia: 32000, predkosc: 24 }
  };

  // ---------- połączenie ----------
  var urzadzenie = null, zapis = null, wstrzymana = false, porcja = 180, drukuje = false;
  var sluchacze = [];

  function czekaj(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function stan() {
    return {
      obslugiwane: !!navigator.bluetooth,
      polaczona: !!(urzadzenie && urzadzenie.gatt && urzadzenie.gatt.connected && zapis),
      nazwa: urzadzenie ? urzadzenie.name : '',
      drukuje: drukuje
    };
  }
  function powiadom(laczy) {
    var s = stan(); s.laczy = !!laczy;
    sluchacze.forEach(function (f) { f(s); });
  }

  async function polacz(wszystkie) {
    if (!navigator.bluetooth) throw new Error('Ta przeglądarka nie obsługuje Bluetooth.');
    var opcje = wszystkie
      ? { acceptAllDevices: true, optionalServices: USLUGI }
      : {
          filters: [
            { namePrefix: 'MX' }, { namePrefix: 'GB' }, { namePrefix: 'GT' }, { namePrefix: 'YT' },
            { services: [USLUGI[0]] }
          ],
          optionalServices: USLUGI
        };
    var u = await navigator.bluetooth.requestDevice(opcje);
    powiadom(true);
    u.addEventListener('gattserverdisconnected', function () { zapis = null; powiadom(); });
    var serwer = await u.gatt.connect();
    var znaleziona = null, powiad = null;
    for (var i = 0; i < USLUGI.length && !znaleziona; i++) {
      try {
        var usluga = await serwer.getPrimaryService(USLUGI[i]);
        znaleziona = await usluga.getCharacteristic(ZAPIS);
        try { powiad = await usluga.getCharacteristic(POWIADOMIENIA); } catch (e) { powiad = null; }
      } catch (e) { /* próbujemy następnej usługi */ }
    }
    if (!znaleziona) {
      try { u.gatt.disconnect(); } catch (e) { /* nic */ }
      powiadom();
      throw new Error('To urządzenie nie wygląda na drukarkę MX/GB (brak usługi AE30).');
    }
    if (powiad) {
      try {
        await powiad.startNotifications();
        powiad.addEventListener('characteristicvaluechanged', function (e) {
          var v = new Uint8Array(e.target.value.buffer);
          // 51 78 AE … : sterowanie przepływem. 0x10 = poczekaj, 0x00 = można dalej.
          if (v[0] === 0x51 && v[1] === 0x78 && v[2] === 0xae) wstrzymana = (v[6] === 0x10);
        });
      } catch (e) { /* bez powiadomień też spróbujemy */ }
    }
    urzadzenie = u; zapis = znaleziona; porcja = 180;
    powiadom();
    return stan();
  }

  function rozlacz() {
    if (urzadzenie && urzadzenie.gatt.connected) urzadzenie.gatt.disconnect();
    zapis = null; powiadom();
  }

  async function zapiszKawalek(bajty) {
    if (zapis.writeValueWithoutResponse && zapis.properties.writeWithoutResponse) {
      await zapis.writeValueWithoutResponse(bajty);
    } else {
      await zapis.writeValue(bajty);
    }
  }

  async function wyslij(bajty, postep) {
    var i = 0;
    while (i < bajty.length) {
      var start = Date.now();
      while (wstrzymana && Date.now() - start < 10000) await czekaj(30);
      var kawalek = bajty.slice(i, i + porcja);
      try {
        await zapiszKawalek(kawalek);
      } catch (e) {
        if (porcja > 20) { porcja = 20; continue; } // mniejsze porcje, gdy łącze ich nie przyjmuje
        throw e;
      }
      i += kawalek.length;
      if (postep) postep(i / bajty.length);
      await czekaj(porcja > 20 ? 6 : 4);
    }
  }

  // ---------- obraz -> bajty ----------
  function linieZKanwy(kanwa, zgodnosc) {
    var ctx = kanwa.getContext('2d');
    var w = Math.min(kanwa.width, SZEROKOSC), h = kanwa.height;
    var px = ctx.getImageData(0, 0, w, h).data;
    var linie = [];
    for (var y = 0; y < h; y++) {
      var wiersz = new Uint8Array(SZEROKOSC / 8);
      for (var x = 0; x < w; x++) {
        var o = (y * w + x) * 4;
        var jasnosc = (px[o] * 299 + px[o + 1] * 587 + px[o + 2] * 114) / 1000;
        if (px[o + 3] > 128 && jasnosc < 170) {
          wiersz[x >> 3] |= zgodnosc ? (0x80 >> (x & 7)) : (1 << (x & 7));
        }
      }
      linie.push(wiersz);
    }
    return linie;
  }

  function zlozZadanie(linie, ciemnosc) {
    var c = CIEMNOSC[ciemnosc] || CIEMNOSC.srednio;
    var czesci = [
      pakiet(K.stan, [0x00]),
      pakiet(K.jakosc, [0x33]),
      pakiet(K.predkosc, [c.predkosc]),
      pakiet(K.energia, le16(c.energia)),
      pakiet(K.zastosujEnergie, [0x01]),
      pakiet(K.aktualizuj, [0x00]),
      pakiet(K.krata, KRATA_START)
    ];
    linie.forEach(function (w) { czesci.push(pakiet(K.rysujLinie, w)); });
    czesci.push(pakiet(K.predkosc, [8]));
    czesci.push(pakiet(K.wysuw, le16(96)));
    czesci.push(pakiet(K.krata, KRATA_KONIEC));
    czesci.push(pakiet(K.stan, [0x00]));
    var dl = czesci.reduce(function (s, p) { return s + p.length; }, 0);
    var wynik = new Uint8Array(dl), o = 0;
    czesci.forEach(function (p) { wynik.set(p, o); o += p.length; });
    return wynik;
  }

  async function drukujKanwe(kanwa, ustawienia, postep) {
    if (!stan().polaczona) throw new Error('Najpierw połącz drukarkę.');
    if (drukuje) throw new Error('Drukarka jeszcze drukuje poprzedni wydruk.');
    drukuje = true; powiadom();
    try {
      var linie = linieZKanwy(kanwa, ustawienia && ustawienia.zgodnosc);
      await wyslij(zlozZadanie(linie, ustawienia && ustawienia.ciemnosc), postep);
    } finally {
      drukuje = false; powiadom();
    }
  }

  // ---------- składanie wydruku z tekstu ----------
  // bloki: {typ:'tytul'|'podtytul'|'tekst'|'maly', tekst}, {typ:'lista', elementy:[], numerowana},
  //        {typ:'linia'}, {typ:'odstep', h}, {typ:'ciecie'}
  var ROZMIARY = { maly: 20, sredni: 24, duzy: 30 };
  var MARGINES = 6;

  function zawijaj(ctx, tekst, szer) {
    var slowa = String(tekst).split(/\s+/), linie = [], biezaca = '';
    slowa.forEach(function (s) {
      var proba = biezaca ? biezaca + ' ' + s : s;
      if (ctx.measureText(proba).width <= szer) { biezaca = proba; return; }
      if (biezaca) linie.push(biezaca);
      // bardzo długie słowo: tniemy po literach
      while (ctx.measureText(s).width > szer) {
        var n = s.length;
        while (n > 1 && ctx.measureText(s.slice(0, n)).width > szer) n--;
        linie.push(s.slice(0, n)); s = s.slice(n);
      }
      biezaca = s;
    });
    if (biezaca) linie.push(biezaca);
    return linie;
  }

  // Zdjęcie -> same czarne i białe punkty (rozpraszanie Atkinsona: jaśniejsze i czytelniejsze
  // na papierze termicznym niż zwykłe progowanie). Najpierw rozciągamy jasność od 2% do 98%.
  function rastruj(zrodlo, w, h) {
    var k = document.createElement('canvas'); k.width = w; k.height = h;
    var c = k.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
    c.drawImage(zrodlo, 0, 0, w, h);
    var img = c.getImageData(0, 0, w, h), d = img.data, n = w * h;
    var g = new Float32Array(n), hist = new Uint32Array(256), i;
    for (i = 0; i < n; i++) {
      var v = (d[i * 4] * 299 + d[i * 4 + 1] * 587 + d[i * 4 + 2] * 114) / 1000;
      g[i] = v; hist[v | 0]++;
    }
    var lo = 0, hi = 255, suma = 0;
    for (i = 0; i < 256; i++) { suma += hist[i]; if (suma > n * 0.02) { lo = i; break; } }
    suma = 0;
    for (i = 255; i >= 0; i--) { suma += hist[i]; if (suma > n * 0.02) { hi = i; break; } }
    if (hi - lo < 20) { lo = 0; hi = 255; }
    for (i = 0; i < n; i++) {
      var t = Math.min(1, Math.max(0, (g[i] - lo) / (hi - lo)));
      g[i] = 255 * Math.pow(t, 0.8); // lekko rozjaśnione półcienie: papier termiczny drukuje ciemno
    }
    var sasiedzi = [[1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]];
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        i = y * w + x;
        var stara = g[i], nowa = stara < 128 ? 0 : 255, blad = (stara - nowa) / 8;
        g[i] = nowa;
        for (var s = 0; s < 6; s++) {
          var xx = x + sasiedzi[s][0], yy = y + sasiedzi[s][1];
          if (xx >= 0 && xx < w && yy < h) g[yy * w + xx] += blad;
        }
        d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = nowa; d[i * 4 + 3] = 255;
      }
    }
    return img;
  }

  function uklad(ctx, bloki, baza, rysuj, obrazy) {
    var y = 4, szer = SZEROKOSC - 2 * MARGINES;
    var rodzina = 'system-ui, "Segoe UI", Roboto, Arial, sans-serif';
    function pisz(tekst, font, wciecie, prefiks) {
      ctx.font = font;
      var wys = parseInt(font.match(/(\d+)px/)[1], 10);
      var linie = zawijaj(ctx, tekst, szer - wciecie);
      linie.forEach(function (l, i) {
        if (rysuj) {
          if (i === 0 && prefiks) ctx.fillText(prefiks, MARGINES, y + wys);
          ctx.fillText(l, MARGINES + wciecie, y + wys);
        }
        y += Math.round(wys * 1.25);
      });
    }
    bloki.forEach(function (b) {
      switch (b.typ) {
        case 'tytul': pisz(b.tekst, 'bold ' + Math.round(baza * 1.45) + 'px ' + rodzina, 0); y += 4; break;
        case 'podtytul': pisz(b.tekst, 'bold ' + baza + 'px ' + rodzina, 0); y += 2; break;
        case 'tekst': pisz(b.tekst, '500 ' + baza + 'px ' + rodzina, 0); break;
        case 'maly': pisz(b.tekst, '500 ' + Math.round(baza * 0.75) + 'px ' + rodzina, 0); break;
        case 'lista':
          ctx.font = 'bold ' + baza + 'px ' + rodzina;
          var wc = Math.ceil(ctx.measureText(b.numerowana ? b.elementy.length + '. ' : '• ').width) + 2;
          b.elementy.forEach(function (e, i) {
            pisz(e, '500 ' + baza + 'px ' + rodzina, wc, b.numerowana ? (i + 1) + '.' : '•');
            y += Math.round(baza * 0.3);
          });
          break;
        case 'linia':
          if (rysuj) ctx.fillRect(MARGINES, y + 4, szer, 3);
          y += 12; break;
        case 'ciecie':
          if (rysuj) for (var x = MARGINES; x < SZEROKOSC - MARGINES; x += 16) ctx.fillRect(x, y + 10, 8, 2);
          y += 24; break;
        case 'odstep': y += b.h || 12; break;
        case 'obraz':
          var wysObrazu = Math.round(b.zrodlo.height * SZEROKOSC / b.zrodlo.width);
          if (rysuj && obrazy) obrazy.push({ y: y + 4, h: wysObrazu, zrodlo: b.zrodlo });
          y += wysObrazu + 10; break;
      }
    });
    return y + 4;
  }

  function wydruk(bloki, rozmiarTekstu) {
    var baza = ROZMIARY[rozmiarTekstu] || ROZMIARY.sredni;
    var pomiar = document.createElement('canvas').getContext('2d');
    var wys = uklad(pomiar, bloki, baza, false);
    var kanwa = document.createElement('canvas');
    kanwa.width = SZEROKOSC; kanwa.height = wys;
    var ctx = kanwa.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, SZEROKOSC, wys);
    ctx.fillStyle = '#000'; ctx.textBaseline = 'alphabetic';
    var obrazy = [];
    uklad(ctx, bloki, baza, true, obrazy);
    obrazy.forEach(function (o) { ctx.putImageData(rastruj(o.zrodlo, SZEROKOSC, o.h), 0, o.y); });
    return kanwa;
  }

  // Podgląd: to, co faktycznie trafi na papier (czarno-białe punkty).
  function podglad(kanwa) {
    var linie = linieZKanwy(kanwa, false);
    var k = document.createElement('canvas');
    k.width = SZEROKOSC; k.height = linie.length;
    var ctx = k.getContext('2d'), img = ctx.createImageData(SZEROKOSC, linie.length);
    linie.forEach(function (w, y) {
      for (var x = 0; x < SZEROKOSC; x++) {
        var czarny = w[x >> 3] & (1 << (x & 7));
        var o = (y * SZEROKOSC + x) * 4;
        img.data[o] = img.data[o + 1] = img.data[o + 2] = czarny ? 0 : 255; img.data[o + 3] = 255;
      }
    });
    ctx.putImageData(img, 0, 0);
    return k;
  }

  window.Drukarka = {
    polacz: polacz,
    rozlacz: rozlacz,
    stan: stan,
    drukujKanwe: drukujKanwe,
    wydruk: wydruk,
    podglad: podglad,
    naZmiane: function (f) { sluchacze.push(f); },
    _test: { pakiet: pakiet, crc8: crc8, linieZKanwy: linieZKanwy }
  };
})();
