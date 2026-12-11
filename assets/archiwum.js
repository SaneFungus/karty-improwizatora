// Archiwum zajęć: zajęcia, sceny i zdjęcia zapisane w przeglądarce (IndexedDB),
// zmniejszanie zdjęć oraz eksport paczki ZIP (zdjęcia + opis w CSV i JSON).
(function () {
  'use strict';

  var NAZWA_BAZY = 'karty-improwizatora';
  var bazaObietnica = null;

  function baza() {
    if (bazaObietnica) return bazaObietnica;
    bazaObietnica = new Promise(function (ok, blad) {
      var z = indexedDB.open(NAZWA_BAZY, 1);
      z.onupgradeneeded = function () {
        var db = z.result;
        db.createObjectStore('zajecia', { keyPath: 'id' });
        var sc = db.createObjectStore('sceny', { keyPath: 'id' });
        sc.createIndex('zajeciaId', 'zajeciaId');
        var zd = db.createObjectStore('zdjecia', { keyPath: 'id' });
        zd.createIndex('zajeciaId', 'zajeciaId');
        zd.createIndex('scenaId', 'scenaId');
      };
      z.onsuccess = function () { ok(z.result); };
      z.onerror = function () { blad(z.error); };
    });
    return bazaObietnica;
  }

  function zadanie(magazyn, tryb, f) {
    return baza().then(function (db) {
      return new Promise(function (ok, blad) {
        var tx = db.transaction(magazyn, tryb);
        var wynik;
        var r = f(tx.objectStore(magazyn));
        if (r) r.onsuccess = function () { wynik = r.result; };
        tx.oncomplete = function () { ok(wynik); };
        tx.onerror = function () { blad(tx.error); };
        tx.onabort = function () { blad(tx.error || new Error('Przerwano zapis.')); };
      });
    });
  }

  var A = {
    zapisz: function (m, obj) { return zadanie(m, 'readwrite', function (s) { return s.put(obj); }); },
    pobierz: function (m, id) { return zadanie(m, 'readonly', function (s) { return s.get(id); }); },
    wszystkie: function (m) { return zadanie(m, 'readonly', function (s) { return s.getAll(); }); },
    wg: function (m, indeks, wartosc) {
      return zadanie(m, 'readonly', function (s) { return s.index(indeks).getAll(wartosc); });
    },
    usun: function (m, id) { return zadanie(m, 'readwrite', function (s) { return s.delete(id); }); }
  };

  function noweId(prefiks) {
    return prefiks + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  // ---------- zdjęcia ----------
  var MAKS_BOK = 1280;

  function wczytajObraz(plik) {
    if (window.createImageBitmap) {
      return createImageBitmap(plik, { imageOrientation: 'from-image' })
        .catch(function () { return createImageBitmap(plik); });
    }
    return new Promise(function (ok, blad) {
      var img = new Image(), url = URL.createObjectURL(plik);
      img.onload = function () { URL.revokeObjectURL(url); ok(img); };
      img.onerror = function () { URL.revokeObjectURL(url); blad(new Error('Nie da się odczytać zdjęcia.')); };
      img.src = url;
    });
  }

  function doBloba(kanwa, jakosc) {
    return new Promise(function (ok) { kanwa.toBlob(ok, 'image/jpeg', jakosc); });
  }

  // Zmniejsza zdjęcie do 1280 px dłuższego boku, JPEG ok. 100–250 KB.
  // Przerysowanie przez kanwę usuwa też metadane EXIF (w tym położenie GPS).
  async function kompresuj(plik) {
    var obraz = await wczytajObraz(plik);
    var s = Math.min(1, MAKS_BOK / Math.max(obraz.width, obraz.height));
    var kanwa = document.createElement('canvas');
    kanwa.width = Math.round(obraz.width * s);
    kanwa.height = Math.round(obraz.height * s);
    kanwa.getContext('2d').drawImage(obraz, 0, 0, kanwa.width, kanwa.height);
    if (obraz.close) obraz.close();
    var blob = await doBloba(kanwa, 0.7);
    if (blob.size > 300 * 1024) blob = await doBloba(kanwa, 0.5);
    return { blob: blob, szer: kanwa.width, wys: kanwa.height };
  }

  // ---------- ZIP (bez kompresji, nazwy w UTF-8) ----------
  var CRC32 = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(b) {
    var c = 0xffffffff;
    for (var i = 0; i < b.length; i++) c = CRC32[(c ^ b[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  function dosCzas(d) {
    return {
      czas: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
      data: ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()
    };
  }
  function zip(pliki) {
    var enc = new TextEncoder(), czesci = [], centralny = [], przes = 0;
    pliki.forEach(function (p) {
      var nazwa = enc.encode(p.nazwa), dane = p.dane, crc = crc32(dane), dc = dosCzas(p.data || new Date());
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint16(8, 0, true); lh.setUint16(10, dc.czas, true); lh.setUint16(12, dc.data, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, dane.length, true); lh.setUint32(22, dane.length, true);
      lh.setUint16(26, nazwa.length, true); lh.setUint16(28, 0, true);
      czesci.push(lh.buffer, nazwa, dane);
      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true);
      ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, dc.czas, true);
      ch.setUint16(14, dc.data, true); ch.setUint32(16, crc, true); ch.setUint32(20, dane.length, true);
      ch.setUint32(24, dane.length, true); ch.setUint16(28, nazwa.length, true);
      ch.setUint32(42, przes, true);
      centralny.push(ch.buffer, nazwa);
      przes += 30 + nazwa.length + dane.length;
    });
    var rozmiarCentralnego = centralny.reduce(function (s, c) { return s + c.byteLength; }, 0);
    var kon = new DataView(new ArrayBuffer(22));
    kon.setUint32(0, 0x06054b50, true); kon.setUint16(8, pliki.length, true); kon.setUint16(10, pliki.length, true);
    kon.setUint32(12, rozmiarCentralnego, true); kon.setUint32(16, przes, true);
    return new Blob(czesci.concat(centralny, [kon.buffer]), { type: 'application/zip' });
  }

  // ---------- eksport ----------
  var PL = { 'ą': 'a', 'ć': 'c', 'ę': 'e', 'ł': 'l', 'ń': 'n', 'ó': 'o', 'ś': 's', 'ź': 'z', 'ż': 'z' };
  function slug(t) {
    return String(t || '').toLowerCase().replace(/[ąćęłńóśźż]/g, function (z) { return PL[z]; })
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'zajecia';
  }
  function miejsce(s) { return (s.setup && s.setup.miejsce) || ''; }
  function relacja(s) { return (s.setup && s.setup.relacja) || ''; }
  // Napięcie w scenie grupowej: 'Ania i Bartek: mają wspólny sekret'.
  // Imiona brane z bieżącej obsady (postaci z o.napiecie); bez imienia – 'postać N'.
  function opisNapiecia(setup, sklad) {
    if (!setup || !setup.napiecie) return '';
    var kto = [];
    (sklad || []).forEach(function (o, i) { if (o.napiecie) kto.push(o.gracz || 'postać ' + (i + 1)); });
    return (kto.length ? kto.join(' i ') + ': ' : '') + setup.napiecie;
  }
  function dwa(n) { return String(n).padStart(2, '0'); }
  function csvPole(v) {
    v = v == null ? '' : String(v);
    return /[;"\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }
  function csv(naglowki, wiersze) {
    // średnik i BOM: polski Excel otwiera to poprawnie
    return '﻿' + [naglowki].concat(wiersze).map(function (w) { return w.map(csvPole).join(';'); }).join('\r\n') + '\r\n';
  }
  function godz(iso) { return iso ? new Date(iso).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''; }
  function sekundy(a, b) { return a && b ? Math.round((new Date(b) - new Date(a)) / 1000) : ''; }

  function nazwaZdjecia(zaj, scena, zd) {
    return zaj.data + '_' + slug(zaj.nazwa) + '_s' + dwa(scena ? scena.nr : 0) + '_' + dwa(zd.nrZdjecia || 1) + '.jpg';
  }

  async function eksport(idZajec) {
    var zajecia = idZajec ? [await A.pobierz('zajecia', idZajec)] : await A.wszystkie('zajecia');
    var enc = new TextEncoder(), pliki = [], wierszeScen = [], wierszeZdjec = [], json = [];
    for (var z of zajecia) {
      var sceny = (await A.wg('sceny', 'zajeciaId', z.id)).sort(function (a, b) { return a.nr - b.nr; });
      var zdjecia = (await A.wg('zdjecia', 'zajeciaId', z.id)).sort(function (a, b) { return a.czas < b.czas ? -1 : 1; });
      var wpisZajec = { id: z.id, data: z.data, nazwa: z.nazwa, sceny: [] };
      for (var s of sceny) {
        var zdjSceny = zdjecia.filter(function (f) { return f.scenaId === s.id; });
        (s.sklad.length ? s.sklad : [{}]).forEach(function (o) {
          wierszeScen.push([z.data, z.nazwa, s.nr, godz(s.start), godz(s.koniec), sekundy(s.start, s.koniec),
            o.gracz || '', o.karta || '', (o.impulsy || []).join(' | '), miejsce(s), relacja(s), o.rola || '',
            opisNapiecia(s.setup, s.sklad), s.notatka || '', zdjSceny.length, o.karta ? (o.talia || 'stanislawski') : '']);
        });
        wpisZajec.sceny.push({
          nr: s.nr, start: s.start, koniec: s.koniec || null, minutnikSekundy: s.minutnik || null, setup: s.setup || null,
          sklad: s.sklad, notatka: s.notatka || '',
          zdjecia: zdjSceny.map(function (f) { return 'zdjecia/' + nazwaZdjecia(z, s, f); })
        });
      }
      for (var f of zdjecia) {
        var sc = sceny.find(function (x) { return x.id === f.scenaId; });
        var nazwa = nazwaZdjecia(z, sc, f);
        pliki.push({ nazwa: 'zdjecia/' + nazwa, dane: new Uint8Array(await f.blob.arrayBuffer()), data: new Date(f.czas) });
        wierszeZdjec.push([nazwa, z.data, godz(f.czas), z.nazwa, sc ? sc.nr : '',
          sc ? sc.sklad.map(function (o) { return o.karta; }).join(' | ') : '',
          sc ? sc.sklad.map(function (o) { return o.gracz; }).filter(Boolean).join(' | ') : '',
          sc ? miejsce(sc) : '', sc ? relacja(sc) : '', sc ? opisNapiecia(sc.setup, sc.sklad) : '', sc ? (sc.notatka || '') : '', f.szer + 'x' + f.wys, Math.round(f.blob.size / 1024)]);
      }
      json.push(wpisZajec);
    }
    pliki.push({ nazwa: 'sceny.csv', dane: enc.encode(csv(
      ['data', 'zajecia', 'scena', 'start', 'koniec', 'czas_s', 'gracz', 'karta', 'impulsy', 'miejsce', 'relacja', 'rola', 'napiecie', 'notatka', 'liczba_zdjec', 'talia'], wierszeScen)) });
    pliki.push({ nazwa: 'zdjecia.csv', dane: enc.encode(csv(
      ['plik', 'data', 'godzina', 'zajecia', 'scena', 'karty', 'gracze', 'miejsce', 'relacja', 'napiecie', 'notatka', 'wymiary', 'kb'], wierszeZdjec)) });
    pliki.push({ nazwa: 'archiwum.json', dane: enc.encode(JSON.stringify({
      program: 'Karty Improwizatora', wyeksportowano: new Date().toISOString(), zajecia: json }, null, 2)) });
    pliki.push({ nazwa: 'CZYTAJ.txt', dane: enc.encode([
      'Archiwum z aplikacji Karty Improwizatora.',
      '',
      'zdjecia/      zdjęcia; nazwa = data_zajecia_sNumerSceny_numerZdjecia.jpg',
      'sceny.csv     jedna linia na osobę w scenie: karta, impulsy, czas trwania, notatka,',
      '              setup: miejsce, relacja, rola tej osoby, napięcie (sceny od 4 osób),',
      '              talia, z której była karta (np. stanislawski, meyerhold)',
      'zdjecia.csv   jedna linia na zdjęcie, z opisem sceny',
      'archiwum.json to samo w formie do dalszej obróbki',
      '',
      'Godziny według zegara urządzenia, na którym robiono zdjęcia.',
      'Zdjęcia zmniejszone do 1280 px, bez metadanych EXIF (bez położenia GPS).'
    ].join('\r\n')) });
    var nazwaPaczki = idZajec
      ? 'archiwum_' + zajecia[0].data + '_' + slug(zajecia[0].nazwa) + '.zip'
      : 'archiwum_wszystko_' + new Date().toISOString().slice(0, 10) + '.zip';
    return { blob: zip(pliki), nazwa: nazwaPaczki, zdjec: wierszeZdjec.length, scen: json.reduce(function (s, z) { return s + z.sceny.length; }, 0) };
  }

  async function usunZajecia(id) {
    var sceny = await A.wg('sceny', 'zajeciaId', id);
    var zdj = await A.wg('zdjecia', 'zajeciaId', id);
    for (var s of sceny) await A.usun('sceny', s.id);
    for (var f of zdj) await A.usun('zdjecia', f.id);
    await A.usun('zajecia', id);
  }

  function zabezpieczPamiec() {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
  }

  window.Archiwum = {
    zapisz: A.zapisz, pobierz: A.pobierz, wszystkie: A.wszystkie, wg: A.wg, usun: A.usun,
    noweId: noweId, kompresuj: kompresuj, eksport: eksport, usunZajecia: usunZajecia,
    zabezpieczPamiec: zabezpieczPamiec, opisNapiecia: opisNapiecia, _test: { zip: zip, crc32: crc32 }
  };
})();
