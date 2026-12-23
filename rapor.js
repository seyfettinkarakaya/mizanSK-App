/* Mizan Cep — rapor hesapları (2.21, sunucu 3.79, K-463). SAF: DOM ve ağ yok; Node'da da çalışır (e-tablo formülleriyle birebir sınama).
 * Girdi sunucunun rapor takımıdır (`r` / `ra`): bu yılın satırları (sb sütunlarıyla), değer tabloları (t), varlık satırları (vr), özet (oz), Bütçe27 (b27);
 * önceki yıllar ayrı parçadır (`y` / `ya`). 2.27 (sunucu 3.86): gelecek yılların bütçe, plan ve ileri taksit satırları `ge`'dedir; `ongoru` bunları cari cari öngörüye çevirir. Hesaplar e-tablo formüllerinin aynısıdır (KademeD, KademeY, MasrafD, EtiketD …): yeni hesap yok, yalnız toplama.
 * Gider satırları eksidir; bütçe satırları artı gelir (rapor veri sayfası gibi). */
(function (kok) {
  var KADEME = ['1 Gelir', '2 Arınma', '3 Vecibe', '4 Masraf', '5 Hasene', '6 Mali', '7 Mülk'];
  var KADEME_AD = ['Gelir', 'Arınma', 'Vecibe', 'Masraf', 'Hasene', 'Mali', 'Mülk'];

  function sayi(v) { return typeof v === 'number' && isFinite(v); }
  function n(v) { return sayi(v) ? v : 0; }
  function ix(sb) { var o = {}; (sb || []).forEach(function (k, i) { o[k] = i; }); return o; }
  function sade(s) { return String(s == null ? '' : s).replace(/^[0-9]+\./, ''); }
  function kno(k) { var m = /^(\d)\s/.exec(String(k || '')); return m ? Number(m[1]) : 0; }
  function tr(a, b) { return String(a).localeCompare(String(b), 'tr'); }
  function topla(L, f) { var s = 0; for (var i = 0; i < L.length; i++) s += f(L[i]); return s; }
  function tekil(L) { var o = {}, r = []; L.forEach(function (x) { if (x !== '' && x != null && !o[x]) { o[x] = 1; r.push(x); } }); return r; }

  /** Takımı hazırlar: sütun indeksi, yıl, ay (Ayar!B2 = son güncellemenin ayı), bu yıl ve geçen yıl satırları. Y: önceki yıllar takımı (yoksa null). */
  function hazirla(R, Yt) {
    var I = ix(R.sb), bug = sayi(R.bugun) ? new Date(Math.round((R.bugun - 25569) * 86400000)) : new Date();
    var yil = Number(R.y) || bug.getUTCFullYear(), a = sayi(R.bugun) ? bug.getUTCMonth() + 1 : 12;
    var Y = Yt && Yt.r ? Yt.r : [], once = String(yil - 1);
    return { R: R, I: I, yil: yil, a: a, bu: R.bu || [], ge: R.ge || [], once: Y.filter(function (r) { return String(r[I['Dönem']]).slice(0, 4) === once; }), eski: Y, yVar: !!(Yt && Yt.r) };
  }
  function ay(H, r) { return Number(String(r[H.I['Dönem']]).slice(4, 6)) || 0; }
  function yilOf(H, r) { return String(r[H.I['Dönem']]).slice(0, 4); }

  // ---------------------------------------------------------------- Kademe (Genel › Kademe)
  /** -> satırlar {kod, no, ad, ger, pln, ys, bt, gy, u, fk, go} (kod: 1..7 kademe, 'K' Kalan, 'H' Hesaplarda kalan) */
  function kademe(H) {
    var I = H.I, D = I['Durum'], K = I['Kademe'], T = I['Tutar'];
    var s = KADEME.map(function (k) {
      var ger = 0, pln = 0, bt = 0, gy = 0;
      H.bu.forEach(function (r) { if (r[K] !== k) return; var d = r[D]; if (d === 'gerçekleşen') ger += n(r[T]); else if (d === 'plan' || d === 'dönemi gelmemiş') pln += n(r[T]); else if (d === 'bütçe') bt += n(r[T]); });
      H.once.forEach(function (r) { if (r[K] === k && r[D] === 'gerçekleşen') gy += n(r[T]); });
      return { ger: ger, pln: pln, ys: ger + pln, bt: bt, gy: gy };
    });
    var top = function (L) { var o = { ger: 0, pln: 0, ys: 0, bt: 0, gy: 0 }; L.forEach(function (x) { Object.keys(o).forEach(function (c) { o[c] += x[c]; }); }); return o; };
    var gel = s[0].ys, out = [];
    s.forEach(function (x, i) { x.kod = i + 1; x.ad = KADEME_AD[i]; out.push(x); if (i === 4) { var k = top(s.slice(0, 5)); k.kod = 'K'; k.ad = 'Kalan'; out.push(k); } });
    var h = top(s); h.kod = 'H'; h.ad = 'Hesaplarda kalan'; out.push(h);
    out.forEach(function (x) {
      x.u = typeof x.kod === 'number' && x.bt > 0 ? Math.abs(x.ys) / x.bt : null;
      x.fk = x.gy === 0 || x.ys * x.gy <= 0 || Math.abs(x.ys / x.gy - 1) > 5 ? null : (x.ys - x.gy) / Math.abs(x.gy);
      x.go = gel ? Math.abs(x.ys) / Math.abs(gel) : null;
    });
    return out;
  }

  // ---------------------------------------------------------------- Ay ay (KademeD, MasrafD)
  /** Satır kümesinin ay ay değeri (j ≤ a gerçekleşen, sonrası plan + dönemi gelmemiş) ve parçaları. isaret: -1 gideri artı gösterir. */
  function ayDizi(H, L, isaret) {
    var I = H.I, D = I['Durum'], T = I['Tutar'], Tr = I['Tür'], o = { ger: 0, O: 0, KK: 0, T: 0, V: 0, pln: 0, bt: 0, m: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }, sg = isaret || 1;
    L.forEach(function (r) {
      var d = r[D], v = n(r[T]) * sg, j = ay(H, r);
      if (d === 'gerçekleşen') { o.ger += v; var t = r[Tr]; if (t === 'Ö') o.O += v; else if (t === 'KK') o.KK += v; else if (t === 'T') o.T += v; else if (t === 'V') o.V += v; if (j >= 1 && j <= H.a) o.m[j - 1] += v; }
      else if (d === 'plan' || d === 'dönemi gelmemiş') { o.pln += v; if (j > H.a && j <= 12) o.m[j - 1] += v; }
      else if (d === 'bütçe') o.bt += n(r[T]);
    });
    o.ort = H.tam ? o.ger / 12 : H.a > 1 ? (o.ger - o.m[H.a - 1]) / (H.a - 1) : o.ger;   // 2.33: H.tam = biten yıl (yıl seçici)
    o.u = o.bt > 0 ? Math.abs(o.ger + o.pln) / o.bt : null;
    return o;
  }
  /** KademeD: kademe ve (iki ve fazla sınıfı olanda) sınıf satırları; Kalan ve Hesaplarda kalan. */
  function kademeAy(H) {
    var I = H.I, K = I['Kademe'], S = I['Sınıf'], out = [], kal = [], hep = [];
    KADEME.forEach(function (k, i) {
      var L = H.bu.filter(function (r) { return r[K] === k; }), sn = tekil(L.map(function (r) { return r[S]; })).sort(tr);
      out.push(Object.assign({ tip: 'kademe', kod: i + 1, ad: KADEME_AD[i] }, ayDizi(H, L)));
      if (sn.length > 1) sn.forEach(function (s) { out.push(Object.assign({ tip: 'sinif', kod: i + 1, ad: sade(s), sinif: s }, ayDizi(H, L.filter(function (r) { return r[S] === s; })))); });
      if (i < 5) kal = kal.concat(L); hep = hep.concat(L);
      if (i === 4) out.push(Object.assign({ tip: 'top', kod: 'K', ad: 'Kalan' }, ayDizi(H, kal)));
    });
    out.push(Object.assign({ tip: 'top', kod: 'H', ad: 'Hesaplarda kalan' }, ayDizi(H, hep)));
    out.forEach(function (x) { if (x.tip === 'top') x.u = null; });
    return out;
  }
  /** Masraf kademesinin carileri bütçesi büyükten küçüğe, sonra harcaması büyükten. */
  function cariSirala(H, L, cariler) {
    var I = H.I, C = I['Cari'], D = I['Durum'], T = I['Tutar'], bt = {}, ger = {};
    L.forEach(function (r) { var c = r[C]; if (r[D] === 'bütçe') bt[c] = (bt[c] || 0) + n(r[T]); else if (r[D] === 'gerçekleşen') ger[c] = (ger[c] || 0) + n(r[T]); });
    return cariler.slice().sort(function (a, b) { return (bt[b] || 0) - (bt[a] || 0) || (ger[a] || 0) - (ger[b] || 0); });
  }
  /** MasrafD: Masraf kademesi sınıf → cari (gider artı); Toplam. kad: kademe adı (varsayılan "4 Masraf"). */
  function masrafAy(H, kad) {
    var I = H.I, K = I['Kademe'], S = I['Sınıf'], C = I['Cari'], k = kad || '4 Masraf', L = H.bu.filter(function (r) { return r[K] === k; }), out = [];
    var sn = tekil(L.map(function (r) { return r[S]; })).sort(tr);
    var cariBlok = function (LL, s) { cariSirala(H, LL, tekil(LL.map(function (r) { return r[C]; }))).forEach(function (c) { out.push(Object.assign({ tip: 'cari', ad: c, cari: c, sinif: s }, ayDizi(H, LL.filter(function (r) { return r[C] === c; }), -1))); }); };
    if (sn.length > 1) sn.forEach(function (s) { var LL = L.filter(function (r) { return r[S] === s; }); out.push(Object.assign({ tip: 'sinif', ad: sade(s), sinif: s }, ayDizi(H, LL, -1))); cariBlok(LL, s); });
    else cariBlok(L, sn[0] || '');
    out.push(Object.assign({ tip: 'top', ad: 'Toplam' }, ayDizi(H, L, -1)));
    out.forEach(function (x) { x.bt = x.bt; });
    return out;
  }
  /**
   * EtiketD: kademenin (varsayılan Masraf) etiketli carileri; carinin en büyük yedi Etiket-1'i, kalanı ve etiketsiz kısmı "diğer". Gider artı; geçen yılın aynı ayları.
   * kad: kademe adı ('4 Masraf', '5 Hasene' …). esik: carinin tutarca etiketli payı en az bu kadar olmalı (varsayılan 0,5; 0 = en az bir etiketli satırı olan her cari).
   */
  function etiketAy(H, kad, esik) {
    var I = H.I, K = I['Kademe'], C = I['Cari'], E = I['Etiket-1'], D = I['Durum'], T = I['Tutar'], S = I['Sınıf'];
    kad = kad || '4 Masraf'; esik = sayi(esik) ? esik : 0.5;
    var L = H.bu.filter(function (r) { return r[K] === kad && r[D] === 'gerçekleşen'; }), O = H.once.filter(function (r) { return r[K] === kad && r[D] === 'gerçekleşen' && ay(H, r) <= H.a; });
    var cu = tekil(L.filter(function (r) { return r[E] !== ''; }).map(function (r) { return r[C]; })).filter(function (c) {
      var t = topla(L, function (r) { return r[C] === c ? n(r[T]) : 0; }), e = topla(L, function (r) { return r[C] === c && r[E] !== '' ? n(r[T]) : 0; });
      return t !== 0 && e / t >= esik;
    });
    var bt = {}; H.bu.forEach(function (r) { if (r[K] === kad && r[D] === 'bütçe') bt[r[C]] = (bt[r[C]] || 0) + n(r[T]); });
    var sinifOf = function (c) { var r = H.bu.filter(function (x) { return x[K] === kad && x[C] === c; })[0]; return r ? r[S] : ''; };
    cu.sort(function (a, b) { return tr(sinifOf(a), sinifOf(b)) || (bt[b] || 0) - (bt[a] || 0) || topla(L, function (r) { return r[C] === a ? n(r[T]) : 0; }) - topla(L, function (r) { return r[C] === b ? n(r[T]) : 0; }); });
    var blok = function (LL, OO) { var d = ayDizi(H, LL, -1); d.gy = -topla(OO, function (r) { return n(r[T]); }); d.fk = d.gy === 0 || d.ger === 0 || Math.abs(d.ger / d.gy - 1) > 5 ? null : d.ger / d.gy - 1; return d; };
    var out = [], tum = [], tumO = [];
    cu.forEach(function (c) {
      var LL = L.filter(function (r) { return r[C] === c; }), OO = O.filter(function (r) { return r[C] === c; }); tum = tum.concat(LL); tumO = tumO.concat(OO);
      out.push(Object.assign({ tip: 'cari', ad: c, cari: c }, blok(LL, OO)));
      var es = tekil(LL.filter(function (r) { return r[E] !== ''; }).map(function (r) { return r[E]; }));
      es.sort(function (a, b) { return topla(LL, function (r) { return r[E] === a ? n(r[T]) : 0; }) - topla(LL, function (r) { return r[E] === b ? n(r[T]) : 0; }); });
      var yedi = es.slice(0, 7), kalan = 0;
      yedi.forEach(function (e) { out.push(Object.assign({ tip: 'etiket', ad: e, cari: c, etiket: e }, blok(LL.filter(function (r) { return r[E] === e; }), OO.filter(function (r) { return r[E] === e; })))); });
      var dg = blok(LL.filter(function (r) { return yedi.indexOf(r[E]) < 0; }), OO.filter(function (r) { return yedi.indexOf(r[E]) < 0; }));
      if (Math.round(Math.abs(dg.ger) + Math.abs(dg.gy) + dg.m.reduce(function (s, v) { return s + Math.abs(v); }, 0)) !== 0 || kalan) out.push(Object.assign({ tip: 'etiket', ad: 'diğer', cari: c, diger: true }, dg));
    });
    if (cu.length) out.unshift(Object.assign({ tip: 'top', ad: 'Etiketli cariler' }, blok(tum, tumO)));
    return out;
  }
  /** Ötekiler: masraf kademesi dışı giderler (değer tablosu `öteki`), Grup → Kalem, ay ay (gider artı). */
  function oteki(H) {
    var T = H.R.t && H.R.t['öteki']; if (!T) return [];
    var b = ix(T.b), yil = function (r) { return Number(String(r[b['Dönem']]).slice(0, 4)) || Number(r[b['Yıl']]); }, ayOf = function (r) { return Number(String(r[b['Dönem']]).slice(4, 6)); };
    var L = T.r.filter(function (r) { return yil(r) === H.yil; }), O = T.r.filter(function (r) { return yil(r) === H.yil - 1 && ayOf(r) <= H.a; });
    var dz = function (LL, OO) {
      var m = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], t = 0; LL.forEach(function (r) { var j = ayOf(r), v = -n(r[b['Tutar']]); t += v; if (j >= 1 && j <= 12) m[j - 1] += v; });
      var gy = -topla(OO, function (r) { return n(r[b['Tutar']]); });
      return { ger: t, gy: gy, m: m, ort: H.a > 1 ? (t - m[H.a - 1]) / (H.a - 1) : t, fk: gy === 0 || t === 0 || Math.abs(t / gy - 1) > 5 ? null : t / gy - 1 };
    };
    var sec = function (LL, k, v) { return LL.filter(function (r) { return r[b[k]] === v; }); }, out = [], ms = masrafAy(H).filter(function (x) { return x.tip === 'top'; })[0];
    var ky = kademeYil(H).filter(function (x) { return x.kod === 4 && x.tip === 'kademe'; })[0];
    var gruplar = tekil(L.concat(O).map(function (r) { return r[b['Grup']]; })).map(function (g) { return { g: g, d: dz(sec(L, 'Grup', g), sec(O, 'Grup', g)) }; });
    gruplar.sort(function (x, y) { return y.d.ger - x.d.ger || y.d.gy - x.d.gy; });
    if (ms) out.push(Object.assign({ tip: 'kademe', ad: 'Masraf' }, { ger: ms.ger, gy: ky ? -ky.fp : 0, m: ms.m, ort: ms.ort }, { fk: ky && ky.fp ? ms.ger / -ky.fp - 1 : null }));
    gruplar.forEach(function (G) {
      var LG = sec(L, 'Grup', G.g), OG = sec(O, 'Grup', G.g); out.push(Object.assign({ tip: 'sinif', ad: G.g }, G.d));
      tekil(LG.concat(OG).map(function (r) { return r[b['Kalem']]; })).map(function (k) { return { k: k, d: dz(sec(LG, 'Kalem', k), sec(OG, 'Kalem', k)) }; })
        .sort(function (x, y) { return y.d.ger - x.d.ger || y.d.gy - x.d.gy; }).forEach(function (K) { out.push(Object.assign({ tip: 'cari', ad: K.k }, K.d)); });
    });
    if (L.length || O.length) {
      var top = Object.assign({ tip: 'top', ad: 'Öteki toplam' }, dz(L, O)); out.push(top);
      if (ms) { var hep = { tip: 'top', ad: 'Masraf ve öteki', ger: top.ger + ms.ger, gy: top.gy + (ky ? -ky.fp : 0), m: top.m.map(function (v, j) { return v + ms.m[j]; }) }; hep.ort = H.a > 1 ? (hep.ger - hep.m[H.a - 1]) / (H.a - 1) : hep.ger; hep.fk = hep.gy ? hep.ger / hep.gy - 1 : null; out.push(hep); }
      var pay = out[out.length - 1].ger; out.forEach(function (x) { x.pay = pay ? x.ger / pay : null; });
    }
    return out;
  }
  /** Masraf ay ay, sınıflara göre (grafik): [{ay, s:[sınıf değerleri], top, bt}] — j ≤ a gerçekleşen, sonrası plan. */
  function masrafAylar(H) {
    var I = H.I, K = I['Kademe'], S = I['Sınıf'], L = H.bu.filter(function (r) { return r[K] === '4 Masraf'; }), sn = tekil(L.map(function (r) { return r[S]; })).sort(tr);
    var bt = topla(L, function (r) { return r[I['Durum']] === 'bütçe' ? n(r[I['Tutar']]) : 0; });
    var d = sn.map(function (s) { return ayDizi(H, L.filter(function (r) { return r[S] === s; }), -1); });
    var gy = ayDizi(H, H.once.filter(function (r) { return r[K] === '4 Masraf'; }).map(function (r) { return r; }), -1);
    var out = []; for (var j = 1; j <= 12; j++) out.push({ ay: j, s: d.map(function (x) { return x.m[j - 1]; }), top: topla(d, function (x) { return x.m[j - 1]; }), gy: gy.m[j - 1] });
    return { siniflar: sn.map(sade), aylar: out, pay: bt / 12, bt: bt };
  }

  // ---------------------------------------------------------------- 2.27: gelecek yıllar (öngörü)
  /** Gelecek yılların satırları (`ge`) cari cari öngörüye çevrilir (TL, tutarın işaretiyle): 1–5. kademede bütçesi olan caride bütçe, yazılı plan (plan + ileri taksit)
   *  bütçeyi aşıyorsa plan; bütçesi olmayan caride ve Mali, Mülk'te yazılı plan. Bütçenin işareti ne olursa olsun büyüklüğü alınır; kur farkı ve devir sayılmaz.
   *  -> {yillar: [eski→yeni], c: {yıl: {cari: değer}}, k: {yıl: [_, k1..k7]}, kad: {cari: kademe}, sn: {cari: sınıf}} */
  function ongoru(H) {
    if (H._og) return H._og;
    var I = H.I, K = I['Kademe'], C = I['Cari'], S = I['Sınıf'], D = I['Durum'], T = I['Tutar'], A = {}, kad = {}, sn = {};
    (H.ge || []).forEach(function (r) {
      var d = r[D], y = yilOf(H, r), b = d === 'bütçe', p = d === 'plan' || d === 'dönemi gelmemiş', c = r[C];
      if (!(b || p) || !c || !/^\d{4}$/.test(y) || Number(y) <= H.yil) return;
      var a = A[y] = A[y] || {}, x = a[c] = a[c] || { b: 0, p: 0 };
      if (b) x.b += n(r[T]); else x.p += n(r[T]); if (!kad[c]) kad[c] = r[K]; if (!sn[c]) sn[c] = r[S];
    });
    var yl = Object.keys(A).sort(), cc = {}, kk = {};
    yl.forEach(function (y) {
      cc[y] = {}; kk[y] = [0, 0, 0, 0, 0, 0, 0, 0];
      Object.keys(A[y]).forEach(function (c) {
        var x = A[y][c], q = kno(kad[c]), s = q === 1 ? 1 : -1, v = q >= 1 && q <= 5 && x.b ? s * Math.max(Math.abs(x.b), s * x.p) : x.p;
        cc[y][c] = v; if (q >= 1 && q <= 7) kk[y][q] += v;
      });
    });
    return (H._og = { yillar: yl, c: cc, k: kk, kad: kad, sn: sn, ham: A });   // 2.33: ham = yıl › cari › { b: bütçe, p: yazılı plan } (öngörünün kaynağı)
  }

  // ---------------------------------------------------------------- Yıllar (KademeY, MasrafY)
  /** KademeY: kademe ve sınıf; bu yıl şimdiye dek (ay ≤ a) ↔ geçen yılın aynı dönemi; yıl sonu (gerçekleşen + plan) ↔ geçen yıl. */
  function kademeYil(H) {
    var I = H.I, K = I['Kademe'], S = I['Sınıf'], D = I['Durum'], T = I['Tutar'], out = [], kal = [[], []], hep = [[], []];
    var hes = function (L, O) {
      var ec = topla(L, function (r) { return r[D] === 'gerçekleşen' && ay(H, r) <= H.a ? n(r[T]) : 0; }), fp = topla(O, function (r) { return r[D] === 'gerçekleşen' && ay(H, r) <= H.a ? n(r[T]) : 0; });
      var ys = topla(L, function (r) { return r[D] === 'gerçekleşen' || r[D] === 'plan' || r[D] === 'dönemi gelmemiş' ? n(r[T]) : 0; }), gy = topla(O, function (r) { return r[D] === 'gerçekleşen' ? n(r[T]) : 0; });
      var fk = function (p, q) { return q === 0 || p * q <= 0 || Math.abs(p / q - 1) > 5 ? null : (p - q) / Math.abs(q); };
      return { ec: ec, fp: fp, d1: ec - fp, f1: fk(ec, fp), ys: ys, gy: gy, d2: ys - gy, f2: fk(ys, gy) };
    };
    KADEME.forEach(function (k, i) {
      var L = H.bu.filter(function (r) { return r[K] === k; }), O = H.once.filter(function (r) { return r[K] === k; });
      out.push(Object.assign({ tip: 'kademe', kod: i + 1, ad: KADEME_AD[i] }, hes(L, O)));
      var sn = tekil(L.map(function (r) { return r[S]; }).concat(O.map(function (r) { return r[S]; }))).sort(tr);
      if (sn.length > 1) sn.forEach(function (s) { out.push(Object.assign({ tip: 'sinif', kod: i + 1, ad: sade(s) }, hes(L.filter(function (r) { return r[S] === s; }), O.filter(function (r) { return r[S] === s; })))); });
      if (i < 5) { kal[0] = kal[0].concat(L); kal[1] = kal[1].concat(O); } hep[0] = hep[0].concat(L); hep[1] = hep[1].concat(O);
      if (i === 4) out.push(Object.assign({ tip: 'top', kod: 'K', ad: 'Kalan' }, hes(kal[0], kal[1])));
    });
    out.push(Object.assign({ tip: 'top', kod: 'H', ad: 'Hesaplarda kalan' }, hes(hep[0], hep[1])));
    return out;
  }
  /** Yıl yıl kademe toplamları (gerçekleşen; bu yıl şimdiye dek). birim: 'tl' | 'usd' | 'altin' (2.25: gram altın; sunucu 3.82). -> {yillar: [..eski→yeni], k: {kademe no: [değer]}} */
  function birimSutun(H, birim) { var I = H.I; return birim === 'usd' ? I['USD'] : birim === 'altin' ? I['Altın'] : birim === 'tlN' && I['TL'] != null ? I['TL'] : I['Tutar']; }   // 2.31: tlN = asıl TL (ölçü çevrilse de)
  function altinVar(H) { return H.I['Altın'] != null; }
  function yillar(H, birim) {
    var I = H.I, K = I['Kademe'], D = I['Durum'], T = birimSutun(H, birim), ys = {}, o = {};
    var ekle = function (r) { if (r[D] !== 'gerçekleşen') return; var k = kno(r[K]); if (!k) return; var y = yilOf(H, r); ys[y] = 1; o[y] = o[y] || [0, 0, 0, 0, 0, 0, 0, 0]; o[y][k] += n(r[T]); };
    H.eski.forEach(ekle); H.bu.forEach(ekle);
    var L = Object.keys(ys).filter(function (y) { return /^\d{4}$/.test(y); }).sort();
    return { yillar: L, d: L.map(function (y) { return o[y]; }) };
  }
  /** 2.33: bir kademenin yıl yıl giden ve gelen parası (gerçekleşen; Mali › Yıl yıl'ın iki yönlü grafiği). giden: eksi satırların toplamı (artı yazılır), gelen: artı satırlar. */
  function yonYil(H, kod, birim) {
    var I = H.I, K = I['Kademe'], D = I['Durum'], T = birimSutun(H, birim), o = {};
    var ekle = function (r) { if (r[D] !== 'gerçekleşen' || kno(r[K]) !== kod) return; var y = yilOf(H, r), v = n(r[T]); if (!/^\d{4}$/.test(y)) return; o[y] = o[y] || { giden: 0, gelen: 0 }; if (v < 0) o[y].giden -= v; else o[y].gelen += v; };
    H.eski.forEach(ekle); H.bu.forEach(ekle);
    var L = Object.keys(o).sort();
    return { yillar: L, d: L.map(function (y) { return o[y]; }) };
  }
  /** MasrafY: Masraf carileri yıl yıl (gider artı, gerçekleşen; bu yıl şimdiye dek ve yıl sonu). son: kaç yıl. */
  /** 2.25: kad (varsayılan '4 Masraf') ve birim ('tl' | 'usd' | 'altin'; yıl sonu sütunu hep TL) seçilebilir; değer gider artı. */
  function masrafYil(H, son, kad, birim) {
    var I = H.I, K = I['Kademe'], C = I['Cari'], S = I['Sınıf'], D = I['Durum'], T = I['Tutar'], B = birimSutun(H, birim || 'tl'), kd = kad || '4 Masraf', y0 = H.yil - (son || 6) + 1, yl = [];
    for (var y = H.yil; y >= y0; y--) yl.push(String(y));
    var o = {}, sn = {}, ys = {};
    var ekle = function (r, buYil) {
      if (r[K] !== kd) return; var c = r[C], y = yilOf(H, r), d = r[D];
      if (d === 'gerçekleşen' && yl.indexOf(y) >= 0) { o[c] = o[c] || {}; o[c][y] = (o[c][y] || 0) - n(r[B]); sn[c] = sn[c] || r[S]; }
      if (buYil && (d === 'gerçekleşen' || d === 'plan' || d === 'dönemi gelmemiş')) { ys[c] = (ys[c] || 0) - n(r[T]); sn[c] = sn[c] || r[S]; }
    };
    H.eski.forEach(function (r) { ekle(r, false); }); H.bu.forEach(function (r) { ekle(r, true); });
    var og = ongoru(H), il = (birim || 'tl') === 'tl' ? og.yillar.slice().reverse() : [];   // 2.27: gelecek yıllar (öngörü, yalnız TL; en yeni önce)
    il.forEach(function (y) { Object.keys(og.c[y]).forEach(function (c) { if (og.kad[c] === kd && !sn[c]) sn[c] = og.sn[c] || ''; }); });
    var cari = cariSirala(H, H.bu.filter(function (r) { return r[K] === kd; }), Object.keys(sn));
    var out = [], sinifler = tekil(cari.map(function (c) { return sn[c]; })).sort(tr);
    var satir = function (ad, cl, tip) { var v = yl.map(function (y) { return topla(cl, function (c) { return (o[c] || {})[y] || 0; }); }); return { tip: tip, ad: ad, cari: tip === 'cari' ? cl[0] : null, v: v, ys: topla(cl, function (c) { return ys[c] || 0; }),
      f: il.map(function (y) { return -topla(cl, function (c) { return og.c[y][c] || 0; }); }) }; };
    if (sinifler.length > 1) sinifler.forEach(function (s) { var cl = cari.filter(function (c) { return sn[c] === s; }); out.push(satir(sade(s), cl, 'sinif')); cl.forEach(function (c) { out.push(satir(c, [c], 'cari')); }); });
    else cari.forEach(function (c) { out.push(satir(c, [c], 'cari')); });   // tek sınıflı kademe (vecibe, hasene): sınıf satırı yok
    out.push(satir('Toplam', cari, 'top'));
    return { yillar: yl, satirlar: out, ileri: il };
  }

  // ---------------------------------------------------------------- Cari
  /** Bütün cariler (bu yıl ve önceki yıllar), kademe ve sınıfıyla; bu yıl harcanan ve bütçe. */
  function cariler(H) {
    var I = H.I, K = I['Kademe'], C = I['Cari'], S = I['Sınıf'], D = I['Durum'], T = I['Tutar'], o = {};
    var ekle = function (r, bu) {
      var c = r[C]; if (!c) return; var x = o[c] || (o[c] = { ad: c, kademe: r[K], sinif: r[S], ger: 0, bt: 0, son: 0, adet: 0 });
      if (bu) { if (r[D] === 'gerçekleşen') x.ger += n(r[T]); else if (r[D] === 'bütçe') x.bt += n(r[T]); x.kademe = r[K]; x.sinif = r[S]; }
      if (r[D] === 'gerçekleşen') { x.adet++; var t = n(r[I['Tarih']]); if (t > x.son) x.son = t; }
    };
    H.eski.forEach(function (r) { ekle(r, false); }); H.bu.forEach(function (r) { ekle(r, true); });
    return Object.keys(o).map(function (k) { return o[k]; }).filter(function (x) { return kno(x.kademe) > 0; })
      .sort(function (a, b) { return kno(a.kademe) - kno(b.kademe) || tr(a.sinif, b.sinif) || b.bt - a.bt || Math.abs(b.ger) - Math.abs(a.ger) || tr(a.ad, b.ad); });
  }
  /** Bir carinin ayrıntısı: bu yıl ay ay (geçen yılla), yıl yıl, Etiket-1 dağılımı, hareketler. */
  function cariDetay(H, ad) {
    var I = H.I, C = I['Cari'], D = I['Durum'], T = I['Tutar'], E = I['Etiket-1'], U = I['USD'];
    var L = H.bu.filter(function (r) { return r[C] === ad; }), O = H.once.filter(function (r) { return r[C] === ad; }), E0 = H.eski.filter(function (r) { return r[C] === ad; });
    var kad = L.length ? L[0][I['Kademe']] : (E0[0] ? E0[0][I['Kademe']] : ''), gider = kno(kad) >= 2 && kno(kad) <= 5, sg = gider ? -1 : 1;
    var bu = ayDizi(H, L, sg), gy = ayDizi(H, O, sg);
    var G = I['Altın'], yy = {}; E0.concat(L).forEach(function (r) { if (r[D] !== 'gerçekleşen') return; var y = yilOf(H, r); yy[y] = yy[y] || { tl: 0, usd: 0, altin: 0 }; yy[y].tl += n(r[T]) * sg; yy[y].usd += n(r[U]) * sg; if (G != null) yy[y].altin += n(r[G]) * sg; });
    var et = {}; L.forEach(function (r) { if (r[D] !== 'gerçekleşen') return; var e = r[E] || '(etiketsiz)'; et[e] = (et[e] || 0) + n(r[T]) * sg; });
    return { ad: ad, kademe: kad, sinif: (L[0] || E0[0] || [])[I['Sınıf']] || '', gider: gider, bu: bu, gy: gy, gyTop: topla(O, function (r) { return r[D] === 'gerçekleşen' ? n(r[T]) * sg : 0; }),
      yillar: Object.keys(yy).sort().map(function (y) { return { y: y, tl: yy[y].tl, usd: yy[y].usd, altin: yy[y].altin }; })
        .concat(ongoru(H).yillar.filter(function (y) { return ongoru(H).c[y][ad] != null; }).map(function (y) { return { y: y, tl: ongoru(H).c[y][ad] * sg, usd: null, altin: null, ileri: true }; })),   // 2.27: öngörü (yalnız TL)
      etiket: Object.keys(et).map(function (e) { return { ad: e, v: et[e] }; }).sort(function (a, b) { return b.v - a.v; }),
      hareket: L.concat(E0).filter(function (r) { return r[D] === 'gerçekleşen' || r[D] === 'plan' || r[D] === 'dönemi gelmemiş'; }).sort(function (a, b) { return n(b[I['Tarih']]) - n(a[I['Tarih']]); }) };
  }

  // ---------------------------------------------------------------- Tasarruf (yalnız izinle: gelir satırları)
  /** kalan = gelir − arınma − vecibe − masraf − hasene (1–5, gerçekleşen); yalnız biten aylar. hedef: sahibin oranı (Tasarruf!D8) ya da geçen yılın aynı dönemi. */
  function tasarruf(H, hedefElle) {
    var I = H.I, K = I['Kademe'], D = I['Durum'], T = I['Tutar'], C = I['Cari'], son = H.a - 1;
    var ayK = function (L, j) { var g = 0, k = 0, p = [0, 0, 0, 0, 0, 0]; L.forEach(function (r) { if (r[D] !== 'gerçekleşen' || ay(H, r) !== j) return; var q = kno(r[K]); if (q < 1 || q > 5) return; var v = n(r[T]); p[q] += v; k += v; if (q === 1) g += v; }); return { gel: g, kal: k, p: p, o: g ? k / g : null }; };
    var bu = [], gy = []; for (var j = 1; j <= 12; j++) { bu.push(ayK(H.bu, j)); gy.push(ayK(H.once, j)); }
    var donem = function (A, m) { var g = 0, k = 0, p = [0, 0, 0, 0, 0, 0]; for (var j = 0; j < m; j++) { g += A[j].gel; k += A[j].kal; for (var q = 1; q <= 5; q++) p[q] += A[j].p[q]; } return { gel: g, kal: k, p: p, o: g ? k / g : null }; };
    var ytd = donem(bu, son), gyd = donem(gy, son), sonOn2 = { gel: 0, kal: 0 };
    for (var j2 = 0; j2 < 12; j2++) { var A = j2 < son ? bu[j2] : (j2 >= son ? gy[j2] : null); if (A) { sonOn2.gel += A.gel; sonOn2.kal += A.kal; } }
    var hedef = sayi(hedefElle) ? hedefElle : gyd.o, ys = { gel: 0, kal: 0 };
    H.bu.forEach(function (r) { var q = kno(r[K]); if (q < 1 || q > 5) return; if (r[D] === 'gerçekleşen' || r[D] === 'plan' || r[D] === 'dönemi gelmemiş') { ys.kal += n(r[T]); if (q === 1) ys.gel += n(r[T]); } });
    // oranı ne oynattı: masraf carilerinin gelirdeki payı (bu yıl ↔ geçen yılın aynı dönemi), puan
    var pay = function (L, g) { var o = {}; L.forEach(function (r) { if (r[D] === 'gerçekleşen' && r[K] === '4 Masraf' && ay(H, r) <= son) o[r[C]] = (o[r[C]] || 0) - n(r[T]); }); Object.keys(o).forEach(function (c) { o[c] = g ? o[c] / g : 0; }); return o; };
    var p1 = pay(H.bu, ytd.gel), p0 = pay(H.once, gyd.gel), fark = tekil(Object.keys(p1).concat(Object.keys(p0))).map(function (c) { return { ad: c, d: (p1[c] || 0) - (p0[c] || 0), bu: p1[c] || 0, gy: p0[c] || 0 }; });
    fark.sort(function (a, b) { return b.d - a.d; });
    return { son: son, aylar: bu, gyAylar: gy, ytd: ytd, gy: gyd, son12: { o: sonOn2.gel ? sonOn2.kal / sonOn2.gel : null, kal: sonOn2.kal }, hedef: hedef, hedefElle: sayi(hedefElle), ys: { gel: ys.gel, kal: ys.kal, o: ys.gel ? ys.kal / ys.gel : null },
      artan: fark.filter(function (x) { return x.d > 0.0005; }).slice(0, 4), azalan: fark.filter(function (x) { return x.d < -0.0005; }).slice(-4).reverse() };
  }

  // ---------------------------------------------------------------- Hak, Proje, Mülk
  /** Vecibe (3) ve Hasene (5) ay ay cari cari (gider artı). */
  function hakAy(H) { return [masrafAy(H, '3 Vecibe'), masrafAy(H, '5 Hasene')]; }
  /** 2.25: yıl yıl şelale (gerçekleşen; bu yıl şimdiye dek): kademe 1–7, Kalan (1–5), Hesaplarda kalan (1–7). birim: 'tl' | 'usd' | 'altin'.
   *  Yıllar en yeniden eskiye. Kuru bilinmeyen satır (dolar, altın) sayılmaz; yıl başına adedi `eksik`te. -> {yillar, sat: [{kod, ad, v: [yıl sırasıyla]}], eksik} | null */
  function selaleYil(H, birim) {
    var I = H.I, D = I['Durum'], K = I['Kademe'], T = birimSutun(H, birim), ys = {}, eksik = {};
    if (T == null) return null;
    H.eski.concat(H.bu).forEach(function (r) {
      if (r[D] !== 'gerçekleşen') return; var k = kno(r[K]); if (k < 1 || k > 7) return;
      var y = yilOf(H, r); if (!/^\d{4}$/.test(y)) return; ys[y] = ys[y] || [0, 0, 0, 0, 0, 0, 0];
      var v = r[T]; if (birim !== 'tl' && !sayi(v)) { eksik[y] = (eksik[y] || 0) + 1; return; } ys[y][k - 1] += n(v);
    });
    var og = ongoru(H), il = birim === 'tl' ? og.yillar.slice().reverse() : [];   // 2.27: gelecek yıllar en başta (öngörü, yalnız TL)
    il.forEach(function (y) { ys[y] = og.k[y].slice(1); });
    var yl = Object.keys(ys).sort().reverse(), sat = [], top = function (a, b) { return yl.map(function (y) { var s = 0; for (var i = a; i < b; i++) s += ys[y][i]; return s; }); };
    for (var i = 0; i < 7; i++) { sat.push({ kod: i + 1, ad: KADEME_AD[i], v: top(i, i + 1) }); if (i === 4) sat.push({ kod: 'K', ad: 'Kalan', v: top(0, 5) }); }
    sat.push({ kod: 'H', ad: 'Hesaplarda kalan', v: top(0, 7) });
    return { yillar: yl, sat: sat, eksik: eksik, ileri: il };
  }
  /** Projeler: tablo + satırlardan harcanan (TL, USD), yıl yıl ve cari cari. 2.27: gelecek yılların yazılı planı yıl başına ("2027 plan"). */
  function projeler(H) {
    var ileriPlan = function (Pl) { var o = {}; Pl.forEach(function (x) { var y = yilOf(H, x); if (Number(y) > H.yil) o[y] = (o[y] || 0) - n(x[H.I['Tutar']]); }); return Object.keys(o).sort().map(function (y) { return { y: y + ' plan', v: o[y], ileri: true }; }); };
    var T0 = H.R.t && H.R.t.proje; if (!T0) return [];
    var b = ix(T0.b), I = H.I, P = I['Proje'], D = I['Durum'], T = I['Tutar'], U = I['USD'], C = I['Cari'], GA = I['Altın'];
    var tum = H.eski.concat(H.bu).concat(H.ge || []), E2 = I['Etiket-2'], E4 = I['Etiket-4'];   // 2.27: gelecek yılların planları da (yazılı plan)
    // finansman (e-tablodaki gibi): kur farkı, kredi ve vade farkı satırları; projenin dolar toplamına dahil
    var finansmanMi = function (x) { return x[I['Tür']] === 'KF' || /kredi|vade farkı/i.test(String(x[E2] || '')) || /vade farkı/i.test(String(x[E4] || '')); };
    return T0.r.map(function (r) {
      var ad = r[b['Proje']], L = tum.filter(function (x) { return x[P] === ad; }), G = L.filter(function (x) { return x[D] === 'gerçekleşen' || x[D] === 'kur farkı'; }), Pl = L.filter(function (x) { return x[D] === 'plan' || x[D] === 'dönemi gelmemiş'; });
      var cari = {}, yl = {}; G.forEach(function (x) { cari[x[C]] = (cari[x[C]] || 0) - n(x[T]); var y = yilOf(H, x); yl[y] = (yl[y] || 0) - n(x[T]); });
      return { ad: ad, tur: r[b['Tür']], mulk: r[b['Mülk']], bas: r[b['Başlangıç']], bit: r[b['Bitiş']], butce: r[b['Bütçe']], hikaye: r[b['Hikaye']],
        harcanan: 0 - topla(G, function (x) { return n(x[T]); }), tlN: 0 - topla(G, function (x) { return n(x[I['TL'] != null ? I['TL'] : T]); }), usd: 0 - topla(G, function (x) { return n(x[U]); }), altin: GA == null ? null : 0 - topla(G, function (x) { return n(x[GA]); }), fin: 0 - topla(G.filter(finansmanMi), function (x) { return n(x[U]); }), plan: 0 - topla(Pl, function (x) { return n(x[T]); }),   // 2.27: 0 - … (harcaması olmayan projede “−0” yazmasın)
        cari: Object.keys(cari).map(function (c) { return { ad: c, v: cari[c] }; }).sort(function (a, c) { return c.v - a.v; }),
        yil: Object.keys(yl).sort().map(function (y) { return { y: y, v: yl[y] }; }).concat(ileriPlan(Pl)), satir: L.sort(function (a, c) { return n(c[I['Tarih']]) - n(a[I['Tarih']]); }) };
    }).sort(function (a, c) { return (c.bas || 0) - (a.bas || 0); });
  }
  /** Mülk tarihçesi (değer tablosu `mülk`, uzun biçim) → mülk başına, dört ölçüde (2.32): u.tl, u.reel, u.usd, u.altin = {top, deger, yil, evre, kalem}.
   *  Sunucu her ödemeyi kendi gününün kuru ve TÜFE'siyle, değeri bugünün kuruyla çevirir; Cep yeniden çevirmez. y0: alım yılı (ilk konan para), ySat: son geri gelen yılı. */
  var MULK_SUT = { tl: 'TL', reel: 'Reel (2025 TL)', usd: 'USD', altin: 'Gram altın' };
  function mulkler(H) {
    var T0 = H.R.t && H.R.t['mülk']; if (!T0) return [];
    var b = ix(T0.b), ad = tekil(T0.r.map(function (r) { return r[b['Mülk']]; })), ol = Object.keys(MULK_SUT).filter(function (k) { return b[MULK_SUT[k]] != null; });
    return ad.map(function (m) {
      var L = T0.r.filter(function (r) { return r[b['Mülk']] === m; }), tur = function (r) { return r[b['Tür']]; }, kal = function (r) { return r[b['Kalem']]; };
      var u = {}; ol.forEach(function (o) {
        var c = b[MULK_SUT[o]], top = {}, yil = {}, deg = null, evre = [], kalem = [];
        L.forEach(function (r) {
          var t = tur(r), v = r[c];
          if (t === 'toplam') top[kal(r)] = v; else if (t === 'değer') deg = v; else if (t === 'evre') evre.push({ ad: kal(r), v: v }); else if (t === 'kalem') kalem.push({ ad: kal(r), v: v });
          else if (t === 'yıl') { var y = r[b['Yıl']]; (yil[y] = yil[y] || {})[kal(r)] = v; }
        });
        u[o] = { top: top, deger: sayi(deg) ? deg : null, yil: Object.keys(yil).filter(Boolean).sort().map(function (y) { return Object.assign({ y: y }, yil[y]); }), evre: evre, kalem: kalem };
      });
      var T = u.tl || u[ol[0]] || { yil: [] }, yd = function (k) { return T.yil.filter(function (y) { return Math.abs(n(y[k])) >= 1; }).map(function (y) { return Number(y.y); }); };
      var yA = yd('mülke konan'), yG = yd('geri gelen'), dR = L.filter(function (r) { return tur(r) === 'değer'; })[0];
      return { ad: m, sinif: String((L[0] || [])[b['Sınıf']] || ''), u: u, y0: yA.length ? Math.min.apply(null, yA) : null, ySat: yG.length ? Math.max.apply(null, yG) : null, degerNot: dR ? String(kal(dR) || '') : '' };
    });
  }
  // ---------------------------------------------------------------- 2.30: cari ayrıntısı (sadeden ayrıntıya)
  /** Banka metninden sade iş yeri adı: ödeme aracısı (HEPSİPAY/…), şirket ekleri, sondaki şehir ve ülke kodu atılır; bilinen ulusal zincirler kendi adıyla.
   *  Yerel ad listesi yok: depoda kişiye ya da semte özgü hiçbir ad durmaz. Elle yazılmış açıklama (küçük harfli) ilk üç kelimesiyle. */
  var ARACI = /^(paycell|hepsipay|iyzico|iyzi|paytr|param|sipay|papara|moka|craftgate|ozan|yemeksepetipay|trendyolpay|getirpay)$/;
  var MARKA = [['a101', 'A101'], ['bim', 'BİM'], ['sok', 'ŞOK'], ['migros', 'Migros'], ['carrefour', 'CarrefourSA'], ['file', 'File'], ['hakmar', 'Hakmar'], ['trendyol', 'Trendyol'], ['hepsiburada', 'Hepsiburada'],
    ['getir', 'Getir'], ['yemeksepeti', 'Yemeksepeti'], ['uber eats', 'Uber Eats'], ['amazon', 'Amazon'], ['macrocenter', 'Macrocenter'], ['n11', 'n11'], ['lc waikiki', 'LC Waikiki'], ['lcw', 'LC Waikiki'],
    ['defacto', 'DeFacto'], ['koton', 'Koton'], ['boyner', 'Boyner'], ['mediamarkt', 'MediaMarkt'], ['teknosa', 'Teknosa'], ['ikea', 'IKEA'], ['koctas', 'Koçtaş'], ['starbucks', 'Starbucks'], ['apple com', 'Apple'],
    ['opet', 'Opet'], ['shell', 'Shell'], ['petrol ofisi', 'Petrol Ofisi'], ['turkcell', 'Turkcell'], ['vodafone', 'Vodafone'], ['turk telekom', 'Türk Telekom'], ['ajet', 'AJet'], ['pegasus', 'Pegasus'], ['thy', 'THY'], ['trip com', 'Trip.com'], ['lcwaikiki', 'LC Waikiki'], ['hepsibu', 'Hepsiburada'], ['gitti gidiyor', 'GittiGidiyor'], ['gittigidiyor', 'GittiGidiyor'], ['morhipo', 'Morhipo'],
    ['farmasi', 'Farmasi'], ['bitaksi', 'BiTaksi'], ['pazarama', 'Pazarama'], ['sompo', 'Sompo Sigorta'], ['bp petrol', 'BP'], ['turna com', 'Turna.com'], ['hgs', 'HGS']];
  var EK = /^(www|ltd|sti|st|a|s|as|san|tic|ticaret|magazacilik|magazalari|gida|pazarlama|ve|urunleri|urun|exp|express|market|marketleri|com|ltdsti|insaat|turizm|hiz|hizm|hizmetleri|o|ltdst|ins|sanayi)$/;
  var ULKE = /^(tr|tur|tuur|turkey|turkiye)$/;
  function katla(s) { return String(s || '').toLocaleLowerCase('tr').replace(/[çğıöşü]/g, function (c) { return { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u' }[c]; }).normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function buyukHarf(s) {   // ASCII "I" ile yazılmış eski metin (NAZENIN) "ı"ya dönmesin: Türkçe harf taşımayan kelime İngilizce kuralla küçülür
    return s.split(' ').map(function (w) { var tr = /[ÇĞİÖŞÜçğıöşü]/.test(w), l = tr ? w.toLocaleLowerCase('tr') : w.toLowerCase(); return (tr ? l.charAt(0).toLocaleUpperCase('tr') : l.charAt(0).toUpperCase()) + l.slice(1); }).join(' ');
  }
  function isyeri(ac) {
    var s = String(ac == null ? '' : ac).replace(/\s*\(.*$/, '').replace(/^tes\.?\s*no\s*:?\s*\d+\s*,?\s*/i, '')
      .replace(/\s+\d[\d.,]*\s*TL'?\S*\s.*$/i, '').replace(/\s+\d+\s*[.\/]\s*(\d+\s*)?(taksit|taksidi|tak)\b.*$/i, '').trim();   // parantez, tesisat no, "232,00 TL'lik iadenin …", "1. Taksit"
    if (!s) return '';
    var k = ' ' + katla(s).replace(/[.\-_*\/,]/g, ' ').replace(/\s+/g, ' ') + ' ';
    for (var i = 0; i < MARKA.length; i++) if (k.indexOf(' ' + MARKA[i][0] + ' ') >= 0 || (MARKA[i][0].length > 4 && k.indexOf(MARKA[i][0]) >= 0)) return MARKA[i][1];
    var harf = s.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, ''), buyuk = harf.length > 0 && harf.replace(/[^A-ZÇĞİÖŞÜ]/g, '').length / harf.length > 0.7;
    if (!buyuk) { var w = s.split(/\s+/).slice(0, 3).join(' '); return w.length > 26 ? w.slice(0, 24) + '…' : w; }
    var par = s.split('/').map(function (x) { return x.trim(); }).filter(Boolean), p0 = par[0] || s;
    if (par.length > 1 && (ARACI.test(katla(p0).split(/\s/)[0]) || p0.length <= 2)) p0 = par[1];   // "HEPSİPAY/…", "S/…": aracı
    var toks = p0.split(/[\s.,]+/).filter(Boolean);
    if (toks.length >= 3 && ULKE.test(katla(toks[toks.length - 1]))) toks = toks.slice(0, -2);   // "… <şehir> TR": şehir ve ülke kodu
    else if (toks.length >= 2 && ULKE.test(katla(toks[toks.length - 1]))) toks = toks.slice(0, -1);
    var ad = toks.filter(function (t) { var kt = katla(t); return !/\d/.test(t) && !EK.test(kt) && kt.length > 1; });
    return buyukHarf(ad.slice(0, 2).join(' ') || toks[0] || p0.split(/\s+/)[0]);
  }
  /** Carinin bütün satırları (önceki yıllar, bu yıl, gelecek yıllar) sade biçimde. v: işaretli tutar (giderde harcanan artı, iade eksi; bütçe artı). */
  function cariSatirlar(H, ad) {
    var I = H.I, C = I['Cari'], G = I['Altın'], L = H.eski.concat(H.bu, H.ge || []).filter(function (r) { return r[C] === ad; });
    var r0 = H.bu.filter(function (r) { return r[C] === ad; })[0] || L[L.length - 1] || [];
    var kad = String(r0[I['Kademe']] || ''), k = kno(kad), gider = k >= 2 && k <= 5, sg = gider ? -1 : 1;
    var etk = function (r) { for (var i = 1; i <= 5; i++) { var e = r[I['Etiket-' + i]]; if (e !== '' && e != null) return String(e); } return ''; };
    var X = L.map(function (r) {
      var dn = String(r[I['Dönem']]), ac = String(r[I['Açıklama']] == null ? '' : r[I['Açıklama']]), d = String(r[I['Durum']]);
      return { y: Number(dn.slice(0, 4)) || 0, m: Number(dn.slice(4, 6)) || 0, t: n(r[I['Tarih']]), v: n(r[I['Tutar']]) * (d === 'bütçe' ? 1 : sg), tl: n(r[I['TL'] != null ? I['TL'] : I['Tutar']]) * (d === 'bütçe' ? 1 : sg), usd: sayi(r[I['USD']]) ? r[I['USD']] * sg : null, alt: G != null && sayi(r[G]) ? r[G] * sg : null,
        d: d, ac: ac, is: isyeri(ac) || etk(r) || 'Açıklamasız', et: [1, 2, 3, 4, 5].map(function (i) { var e = r[I['Etiket-' + i]]; return e == null ? '' : String(e); }), pr: String(r[I['Proje']] || ''), bk: String(r[I['Banka']] || ''),
        no: String(r[I['Satır No']] || ''), tur: String(r[I['Tür']] || '') };
    });
    return { ad: ad, kademe: kad, kno: k, sinif: String(r0[I['Sınıf']] || ''), gider: gider, sg: sg, X: X,
      G: X.filter(function (x) { return x.d === 'gerçekleşen'; }).sort(function (a, b) { return b.t - a.t; }),
      P: X.filter(function (x) { return x.d === 'plan' || x.d === 'dönemi gelmemiş'; }).sort(function (a, b) { return a.t - b.t; }),
      Bt: X.filter(function (x) { return x.d === 'bütçe'; }) };
  }
  /** Bir yılın satırlarını Dönem ayına göre toplar (12 ay). */
  function yilAy(L, y, f) { var m = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; L.forEach(function (x) { if (x.y === y && x.m >= 1 && x.m <= 12) m[x.m - 1] += f ? n(f(x)) : x.v; }); return m; }
  /** Satırları anahtara göre gruplar, değerin büyüğünden: [{k, L, v}]. */
  function grupla(L, anahtar) { var o = {}, ar = []; L.forEach(function (x) { var k = anahtar(x), g = o[k]; if (!g) { g = o[k] = { k: k, L: [], v: 0 }; ar.push(g); } g.L.push(x); g.v += x.v; }); return ar.sort(function (a, b) { return b.v - a.v; }); }
  /** Borç-alacak carisinin bakiye seyri: hareketler eskiden yeniye, her birinin ardından kalan (artı: sana borçlu). simdi: bugünkü bakiye (artı alacak). */
  function bakiyeSeyri(H, ad, simdi) {
    var I = H.I, C = I['Cari'], D = I['Durum'];
    var L = H.eski.concat(H.bu).filter(function (r) { return r[C] === ad && (r[D] === 'gerçekleşen' || r[D] === 'devir'); }).map(function (r) {
      return { t: n(r[I['Tarih']]), v: n(r[I['Tutar']]), ac: String(r[I['Açıklama']] == null ? '' : r[I['Açıklama']]), bk: String(r[I['Banka']] || ''), y: Number(String(r[I['Dönem']]).slice(0, 4)) || 0, d: String(r[D]), et: String(r[I['Etiket-1']] || '') };
    }).sort(function (a, b) { return a.t - b.t; });
    var b = simdi; for (var i = L.length - 1; i >= 0; i--) { L[i].b = b; b += L[i].v; }
    return L;
  }

  // ---------------------------------------------------------------- 2.31: ölçü (sahip 23.12: "Reel, Usd ve altın birimi her yerde olmalı")
  /** Ölçüler: tl (her işlem kendi günündeki TL'siyle), reel (2025 TL'si: Tutar × 100 ÷ TÜFE, 2025 = 100), usd ve altin (işlem gününün dolar kuru ve gram altın fiyatıyla).
   *  Akış satırları (bu yıl, gelecek yıllar, önceki yıllar) kendi USD ve Altın sütunlarıyla (sunucu 3.82), reel kendi ayının TÜFE'siyle; bakiye ve değer (varlık,
   *  özet, kart, plan, kişi bakiyesi, yatırım, BES, zekat, katmanlar) bugünün kuruyla (sunucu 3.88 `bk`). Net varlık seyri ve mülk tarihçesi sunucunun kendi ölçü
   *  sütunlarıyla. Döviz Tutar, adet, oran ve ay sayısı değişmez. Asıl TL `TL` sütununda kalır. Saf: girdi değişmez, kopya döner.
   *  -> {T, Y, olcu, kat (bugün 1 TL kaç birim), tamam (kur bilgisi var mı)} */
  var OLCU_STOK = { plan: ['Tutar'], kart: ['Ekstre borcu', 'Ödenen', 'Ödenmemiş ekstre', 'Ekstreye girmemiş', 'Toplam borç', 'Limit', 'Kullanılabilir', 'Ortak limit'], kartD: ['Tutar', 'Ödenen', 'Kalan'],
    bakiye: ['Bakiye', 'Açık TP', 'Açık ÖP', 'Açık plan', 'Plan sonrası', 'Kur farkı (KP)', 'Bekleyen'], 'yatırım': ['Maliyet', 'Değer', 'Fark', 'Bu yıl kazanç', 'Onay bekleyen kazanç'],
    bes: ['Brüt', 'Devlet katkısı', 'DK kaybı', 'Kesinti', 'Ele geçen', 'Bu yıl katkı', 'Sonraki ele geçen'], zekat: ['Matrah', 'Nisap', 'Farz', 'Ödenen', 'Kalan', 'Nafile', 'BES hak edilen', 'BES ele geçen'], proje: ['Bütçe'] };
  var OLCU_SEYIR = { reel: 'Reel (2025 TL)', usd: 'USD', altin: 'Gram altın' };
  var OLCU_KM = ['kisaNet', 'ekstre', 'donemIci', 'alacak', 'servet', 'aylik', 'aylikIleri'];
  function ayAnahtari(t, d) {
    if (sayi(t) && t > 30000) { var g = new Date(Math.round((t - 25569) * 86400000)); return String(g.getUTCFullYear() * 100 + g.getUTCMonth() + 1); }
    var p = String(d == null ? '' : d); return /^\d{6}$/.test(p) ? p : '';
  }
  /** Bugün 1 TL kaç birim (bk: sunucunun ölçü kurları); bilinmiyorsa null. */
  function olcuKat(bk, olcu) {
    bk = bk || {}; var tf = bk.tf || {}, tk = Object.keys(tf).sort(), son = tk.length ? tf[tk[tk.length - 1]] : null;
    return olcu === 'usd' ? (sayi(bk.USD) && bk.USD > 0 ? 1 / bk.USD : null) : olcu === 'altin' ? (sayi(bk.GAU) && bk.GAU > 0 ? 1 / bk.GAU : null) : olcu === 'reel' ? (sayi(son) && son > 0 ? 100 / son : null) : 1;
  }
  function olcuCevir(T, Yt, olcu) {
    var bk = (T && T.bk) || {}, tf = bk.tf || {}, tk = Object.keys(tf).sort(), son = tk.length ? tf[tk[tk.length - 1]] : null, kat = olcuKat(bk, olcu);
    if (!T || olcu === 'tl' || !kat) return { T: T, Y: Yt, olcu: kat ? olcu : 'tl', kat: 1, tamam: !!kat };
    var I = ix(T.sb), Tu = I['Tutar'], Ta = I['Tarih'], Do = I['Dönem'], Du = I['Durum'], Bi = olcu === 'usd' ? I['USD'] : olcu === 'altin' ? I['Altın'] : null;
    var tfAy = function (m) {   // ayın TÜFE'si; yoksa önceki en yakın ay, ilk aydan önce ilk ay, sondan sonra son
      if (tf[m] > 0) return tf[m]; var o = null; for (var i = 0; i < tk.length; i++) { if (tk[i] <= m) o = tf[tk[i]]; else break; } return o || tf[tk[0]] || son;
    };
    var Y0 = Yt && Yt.r ? Yt.r : [], ayK = {};   // satırın kendi kuru yoksa: o ayın satırlarından ortalama kur; ay yoksa bugünün
    if (Bi != null) Y0.concat(T.bu || []).forEach(function (r) {
      var v = r[Tu], u = r[Bi]; if (r[Du] !== 'gerçekleşen' || !sayi(v) || !sayi(u) || !v) return; var m = ayAnahtari(r[Ta], r[Do]); if (!m) return;
      var x = ayK[m] = ayK[m] || [0, 0]; x[0] += Math.abs(v); x[1] += Math.abs(u);
    });
    var fAy = function (m) { if (olcu === 'reel') return m ? 100 / tfAy(m) : kat; var x = ayK[m]; return x && x[0] > 0 ? x[1] / x[0] : kat; };
    var sb = I['TL'] == null ? T.sb.concat(['TL']) : T.sb, TLi = sb.indexOf('TL');
    var satir = function (r) {
      var o = r.slice(), v = r[Tu]; o[TLi] = v; if (!sayi(v)) return o;
      var u = Bi != null ? r[Bi] : null; o[Tu] = sayi(u) ? u : v * fAy(ayAnahtari(r[Ta], r[Do])); return o;
    };
    var c = Object.assign({}, T, { sb: sb, bu: (T.bu || []).map(satir), ge: (T.ge || []).map(satir) });
    var yilK = function (y) {   // yılın ortalama kuru (Bütçe 2027'nin geçmiş yıl sütunları); bu ya da gelecek yıl için bugünün kuru
      if (Number(y) >= (Number(T.y) || 0)) return kat; var a = 0, b = 0;
      Y0.concat(T.bu || []).forEach(function (r) { if (r[Du] !== 'gerçekleşen' || String(r[Do]).slice(0, 4) !== String(y) || !sayi(r[Tu])) return; a += Math.abs(r[Tu]); b += Math.abs(satir(r)[Tu]); });
      return a > 0 ? b / a : kat;
    };
    var carp = function (v, f) { return sayi(v) ? v * f : v; };
    var t = {}; Object.keys(T.t || {}).forEach(function (ad) {
      var T0 = T.t[ad], b = ix(T0.b), L = T0.r;
      if (OLCU_STOK[ad]) { var ci = OLCU_STOK[ad].map(function (k) { return b[k]; }).filter(function (i) { return i != null; }); L = L.map(function (r) { var o = r.slice(); ci.forEach(function (i) { o[i] = carp(r[i], kat); }); return o; }); }
      else if (ad === 'öteki') L = L.map(function (r) { var o = r.slice(); o[b['Tutar']] = carp(r[b['Tutar']], fAy(String(r[b['Dönem']]))); return o; });
      else if (ad === 'arınma') {   // ay ay o ayın kuruyla; birikimliler yeniden toplanır (yıl başından)
        var A = ['Taban gelir', 'Hedef', 'Ayrılan', 'Fark'], bir = {};
        L = L.map(function (r) { var o = r.slice(), f = fAy(String(r[b['Dönem']])); A.forEach(function (k) { if (b[k] != null) o[b[k]] = carp(r[b[k]], f); }); return o; });
        L.slice().sort(function (p, q) { return String(p[b['Dönem']]).localeCompare(String(q[b['Dönem']])); }).forEach(function (o) {
          var y = String(o[b['Dönem']]).slice(0, 4), s = bir[y] = bir[y] || [0, 0];
          if (b['Birikimli hedef'] != null) { s[0] += n(o[b['Hedef']]); o[b['Birikimli hedef']] = s[0]; }
          if (b['Birikimli ayrılan'] != null) { s[1] += n(o[b['Ayrılan']]); o[b['Birikimli ayrılan']] = s[1]; }
        });
      } else if (ad === 'seyir') {   // her kayıt kendi gününün kuru ve TÜFE'siyle: sunucunun ölçü sütunu, öteki tutarlar aynı oranla
        var NV = b['Net varlık'], OS = b[OLCU_SEYIR[olcu]], tlS = T0.b.map(function (k, i) { return ['Tarih', 'Kaynak', 'Net varlık', 'Reel (2025 TL)', 'Gram altın', 'USD'].indexOf(k) < 0 ? i : -1; }).filter(function (i) { return i >= 0; });
        L = L.map(function (r) {
          var o = r.slice(), nv = r[NV], ov = OS != null ? r[OS] : null, f = sayi(nv) && nv && sayi(ov) ? ov / nv : fAy(ayAnahtari(r[b['Tarih']], ''));
          o[NV] = sayi(ov) ? ov : carp(nv, f); tlS.forEach(function (i) { o[i] = carp(r[i], f); }); return o;
        });
      }
      // mülk tablosu çevrilmez: dört ölçünün sütunu kendinde (M.mulkler)
      t[ad] = { b: T0.b, r: L };
    });
    c.t = t;
    if (T.vr && T.vr.b) { var vb = ix(T.vr.b), vc = ['Değer', 'Katkı'].map(function (k) { return vb[k]; }).filter(function (i) { return i != null; }); c.vr = { b: T.vr.b, r: T.vr.r.map(function (r) { var o = r.slice(); vc.forEach(function (i) { o[i] = carp(r[i], kat); }); return o; }) }; }
    c.oz = (T.oz || []).map(function (r) { return r[2] === 'TL' ? [r[0], carp(r[1], kat)].concat(r.slice(2)) : r; });
    if (T.km) {
      var km = JSON.parse(JSON.stringify(T.km)), kk = function (o, k) { if (o && sayi(o[k])) o[k] *= kat; };
      Object.keys(km.katman || {}).forEach(function (k) { kk(km.katman, k); }); OLCU_KM.forEach(function (k) { kk(km, k); });
      if (km.kisa) { kk(km.kisa, 'hedef'); kk(km.kisa, 'gider'); (km.kisa.tek || []).forEach(function (x) { kk(x, 'tutar'); }); }
      if (km.konut) { kk(km.konut, 'deger'); (km.konut.hedefler || []).forEach(function (x) { kk(x, 'fark'); }); kk(km.konut.sonraki, 'fark'); }
      if (km.kopru) { (km.kopru.kalemler || []).forEach(function (x) { kk(x, 'tutar'); kk(x, 'bakiye'); }); kk(km.kopru, 'kalan'); }
      c.km = km;
    }
    if (T.b27 && T.b27.length) {   // bin TL sütunları: geçmiş yıllar o yılın ortalama kuruyla, 2027 ve aylıklar bugünün kuruyla; 27/26 yeniden
      var bb = T.b27[0], yK = {}, yS = [];
      bb.forEach(function (k, i) { if (/^\d{4}$/.test(String(k))) { yK[i] = yilK(k); yS.push(i); } else if (/^(Aylık|Ç[1-4])$/.test(String(k))) yK[i] = kat; });
      var i26 = bb.indexOf(String(Number(T.y) || '')), i27 = bb.indexOf(String((Number(T.y) || 0) + 1)), iO = bb.indexOf('27/26');
      var gelB = false;   // "Gelire göre" bölümünün Ç sütunları pay (%), çevrilmez (sunucu panoB27Acik_ ile aynı bölüm sınırı)
      c.b27 = T.b27.map(function (r, j) {
        if (j < 2) return r; var a0 = String(r[0] == null ? '' : r[0]).trim();
        if (/^Gelire göre/i.test(String(r[1] == null ? '' : r[1]))) { gelB = true; return r; } if (gelB && a0) gelB = false;
        var o = r.slice(); Object.keys(yK).forEach(function (i) { if (!(gelB && /^Ç/.test(String(bb[i])))) o[i] = carp(r[i], yK[i]); });
        if (iO >= 0 && i26 >= 0 && i27 >= 0 && sayi(o[i26]) && sayi(o[i27]) && o[i26]) o[iO] = o[i27] / o[i26] - 1; return o;
      });
    }
    var Yc = Yt && Yt.r ? Object.assign({}, Yt, { sb: Yt.sb ? sb : Yt.sb, r: Y0.map(satir) }) : Yt;
    return { T: c, Y: Yc, olcu: olcu, kat: kat, tamam: true };
  }

  /** Değer tablosunu nesnelere çevirir. */
  function tablo(R, ad) { var T0 = R.t && R.t[ad]; if (!T0) return null; var b = T0.b; return T0.r.map(function (r) { var o = {}; b.forEach(function (k, i) { o[k] = r[i]; }); return o; }); }
  function ozet(R, ad) { var r = (R.oz || []).filter(function (x) { return x[0] === ad; })[0]; return r ? r[1] : null; }

  var api = { KADEME: KADEME, KADEME_AD: KADEME_AD, hazirla: hazirla, kademe: kademe, kademeAy: kademeAy, masrafAy: masrafAy, etiketAy: etiketAy, oteki: oteki, masrafAylar: masrafAylar,
    kademeYil: kademeYil, yillar: yillar, yonYil: yonYil, ongoru: ongoru, selaleYil: selaleYil, altinVar: altinVar, masrafYil: masrafYil, cariler: cariler, cariDetay: cariDetay, tasarruf: tasarruf, hakAy: hakAy, projeler: projeler, mulkler: mulkler,
    tablo: tablo, ozet: ozet, olcuCevir: olcuCevir, olcuKat: olcuKat, ix: ix, kno: kno, sade: sade, ay: ay, yilOf: yilOf, isyeri: isyeri, cariSatirlar: cariSatirlar, yilAy: yilAy, grupla: grupla, bakiyeSeyri: bakiyeSeyri, katla: katla };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else kok.MizanRapor = api;
})(typeof self !== 'undefined' ? self : globalThis);
