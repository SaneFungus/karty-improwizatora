// Karty Improwizatora – główna logika (karty, tryb sceny, grupa, archiwum, druk).
(function () {
  'use strict';

  // ---------- talie kart ----------
  // Każda talia to osobny plik w dane/talie/ (dopisuje się do window.TALIE).
  // KARTY i KATEGORIE to zawsze bieżąca talia; karta pamięta, z której talii jest (k.talia).
  var TALIE = (window.TALIE || []).filter(function (t) { return t && t.karty && t.karty.length; });
  TALIE.forEach(function (t) { t.karty.forEach(function (k) { k.talia = t.id; }); });
  function znajdzTalie(id) { return TALIE.find(function (t) { return t.id === id; }); }
  var biezaca, KARTY, KATEGORIE;
  function ustawTalie(id) {
    biezaca = znajdzTalie(id) || TALIE[0];
    KARTY = biezaca.karty;
    KATEGORIE = biezaca.kategorie || {};
  }
  function nazwaKategorii(k) {
    var t = znajdzTalie(k.talia) || biezaca;
    return (t.kategorie || {})[k.kategoria] || k.kategoria || '';
  }
  function nazwaTalii(k) { var t = znajdzTalie(k.talia); return t ? t.nazwa : ''; }
  function klucz(k) { return k.talia + ':' + k.id; }
  ustawTalie(czytaj('talia', null));

  // ---------- pomocnicze ----------
  function $(id) { return document.getElementById(id); }
  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (z) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[z];
    });
  }
  function czytaj(klucz, domyslnie) {
    try { var v = localStorage.getItem('ki_' + klucz); return v == null ? domyslnie : JSON.parse(v); } catch (e) { return domyslnie; }
  }
  function zapamietaj(klucz, wartosc) { localStorage.setItem('ki_' + klucz, JSON.stringify(wartosc)); }
  function losowy(tab) { return tab[Math.floor(Math.random() * tab.length)]; }
  function tasuj(tab) {
    var a = tab.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  // Bez podanej talii szuka w bieżącej.
  function karta(id, taliaId) {
    var t = taliaId ? znajdzTalie(taliaId) : biezaca;
    return t ? t.karty.find(function (k) { return k.id === id; }) : undefined;
  }
  function dzis() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function dataPL(iso) {
    var c = iso.split('-'); return c[2] + '.' + c[1] + '.' + c[0];
  }

  var toastCzas;
  function toast(tekst, ms) {
    var t = $('toast');
    t.textContent = tekst; t.classList.add('widoczny');
    clearTimeout(toastCzas);
    toastCzas = setTimeout(function () { t.classList.remove('widoczny'); }, ms || 2500);
  }

  function pokazOkno(el) { el.hidden = false; document.body.style.overflow = 'hidden'; }
  function ukryjOkno(el) {
    el.hidden = true;
    if (document.querySelectorAll('.okno:not([hidden])').length === 0 && $('scena').hidden) document.body.style.overflow = '';
  }
  document.addEventListener('click', function (e) {
    var okno = e.target.closest('.okno');
    if (!okno) return;
    if (e.target === okno || e.target.closest('[data-zamknij]')) ukryjOkno(okno);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var otwarte = document.querySelectorAll('.okno:not([hidden])');
    if (otwarte.length) ukryjOkno(otwarte[otwarte.length - 1]);
  });

  // ---------- motyw ----------
  function ustawMotyw(m) {
    if (m) document.documentElement.setAttribute('data-motyw', m); else document.documentElement.removeAttribute('data-motyw');
    var ciemny = m ? m === 'ciemny' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    $('przyciskMotyw').innerHTML = Ikony.svg(ciemny ? 'slonce' : 'ksiezyc');
  }
  $('przyciskMotyw').addEventListener('click', function () {
    var ciemny = document.documentElement.getAttribute('data-motyw') === 'ciemny' ||
      (!document.documentElement.getAttribute('data-motyw') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    var m = ciemny ? 'jasny' : 'ciemny';
    zapamietaj('motyw', m); ustawMotyw(m);
  });

  // ---------- nawigacja ----------
  function pokazWidok(nazwa) {
    document.querySelectorAll('.widok').forEach(function (w) { w.classList.toggle('aktywny', w.id === 'widok-' + nazwa); });
    document.querySelectorAll('.nawigacja button').forEach(function (b) { b.classList.toggle('aktywny', b.dataset.widok === nazwa); });
    if (nazwa === 'archiwum') renderujArchiwum();
    window.scrollTo(0, 0);
  }
  document.querySelectorAll('.nawigacja button').forEach(function (b) {
    b.addEventListener('click', function () { pokazWidok(b.dataset.widok); });
  });

  // ================= KARTY =================
  // Ulubione zapisane jako "talia:id"; stare wpisy (samo id) pochodzą z talii Stanisławskiego.
  var stan = {
    kategoria: 'all', szukaj: '',
    ulubione: czytaj('ulubione', []).map(function (x) { return x.indexOf(':') < 0 ? 'stanislawski:' + x : x; })
  };
  function ulubiona(k) { return stan.ulubione.indexOf(klucz(k)) >= 0; }

  function renderujTalie() {
    $('talie').hidden = TALIE.length < 2;
    $('talie').innerHTML = TALIE.map(function (t) {
      return '<button data-talia="' + esc(t.id) + '" class="' + (t === biezaca ? 'aktywny' : '') + '">' + esc(t.nazwa) + '</button>';
    }).join('');
    $('naglowekTalia').textContent = biezaca.nazwa;
    $('grupaEtykieta').textContent = TALIE.length < 2 ? 'Karty z kategorii' : 'Karty z talii ' + biezaca.nazwa + ', kategoria';
  }
  $('talie').addEventListener('click', function (e) {
    var b = e.target.closest('[data-talia]'); if (!b || b.dataset.talia === biezaca.id) return;
    ustawTalie(b.dataset.talia);
    zapamietaj('talia', biezaca.id);
    stan.kategoria = 'all';
    renderujTalie(); renderujFiltry(); renderujKarty(); renderujKategorieGrupy();
    toast('Talia: ' + biezaca.nazwa);
  });

  function renderujFiltry() {
    var f = [['all', 'Wszystkie (' + KARTY.length + ')']];
    var kategorie = Object.keys(KATEGORIE);
    if (kategorie.length > 1) kategorie.forEach(function (k) { f.push([k, KATEGORIE[k]]); });
    f.push(['ulubione', '★ Ulubione (' + KARTY.filter(ulubiona).length + ')']);
    $('filtry').innerHTML = f.map(function (p) {
      return '<button data-kat="' + p[0] + '" class="' + (stan.kategoria === p[0] ? 'aktywny' : '') + '">' + esc(p[1]) + '</button>';
    }).join('');
  }
  $('filtry').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    stan.kategoria = b.dataset.kat; renderujFiltry(); renderujKarty();
  });

  function podswietl(tekst, q) {
    var t = esc(tekst);
    if (!q) return t;
    var wzor = esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return t.replace(new RegExp('(' + wzor + ')', 'gi'), '<mark>$1</mark>');
  }

  function przefiltrowane() {
    var q = stan.szukaj.trim().toLowerCase();
    return KARTY.filter(function (k) {
      if (stan.kategoria === 'ulubione' && !ulubiona(k)) return false;
      if (stan.kategoria !== 'all' && stan.kategoria !== 'ulubione' && k.kategoria !== stan.kategoria) return false;
      if (!q) return true;
      var pola = [k.tytul, k.podtytul, k.podpis].concat(k.zachowania, (k.przed || []).concat(k.po || []).map(function (s) { return s.tekst; }));
      return pola.some(function (z) { return z && z.toLowerCase().indexOf(q) >= 0; });
    });
  }

  function renderujKarty() {
    var q = stan.szukaj.trim().toLowerCase();
    var lista = przefiltrowane();
    $('licznik').textContent = 'Widać ' + lista.length + ' z ' + KARTY.length + ' kart';
    $('pusto').hidden = lista.length > 0;
    $('siatkaKart').innerHTML = lista.map(function (k) {
      var pokaz = k.zachowania;
      if (q) {
        var pasujace = k.zachowania.filter(function (z) { return z.toLowerCase().indexOf(q) >= 0; });
        if (pasujace.length) pokaz = pasujace;
      }
      var ul = ulubiona(k);
      return '<article class="karta kat-' + k.kategoria + '" data-id="' + k.id + '" tabindex="0">' +
        '<span class="etykieta">' + esc(nazwaKategorii(k)) + '</span>' +
        '<h3>' + podswietl(k.tytul, q) + '</h3>' +
        '<button class="gwiazdka' + (ul ? ' wl' : '') + '" data-ulubiona="' + esc(klucz(k)) + '" aria-label="' +
        (ul ? 'Usuń z ulubionych' : 'Dodaj do ulubionych') + '">' + Ikony.svg('gwiazda') + '</button>' +
        '<ul>' + pokaz.slice(0, 5).map(function (z) { return '<li>' + podswietl(z, q) + '</li>'; }).join('') + '</ul>' +
        '<div class="stopka">' + k.zachowania.length + ' zachowań · otwórz kartę</div></article>';
    }).join('');
  }

  $('siatkaKart').addEventListener('click', function (e) {
    var g = e.target.closest('[data-ulubiona]');
    if (g) {
      var id = g.dataset.ulubiona, i = stan.ulubione.indexOf(id);
      if (i < 0) { stan.ulubione.push(id); toast('Dodano do ulubionych'); } else { stan.ulubione.splice(i, 1); toast('Usunięto z ulubionych'); }
      zapamietaj('ulubione', stan.ulubione); renderujFiltry(); renderujKarty();
      return;
    }
    var a = e.target.closest('.karta');
    if (a) otworzKarte(a.dataset.id);
  });
  $('siatkaKart').addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.classList.contains('karta')) otworzKarte(e.target.dataset.id);
  });
  $('poleSzukaj').addEventListener('input', function (e) { stan.szukaj = e.target.value; renderujKarty(); });
  $('wyczyscFiltry').addEventListener('click', function () {
    stan.szukaj = ''; $('poleSzukaj').value = ''; stan.kategoria = 'all'; renderujFiltry(); renderujKarty();
  });

  // ---------- okno karty ----------
  var okno = { karta: null, zachowania: [], impulsy: false };

  // Cała karta Stanisławskiego ma podtytuł-polecenie ("Aby mieć WYSOKI STATUS"); inne talie – sam tytuł.
  function tytulKarty(k, impulsy) { return impulsy ? k.tytul : (k.podtytul || k.tytul); }
  function sekcjeHtml(sekcje) {
    if (!sekcje || !sekcje.length) return '';
    return '<dl class="sekcje-karty">' + sekcje.map(function (s) {
      return '<dt>' + esc(s.nazwa) + '</dt><dd>' + esc(s.tekst) + '</dd>';
    }).join('') + '</dl>';
  }
  function sekcjeTekst(sekcje) {
    return (sekcje || []).map(function (s) { return s.nazwa + ': ' + s.tekst; });
  }

  function otworzKarte(id, impulsy) {
    var k = karta(id); if (!k) return;
    okno.karta = k;
    okno.impulsy = !!impulsy;
    okno.zachowania = impulsy ? tasuj(k.zachowania).slice(0, 3) : k.zachowania.slice();
    var tresc = $('oknoKarty').querySelector('.okno-tresc');
    tresc.className = 'okno-tresc kat-' + k.kategoria;
    $('oknoKategoria').textContent = (impulsy ? '3 impulsy · ' : '') + nazwaKategorii(k);
    $('oknoTytul').textContent = tytulKarty(k, impulsy);
    $('oknoPodpis').textContent = k.podpis || '';
    $('oknoPodpis').hidden = !k.podpis;
    // pola karty (np. funkcja, filtr) tylko przy całej karcie; 3 impulsy to sama lista
    $('oknoPrzed').innerHTML = impulsy ? '' : sekcjeHtml(k.przed);
    $('oknoPo').innerHTML = impulsy ? '' : sekcjeHtml(k.po);
    var lista = $('oknoLista');
    lista.className = 'lista-zachowan' + (impulsy ? ' impulsy' : '');
    lista.innerHTML = okno.zachowania.map(function (z) { return '<li>' + esc(z) + '</li>'; }).join('');
    $('oknoImpulsy').innerHTML = Ikony.svg('iskry') + (impulsy ? 'Inne 3 impulsy' : '3 impulsy');
    pokazOkno($('oknoKarty'));
    tresc.scrollTop = 0;
  }
  $('oknoLista').addEventListener('click', function (e) {
    var li = e.target.closest('li'); if (li) li.classList.toggle('zaznaczone');
  });
  $('oknoImpulsy').addEventListener('click', function () { otworzKarte(okno.karta.id, true); });
  $('oknoNastepna').addEventListener('click', function () {
    var inne = KARTY.filter(function (k) { return k !== okno.karta; });
    otworzKarte(losowy(inne).id, okno.impulsy);
  });
  $('oknoKopiuj').addEventListener('click', function () {
    var k = okno.karta, czesci = [tytulKarty(k, okno.impulsy) + (k.podpis ? ' (' + k.podpis + ')' : '')];
    if (!okno.impulsy && k.przed && k.przed.length) czesci.push(sekcjeTekst(k.przed).join('\n'));
    czesci.push(okno.zachowania.map(function (z) { return '• ' + z; }).join('\n'));
    if (!okno.impulsy && k.po && k.po.length) czesci.push(sekcjeTekst(k.po).join('\n'));
    kopiuj(czesci.join('\n\n'));
  });
  $('oknoDrukuj').addEventListener('click', function () {
    drukuj(blokiKarty(okno.karta, okno.zachowania, okno.impulsy));
  });
  $('oknoScena').addEventListener('click', function () {
    ukryjOkno($('oknoKarty'));
    zacznijScene([{ gracz: '', kartaId: okno.karta.id, talia: okno.karta.talia, zachowania: okno.zachowania, impulsy: okno.impulsy }]);
  });
  $('losujKarte').addEventListener('click', function () { otworzKarte(losowy(KARTY).id); });
  $('losujImpulsy').addEventListener('click', function () { otworzKarte(losowy(KARTY).id, true); });
  $('nowaScena').addEventListener('click', function () { zacznijScene([]); });

  function kopiuj(tekst) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(tekst).then(function () { toast('Skopiowano'); }, function () { kopiujStare(tekst); });
    } else kopiujStare(tekst);
  }
  function kopiujStare(tekst) {
    var t = document.createElement('textarea');
    t.value = tekst; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); toast('Skopiowano'); } catch (e) { toast('Nie udało się skopiować'); }
    t.remove();
  }

  // ================= DRUK =================
  var ustDruku = Object.assign({ ciemnosc: 'srednio', tekst: 'sredni', zgodnosc: false }, czytaj('drukarka', {}));
  var ostatnieBloki = null;

  function stopkaWydruku() {
    var d = new Date();
    return d.toLocaleDateString('pl-PL') + ' ' + d.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
  }

  function blokiKarty(k, zachowania, impulsy) {
    var b = [
      { typ: 'maly', tekst: (impulsy ? '3 IMPULSY · ' : '') + nazwaKategorii(k).toUpperCase() },
      { typ: 'tytul', tekst: tytulKarty(k, impulsy) }
    ];
    if (k.podpis) b.push({ typ: 'maly', tekst: k.podpis });
    b.push({ typ: 'linia' });
    if (!impulsy) sekcjeTekst(k.przed).forEach(function (t) { b.push({ typ: 'tekst', tekst: t }); });
    b.push({ typ: 'lista', elementy: zachowania, numerowana: true });
    if (!impulsy) sekcjeTekst(k.po).forEach(function (t) { b.push({ typ: 'tekst', tekst: t }); });
    b.push({ typ: 'odstep', h: 6 });
    b.push({ typ: 'maly', tekst: nazwaTalii(k) + ' · ' + stopkaWydruku() });
    return b;
  }

  function blokiSetupu(setup, sklad) {
    var b = [];
    if (setup && setup.miejsce) b.push({ typ: 'tekst', tekst: 'Gdzie: ' + setup.miejsce });
    if (setup && setup.relacja) b.push({ typ: 'tekst', tekst: etykietaRelacji(setup.liczba || 2) + ': ' + setup.relacja });
    var napiecie = Archiwum.opisNapiecia(setup, sklad);
    if (napiecie) b.push({ typ: 'tekst', tekst: 'Napięcie: ' + napiecie });
    return b;
  }
  function zRola(o) { return o.rola ? ' (' + o.rola + ')' : ''; }

  // Podpis zdjęcia: scena, setup i obsada (kto grał kogo).
  function blokiZdjecia(obraz, zaj, sc, f) {
    var kiedy = new Date(f.czas).toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    var b = [
      { typ: 'maly', tekst: (sc ? 'SCENA ' + sc.nr + ' · ' : '') + (zaj && zaj.nazwa ? zaj.nazwa + ' · ' : '') + kiedy },
      { typ: 'obraz', zrodlo: obraz }
    ];
    if (sc) {
      b = b.concat(blokiSetupu(sc.setup, sc.sklad));
      if (sc.sklad.length) {
        b.push({ typ: 'podtytul', tekst: 'Obsada' });
        b.push({ typ: 'lista', elementy: sc.sklad.map(function (o) { return (o.gracz || 'bez imienia') + zRola(o) + ' – ' + o.karta; }) });
      }
    }
    b.push({ typ: 'odstep', h: 4 });
    b.push({ typ: 'maly', tekst: 'Karty Improwizatora' });
    return b;
  }

  async function drukujZdjecie(f) {
    var sc = f.scenaId ? await Archiwum.pobierz('sceny', f.scenaId) : null;
    var zaj = await Archiwum.pobierz('zajecia', f.zajeciaId);
    var obraz = await createImageBitmap(f.blob);
    await drukuj(blokiZdjecia(obraz, zaj, sc, f));
  }

  function blokiSkladu(sklad, naglowek, setup) {
    var b = [];
    if (naglowek) b.push({ typ: 'maly', tekst: naglowek });
    b = b.concat(blokiSetupu(setup, sklad));
    if (setup && (setup.miejsce || setup.relacja)) b.push({ typ: 'linia' });
    sklad.forEach(function (o, i) {
      var k = karta(o.kartaId, o.talia);
      if (i > 0) b.push({ typ: 'ciecie' });
      if (o.gracz) b.push({ typ: 'podtytul', tekst: o.gracz });
      if (o.rola) b.push({ typ: 'maly', tekst: 'ROLA: ' + o.rola.toUpperCase() });
      b.push({ typ: 'tytul', tekst: k.tytul });
      b.push({ typ: 'lista', elementy: o.zachowania, numerowana: true });
    });
    b.push({ typ: 'odstep', h: 6 });
    b.push({ typ: 'maly', tekst: stopkaWydruku() });
    return b;
  }

  async function drukuj(bloki) {
    ostatnieBloki = bloki;
    var s = Drukarka.stan();
    if (!s.polaczona) {
      otworzDrukarke();
      toast(s.obslugiwane ? 'Najpierw połącz drukarkę' : 'Ta przeglądarka nie obsługuje Bluetooth');
      return;
    }
    try {
      var kanwa = Drukarka.wydruk(bloki, ustDruku.tekst);
      toast('Drukuję…', 60000);
      await Drukarka.drukujKanwe(kanwa, ustDruku, function (p) {
        $('toast').textContent = 'Drukuję… ' + Math.round(p * 100) + '%';
      });
      toast('Wydrukowano');
    } catch (e) {
      toast('Błąd druku: ' + e.message, 5000);
    }
  }

  function odswiezDrukarke(s) {
    s = s || Drukarka.stan();
    var kropka = $('kropkaDrukarki');
    kropka.className = 'kropka' + (s.polaczona ? ' polaczona' : (s.laczy ? ' laczy' : ''));
    $('drukarkaBrak').hidden = s.obslugiwane;
    $('drukarkaStatus').textContent = s.laczy ? 'Łączę…' :
      s.polaczona ? 'Połączono: ' + (s.nazwa || 'drukarka') + (s.drukuje ? ' (drukuje)' : '') : 'Nie połączono';
    $('drukarkaPolacz').innerHTML = Ikony.svg('bluetooth') + (s.polaczona ? 'Rozłącz' : 'Połącz');
    $('drukarkaPolacz').disabled = !s.obslugiwane;
    $('drukarkaWszystkie').hidden = !s.obslugiwane || s.polaczona;
  }
  Drukarka.naZmiane(odswiezDrukarke);

  function otworzDrukarke() {
    $('drukarkaCiemnosc').value = ustDruku.ciemnosc;
    $('drukarkaTekst').value = ustDruku.tekst;
    $('drukarkaZgodnosc').checked = !!ustDruku.zgodnosc;
    $('podgladWydruku').hidden = true;
    odswiezDrukarke();
    pokazOkno($('oknoDrukarki'));
  }
  $('przyciskDrukarka').addEventListener('click', otworzDrukarke);
  ['drukarkaCiemnosc', 'drukarkaTekst', 'drukarkaZgodnosc'].forEach(function (id) {
    $(id).addEventListener('change', function () {
      ustDruku.ciemnosc = $('drukarkaCiemnosc').value;
      ustDruku.tekst = $('drukarkaTekst').value;
      ustDruku.zgodnosc = $('drukarkaZgodnosc').checked;
      zapamietaj('drukarka', ustDruku);
      if (!$('podgladWydruku').hidden) pokazPodglad();
    });
  });
  async function polaczDrukarke(wszystkie) {
    if (Drukarka.stan().polaczona) { Drukarka.rozlacz(); return; }
    try {
      await Drukarka.polacz(wszystkie);
      toast('Drukarka połączona');
    } catch (e) {
      odswiezDrukarke();
      if (e.name !== 'NotFoundError') toast(e.message, 5000); // NotFoundError = zamknięto okno wyboru
    }
  }
  $('drukarkaPolacz').addEventListener('click', function () { polaczDrukarke(false); });
  $('drukarkaWszystkie').addEventListener('click', function () { polaczDrukarke(true); });

  function blokiTestowe() {
    return [
      { typ: 'maly', tekst: 'WYDRUK PRÓBNY' },
      { typ: 'tytul', tekst: 'Karty Improwizatora' },
      { typ: 'linia' },
      { typ: 'tekst', tekst: 'Zażółć gęślą jaźń. ZAŻÓŁĆ GĘŚLĄ JAŹŃ.' },
      { typ: 'lista', elementy: ['Pierwszy punkt listy', 'Drugi, dłuższy punkt, który powinien się ładnie zawinąć do nowej linii'], numerowana: true },
      { typ: 'ciecie' },
      { typ: 'maly', tekst: stopkaWydruku() }
    ];
  }
  $('drukarkaTest').addEventListener('click', function () { drukuj(blokiTestowe()); });
  function pokazPodglad() {
    var p = $('podgladWydruku');
    p.innerHTML = '';
    p.appendChild(Drukarka.podglad(Drukarka.wydruk(ostatnieBloki || blokiTestowe(), ustDruku.tekst)));
    p.hidden = false;
  }
  $('drukarkaPodglad').addEventListener('click', pokazPodglad);

  // ================= ZAJĘCIA I SCENA =================
  async function biezaceZajecia(utworzJesliTrzeba) {
    var id = czytaj('zajecia', null);
    var z = id ? await Archiwum.pobierz('zajecia', id) : null;
    if ((!z || z.data !== dzis()) && utworzJesliTrzeba) z = await noweZajecia();
    return z || null;
  }
  async function noweZajecia(nazwa) {
    var z = { id: Archiwum.noweId('z'), data: dzis(), nazwa: nazwa != null ? nazwa : czytaj('grupa', ''), utworzono: new Date().toISOString() };
    await Archiwum.zapisz('zajecia', z);
    zapamietaj('zajecia', z.id);
    return z;
  }

  var scena = null;      // bieżąca scena (zapisywana w archiwum)
  var minutnik = { sekundy: 120, zostalo: 120, start: null, idzie: false, uplynelo: 0, interwal: null, sygnal: false };
  var blokadaEkranu = null;

  async function zacznijScene(sklad) {
    if (scena) await zakonczScene(true);
    var z = await biezaceZajecia(true);
    var sceny = await Archiwum.wg('sceny', 'zajeciaId', z.id);
    var nr = sceny.reduce(function (m, s) { return Math.max(m, s.nr); }, 0) + 1;
    scena = {
      id: Archiwum.noweId('s'), zajeciaId: z.id, nr: nr, start: new Date().toISOString(), koniec: null,
      minutnik: null, notatka: '', setup: { miejsce: '', relacja: '', napiecie: '', liczba: 0, miejsceZRelacji: false },
      sklad: sklad.map(function (o) { return pozycjaSkladu(o.gracz, karta(o.kartaId, o.talia), o.zachowania, o.impulsy); })
    };
    await zapiszScene();
    scena._zajecia = z;
    scena._zdjec = 0;
    resetMinutnika(czytaj('minutnik', 120));
    renderujScene();
    otworzScene();
  }

  function zapiszScene() {
    var kopia = Object.assign({}, scena);
    delete kopia._zajecia; delete kopia._zdjec;
    kopia.sklad = scena.sklad.map(function (o) {
      var c = Object.assign({}, o); delete c.zachowania; return c;
    });
    return Archiwum.zapisz('sceny', kopia);
  }

  function pozycjaSkladu(gracz, k, zachowania, impulsy) {
    return {
      gracz: gracz || '', talia: k.talia, kartaId: k.id, karta: k.tytul, kategoria: k.kategoria,
      impulsy: impulsy ? zachowania.slice() : [], calaKarta: !impulsy, zachowania: zachowania.slice()
    };
  }

  function renderujScene() {
    var z = scena._zajecia;
    $('scenaInfo').textContent = 'Scena ' + scena.nr + ' · ' + (z.nazwa ? z.nazwa + ' · ' : '') + dataPL(z.data);
    renderujSetup();
    $('scenaKarty').className = 'scena-karty' + (scena.sklad.length > 1 ? ' wiele' : '');
    $('scenaKarty').innerHTML = scena.sklad.map(function (o, i) {
      return '<div class="scena-karta kat-' + o.kategoria + '">' +
        '<div class="scena-karta-gora">' +
        '<input class="aktor" data-i="' + i + '" value="' + esc(o.gracz) + '" placeholder="Kto gra? (imię)" autocomplete="off">' +
        '<button class="mini" data-zmien="' + i + '" aria-label="Inna karta" title="Inna karta">' + Ikony.svg('losuj') + '</button>' +
        '<button class="mini" data-usun="' + i + '" aria-label="Usuń postać" title="Usuń postać">' + Ikony.svg('x') + '</button>' +
        '</div>' +
        (o.rola || o.napiecie ? '<div class="rola">' + esc([o.rola, o.napiecie ? 'napięcie' : ''].filter(Boolean).join(' · ')) + '</div>' : '') +
        '<h3>' + esc(o.karta) + '</h3>' +
        '<ol>' + o.zachowania.map(function (z) { return '<li>' + esc(z) + '</li>'; }).join('') + '</ol></div>';
    }).join('') +
      '<button class="dodaj-postac" id="dodajPostac">' + Ikony.svg('plus') + 'Dodaj postać</button>';
    $('scenaLiczbaZdjec').textContent = scena._zdjec ? '(' + scena._zdjec + ')' : '';
  }

  // ---------- setup sceny: gdzie i kim są dla siebie ----------
  // Losowanie zależy od liczby osób w obsadzie (dane/setup.js):
  // 1 osoba – sytuacja solo, 2 – relacja pary, 3 – trójkąt, 4+ – grupa i napięcie między dwiema osobami.
  // Role z relacji trafiają do postaci (o.rola), napięcie oznacza dwie postaci (o.napiecie).
  var SETUP = window.SETUP || {};
  function etykietaRelacji(n) { return n === 1 ? 'Sytuacja' : n >= 4 ? 'Kim są' : 'Kim są dla siebie'; }
  function renderujSetup() {
    var s = scena.setup, n = scena.sklad.length;
    function wiersz(pole, etykieta, wartosc, uwaga, info) {
      return '<div class="setup-wiersz"><span class="setup-etykieta">' + etykieta + '</span>' +
        '<span class="setup-wartosc' + (wartosc ? '' : ' puste') + '">' + esc(wartosc || '—') +
        (uwaga ? '<span class="setup-uwaga">' + esc(uwaga) + '</span>' : '') +
        (info ? '<span class="setup-info">' + esc(info) + '</span>' : '') + '</span>' +
        '<button class="mini" data-setup="' + pole + '" aria-label="Losuj: ' + etykieta + '" title="Losuj">' + Ikony.svg('losuj') + '</button></div>';
    }
    if (!s.miejsce && !s.relacja) {
      $('scenaSetup').innerHTML = !n ? '<p class="setup-pusty">Dodaj postaci – losowanie miejsca i relacji dopasuje się do ich liczby.</p>' : '<button class="przycisk akcent szeroki" data-setup="oba">' + Ikony.svg('iskry') +
        'Losuj setup dla ' + n + (n === 1 ? ' osoby' : ' osób') + '</button>';
      return;
    }
    var nieaktualne = s.relacja && s.liczba && s.liczba !== n ? 'Obsada się zmieniła – wylosuj jeszcze raz' : '';
    var napiecie = Archiwum.opisNapiecia(s, scena.sklad);
    $('scenaSetup').innerHTML = wiersz('miejsce', 'Gdzie', s.miejsce, '', s.miejsceZRelacji ? 'wynika z relacji' : '') +
      wiersz('relacja', etykietaRelacji(s.liczba || n), s.relacja, nieaktualne) +
      (napiecie ? wiersz('napiecie', 'Napięcie', napiecie) : '');
  }
  function losujInne(lista, obecne) {
    var inne = lista.filter(function (x) { return x !== obecne; });
    return losowy(inne.length ? inne : lista);
  }
  function tekst(x) { return typeof x === 'string' ? x : x.t; }
  function losujMiejsce(n, obecne) {
    var pasuja = (SETUP.miejsca || []).filter(function (m) {
      return (!m.min || n >= m.min) && (!m.max || n <= m.max);
    }).map(tekst);
    return losujInne(pasuja.length ? pasuja : (SETUP.miejsca || []).map(tekst), obecne);
  }
  function losujNapiecie() {
    var s = scena.setup, n = scena.sklad.length, poprzednie = s.napiecie;
    scena.sklad.forEach(function (o) { delete o.napiecie; });
    s.napiecie = '';
    if (n < 4) return;
    s.napiecie = losujInne(SETUP.napiecia || [], poprzednie);
    tasuj(scena.sklad).slice(0, 2).forEach(function (o) { o.napiecie = true; });
  }
  // Zwraca wylosowaną pozycję; jej pole miejsce (jeśli jest) wyznacza miejsce sceny.
  function losujRelacje() {
    var s = scena.setup, n = scena.sklad.length;
    scena.sklad.forEach(function (o) { delete o.rola; });
    s.liczba = n;
    var lista = n <= 1 ? SETUP.solo : n === 2 ? SETUP.pary : n === 3 ? SETUP.trojki : SETUP.grupy;
    lista = (lista || []).map(function (x) { return typeof x === 'string' ? { t: x } : x; });
    var inne = lista.filter(function (x) { return x.t !== s.relacja; });
    var r = losowy(inne.length ? inne : lista);
    s.relacja = r.t;
    losujNapiecie();
    if (r.role) {
      var role = tasuj(r.role);
      scena.sklad.forEach(function (o, i) { o.rola = role[i]; });
    }
    return r;
  }
  $('scenaSetup').addEventListener('click', function (e) {
    var b = e.target.closest('[data-setup]'); if (!b) return;
    var co = b.dataset.setup, s = scena.setup;
    if (co === 'oba' || co === 'relacja') {
      var r = losujRelacje();
      if (r.miejsce) { s.miejsce = r.miejsce; s.miejsceZRelacji = true; }
      else if (co === 'oba' || s.miejsceZRelacji) { s.miejsce = losujMiejsce(scena.sklad.length, s.miejsce); s.miejsceZRelacji = false; }
    }
    if (co === 'miejsce') { s.miejsce = losujMiejsce(scena.sklad.length, s.miejsce); s.miejsceZRelacji = false; }
    if (co === 'napiecie') losujNapiecie();
    renderujScene();
    zapiszScene();
  });

  // ---------- obsada: aktorzy, zmiana i dodawanie postaci ----------
  $('scenaKarty').addEventListener('input', function (e) {
    if (e.target.classList.contains('aktor')) scena.sklad[+e.target.dataset.i].gracz = e.target.value;
  });
  $('scenaKarty').addEventListener('change', function (e) {
    if (e.target.classList.contains('aktor')) {
      scena.sklad[+e.target.dataset.i].gracz = e.target.value.trim();
      zapiszScene();
    }
  });
  $('scenaKarty').addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.classList.contains('aktor')) e.target.blur();
  });
  $('scenaKarty').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.id === 'dodajPostac') {
      var zajete = scena.sklad.map(function (o) { return o.talia + ':' + o.kartaId; });
      var wolne = KARTY.filter(function (k) { return zajete.indexOf(klucz(k)) < 0; });
      var k = losowy(wolne.length ? wolne : KARTY);
      scena.sklad.push(pozycjaSkladu('', k, tasuj(k.zachowania).slice(0, 3), true));
      renderujScene(); zapiszScene();
      var pola = $('scenaKarty').querySelectorAll('.aktor');
      pola[pola.length - 1].focus();
    } else if (b.dataset.zmien) {
      var i = +b.dataset.zmien, o = scena.sklad[i];
      var nowa = losujInne(KARTY, karta(o.kartaId, o.talia));
      var impulsy = !o.calaKarta;
      scena.sklad[i] = Object.assign(pozycjaSkladu(o.gracz, nowa, impulsy ? tasuj(nowa.zachowania).slice(0, 3) : nowa.zachowania, impulsy),
        { rola: o.rola, napiecie: o.napiecie });
      renderujScene(); zapiszScene();
    } else if (b.dataset.usun) {
      scena.sklad.splice(+b.dataset.usun, 1);
      renderujScene(); zapiszScene();
    }
  });

  function otworzScene() {
    $('scena').hidden = false; $('wrocDoSceny').hidden = true;
    document.body.style.overflow = 'hidden';
    trzymajEkran();
  }
  function schowajScene() {
    $('scena').hidden = true; $('wrocDoSceny').hidden = !scena;
    document.body.style.overflow = '';
  }
  $('scenaZminimalizuj').addEventListener('click', schowajScene);
  $('wrocDoSceny').addEventListener('click', otworzScene);

  async function zakonczScene(cicho) {
    if (!scena) return;
    zatrzymajMinutnik();
    scena.koniec = new Date().toISOString();
    scena.minutnik = minutnik.sekundy;
    await zapiszScene();
    var nr = scena.nr;
    scena = null;
    schowajScene();
    puscEkran();
    if (!cicho) toast('Scena ' + nr + ' zapisana w archiwum');
  }
  $('scenaKoniec').addEventListener('click', function () { zakonczScene(false); });

  $('scenaNotatka').addEventListener('click', async function () {
    var t = window.prompt('Notatka do sceny ' + scena.nr + ':', scena.notatka || '');
    if (t === null) return;
    scena.notatka = t.trim();
    await zapiszScene();
    toast('Notatka zapisana');
  });
  function drukujKartySceny() {
    drukuj(blokiSkladu(scena.sklad.map(function (o) {
      return { gracz: o.gracz, talia: o.talia, kartaId: o.kartaId, zachowania: o.zachowania, rola: o.rola, napiecie: o.napiecie };
    }), 'SCENA ' + scena.nr, scena.setup));
  }
  $('scenaDrukuj').addEventListener('click', async function () {
    var fotki = await Archiwum.wg('zdjecia', 'scenaId', scena.id);
    if (!fotki.length) { drukujKartySceny(); return; }
    var ostatnie = fotki.sort(function (a, b) { return a.czas < b.czas ? 1 : -1; })[0];
    wybor('Co wydrukować?', [
      ['Ostatnie zdjęcie z podpisem i obsadą', function () { drukujZdjecie(ostatnie); }],
      ['Karty postaci ze sceny', drukujKartySceny]
    ]);
  });

  // małe okno z kilkoma przyciskami do wyboru
  function wybor(tytul, opcje) {
    var o = document.createElement('div');
    o.className = 'okno';
    o.innerHTML = '<div class="okno-tresc"><div class="okno-gora"><h2>' + esc(tytul) + '</h2>' +
      '<button class="przycisk-ikona" data-zamknij aria-label="Zamknij">' + Ikony.svg('x') + '</button></div>' +
      '<div class="lista-wyboru">' + opcje.map(function (op, i) {
        return '<button class="przycisk szeroki" data-wybor="' + i + '">' + esc(op[0]) + '</button>';
      }).join('') + '</div></div>';
    o.style.zIndex = 45;
    document.body.appendChild(o);
    o.addEventListener('click', function (e) {
      var b = e.target.closest('[data-wybor]');
      if (b) { o.remove(); opcje[+b.dataset.wybor][1](); return; }
      if (e.target === o || e.target.closest('[data-zamknij]')) o.remove();
    });
  }

  // zdjęcia
  var celZdjecia = null; // { zajeciaId, scenaId }
  $('scenaZdjecie').addEventListener('click', function () {
    celZdjecia = { zajeciaId: scena.zajeciaId, scenaId: scena.id };
    $('poleAparat').value = '';
    $('poleAparat').click();
  });
  $('poleAparat').addEventListener('change', async function (e) {
    var plik = e.target.files && e.target.files[0];
    if (!plik || !celZdjecia) return;
    toast('Zapisuję zdjęcie…', 10000);
    try {
      var wynik = await Archiwum.kompresuj(plik);
      var poprzednie = celZdjecia.scenaId
        ? await Archiwum.wg('zdjecia', 'scenaId', celZdjecia.scenaId)
        : (await Archiwum.wg('zdjecia', 'zajeciaId', celZdjecia.zajeciaId)).filter(function (f) { return !f.scenaId; });
      await Archiwum.zapisz('zdjecia', {
        id: Archiwum.noweId('f'), zajeciaId: celZdjecia.zajeciaId, scenaId: celZdjecia.scenaId,
        nrZdjecia: poprzednie.length + 1, czas: new Date().toISOString(),
        blob: wynik.blob, szer: wynik.szer, wys: wynik.wys
      });
      Archiwum.zabezpieczPamiec();
      if (scena && scena.id === celZdjecia.scenaId) { scena._zdjec = poprzednie.length + 1; renderujScene(); }
      if ($('widok-archiwum').classList.contains('aktywny')) renderujArchiwum();
      toast('Zdjęcie zapisane (' + Math.round(wynik.blob.size / 1024) + ' KB)');
    } catch (err) {
      toast('Nie udało się zapisać zdjęcia: ' + err.message, 5000);
    }
  });

  // ---------- minutnik ----------
  var PRESETY = [30, 60, 120, 180, 300];
  function format(s) {
    var ujemne = s < 0; s = Math.abs(Math.round(s));
    return (ujemne ? '+' : '') + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function renderujMinutnik() {
    var el = $('minutnikCzas');
    el.textContent = format(minutnik.zostalo);
    el.classList.toggle('koniec', minutnik.zostalo <= 0 && minutnik.idzie);
    $('minutnikStart').innerHTML = Ikony.svg(minutnik.idzie ? 'pauza' : 'graj') + (minutnik.idzie ? 'Pauza' : 'Start');
    $('minutnikPresety').innerHTML = PRESETY.map(function (p) {
      return '<button data-s="' + p + '" class="' + (p === minutnik.sekundy ? 'aktywny' : '') + '">' +
        (p < 60 ? p + 's' : (p / 60) + ' min') + '</button>';
    }).join('');
  }
  function resetMinutnika(sekundy) {
    zatrzymajMinutnik();
    if (sekundy) minutnik.sekundy = sekundy;
    minutnik.zostalo = minutnik.sekundy; minutnik.uplynelo = 0; minutnik.sygnal = false;
    renderujMinutnik();
  }
  function zatrzymajMinutnik() {
    if (minutnik.idzie) minutnik.uplynelo += (Date.now() - minutnik.start) / 1000;
    minutnik.idzie = false; clearInterval(minutnik.interwal);
  }
  function tik() {
    var uplynelo = minutnik.uplynelo + (Date.now() - minutnik.start) / 1000;
    minutnik.zostalo = minutnik.sekundy - uplynelo;
    if (minutnik.zostalo <= 0 && !minutnik.sygnal) { minutnik.sygnal = true; sygnal(); }
    renderujMinutnik();
  }
  $('minutnikStart').addEventListener('click', function () {
    if (minutnik.idzie) { zatrzymajMinutnik(); renderujMinutnik(); return; }
    przygotujDzwiek();
    minutnik.idzie = true; minutnik.start = Date.now();
    minutnik.interwal = setInterval(tik, 250); tik();
  });
  $('minutnikReset').addEventListener('click', function () { resetMinutnika(); });
  $('minutnikPresety').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var s = parseInt(b.dataset.s, 10); zapamietaj('minutnik', s); resetMinutnika(s);
  });

  var dzwiek = null;
  function przygotujDzwiek() {
    try { if (!dzwiek) dzwiek = new (window.AudioContext || window.webkitAudioContext)(); dzwiek.resume(); } catch (e) { dzwiek = null; }
  }
  function sygnal() {
    if (navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 600]);
    if (!dzwiek) return;
    [0, 0.35, 0.7].forEach(function (t, i) {
      var o = dzwiek.createOscillator(), g = dzwiek.createGain();
      o.frequency.value = i === 2 ? 1046 : 880; o.type = 'sine';
      g.gain.setValueAtTime(0.0001, dzwiek.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.4, dzwiek.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, dzwiek.currentTime + t + 0.3);
      o.connect(g).connect(dzwiek.destination);
      o.start(dzwiek.currentTime + t); o.stop(dzwiek.currentTime + t + 0.32);
    });
  }

  // ekran nie gaśnie w trakcie sceny
  async function trzymajEkran() {
    try { if ('wakeLock' in navigator && !blokadaEkranu) blokadaEkranu = await navigator.wakeLock.request('screen'); } catch (e) { blokadaEkranu = null; }
    if (blokadaEkranu) blokadaEkranu.addEventListener('release', function () { blokadaEkranu = null; });
  }
  function puscEkran() { if (blokadaEkranu) { blokadaEkranu.release(); blokadaEkranu = null; } }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && scena && !$('scena').hidden) trzymajEkran();
  });

  // ================= GRUPA =================
  var wynikGrupy = [];

  function renderujKategorieGrupy() {
    var opcje = [['all', 'Wszystkie karty']];
    Object.keys(KATEGORIE).forEach(function (k) { opcje.push([k, KATEGORIE[k]]); });
    opcje.push(['ulubione', 'Ulubione']);
    $('grupaKategoria').innerHTML = opcje.map(function (o) { return '<option value="' + o[0] + '">' + esc(o[1]) + '</option>'; }).join('');
    $('grupaKategoria').value = czytaj('grupaKategoria', 'all');
    if (!$('grupaKategoria').value) $('grupaKategoria').value = 'all'; // kategoria z innej talii
  }

  function graczeZPola() {
    var linie = $('poleImiona').value.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    if (linie.length === 1 && /^\d+$/.test(linie[0])) {
      var n = Math.min(parseInt(linie[0], 10), 40), g = [];
      for (var i = 1; i <= n; i++) g.push('Osoba ' + i);
      return g;
    }
    return linie;
  }

  // Dzieli osoby na sceny po 2 albo 3. Nikt nie zostaje sam:
  // przy dwójkach nieparzysta osoba dołącza do ostatniej pary, przy trójkach reszta tworzy dwójki.
  function rozmiaryScen(n, wielkosc) {
    if (wielkosc === 'auto') wielkosc = n > 10 ? 3 : 2;
    wielkosc = parseInt(wielkosc, 10) || 0;
    if (!wielkosc || n <= wielkosc) return [n];
    var r = [], i;
    if (wielkosc === 2) {
      for (i = 0; i < Math.floor(n / 2); i++) r.push(2);
      if (n % 2) r[r.length - 1] = 3;
    } else {
      var trojek = Math.floor(n / 3), reszta = n % 3;
      if (reszta === 1) { trojek -= 1; reszta = 4; }
      for (i = 0; i < trojek; i++) r.push(3);
      for (i = 0; i < reszta / 2; i++) r.push(2);
    }
    return r;
  }

  var scenyGrupy = [], zagraneSceny = [];

  function losujGrupe() {
    var gracze = graczeZPola();
    if (!gracze.length) { toast('Wpisz imiona albo liczbę osób'); return; }
    var kat = $('grupaKategoria').value, pary = $('grupaPary').checked, impulsy = $('grupaImpulsy').checked;
    var podzial = $('grupaPodzial').value;
    zapamietaj('grupaImiona', $('poleImiona').value); zapamietaj('grupaKategoria', kat); zapamietaj('grupaPodzial', podzial);
    var pula = KARTY.filter(function (k) {
      if (kat === 'all') return true;
      if (kat === 'ulubione') return ulubiona(k);
      return k.kategoria === kat;
    });
    if (!pula.length) { toast('Brak kart w tej kategorii'); return; }
    // pary statusowe zawsze z kart Stanisławskiego, niezależnie od bieżącej talii
    var wysoki = karta('wysoki-status', 'stanislawski'), niski = karta('niski-status', 'stanislawski');
    if (pary && !(wysoki && niski)) { toast('Brak kart statusu'); return; }
    var rozmiary = rozmiaryScen(gracze.length, podzial);
    if (rozmiary.length > 1) gracze = tasuj(gracze); // przy podziale partnerzy są losowi
    var stos = [], wynik = [];
    scenyGrupy = []; zagraneSceny = [];
    var start = 0;
    rozmiary.forEach(function (ile) {
      var scena = [];
      gracze.slice(start, start + ile).forEach(function (g, i) {
        var k;
        if (pary) {
          if (i % 2 === 0) k = losowy([wysoki, niski]); // w trójce trzecia osoba też losowo
          else k = scena[i - 1].kartaId === 'wysoki-status' ? niski : wysoki;
        } else {
          if (!stos.length) stos = tasuj(pula);
          k = stos.pop();
        }
        var o = { gracz: g, talia: k.talia, kartaId: k.id, impulsy: impulsy, zachowania: impulsy ? tasuj(k.zachowania).slice(0, 3) : k.zachowania.slice() };
        scena.push(o); wynik.push(o);
      });
      scenyGrupy.push(scena);
      start += ile;
    });
    wynikGrupy = wynik;
    renderujGrupe();
  }

  function htmlLosu(w) {
    var k = karta(w.kartaId, w.talia);
    var lista = w.impulsy ? '<ol>' + w.zachowania.map(function (z) { return '<li>' + esc(z) + '</li>'; }).join('') + '</ol>' : '';
    return '<div class="los kat-' + k.kategoria + '"><div class="kto">' + esc(w.gracz) + '</div>' +
      '<div class="co">' + esc(k.tytul) + '</div>' + lista + '</div>';
  }

  function renderujGrupe() {
    var podzial = scenyGrupy.length > 1;
    $('wynikGrupy').classList.toggle('podzial', podzial);
    if (podzial) {
      $('wynikGrupy').innerHTML = scenyGrupy.map(function (sc, i) {
        var zagrana = zagraneSceny.indexOf(i) >= 0;
        return '<div class="scena-grupy' + (zagrana ? ' zagrana' : '') + '"><div class="gora-sceny-grupy"><h3>Scena ' + (i + 1) +
          (zagrana ? ' <span class="zagrana">· zagrana</span>' : '') + '</h3>' +
          '<div class="przyciski-sceny-grupy">' +
          '<button class="przycisk" data-druk-sceny="' + i + '" aria-label="Drukuj scenę ' + (i + 1) + '" title="Drukuj tę scenę">' + Ikony.svg('drukarka') + '</button>' +
          '<button class="przycisk glowny" data-scena-grupy="' + i + '">' + Ikony.svg('graj') + 'Zagraj</button></div></div>' +
          '<div class="osoby">' + sc.map(htmlLosu).join('') + '</div></div>';
      }).join('');
    } else {
      $('wynikGrupy').innerHTML = wynikGrupy.map(htmlLosu).join('');
    }
    $('akcjeGrupy').hidden = !wynikGrupy.length;
    $('grupaScena').hidden = podzial;
  }

  $('losujGrupe').addEventListener('click', losujGrupe);
  $('grupaPonow').addEventListener('click', losujGrupe);
  $('grupaPary').addEventListener('change', function () { $('grupaKategoria').disabled = $('grupaPary').checked; });
  $('grupaScena').addEventListener('click', function () { zacznijScene(wynikGrupy); });
  $('wynikGrupy').addEventListener('click', function (e) {
    var d = e.target.closest('[data-druk-sceny]');
    if (d) {
      var nr = parseInt(d.getAttribute('data-druk-sceny'), 10);
      drukuj(blokiSkladu(scenyGrupy[nr], 'Scena ' + (nr + 1))); // tylko druk: bez trybu sceny i bez zapisu w archiwum
      return;
    }
    var b = e.target.closest('[data-scena-grupy]');
    if (!b) return;
    var i = parseInt(b.getAttribute('data-scena-grupy'), 10);
    if (zagraneSceny.indexOf(i) < 0) zagraneSceny.push(i);
    zacznijScene(scenyGrupy[i]);
    renderujGrupe();
  });
  $('grupaDrukuj').addEventListener('click', function () {
    if (scenyGrupy.length < 2) { drukuj(blokiSkladu(wynikGrupy)); return; }
    var b = [];
    scenyGrupy.forEach(function (sc, i) {
      var czesc = blokiSkladu(sc, 'Scena ' + (i + 1));
      if (i > 0) b.push({ typ: 'ciecie' });
      b = b.concat(czesc.slice(0, -2)); // stopka tylko raz, na końcu
    });
    b.push({ typ: 'odstep', h: 6 });
    b.push({ typ: 'maly', tekst: stopkaWydruku() });
    drukuj(b);
  });

  // ================= ARCHIWUM =================
  var urlMiniatur = [];

  async function renderujArchiwum() {
    urlMiniatur.forEach(URL.revokeObjectURL); urlMiniatur = [];
    var biez = await biezaceZajecia(false);
    var jestDzis = biez && biez.data === dzis();
    $('biezaceZajecia').innerHTML = jestDzis
      ? '<p><strong>' + esc(biez.nazwa || 'Bez nazwy') + '</strong> · ' + dataPL(biez.data) + '</p>'
      : '<p class="opis">Brak dzisiejszych zajęć. Utworzą się same przy pierwszej scenie.</p>';
    $('nazwaGrupy').value = jestDzis ? (biez.nazwa || '') : czytaj('grupa', '');

    var zajecia = (await Archiwum.wszystkie('zajecia')).sort(function (a, b) {
      return a.utworzono < b.utworzono ? 1 : -1;
    });
    var html = '';
    if (zajecia.length) {
      html += '<div class="akcje-dol" style="margin:0 0 10px"><button class="przycisk" data-eksport="">' +
        Ikony.svg('pobierz') + 'Eksportuj całe archiwum</button></div>';
    }
    for (var z of zajecia) {
      var sceny = (await Archiwum.wg('sceny', 'zajeciaId', z.id)).sort(function (a, b) { return a.nr - b.nr; });
      var zdj = await Archiwum.wg('zdjecia', 'zajeciaId', z.id);
      var rozmiar = zdj.reduce(function (s, f) { return s + f.blob.size; }, 0);
      html += '<details class="zajecia"' + (biez && z.id === biez.id ? ' open' : '') + '><summary>' +
        '<span class="tytul">' + dataPL(z.data) + ' · ' + esc(z.nazwa || 'Bez nazwy') + '</span>' +
        '<span class="meta">' + sceny.length + ' scen · ' + zdj.length + ' zdj.' +
        (rozmiar ? ' · ' + (rozmiar / 1048576).toFixed(1) + ' MB' : '') + '</span></summary><div class="wnetrze">' +
        '<div class="akcje-dol" style="margin-top:0">' +
        '<button class="przycisk" data-eksport="' + z.id + '">' + Ikony.svg('pobierz') + 'Eksportuj ZIP</button>' +
        '<button class="przycisk niebezpieczny" data-usun-zajecia="' + z.id + '">' + Ikony.svg('kosz') + 'Usuń</button></div>';
      sceny.forEach(function (s) {
        var fotki = zdj.filter(function (f) { return f.scenaId === s.id; });
        html += '<div class="scena-wpis"><div class="naglowek-sceny">Scena ' + s.nr + ' · ' +
          new Date(s.start).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }) +
          (s.koniec ? '' : (scena && scena.id === s.id ? ' <span class="badge">trwa</span>' : ' <span class="badge">bez zakończenia</span>')) + '</div>' +
          (s.setup && (s.setup.miejsce || s.setup.relacja) ? '<div class="sklad">' +
            esc([s.setup.miejsce, s.setup.relacja, Archiwum.opisNapiecia(s.setup, s.sklad)].filter(Boolean).join(' · ')) + '</div>' : '') +
          '<div class="sklad">' + s.sklad.map(function (o) {
            var kto = o.gracz ? o.gracz + zRola(o) : (o.rola || '');
            return (kto ? esc(kto) + ': ' : '') + esc(o.karta) + (o.impulsy && o.impulsy.length ? ' (3 impulsy)' : '');
          }).join(' · ') + '</div>' +
          (s.notatka ? '<div class="notatka">' + esc(s.notatka) + '</div>' : '') +
          miniatury(fotki) + '</div>';
      });
      var luzne = zdj.filter(function (f) { return !f.scenaId; });
      if (luzne.length) html += '<div class="scena-wpis"><div class="naglowek-sceny">Zdjęcia poza sceną</div>' + miniatury(luzne) + '</div>';
      html += '</div></details>';
    }
    if (!zajecia.length) html = '<p class="opis">Archiwum jest puste. Zagraj scenę, żeby zacząć.</p>';
    $('listaZajec').innerHTML = html;
  }

  var zdjeciaWidoczne = {};
  function miniatury(fotki) {
    if (!fotki.length) return '';
    return '<div class="miniatury">' + fotki.map(function (f) {
      var url = URL.createObjectURL(f.blob); urlMiniatur.push(url); zdjeciaWidoczne[f.id] = f;
      return '<button class="miniatura" data-zdjecie="' + f.id + '"><img src="' + url + '" alt="Zdjęcie ' + f.nrZdjecia + '" loading="lazy"><span>' +
        new Date(f.czas).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }) + '</span></button>';
    }).join('') + '</div>';
  }

  $('listaZajec').addEventListener('click', async function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-eksport')) {
      b.disabled = true; toast('Przygotowuję paczkę…', 30000);
      try {
        var w = await Archiwum.eksport(b.dataset.eksport || null);
        var a = document.createElement('a');
        a.href = URL.createObjectURL(w.blob); a.download = w.nazwa;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
        toast('Pobrano ' + w.nazwa + ' (' + w.scen + ' scen, ' + w.zdjec + ' zdjęć)', 4000);
      } catch (err) { toast('Błąd eksportu: ' + err.message, 5000); }
      b.disabled = false;
    } else if (b.dataset.usunZajecia) {
      if (!window.confirm('Usunąć te zajęcia razem ze wszystkimi scenami i zdjęciami? Tego nie da się cofnąć.')) return;
      await Archiwum.usunZajecia(b.dataset.usunZajecia);
      if (czytaj('zajecia', null) === b.dataset.usunZajecia) zapamietaj('zajecia', null);
      toast('Usunięto'); renderujArchiwum();
    } else if (b.dataset.zdjecie) {
      pokazZdjecie(zdjeciaWidoczne[b.dataset.zdjecie]);
    }
  });

  function pokazZdjecie(f) {
    if (!f) return;
    var o = document.createElement('div');
    o.className = 'okno';
    o.setAttribute('data-prywatne', ''); // zdjęcie studentów: tryb recenzenta nie zapisze tekstu
    var url = URL.createObjectURL(f.blob);
    o.innerHTML = '<div class="okno-tresc"><div class="okno-gora"><div><span class="etykieta">Zdjęcie ' + f.nrZdjecia + '</span>' +
      '<h2>' + new Date(f.czas).toLocaleString('pl-PL') + '</h2></div>' +
      '<button class="przycisk-ikona" data-zamknij aria-label="Zamknij">' + Ikony.svg('x') + '</button></div>' +
      '<img src="' + url + '" alt="" style="width:100%;border-radius:12px">' +
      '<p class="opis maly">' + f.szer + '×' + f.wys + ' px · ' + Math.round(f.blob.size / 1024) + ' KB</p>' +
      '<div class="okno-dol"><button class="przycisk glowny" data-drukuj-zdjecie>' + Ikony.svg('drukarka') + 'Drukuj z podpisem</button>' +
      '<button class="przycisk niebezpieczny" data-usun-zdjecie>' + Ikony.svg('kosz') + 'Usuń zdjęcie</button></div></div>';
    document.body.appendChild(o);
    pokazOkno(o);
    var obs = new MutationObserver(function () {
      if (o.hidden) { URL.revokeObjectURL(url); o.remove(); obs.disconnect(); }
    });
    obs.observe(o, { attributes: true, attributeFilter: ['hidden'] });
    o.querySelector('[data-drukuj-zdjecie]').addEventListener('click', function () { drukujZdjecie(f); });
    o.querySelector('[data-usun-zdjecie]').addEventListener('click', async function () {
      if (!window.confirm('Usunąć to zdjęcie? Tego nie da się cofnąć.')) return;
      await Archiwum.usun('zdjecia', f.id);
      ukryjOkno(o); toast('Zdjęcie usunięte'); renderujArchiwum();
    });
  }

  $('nazwaGrupy').addEventListener('change', async function () {
    var nazwa = $('nazwaGrupy').value.trim();
    zapamietaj('grupa', nazwa);
    var z = await biezaceZajecia(false);
    if (z && z.data === dzis()) {
      z.nazwa = nazwa; await Archiwum.zapisz('zajecia', z);
      if (scena && scena.zajeciaId === z.id) { scena._zajecia = z; renderujScene(); }
    }
    renderujArchiwum();
  });
  $('noweZajecia').addEventListener('click', async function () {
    var nazwa = $('nazwaGrupy').value.trim();
    zapamietaj('grupa', nazwa);
    if (scena) await zakonczScene(true);
    await noweZajecia(nazwa);
    toast('Nowe zajęcia: ' + (nazwa || 'bez nazwy'));
    renderujArchiwum();
  });

  // ================= START =================
  Ikony.wstaw();
  ustawMotyw(czytaj('motyw', null));
  renderujTalie();
  renderujFiltry();
  renderujKarty();
  renderujKategorieGrupy();
  $('poleImiona').value = czytaj('grupaImiona', '');
  $('grupaPodzial').value = czytaj('grupaPodzial', '0');
  odswiezDrukarke();

  // ---------- wersja i tryb recenzenta ----------
  // Numer wersji bierzemy z adresu tego skryptu (?v=N, podbija go narzedzia/bump-wersji.py).
  var WERSJA = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=(\d+)/) || [])[1] || '?';
  $('app-version-btn').textContent = 'v' + WERSJA;
  $('app-version-btn').addEventListener('click', function (e) {
    if (e.defaultPrevented) return; // puszczenie palca po przytrzymaniu (tryb recenzenta)
    toast('Karty Improwizatora, wersja ' + WERSJA);
  });

  // Uwagi z testów: przytrzymaj numer wersji 3 s, dopisz ?review=1 do adresu albo Ctrl+Shift+. na komputerze.
  if (window.initReviewerOverlay) {
    window.initReviewerOverlay({
      appName: 'Karty Improwizatora',
      appVersion: WERSJA,
      storagePrefix: 'ki_recenzent',
      triggerSelector: '#app-version-btn',
      privateSelector: '[data-prywatne]',
      bottomOffsetPx: 64, // nad dolną nawigacją (Karty / Grupa / Archiwum)
      getAppContext: function () {
        var aktywny = document.querySelector('.widok.aktywny');
        var naScenie = scena && !$('scena').hidden;
        var okna = Array.prototype.map.call(document.querySelectorAll('.okno:not([hidden])'), function (el) {
          if (el.id === 'oknoKarty' && okno.karta) return 'karta ' + klucz(okno.karta) + (okno.impulsy ? ' (3 impulsy)' : '');
          return el.id || 'okno';
        });
        return {
          view: naScenie ? 'scena' : (aktywny ? aktywny.id.replace('widok-', '') : ''),
          subview: naScenie ? scena.sklad.length + ' os. w obsadzie' : '',
          modals: okna,
          talia: biezaca.id,
          motyw: document.documentElement.getAttribute('data-motyw') || 'systemowy',
          filtr: stan.kategoria !== 'all' ? stan.kategoria : ''
        };
      }
    });
  }

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(function () { /* bez trybu offline */ });
  }
})();
