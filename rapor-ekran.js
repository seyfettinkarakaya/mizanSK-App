/* MizanSK Pano · Cep 2.21 (sunucu 3.79, K-463): rapor ekranları. Bugün ve Nereye pano.js'te; buradakiler e-tablo raporlarının yerine geçer:
 * Aylar (Kademe, KademeD, MasrafD, EtiketD, Ötekiler, Hangi ay, Genel Pano ve Harcama), Yıllar (KademeY, MasrafY), Nakit ve planlar (Gelecek, Nakit, Akış, Planlar,
 * Kartlar), Cari (Masraf'ın sınıf sayfaları ve Cari Raporu), Tasarruf, Bütçe 2027, Varlık (Pano, Varlıklar, VarlıkD, Birikim, Bakiyeler, MaliD), Yatırım ve
 * emeklilik, Mülkler (MülkY dahil), Hak (Hak, Farz, Dönem), Projeler.
 * Hesap rapor.js'tedir (saf; e-tablo formüllerinin aynısı). Maaşı ele veren her şey izinsiz takımda sunucuda yoktur: burada kilit gösterilir, sahte rakam çizilmez.
 * Güvenlik: metin yalnız metin düğümü; innerHTML yok. Biçim pano.css. */
(function (kok) {
  'use strict';
  var GRUP = [['Genel', [['selale', 'Şelale'], ['bugun', 'Bugün'], ['aylar', 'Aylar'], ['yillar', 'Yıllar'], ['nakit', 'Nakit ve planlar'], ['tasarruf', 'Tasarruf'], ['butce27', 'Bütçe 2027']]],
    ['Masraf', [['nereye', 'Nereye'], ['cari', 'Cari']]], ['Varlık', [['varlik', 'Varlık'], ['yatirim', 'Yatırım ve emeklilik'], ['mulk', 'Mülkler']]],
    ['Hak', [['hak', 'Hak']]], ['Projeler', [['projeler', 'Projeler']]]];
  var AD = {}; GRUP.forEach(function (g) { g[1].forEach(function (x) { AD[x[0]] = x[1]; }); });
  var KISA = { nakit: 'Nakit', butce27: 'Bütçe 27', yatirim: 'Yatırım' };   // 2.22: telefonda başlık ve sekme adı (öteki adlar zaten kısa)
  var RENK = ['#338ced', '#e76624', '#00a888'], GRI = '#8792A2';   // kademe anlamı taşımayan seriler (senaryo, birim); kademe renkleri B.KR

  kok.MizanRaporEkran = function (K, B) {
    var h = B.h, S = K.S, M = kok.MizanRapor, sayi = B.sayi, tl = B.tl, kisa = B.kisa, yuzde = B.yuzde, AY = B.AY, KR = B.KR, SR = B.SINIF_RENK, surer = false, ySurer = false, onH = null, durum = {};
    function var_(ad) { return !!AD[ad] && ad !== 'bugun' && ad !== 'nereye'; }
    function eksi(t) { return String(t).replace(/^-/, '−'); }
    function bin(v) { if (!sayi(v) || Math.abs(v) < 50) return ''; var b = v / 1000; return eksi(Math.abs(b) < 10 ? b.toLocaleString('tr-TR', { maximumFractionDigits: 1 }) : Math.round(b).toLocaleString('tr-TR')); }
    function yz(v, isaret) { if (!sayi(v)) return ''; var p = Math.round(v * 100); return (p < 0 ? '−' : isaret && p > 0 ? '+' : '') + '%' + Math.abs(p); }
    /** Fark büyüklüğe göre: aynı işaretli iki tutarda + geçen yıldan çok (giderde daha çok harcandı, gelirde daha çok geldi). */
    function fb(f, ref) { return f == null ? null : ref < 0 ? -f : f; }
    function seriTarih(s) { return new Date(Math.round((s - 25569) * 86400000)); }
    function genis() { return !!(kok.matchMedia && kok.matchMedia('(min-width:1100px)').matches); }

    // ---------------------------------------------------------------- veri
    function Hal() {
      var r = B.rGecerli('r'), y = B.rGecerli('y'); if (!r) return null;
      var k = r.vk + '|' + (y ? y.vk : '-'); if (onH && onH.k === k) return onH.H;
      var H = M.hazirla(r.T, y ? y.T : null); H.z = r.z; H.acik = r.k === 'ra'; onH = { k: k, H: H }; return H;
    }
    function ekran(ad) {
      var kap = K.ekranHazir(false); kap.classList.add('pn-ekran');
      var r = B.rGecerli('r');
      if (r) { ciz(ad); if (!r.t || Date.now() - r.t > 60000) tazele(ad); else if (!B.rGecerli('y')) yGetir(ad); return; }
      kap.replaceChildren(h('div', { class: 'pn' }, ust(ad, null), K.yukleniyor('Rapor yükleniyor…'))); tazele(ad, true);
    }
    function tazele(ad, ilk) {
      if (surer) return; surer = true; S.tazeleniyor = S.tazeleniyor || {}; S.tazeleniyor.pano = true; K.tazeIsaret();
      var bitti = function () { surer = false; S.tazeleniyor.pano = false; K.tazeIsaret(); };
      B.getirP('r').then(function () { bitti(); if (S.ekran === ad && !S.altEkran) ciz(ad, true); yGetir(ad); },
        function (e) { bitti(); if (S.ekran !== ad) return; if (ilk || !B.rGecerli('r')) hataCiz(ad, e); else K.toast(K.hataMetni(e)); });
    }
    function yGetir(ad) {
      if (ySurer) return; ySurer = true;
      B.getirP('y').then(function () { ySurer = false; if (S.ekran === ad && !S.altEkran) ciz(ad, true); }, function (e) { ySurer = false; K.toast('Önceki yıllar: ' + K.hataMetni(e)); });
    }
    function hataCiz(ad, e) {
      var kap = document.getElementById('ek'); if (!kap) return;
      kap.replaceChildren(h('div', { class: 'pn' }, ust(ad, null), h('div', { class: 'bos' }, K.hataMetni(e), h('div', { class: 'pn-ara' }, h('button', { class: 'btn o', onclick: function () { ekran(ad); } }, 'Yeniden dene')))));
    }
    function ciz(ad, koru) {
      var kap = document.getElementById('ek'), H = Hal(); if (!kap || !H) return;
      var y = koru ? kap.scrollTop : 0; B.temizle();
      var govde; try { govde = EKRAN[ad](H); } catch (e) { govde = h('div', { class: 'pn-bos' }, 'Bu ekran çizilemedi: ' + String(e && e.message || e)); if (kok.console) console.error(e); }
      kap.replaceChildren(h('div', { class: 'pn' + (H.acik ? ' pn-acik' : '') }, ust(ad, H), h('div', { class: 'rp-gov' }, govde)));
      B.sonra(kap); if (koru) kap.scrollTop = y;
    }
    function ust(ad, H) {
      return B.ustKur({ ad: ad, baslik: AD[ad], y: H ? B.yas(H.z) : null, kapali: H && H.acik, yazdir: !!H, yenile: function () { tazele(ad); },
        yasEk: H && !H.yVar ? h('span', { class: 'pn-yas' }, 'önceki yıllar yükleniyor…') : null });
    }
    /** 2.22: Tümü listesi için ekranın ilk kutusundaki rakam (aynı hesap; kilitliyse k). Veri yoksa ya da hesap tutmazsa null. */
    function baslik(ad) {
      var H = Hal(); if (!H || !OZET[ad]) return null;
      try { return OZET[ad](H); } catch (e) { return null; }
    }
    var OZET = {
      selale: function (H) { var m = M.kademe(H)[3]; return m && m.u != null ? { e: 'Masraf bütçesinin kullanılan kısmı', d: yz(m.u), kirmizi: m.u > 1 } : null; },
      aylar: function (H) { var mA = M.masrafAylar(H), ma = mA.aylar[H.a - 1] || { top: 0 }; return { e: 'Bu ay masraf · ' + AY[H.a - 1], d: tl(ma.top), kirmizi: mA.pay > 0 && ma.top > mA.pay }; },
      yillar: function (H) { var m4 = M.kademeYil(H).filter(function (x) { return x.kod === 4 && x.tip === 'kademe'; })[0]; return m4 ? { e: 'Masraf · yıl sonu tahmini', d: tl(-m4.ys) } : null; },
      nakit: function (H) { return { e: 'Hesaplardaki para', d: tl(M.ozet(H.R, 'Hesaplardaki para (Hazır + Çabuk)')) }; },
      tasarruf: function (H) { if (H.acik) return { e: 'Tasarruf oranı', k: 1 }; if (!H.yVar) return null; var T = M.tasarruf(H, sayi(H.R.tsH) ? H.R.tsH : null); return T.son < 1 ? null : { e: 'Tasarruf oranı · Oca–' + AY[T.son - 1], d: yz(T.ytd.o) }; },
      butce27: function (H) { var r = (H.R.b27 || []).slice(2).filter(function (x) { return String(x[1]).trim() === 'Masraf'; })[0]; return r && sayi(r[4]) ? { e: 'Masraf · 2027', d: tl(r[4] * 1000) } : null; },
      cari: function () { return { e: 'cari cari, ay ay hareketler' }; },
      varlik: function (H) { return { e: 'Net varlık', d: tl(M.ozet(H.R, 'Net varlık (nominal)')) }; },
      yatirim: function (H) { var Y0 = M.tablo(H.R, 'yatırım') || []; return { e: 'Yatırım değeri', d: tl(topla(Y0, function (r) { return bitis(r['Değer']); })) }; },
      mulk: function (H) { var L = M.mulkler(H, 'TL'); return { e: 'Bugünkü değer · ' + L.length + ' mülk', d: tl(topla(L, function (m) { return bitis(m.deger); })) }; },
      hak: function (H) { var Z = M.tablo(H.R, 'zekat') || [], top = Z.filter(function (r) { return /^Toplam/i.test(String(r['Kişi'])); })[0]; return top ? { e: 'Zekat farzı · kalan ' + tl(top.Kalan), d: tl(top.Farz) } : null; },
      projeler: function (H) { var L = M.projeler(H), acik = L.filter(function (p) { return !sayi(p.bit) || p.bit === ''; }); return { e: acik.length + ' süren', d: L.length + ' proje' }; }
    };

    // ---------------------------------------------------------------- parçalar
    function seg(secenek, secili, fn, sinif) {
      return h('div', { class: 'seg pn-kseg ' + (sinif || '') }, secenek.map(function (x) { return h('button', { class: secili === x[0] ? 'on' : '', 'aria-pressed': String(secili === x[0]), onclick: function () { fn(x[0]); } }, x[1]); }));
    }
    function kilitPanel(sinif, baslik, metin) {
      return B.panel(sinif + ' pn-nak-kilit', baslik, null, h('div', { class: 'pn-kilit' }, K.ic('kilit', 22), h('span', null, metin + (B.kurum() ? ' Telefondan onayla açılır.' : ' Şifreyle açılır.')),
        h('button', { class: 'pn-btn', onclick: B.ac }, B.kurum() ? 'Telefondan onay iste' : 'Şifreyle aç')));
    }
    /** Matris tablo: sabit ilk sütun, rakamlar bin TL (üzerine gelince tam). o: {bas: [..], sat: [{ad, alt, tip, d: [..], tam: [..], tikla, kilit}], sinif} */
    /** Birim metni: "-331660,62 TRL, -8000 USD" → "−331.661 TL, −8.000 USD" (bin üstü tam sayı, altı en çok 2 ondalık). */
    function birimDuzen(v) {
      return String(v || '').split(/,\s+/).map(function (p) {
        var m = /^(-?)(\d+(?:,\d+)?)\s*(.*)$/.exec(p.trim()); if (!m) return p;
        var n = Number(m[2].replace(',', '.')); return (m[1] ? '−' : '') + n.toLocaleString('tr-TR', { maximumFractionDigits: n >= 1000 ? 0 : 2 }) + ' ' + (m[3] === 'TRL' ? 'TL' : m[3] === 'XAGg' ? 'gr gümüş' : m[3]);
      }).join(', ');
    }
    /** Sunucu notundaki ISO tarihi gg.aa.yyyy, uzun ondalık sayıyı binlik ayraçlı yazar. */
    function notDuzen(v) {
      return String(v || '').replace(/\b(\d{4,})\.(\d{1,2})\b(?![.\d])/g, function (_, a, b) { return Math.round(Number(a + '.' + b)).toLocaleString('tr-TR'); })
        .replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, '$3.$2.$1');
    }
    function matris(o) {
      var bosV = function (v) { return v == null || (!v.nodeType && String(v) === ''); };
      var dolu = o.bas.map(function (_, i) { return !i || o.sat.some(function (r) { return r.kilit || (r.d && !bosV(r.d[i - 1])); }); });
      if (dolu.some(function (x) { return !x; })) o = Object.assign({}, o, { bas: o.bas.filter(function (_, i) { return dolu[i]; }), sat: o.sat.map(function (r) { if (!r.d) return r; var k = function (L) { return L ? L.filter(function (_, i) { return dolu[i + 1]; }) : L; }; return Object.assign({}, r, { d: k(r.d), tam: k(r.tam), sinif: k(r.sinif) }); }) });
      var solS = o.bas.map(function (_, i) { return i > 0 && o.sat.some(function (r) { return r.sinif && /rp-(metin|sol)/.test(r.sinif[i - 1] || ''); }); });
      var tb = h('tbody'), thead = h('thead', null, h('tr', null, o.bas.map(function (b, i) { return h('th', { class: !i ? '' : solS[i] ? 'rp-sol' : 'sag', scope: 'col' }, b); })));
      o.sat.forEach(function (r) {
        var tr = h('tr', { class: 'rp-t-' + (r.tip || 'satir') + (r.tikla ? ' rp-tik' : '') + (r.tip === 'kademe' && r.kod >= 1 && r.kod <= 7 ? ' kr kr' + r.kod : '') }), ilk = h('th', { scope: 'row' }, r.tikla ? h('button', { class: 'rp-ad', onclick: r.tikla }, r.ad) : h('span', { class: 'rp-ad' }, r.ad), r.alt ? h('small', null, r.alt) : null);
        tr.appendChild(ilk);
        if (r.kilit) tr.appendChild(h('td', { colspan: o.bas.length - 1, class: 'rp-kilit' }, K.ic('kilit', 16), ' ', B.kurum() ? 'maaşı ele verir; telefondan onayla açılır' : 'maaşı ele verir; şifreyle açılır'));
        else r.d.forEach(function (v, i) {
          var td = h('td', { class: 'num sag' + (r.sinif && r.sinif[i] ? ' ' + r.sinif[i] : '') }, v == null ? '' : v.nodeType ? v : String(v));
          if (r.tam && sayi(r.tam[i])) td.title = tl(r.tam[i]) + ' ₺';
          tr.appendChild(td);
        });
        tb.appendChild(tr);
      });
      return h('div', { class: 'rp-kap' + (o.sinif ? ' ' + o.sinif : ''), tabindex: '0', role: 'region', 'aria-label': o.etiket || 'tablo' }, h('table', { class: 'rp-mt' }, thead, tb));
    }
    /** Yatay çubuk listesi: [{ad, v, alt, tikla, renk}] (en büyüğe göre ölçek). */
    function yatay(L, bicim) {
      var mx = Math.max.apply(null, L.map(function (x) { return Math.abs(x.v) || 0; }).concat([1e-9]));
      return h('div', { class: 'rp-yatay' }, L.map(function (x) {
        var c = h('i'); c.style.width = Math.max(0.5, Math.abs(x.v) / mx * 100) + '%'; if (x.renk) c.style.background = x.renk; if (x.v < 0) c.className = 'eksi';
        return h(x.tikla ? 'button' : 'div', { class: 'rp-y', onclick: x.tikla || null }, h('span', { class: 'rp-y-a' }, String(x.ad), x.alt ? h('small', null, x.alt) : null), h('span', { class: 'rp-y-c' }, c), h('span', { class: 'num sag' }, (bicim || tl)(x.v)));
      }));
    }
    /** Çizgi grafik: o = {H, x: [etiket], seriler: [{ad, d, renk, kesik}], bicim, sifir} ; üzerine gelince dik çizgi ve değerler. */
    function cizgi(kutu, o) {
      B.grafik(kutu, function (w) {
        var H = o.H || 220, pl = 8, pr = 8, pt = 14, pb = 26, N = o.x.length, tum = [];
        o.seriler.forEach(function (s) { s.d.forEach(function (v) { if (sayi(v)) tum.push(v); }); });
        if (!tum.length || N < 2) { kutu.replaceChildren(h('div', { class: 'pn-bos' }, 'Veri yok')); return; }
        var lo = Math.min.apply(null, tum), hi = Math.max.apply(null, tum); if (o.sifir !== false) { lo = Math.min(0, lo); hi = Math.max(0, hi); } var pad = (hi - lo) * 0.08 || 1; hi += pad; if (lo < 0 || o.sifir === false) lo -= pad;
        var sx = function (i) { return pl + i / (N - 1) * (w - pl - pr); }, sy = function (v) { return pt + (hi - v) / (hi - lo) * (H - pt - pb); };
        var svg = B.sv('svg', { class: 'pn-svg', width: w, height: H, viewBox: '0 0 ' + w + ' ' + H, 'aria-hidden': 'true' });
        [0.25, 0.5, 0.75].forEach(function (q) { var v = lo + (hi - lo) * q, y = B.yuvarla(sy(v)); svg.appendChild(B.sv('line', { class: 'rp-iz', x1: pl, x2: w - pr, y1: y, y2: y })); svg.appendChild(B.sv('text', { class: 'pn-t pn-t2', x: pl + 2, y: y - 4 }, kisa(v))); });
        if (lo < 0 && hi > 0) svg.appendChild(B.sv('line', { class: 'pn-eksen', x1: pl, x2: w - pr, y1: B.yuvarla(sy(0)), y2: B.yuvarla(sy(0)) }));
        var adim = Math.max(1, Math.ceil(N / Math.max(2, Math.floor(w / 64))));
        o.x.forEach(function (t, i) { if ((N - 1 - i) % adim === 0) svg.appendChild(B.sv('text', { class: 'pn-t pn-t2', x: B.yuvarla(sx(i)), y: H - 8, 'text-anchor': i === 0 ? 'start' : i === N - 1 ? 'end' : 'middle' }, t)); });
        o.seriler.forEach(function (s) {
          var d = ''; s.d.forEach(function (v, i) { if (!sayi(v)) return; d += (d ? 'L' : 'M') + B.yuvarla(sx(i)) + ' ' + B.yuvarla(sy(v)); });
          var p = B.sv('path', { d: d, class: 'rp-cz' + (s.kesik ? ' kesik' : '') }); p.style.stroke = s.renk; svg.appendChild(p);
        });
        var im = B.sv('line', { class: 'rp-imlec', y1: pt, y2: H - pb, visibility: 'hidden' }); svg.appendChild(im);
        var alan = h('div', { class: 'pn-dokun', tabindex: '0', 'aria-label': (o.etiket || 'grafik') + ': oklarla gez' }), od = N - 1;
        function goster(i, ex, ey) {
          if (i == null) { im.setAttribute('visibility', 'hidden'); B.ipGizle(); return; }
          var x = B.yuvarla(sx(i)); im.setAttribute('x1', x); im.setAttribute('x2', x); im.setAttribute('visibility', 'visible');
          B.ipGoster(ex, ey, [String(o.x[i])].concat(o.seriler.map(function (s) { return sayi(s.d[i]) ? s.ad + ' ' + (o.bicim || kisa)(s.d[i]) : ''; })));
        }
        var en = function (cx) { var r = kutu.getBoundingClientRect(); return Math.max(0, Math.min(N - 1, Math.round((cx - r.left - pl) / (w - pl - pr) * (N - 1)))); };
        alan.addEventListener('pointermove', function (e) { goster(en(e.clientX), e.clientX, e.clientY); });
        alan.addEventListener('pointerdown', function (e) { goster(en(e.clientX), e.clientX, e.clientY); });
        alan.addEventListener('pointerleave', function () { goster(null); }); alan.addEventListener('blur', function () { goster(null); });
        alan.addEventListener('keydown', function (e) { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; e.preventDefault(); od = Math.max(0, Math.min(N - 1, od + (e.key === 'ArrowRight' ? 1 : -1))); var r = kutu.getBoundingClientRect(); goster(od, r.left + sx(od), r.top + pt); });
        kutu.replaceChildren(svg, alan);
      });
    }
    function lejant(L) { return h('div', { class: 'pn-lejant' }, L.map(function (x) { var i = h('i', { class: x.kesik ? 'pn-lj-kesik' : 'pn-kare' }); if (!x.kesik) i.style.background = x.renk; return h('span', null, i, x.ad); })); }
    function grafikKutu(etiket) { return h('div', { class: 'pn-grafik', role: 'img', 'aria-label': etiket }); }
    function ayBas(H) { var L = []; for (var j = H.a; j >= 1; j--) L.push(AY[j - 1] + (j === H.a ? '*' : '')); for (var k = H.a + 1; k <= 12; k++) L.push(AY[k - 1] + ' plan'); return L; }
    function aySira(H, m) { var L = []; for (var j = H.a; j >= 1; j--) L.push(m[j - 1]); for (var k = H.a + 1; k <= 12; k++) L.push(m[k - 1]); return L; }
    function kademeKilit(H, kod) { return H.acik && (kod === 1 || kod === 2 || kod === 'K' || kod === 'H'); }
    function bitis(v) { return sayi(v) ? v : 0; }
    function hukumU(u) { if (!sayi(u)) return ''; var p = Math.round(u * 100); return p > 100 ? '▲ %' + (p - 100) + ' aştı' : p >= 90 ? '◆ %' + (100 - p) + ' kaldı' : '✓ %' + (100 - p) + ' kaldı'; }

    // ================================================================ Şelale (2.22): MizanSK'nın merkezi. Gelir kademe kademe akar; her kademe kendi raporunu açar.
    // Rakamlar Aylar'daki kademe tablosunun aynısı (M.kademe; bu yıl gerçekleşen). Şifresizde Gelir, Arınma, Kalan ve Hesaplarda kalan kilitli (maaşı ele verir); dokununca şifre sorulur.
    var KADEME_GIT = { 1: 'aylar', 2: 'hak', 3: 'hak', 4: 'nereye', 5: 'hak', K: 'tasarruf', 6: 'varlik', 7: 'mulk', H: 'nakit' };
    function selale(H) {
      var kd = M.kademe(H), buAy = {}, kurum = B.kurum();
      M.kademeAy(H).forEach(function (x) { if (x.tip !== 'sinif') buAy[x.kod] = x.m[H.a - 1]; });
      var adim = kd.map(function (x) {
        var top = x.kod === 'K' || x.kod === 'H', kilit = kademeKilit(H, x.kod), git = KADEME_GIT[x.kod], sg = x.ys < 0 ? -1 : 1, alt = [];
        if (!kilit) {
          if (x.bt > 0 && !top) alt.push('bütçe ' + kisa(x.bt));   // ara toplamın bütçesi (gelir + gider bütçeleri) anlamsız
          if (x.pln) alt.push('yıl sonu ' + kisa(x.ys));
          if (sayi(buAy[x.kod]) && Math.abs(buAy[x.kod]) >= 1) alt.push('bu ay ' + kisa(buAy[x.kod]));
          if (!H.acik && x.go != null && x.kod !== 1) alt.push('gelirin %' + Math.round(x.go * 100) + '’i');
        }
        var u = !kilit && x.u != null ? x.u : null, hk = u != null ? hukumU(u) : '';
        return h('button', { class: 'sl-adim' + (top ? ' sl-top' : ' krc kr' + x.kod) + (kilit ? ' sl-kilit' : ''), 'data-kod': String(x.kod),
          'aria-label': x.ad + (kilit ? ', kilitli; ' + (kurum ? 'telefondan onayla açılır' : 'şifreyle açılır') : ', ' + tl(x.ger) + (hk ? ', bütçe ' + hk.slice(2) : '') + '. ' + (AD[git] || '') + ' raporunu aç'),
          onclick: function () { if (kilit) B.ac(); else K.git(git); } },
          h('span', { class: 'sl-no', 'aria-hidden': 'true' }, top ? '=' : String(x.kod)),
          h('span', { class: 'sl-ic' }, h('span', { class: 'sl-ust' }, h('span', { class: 'sl-ad' }, x.ad),
            kilit ? h('span', { class: 'sl-k' }, K.ic('kilit', 16), kurum ? 'onayla' : 'şifreyle') : h('span', { class: 'sl-d num' + (u != null && u > 1 ? ' kirmizi' : '') }, tl(x.ger))),
            u != null ? h('span', { class: 'pn-cubuk-sar' }, B.cubuk({ h: sg * x.ger, p: sg * x.pln, b: x.bt, ince: true }), h('b', { class: 'pn-sem ' + (B.HUK[hk.charAt(0)] || 'gri') }, '%' + Math.round(u * 100))) : null,
            alt.length ? h('span', { class: 'sl-alt' }, alt.map(function (t) { return t.replace(/ /g, '\u00a0'); }).join(' · ')) : null),   // parça içinde satır kırılmaz
          h('span', { class: 'sl-ok', 'aria-hidden': 'true' }, '›'));
      });
      var liste = B.panel('sl', 'Kademe kademe · ' + H.yil, 'Oca–' + AY[H.a - 1] + ' gerçekleşen', [h('div', { class: 'sl-akis' }, adim),
        h('div', { class: 'pn-not' }, 'Gelir yukarıdan aşağı akar: önce arınma ve vecibe, sonra masraf ve hasene; kalan birikime (mali) ve mülke gider. Gider eksi. Kademeye dokununca raporu açılır.' + (H.acik ? ' Gelir, arınma, toplamlar ve gelirden başlayan şelale grafiği maaşı ele verdiği için kapalı.' : '')),
        H.acik ? B.kilitNot('şelale grafiği şifreyle açılır') : null]);
      return H.acik || !(kd[0].ger > 0) ? liste : h('div', null, h('div', { class: 'pn-iki pn-sl-iki' }, selaleGrafik(kd, H), liste));
    }
    /** 2.22: gelirden hesaplarda kalana şelale (yalnız izinle: gelir maaşı ele verir). Satır: kademenin düştüğü ya da eklediği parça; ara toplamlar sıfırdan. */
    function selaleGrafik(kd, H) {
      var gel = kd[0].ger, run = 0, adim = kd.map(function (x) {
        var top = x.kod === 'K' || x.kod === 'H' || x.kod === 1, a = top ? 0 : run, b = top ? x.ger : run + x.ger, o = { x: x, a: a, b: b, top: top, onceki: run };
        run = b; return o;
      });
      var lo = Math.min.apply(null, [0].concat(adim.map(function (s) { return Math.min(s.a, s.b); }))), hi = Math.max.apply(null, [1].concat(adim.map(function (s) { return Math.max(s.a, s.b); })));
      var yz = function (v) { return (v - lo) / (hi - lo || 1) * 100; };
      var sat = adim.map(function (s, i) {
        var x = s.x, tur = x.kod === 1 ? 'gel' : (x.kod === 'K' || x.kod === 'H') ? 'top' : x.kod >= 6 ? 'bir' : 'har', iz = h('span', { class: 'sg-iz', 'aria-hidden': 'true' });
        var c = h('i', { class: 'sg-c sg-' + tur }); c.style.left = yz(Math.min(s.a, s.b)) + '%'; c.style.width = Math.max(0.8, Math.abs(yz(s.b) - yz(s.a))) + '%'; iz.appendChild(c);
        if (i > 0) { var bg = h('i', { class: 'sg-bag' }); bg.style.left = 'calc(' + yz(s.onceki) + '% - 1px)'; iz.appendChild(bg); }
        if (lo < 0) { var z = h('i', { class: 'sg-sifir' }); z.style.left = yz(0) + '%'; iz.appendChild(z); }
        var pay = x.kod !== 1 && gel ? 'gelirin %' + Math.round(Math.abs(x.ger) / gel * 100) + '’i' : null;
        var r = h('div', { class: 'sg-sat' + (tur === 'top' || tur === 'gel' ? ' sg-sat-top' : '') + (tur === 'top' ? '' : ' kr' + x.kod), tabindex: '0', role: 'listitem', 'aria-label': x.ad + ' ' + tl(x.ger) + (pay ? ', ' + pay : '') },
          h('span', { class: 'sg-ad' }, x.ad), iz, h('span', { class: 'sg-d num' + (tur === 'top' && x.ger < 0 ? ' kirmizi' : '') }, kisa(x.ger)));
        B.odakIp(r, function () { return [x.ad, 'gerçekleşen ' + tl(x.ger), pay]; });
        return r;
      });
      return B.panel('sg', 'Gelirden hesaplara · ' + H.yil, 'Oca–' + AY[H.a - 1], [h('div', { class: 'sg', role: 'list', 'aria-label': 'Şelale: gelirden hesaplarda kalana' }, sat),
        h('div', { class: 'pn-not' }, 'Her satır bir kademenin gelirden düştüğü parçadır, kademe kendi renginde; kesik çizgi bir önceki kalanı gösterir. Kalan ve hesaplarda kalan sıfırdan çizilen ara toplamlardır (açık gri).')]);
    }

    // ================================================================ Aylar
    function aylar(H) {
      var kd = M.kademe(H), mA = M.masrafAylar(H), mk = kd[3], ma = mA.aylar[H.a - 1] || { top: 0 }, ky = M.kademeYil(H).filter(function (x) { return x.kod === 4 && x.tip === 'kademe'; })[0];
      var bitmis = mA.aylar.slice(0, H.a), asan = bitmis.filter(function (x) { return mA.pay > 0 && x.top > mA.pay; }).length;
      var ort = H.a > 1 ? (topla(bitmis, function (x) { return x.top; }) - ma.top) / (H.a - 1) : ma.top;
      var serit = h('div', { class: 'pn-serit' },
        B.kpi({ et: 'Bu ay masraf · ' + AY[H.a - 1], buyuk: tl(ma.top), kirmizi: mA.pay > 0 && ma.top > mA.pay, alt1: 'aylık bütçe payı ' + kisa(mA.pay) + ' · ay ortalaması ' + kisa(ort), rozet: mA.pay > 0 ? (ma.top > mA.pay ? ['▲', 'payı ' + kisa(ma.top - mA.pay) + ' aştı'] : ['✓', 'paydan ' + kisa(mA.pay - ma.top) + ' kaldı']) : null }),
        B.kpi({ et: 'Yıl başından masraf', buyuk: tl(-mk.ger), alt1: mk.bt > 0 ? 'yıllık bütçe ' + tl(mk.bt) : 'bütçe yok', cubuk: B.cubuk({ h: -mk.ger, p: -mk.pln, b: mk.bt }), rozet: mk.u != null ? [hukumU(mk.u).charAt(0), hukumU(mk.u).slice(2)] : null }),
        B.kpi({ et: 'Payı aşan ay', buyuk: asan + ' / ' + H.a, kirmizi: asan > H.a / 2, alt1: 'bu yıl ' + H.a + ' ayın ' + asan + ' tanesi aylık payı aştı' }),
        B.kpi({ et: 'Geçen yıla göre', buyuk: H.yVar && ky && ky.f1 != null ? yz(-ky.f1, true) : '—', kirmizi: H.yVar && ky && ky.f1 != null && ky.f1 < 0, alt1: H.yVar && ky ? 'geçen yılın aynı dönemi ' + tl(-ky.fp) : 'önceki yıllar yükleniyor' }));
      // ay ay masraf grafiği (sınıflara göre, pay çizgisi)
      var kutu = grafikKutu('Aylık masraf, sınıflara göre'), veri = mA.aylar.map(function (x) { var cur = x.ay === H.a, gel = x.ay > H.a; return { ad: AY[x.ay - 1] + (cur ? '*' : gel ? '·' : ''), deg: x.s.map(function (v) { return Math.max(0, v / 1000); }), top: Math.max(0, x.top / 1000), soluk: cur || gel, ip: [AY[x.ay - 1] + (gel ? ' (plan)' : cur ? ' (sürüyor)' : ''), 'toplam ' + kisa(x.top)].concat(mA.siniflar.map(function (s, j) { return s + ' ' + kisa(x.s[j]); })).concat(H.yVar ? ['geçen yıl ' + kisa(x.gy)] : []) }; });
      B.kolonlar(kutu, { H: genis() ? 330 : 230, veri: veri, renk: SR, cizgi: mA.pay > 0 ? mA.pay / 1000 : null, etiket: function (i) { return i === H.a - 1 ? Math.round(veri[i].top).toLocaleString('tr-TR') : null; } });
      var pAylar = B.panel('aylar', 'Ay ay masraf', 'bin TL · * sürüyor · · plan', [kutu, h('div', { class: 'pn-lejant' }, mA.siniflar.map(function (m, j) { return h('span', null, h('i', { class: 'pn-kare s' + j }), m); }), mA.pay > 0 ? h('span', null, h('i', { class: 'pn-lj-kesik' }), 'aylık bütçe payı ' + kisa(mA.pay)) : null)]);
      // kademe özeti
      var kdSat = kd.map(function (x) {
        var top = x.kod === 'K' || x.kod === 'H';
        return { ad: x.ad, kod: x.kod, tip: top ? 'top' : 'kademe', kilit: kademeKilit(H, x.kod), d: [bin(x.ger), bin(x.pln), bin(x.ys), x.bt > 0 ? bin(x.bt) : '', x.u != null ? h('span', { class: x.u > 1 ? 'kirmizi' : '' }, yz(x.u)) : '', H.yVar ? bin(x.gy) : '…', H.yVar && x.fk != null ? yz(fb(x.fk, x.ys), true) : ''],
          tam: [x.ger, x.pln, x.ys, x.bt, null, x.gy] };
      });
      var pKad = B.panel('kad', 'Kademeler', 'bin TL · bu yıl', [matris({ bas: ['Kademe', 'Gerçekleşen', 'Plan', 'Yıl sonu', 'Bütçe', 'Kullanım', 'Geçen yıl', 'Fark'], sat: kdSat, etiket: 'Kademeler', sinif: 'rp-sik' }),
        h('div', { class: 'pn-not' }, 'Gider eksi, gelir artı. Fark büyüklüğe göredir: + geçen yıldan çok (giderde daha çok harcandı). Kalan: gelirden şelalenin beş kademesi düşülünce kalan; hesaplarda kalan: yedi kademenin toplamı.' + (H.acik ? ' Maaşı ele veren satırlar kapalı; Mali kademede maaşa bağlı satırlar sayılmadı.' : ''))]);
      // ay ay tablo (sekmeli)
      var kip = durum.aylar || 'masraf', gov = h('div'), sgK = h('div');
      function tabloCiz() {
        sgK.replaceChildren(seg([['masraf', 'Masraf'], ['etiket', 'Etiket'], ['kademe', 'Kademe'], ['oteki', 'Ötekiler']], kip, function (k) { kip = durum.aylar = k; tabloCiz(); }));
        var bas = ['', 'Toplam', 'Ay ort.'].concat(ayBas(H)), L;
        if (kip === 'masraf') L = M.masrafAy(H).map(function (x) { return { ad: x.ad, tip: x.tip, alt: x.tip === 'cari' && x.bt > 0 ? 'bütçe ' + kisa(x.bt) : '', tikla: x.cari ? function () { cariAc(x.cari); } : null, d: [bin(x.ger), bin(x.ort)].concat(aySira(H, x.m).map(bin)), tam: [x.ger, x.ort].concat(aySira(H, x.m)) }; });
        else if (kip === 'etiket') { bas = ['', 'Toplam', 'Geçen yıl', 'Fark', 'Ay ort.'].concat(ayBas(H).slice(0, H.a)); L = M.etiketAy(H).map(function (x) { return { ad: x.ad, tip: x.tip === 'etiket' ? 'etiket' : x.tip, tikla: x.cari && x.tip === 'cari' ? function () { cariAc(x.cari); } : null, d: [bin(x.ger), H.yVar ? bin(x.gy) : '…', H.yVar ? yz(x.fk, true) : '', bin(x.ort)].concat(aySira(H, x.m).slice(0, H.a).map(bin)), tam: [x.ger, x.gy, null, x.ort].concat(aySira(H, x.m).slice(0, H.a)) }; }); }
        else if (kip === 'kademe') { bas = ['', 'Gerçekleşen', 'Ödeme', 'Kart', 'Aktarım', 'Diğer', 'Plan', 'Bütçe'].concat(ayBas(H)); L = M.kademeAy(H).map(function (x) { return { ad: x.ad, kod: x.kod, tip: x.tip, kilit: kademeKilit(H, x.kod), d: [bin(x.ger), bin(x.O), bin(x.KK), bin(x.T), bin(x.V), bin(x.pln), x.bt > 0 ? bin(x.bt) : ''].concat(aySira(H, x.m).map(bin)), tam: [x.ger, x.O, x.KK, x.T, x.V, x.pln, x.bt].concat(aySira(H, x.m)) }; }); }
        else { bas = ['', 'Toplam', 'Geçen yıl', 'Pay', 'Fark', 'Ay ort.'].concat(ayBas(H).slice(0, H.a)); L = M.oteki(H).map(function (x) { return { ad: x.ad, tip: x.tip, d: [bin(x.ger), H.yVar || x.tip !== 'kademe' ? bin(x.gy) : '…', sayi(x.pay) ? yz(x.pay) : '', yz(x.fk, true), bin(x.ort)].concat(aySira(H, x.m).slice(0, H.a).map(bin)), tam: [x.ger, x.gy, null, null, x.ort].concat(aySira(H, x.m).slice(0, H.a)) }; }); }
        B.doldur(gov, L.length ? matris({ bas: bas, sat: L, etiket: 'Ay ay tablo', sinif: kip === 'kademe' ? 'rp-genis rp-sik' : 'rp-genis' }) : h('div', { class: 'pn-bos' }, 'Bu yıl satır yok'),
          h('div', { class: 'pn-not' }, kip === 'masraf' ? 'Masraf kademesi sınıf ve cari; gider artı. Aylar en yeniden eskiye; gelecek aylar yazılı plandır. Ay ortalaması süren ayı saymaz. Cariye tıklayınca ayrıntısı açılır.'
            : kip === 'etiket' ? 'Etiketlerinin en az yarısı dolu masraf carileri; carinin en büyük yedi etiketi, kalanı ve etiketsiz kısmı “diğer”. Geçen yıl sütunu geçen yılın aynı aylarıdır.'
              : kip === 'kademe' ? 'Gerçekleşen, ödeme türüne göre ayrılır: ödeme (banka), kart, aktarım ve diğer. Gider eksi.' + (H.acik ? ' Gelir, Arınma ve toplamlar maaşı ele verdiği için kapalı.' : '')
                : 'Masraf kademesi dışındaki giderler: yatırım masrafı ve vergisi, mülk harcaması, mali gider; masrafla birlikte izlenir. Pay: masraf ve öteki toplamındaki payı. Geçen yıl sütunu geçen yılın aynı aylarıdır.'));
      }
      tabloCiz();
      return h('div', null, serit, h('div', { class: 'pn-iki rp-sag-genis' }, h('div', { class: 'pn-yigin' }, pAylar), h('div', { class: 'pn-yigin' }, pKad)),
        B.panel('genis', 'Ay ay', sgK, gov));
    }
    function topla(L, f) { var s = 0; L.forEach(function (x) { s += f(x); }); return s; }

    // ================================================================ Yıllar
    function yillar(H) {
      if (!H.yVar) return h('div', { class: 'pn-bos' }, K.yukleniyor('Önceki yıllar yükleniyor…'));
      var birim = durum.yBirim || 'tl', Y = M.yillar(H, birim), ky = M.kademeYil(H), m4 = ky.filter(function (x) { return x.kod === 4 && x.tip === 'kademe'; })[0];
      var v35 = ky.filter(function (x) { return (x.kod === 3 || x.kod === 5) && x.tip === 'kademe'; });
      var usd = M.yillar(H, 'usd'), ui = usd.yillar.length - 1, uSon = ui >= 0 ? -usd.d[ui][4] : 0, uOnce = ui >= 1 ? -usd.d[ui - 1][4] : 0;
      var serit = h('div', { class: 'pn-serit' },
        B.kpi({ et: 'Masraf · Oca–' + AY[H.a - 1] + ' ' + H.yil, buyuk: tl(-m4.ec), alt1: 'geçen yılın aynı dönemi ' + tl(-m4.fp), rozet: m4.f1 != null ? [m4.ec < m4.fp ? '▲' : '✓', yz(-m4.f1, true) + ' geçen yıla göre'] : null }),
        B.kpi({ et: 'Masraf · yıl sonu tahmini', buyuk: tl(-m4.ys), alt1: 'geçen yıl ' + tl(-m4.gy) + (m4.f2 != null ? ' · ' + yz(-m4.f2, true) : '') }),
        B.kpi({ et: 'Vecibe ve hasene · şimdiye dek', buyuk: tl(-topla(v35, function (x) { return x.ec; })), alt1: 'geçen yılın aynı dönemi ' + tl(-topla(v35, function (x) { return x.fp; })) }),
        B.kpi({ et: 'Masraf · dolar karşılığı', buyuk: '$' + Math.round(uSon).toLocaleString('tr-TR'), alt1: 'geçen yıl $' + Math.round(uOnce).toLocaleString('tr-TR') + ' · işlem günü kuruyla' }));
      var kutu = grafikKutu('Yıl yıl masraf, vecibe ve hasene'), sgB = seg([['tl', 'TL'], ['usd', 'Dolar']], birim, function (b) { durum.yBirim = b; ciz('yillar', true); });
      var ilkY = Math.max(0, Y.yillar.length - 10), veri = Y.yillar.slice(ilkY).map(function (y, j) { var i = j + ilkY, d = Y.d[i], s = [-d[4], -d[3], -d[5]].map(function (v) { return Math.max(0, v) / (birim === 'usd' ? 1 : 1e6); }), cur = Number(y) === H.yil; return { ad: (cur ? y + '*' : y).slice(-3).replace(/^0/, '’'), deg: s, top: s[0] + s[1] + s[2], soluk: cur, ip: [y + (cur ? ' (şimdiye dek)' : ''), 'Masraf ' + (birim === 'usd' ? '$' + kisa(-d[4]) : kisa(-d[4])), 'Vecibe ' + (birim === 'usd' ? '$' + kisa(-d[3]) : kisa(-d[3])), 'Hasene ' + (birim === 'usd' ? '$' + kisa(-d[5]) : kisa(-d[5]))] }; });
      B.kolonlar(kutu, { H: 240, veri: veri, renk: [KR[4], KR[3], KR[5]], etiket: function (i) { return i === veri.length - 1 || i === veri.length - 2 ? (birim === 'usd' ? kisa(veri[i].top) : veri[i].top.toLocaleString('tr-TR', { maximumFractionDigits: 1 })) : null; } });
      var pYil = B.panel('yil', 'Yıl yıl', sgB, [kutu, lejant([{ ad: 'Masraf', renk: KR[4] }, { ad: 'Vecibe', renk: KR[3] }, { ad: 'Hasene', renk: KR[5] }]), h('div', { class: 'pn-not' }, birim === 'usd' ? 'Son on yıl; her satır kendi işlem gününün dolar kuruyla; enflasyonun büyük kısmını ayıklar.' : 'Son on yıl; milyon TL, her yıl kendi TL’siyle (enflasyon düzeltmesi yok). * bu yıl şimdiye dek.')]);
      var sat = ky.map(function (x) { return { ad: x.ad, kod: x.kod, tip: x.tip, kilit: kademeKilit(H, x.kod), d: [bin(x.ec), bin(x.fp), yz(fb(x.f1, x.ec), true), bin(x.ys), bin(x.gy), yz(fb(x.f2, x.ys), true)], tam: [x.ec, x.fp, null, x.ys, x.gy] }; });
      var pKy = B.panel('ky', 'Kademeler · bu yıl ve geçen yıl', 'bin TL', [matris({ bas: ['', 'Oca–' + AY[H.a - 1] + ' ' + H.yil, 'aynı dönem ' + (H.yil - 1), 'Fark', 'Yıl sonu ' + H.yil, (H.yil - 1), 'Fark'], sat: sat, etiket: 'Kademeler yıl yıl', sinif: 'rp-sik' }), h('div', { class: 'pn-not' }, 'Yıl sonu = gerçekleşen + yazılı plan. Fark büyüklüğe göredir: + geçen yıldan çok (giderde daha çok harcandı).')]);
      var my = M.masrafYil(H, 8), msat = my.satirlar.map(function (x) { return { ad: x.ad, tip: x.tip, tikla: x.cari ? function () { cariAc(x.cari); } : null, d: [bin(x.ys)].concat(x.v.map(bin)), tam: [x.ys].concat(x.v) }; });
      return h('div', null, serit, h('div', { class: 'pn-iki rp-sag-genis' }, h('div', { class: 'pn-yigin' }, pYil), h('div', { class: 'pn-yigin' }, pKy)),
        B.panel('genis', 'Masraf carileri yıl yıl', 'bin TL · gerçekleşen', [matris({ bas: ['', 'Yıl sonu ' + H.yil].concat(my.yillar.map(function (y, i) { return i ? y : y + '*'; })), sat: msat, etiket: 'Masraf yıl yıl', sinif: 'rp-genis' }), h('div', { class: 'pn-not' }, '* bu yıl şimdiye dek. Cariye tıklayınca ayrıntısı açılır.')]));
    }

    // ================================================================ Nakit ve planlar
    function nakit(H) {
      var R = H.R, oz = function (a) { return M.ozet(R, a); }, gh = R.gh, tamP = B.izin() && B.P.tam && B.P.tam.k === 'tam' ? B.P.tam.T : null;
      var plan = M.tablo(R, 'plan') || [], kart = M.tablo(R, 'kart') || [], kartD = M.tablo(R, 'kartD') || [];
      var ihH = oz('İhtiyat akçesi hedefi'), ihM = oz('İhtiyat akçesi mevcut');
      var serit = h('div', { class: 'pn-serit' },
        B.kpi({ et: 'Hesaplardaki para', buyuk: tl(oz('Hesaplardaki para (Hazır + Çabuk)')), alt1: 'hazır ve çabuk; ayrılmış hesaplar sayılmaz' }),
        B.kpi({ et: 'Kart borcu', buyuk: tl(oz('Kart borcu')), alt1: kart.filter(function (k) { return k.Durum === 'ödenmedi'; }).length + ' kartta ödenmemiş ekstre' }),
        B.kpi({ et: 'İhtiyat akçesi · hedefe göre', buyuk: sayi(ihM) && sayi(ihH) && ihH > 0 ? yuzde(ihM / ihH) : '—', alt1: 'hedef ' + tl(ihH) + ' (6 aylık zorunlu gider); mevcut hesaplardaki para', rozet: sayi(ihM) && sayi(ihH) ? (ihM >= ihH ? ['✓', 'hedefin ' + kisa(ihM - ihH) + ' üstünde'] : ['◆', kisa(ihH - ihM) + ' eksik']) : null }),
        gh && sayi(gh.X14) ? B.kpi({ et: '12 ay sonra hesaplar', buyuk: tl(gh.Y14 * 1e6), alt1: 'bütçe tutarsa · bu yılın hızıyla ' + kisa(gh.Z14 * 1e6) + ' · yalnız planla ' + kisa(gh.X14 * 1e6) })
          : B.kpi({ et: '12 ay sonra hesaplar', buyuk: null, kilit: true, alt1: 'maaş girişlerini içerir' }));
      // Gelecek 12 ay (yalnız izinle)
      var pGel;
      if (gh && sayi(gh.X2)) {
        var x = ['bugün'], yp = [], yb = [], yh = [], yi = []; for (var i = 2; i <= 14; i++) { yp.push(gh['X' + i] * 1e6); yb.push(gh['Y' + i] * 1e6); yh.push(gh['Z' + i] * 1e6); yi.push(bitis(gh['AA' + i]) * 1e6); if (i > 2) x.push(String(gh['E' + (i - 1)] || '')); }
        var kG = grafikKutu('Önümüzdeki 12 ay hesaplar'); cizgi(kG, { H: 240, x: x, etiket: 'Önümüzdeki 12 ay', seriler: [{ ad: 'bütçe tutarsa', d: yb, renk: RENK[0] }, { ad: 'bu yılın hızıyla', d: yh, renk: RENK[1] }, { ad: 'yalnız planla', d: yp, renk: RENK[2] }, { ad: 'ihtiyat', d: yi, renk: GRI, kesik: true }] });
        pGel = B.panel('gel', 'Önümüzdeki 12 ay', 'ay sonu hesaplar', [kG, lejant([{ ad: 'bütçe tutarsa', renk: RENK[0] }, { ad: 'bu yılın hızıyla', renk: RENK[1] }, { ad: 'yalnız planla', renk: RENK[2] }, { ad: 'ihtiyat akçesi', kesik: true }]),
          gh.BP3 ? h('div', { class: 'pn-not' }, String(gh.BP3)) : null]);
      } else pGel = kilitPanel('gel', 'Önümüzdeki 12 ay', 'Maaş girişlerini içerdiği için kapalı.');
      var pNak;
      if (B.izin() && !tamP) {                                                                   // maaşlı görünüm açık ama Bugün'ün görüntüsü henüz yok: getir, sonra çiz
        if (!durum.tamIst) { durum.tamIst = 1; B.getir(false).then(function () { durum.tamIst = 0; if (S.ekran === 'nakit' && !S.altEkran) ciz('nakit', true); }, function () { durum.tamIst = 0; }); }
        pNak = B.panel('nak', 'Nakit seyri · 90 gün', null, K.yukleniyor('Nakit seyri yükleniyor…'));
      } else if (tamP && tamP.b && (tamP.b.u || []).length > 1) { var U = tamP.b.u.filter(function (r) { return sayi(r[0]) && sayi(r[1]); }), kN = h('div', { class: 'pn-grafik pn-nakit', role: 'img', 'aria-label': 'Nakit seyri 90 gün' }); B.grafik(kN, function (w) { B.nakitCiz(kN, w, U, tamP.b); }); pNak = B.panel('nak', 'Nakit seyri · 90 gün', null, [kN, h('div', { class: 'pn-lejant' }, h('span', null, h('i', { class: 'pn-lj-cizgi' }), 'hesaplar (yazılı plan ve kartla)'), h('span', null, h('i', { class: 'pn-lj-kesik' }), 'ihtiyat akçesi'))]); }
      else pNak = kilitPanel('nak', 'Nakit seyri · 90 gün', 'Maaş günlerini gösterdiği için kapalı.');
      // Planlar
      var pf = durum.plan || 'hepsi', gPl = h('div'), sPl = h('div');
      function planCiz() {
        sPl.replaceChildren(seg([['hepsi', 'Hepsi'], ['giden', 'Giden'], ['gelen', 'Gelen'], ['kart', 'Kart']], pf, function (k) { pf = durum.plan = k; planCiz(); }));
        var L = plan.filter(function (p) { var t = p['Tür']; if (t === 'KP') return false; if (pf === 'kart') return t === 'KART' || t === 'KARTD'; if (t === 'KART' || t === 'KARTD') return pf === 'hepsi'; return pf === 'hepsi' || (pf === 'giden' ? p.Tutar < 0 : p.Tutar > 0); })
          .sort(function (a, b) { return bitis(a.Vade) - bitis(b.Vade); }), ayk = null, n = durum.planTum ? L.length : 15;
        var t = h('div', { class: 'pn-tablo' });
        L.slice(0, n).forEach(function (p) {
          var d = seriTarih(p.Vade), k = sayi(p.Vade) ? d.getUTCFullYear() * 100 + d.getUTCMonth() : 0;
          if (k !== ayk) { ayk = k; t.appendChild(h('div', { class: 'pn-ara-bas' }, sayi(p.Vade) ? AY[d.getUTCMonth()] + ' ' + d.getUTCFullYear() : 'vadesiz')); }
          t.appendChild(h('div', { class: 'rp-pl' + (p.Durum && p.Durum !== 'açık' ? ' sari' : '') }, h('span', { class: 'pn-ys-g' }, B.gunAy(p.Vade), h('small', null, B.gunSonra(p.Vade))),
            h('span', { class: 'rp-pl-a' }, String(p.Cari || ''), h('small', null, [p['Açıklama'], p.Durum && p.Durum !== 'açık' ? p.Durum : ''].filter(Boolean).join(' · '))),
            h('span', { class: 'sag num' }, B.tlIsaret(p.Tutar), p['Döviz'] && p['Döviz'] !== 'TRY' && p['Döviz'] !== 'TL' ? h('small', null, B.miktar(Number(p['Döviz Tutar'])) + ' ' + p['Döviz']) : null)));
        });
        if (!L.length) t.appendChild(h('div', { class: 'pn-bos' }, 'Plan yok'));
        B.doldur(gPl, h('div', { class: 'pn-alt1' }, L.length + ' plan · toplam ' + B.tlIsaret(topla(L, function (p) { return bitis(p.Tutar); }))), t,
          L.length > 15 ? h('button', { class: 'pn-daha', onclick: function () { durum.planTum = !durum.planTum; planCiz(); } }, durum.planTum ? 'Daha az' : 'Tümü (' + L.length + ')') : null,
          h('button', { class: 'pn-daha', onclick: function () { B.csvIndir('Açık planlar', R.t.plan.b, R.t.plan.r, [R.t.plan.b.indexOf('Vade')]); } }, 'Planları indir (CSV)'));
      }
      planCiz();
      var pPl = B.panel('pl', 'Açık planlar', sPl, gPl);
      // Kartlar
      var kg = h('div', { class: 'pn-tablo' }, kart.map(function (k) {
        var lim = sayi(k.Limit) && k.Limit > 0 ? k['Toplam borç'] / k.Limit : null, cb = null;
        if (lim != null) { cb = h('div', { class: 'pn-lim' }); var dol = h('i'); dol.style.width = Math.min(100, lim * 100) + '%'; cb.appendChild(dol); }
        return h('div', { class: 'pn-ks' }, h('span', { class: 'pn-ks-a' }, String(k.Kart), h('small', { class: k.Durum === 'ödenmedi' ? 'sari' : null }, (bitis(k['Ödenmemiş ekstre']) ? (k.Durum === 'ödenmedi' ? '◆ ödenmedi · ' : '') + (sayi(k['Son ödeme']) ? 'son ödeme ' + B.gunAy(k['Son ödeme']) + ' · ' : '') + 'ekstre ' + tl(k['Ödenmemiş ekstre']) : 'son ekstre ödendi') + ' · ekstreye girmemiş ' + tl(k['Ekstreye girmemiş']))),
          h('span', { class: 'pn-ks-l' }, cb, lim != null ? h('small', null, yuzde(lim) + ' limit') : null), h('span', { class: 'sag num' }, tl(k['Toplam borç'])));
      }));
      var kdg = {}; kartD.forEach(function (r) { if (r.Kalan) { var a = String(r['Dönem']); kdg[a] = (kdg[a] || 0) + bitis(r.Kalan); } });
      var kdL = Object.keys(kdg).sort().map(function (a) { return { ad: AY[Number(a.slice(4, 6)) - 1] + ' ' + a.slice(0, 4), v: kdg[a] }; });
      var pKart = B.panel('kar', 'Kartlar', 'toplam ' + tl(topla(kart, function (k) { return bitis(k['Toplam borç']); })), [kg, kdL.length ? h('div', { class: 'pn-ara-bas' }, 'Dönemlere göre ödenecek (taksitler dahil)') : null, kdL.length ? yatay(kdL) : null]);
      // Mali akış (MaliD)
      var ma = M.masrafAy(H, '6 Mali').filter(function (x) { return x.tip !== 'cari' || Math.abs(x.ger) >= 50 || x.m.some(function (v) { return Math.abs(v) >= 50; }); }).map(function (x) { return { ad: x.ad, tip: x.tip, tikla: x.cari ? function () { cariAc(x.cari); } : null, d: [bin(-x.ger)].concat(aySira(H, x.m).map(function (v) { return bin(-v); })), tam: [-x.ger].concat(aySira(H, x.m).map(function (v) { return -v; })) }; });
      return h('div', null, serit, h('div', { class: 'pn-iki' }, h('div', { class: 'pn-yigin' }, pGel, pPl), h('div', { class: 'pn-yigin' }, pNak, pKart)),
        B.panel('genis', 'Mali akış · ay ay', 'bin TL · giriş artı', [matris({ bas: ['', 'Toplam'].concat(ayBas(H)), sat: ma, etiket: 'Mali akış', sinif: 'rp-genis' }), h('div', { class: 'pn-not' }, 'Mali kademe: birikim, kredi, akraba ve dış borç-alacak hareketleri (hesaba giren artı).' + (H.acik ? ' Maaşa bağlı satırlar (BES kesintisi gibi) kapalı.' : ''))]));
    }

    // ================================================================ Cari
    function cari(H) {
      var L = M.cariler(H), sec = durum.cari && L.some(function (x) { return x.ad === durum.cari; }) ? durum.cari : genis() && L.length ? L[0].ad : null, ara = durum.cariAra || '';   // bilgisayarda ilk cari açık gelir
      var liste = h('div', { class: 'rp-cliste' }), giris = h('input', { class: 'rp-ara', type: 'search', placeholder: 'Cari ara', value: ara, 'aria-label': 'Cari ara' });
      function listeCiz() {
        var q = ara.toLocaleLowerCase('tr'), son = null, kutu = h('div');
        L.filter(function (x) { return !q || x.ad.toLocaleLowerCase('tr').indexOf(q) >= 0; }).forEach(function (x) {
          var g = M.KADEME_AD[M.kno(x.kademe) - 1] + (x.sinif && x.sinif !== M.KADEME_AD[M.kno(x.kademe) - 1] ? ' · ' + M.sade(x.sinif) : '');
          if (g !== son) { son = g; kutu.appendChild(h('div', { class: 'pn-ara-bas' }, g)); }
          var bk = cariBakiye(H, x.ad, x.kademe, x.sinif), sag = bk ? (bk.kapali ? 'kapalı' : bk.durum.toLocaleLowerCase('tr') + ' ' + kisa(Math.abs(bk.v))) : (x.ger ? (M.kno(x.kademe) >= 6 ? (x.ger > 0 ? '+' : '−') : '') + kisa(Math.abs(x.ger)) : '');   // 2.24: borç-alacak carisinde bakiye
          kutu.appendChild(h('button', { class: 'rp-ci' + (x.ad === sec ? ' on' : ''), onclick: function () { durum.cari = x.ad; ciz('cari', true); } }, h('span', null, x.ad), h('span', { class: 'num muted' }, sag)));
        });
        liste.replaceChildren(kutu);
      }
      giris.addEventListener('input', function () { ara = durum.cariAra = giris.value; listeCiz(); });
      listeCiz();
      var sol = B.panel('cl', 'Cariler', L.length + ' cari', [giris, liste]);
      var sag = sec ? cariGovde(H, sec) : B.panel('cd', 'Cari seç', null, h('div', { class: 'pn-bos' }, 'Soldan bir cari seç: bu yıl ay ay, geçmiş yıllar, etiketler ve hareketler açılır.'));
      return h('div', { class: 'rp-cari' + (sec ? ' secili' : '') }, h('div', { class: 'rp-cari-sol' }, sol), h('div', { class: 'rp-cari-sag' }, sec ? h('button', { class: 'pn-btn rp-geri', onclick: function () { durum.cari = null; ciz('cari'); } }, '‹ Cariler') : null, sag));
    }
    function cariGovde(H, ad) {
      var D = M.cariDetay(H, ad), bu = D.bu, I = H.I, isr = D.gider ? 'harcanan' : 'tutar', cr = KR[parseInt(D.kademe, 10)] || RENK[0];   // carinin kademe rengi ('4 Masraf')
      var bk = cariBakiye(H, ad, D.kademe, D.sinif);   // 2.24: borç-alacak carisinde bakiye önce (bu yılın hareketi bakiye değildir)
      var serit = h('div', { class: 'pn-serit rp-serit3' },
        bk ? B.kpi({ et: 'Bakiye', buyuk: bk.kapali ? 'Kapalı' : bk.durum + ' ' + tl(Math.abs(bk.v)), alt1: bk.kapali ? 'borç ya da alacak yok' + (bk.plan ? ' · açık plan ' + tl(bk.plan) : '') : [bk.birim, bk.plan ? 'açık plan ' + tl(bk.plan) : ''].filter(Boolean).join(' · ') }) : null,
        B.kpi({ et: bk ? 'Bu yıl hareket' : 'Bu yıl ' + isr, buyuk: bk ? B.tlIsaret(bu.ger) : tl(bu.ger), alt1: bk ? 'gelen artı, giden eksi · kur farkı hariç' : bu.bt > 0 ? 'bütçe ' + tl(bu.bt) + ' · ' + hukumU(bu.u) : D.kademe + (D.sinif ? ' · ' + M.sade(D.sinif) : ''), cubuk: D.gider ? B.cubuk({ h: bu.ger, p: bu.pln, b: bu.bt }) : null }),
        bk ? null : B.kpi({ et: 'Yıl sonu', buyuk: tl(bu.ger + bu.pln), alt1: bu.pln ? 'yazılı plan ' + tl(bu.pln) : 'yazılı plan yok' }),
        B.kpi({ et: 'Geçen yıl', buyuk: H.yVar ? tl(D.gyTop) : '…', alt1: H.yVar ? 'aynı dönem ' + tl(topla(D.gy.m.slice(0, H.a), function (v) { return v; })) : 'yükleniyor' }));
      var kA = grafikKutu(ad + ' ay ay'), veri = bu.m.map(function (v, i) { var cur = i + 1 === H.a, gel = i + 1 > H.a; return { ad: AY[i] + (cur ? '*' : ''), deg: [Math.max(0, v)], top: Math.max(0, v), soluk: cur || gel, ip: [AY[i] + (gel ? ' (plan)' : ''), tl(v) + ' ₺'].concat(H.yVar ? ['geçen yıl ' + tl(D.gy.m[i])] : []) }; });
      B.kolonlar(kA, { H: 200, veri: veri, renk: [cr], cizgi: bu.bt > 0 ? bu.bt / 12 : null, etiket: function (i) { return null; } });
      var pAy = B.panel('cay', 'Ay ay · ' + H.yil, bu.bt > 0 ? 'çizgi: aylık bütçe payı ' + kisa(bu.bt / 12) : null, kA);
      var pYil = null;
      if (H.yVar && D.yillar.length > 1) {
        var bir = durum.cBirim || 'tl', kY = grafikKutu(ad + ' yıl yıl'), yv = D.yillar.map(function (y) { var v = bir === 'usd' ? y.usd : y.tl, cur = Number(y.y) === H.yil; return { ad: y.y.slice(-2) + (cur ? '*' : ''), deg: [Math.max(0, v)], top: Math.max(0, v), soluk: cur, ip: [y.y + (cur ? ' (şimdiye dek)' : ''), bir === 'usd' ? '$' + Math.round(v).toLocaleString('tr-TR') : tl(v) + ' ₺'] }; });
        B.kolonlar(kY, { H: 180, veri: yv, renk: [cr], etiket: function () { return null; } });
        pYil = B.panel('cyil', 'Yıl yıl', seg([['tl', 'TL'], ['usd', 'Dolar']], bir, function (b) { durum.cBirim = b; ciz('cari', true); }), kY);
      }
      var pEt = D.etiket.length > 1 ? B.panel('cet', 'Etiketler · bu yıl', null, yatay(D.etiket.slice(0, 12))) : null;
      var n = durum.cTum ? D.hareket.length : 30, tH = h('div', { class: 'pn-tablo' }, D.hareket.slice(0, n).map(function (r) {
        var et = [r[I['Etiket-1']], r[I['Etiket-2']], r[I['Proje']]].filter(function (v) { return v !== '' && v != null; }).join(' · '), pl = r[I['Durum']] !== 'gerçekleşen';
        return h('div', { class: 'pn-hr' + (pl ? ' plan' : '') }, h('span', { class: 'pn-hr-g' }, B.tarihTam(r[I['Tarih']]), h('small', null, pl ? 'plan' : String(r[I['Banka']] || ''))),
          h('span', { class: 'pn-hr-a' }, String(r[I['Açıklama']] || ''), et ? h('small', null, et) : null), h('span', { class: 'sag num' }, B.tlIsaret(r[I['Tutar']])));
      }));
      var pH = B.panel('char', 'Hareketler', h('button', { class: 'pn-btn', onclick: function () { B.csvIndir(ad + ' hareketleri', H.R.sb, D.hareket, [I['Tarih']]); } }, 'CSV indir'),
        [tH, D.hareket.length > 30 ? h('button', { class: 'pn-daha', onclick: function () { durum.cTum = !durum.cTum; ciz('cari', true); } }, durum.cTum ? 'Daha az' : 'Tümü (' + D.hareket.length + ')') : null, !D.hareket.length ? h('div', { class: 'pn-bos' }, 'Hareket yok') : null]);
      return h('div', null, h('h2', { class: 'rp-cbas' }, ad, h('small', null, D.kademe + (D.sinif ? ' · ' + M.sade(D.sinif) : ''))), serit,
        h('div', { class: 'rp-iki-esit' }, pAy, pYil || pEt), pYil && pEt ? pEt : null, pH);
    }
    function cariAc(ad) { durum.cari = ad; durum.cTum = false; K.git('cari'); }
    /** 2.24: Mali kademede borç-alacak carisinin bakiyesi (sunucunun `bakiye` tablosu; bütün yıllar). Tabloda yoksa kapalıdır. Kasa ve kredi borç-alacak değildir: null. */
    function cariBakiye(H, ad, kademe, sinif) {
      if (M.kno(kademe) !== 6) return null;
      var b = (M.tablo(H.R, 'bakiye') || []).filter(function (r) { return String(r.Cari) === ad; })[0];
      if (!b && (ad === 'Kasa' || ['1.Birikim', '5.Akraba', '7.DışBA', '9.Pasif'].indexOf(String(sinif || '')) < 0)) return null;
      var v = b ? bitis(b.Bakiye) : 0, d = b && /^(Borç|Alacak)$/.test(String(b.Durum)) ? String(b.Durum) : (v > 0 ? 'Borç' : 'Alacak');
      return { v: v, kapali: Math.abs(v) < 0.5, durum: d, birim: b ? birimDuzen(b.Birim) : '', plan: b ? bitis(b['Açık plan']) : 0 };
    }

    // ================================================================ Tasarruf (yalnız izinle)
    function tasarruf(H) {
      if (H.acik) return h('div', null, kilitPanel('ts', 'Tasarruf', 'Tasarruf oranı gelirin oranıdır; maaşı ele verdiği için kapalı.'));
      if (!H.yVar) return K.yukleniyor('Önceki yıllar yükleniyor…');
      var hedefE = sayi(H.R.tsH) ? H.R.tsH : null, T = M.tasarruf(H, hedefE), son = T.son;
      if (son < 1) return B.panel('ts', 'Tasarruf', null, h('div', { class: 'pn-bos' }, 'Yılın ilk ayı bitmeden oran yok.'));
      var hd = T.hedef, fark = sayi(T.ytd.o) && sayi(hd) ? T.ytd.o - hd : null;
      var serit = h('div', { class: 'pn-serit' },
        B.kpi({ et: 'Tasarruf oranı · Oca–' + AY[son - 1], buyuk: yz(T.ytd.o), rozet: fark != null ? [fark >= 0 ? '✓' : '▲', (fark >= 0 ? '+' : '−') + Math.abs(Math.round(fark * 100)) + ' puan ' + (T.hedefElle ? 'hedefe' : 'geçen yıla') + ' göre'] : null, alt1: 'biten aylar; gelirden şelalenin beş kademesi düşülünce kalan' }),
        B.kpi({ et: T.hedefElle ? 'Hedef (senin yazdığın)' : 'Hedef (geçen yılın aynı dönemi)', buyuk: yz(hd), alt1: 'geçen yıl aynı dönem ' + yz(T.gy.o) }),
        B.kpi({ et: 'Son 12 ay', buyuk: yz(T.son12.o), alt1: 'biriken ' + tl(T.son12.kal) }),
        B.kpi({ et: 'Bu yıl biriken', buyuk: tl(T.ytd.kal), alt1: 'yıl sonu tahmini oran ' + yz(T.ys.o) + ' (yazılı planla)' }));
      var kO = grafikKutu('Ay ay tasarruf oranı'), veri = T.aylar.slice(0, son).map(function (x, i) { var o = sayi(x.o) ? x.o : 0; return { ad: AY[i], deg: [Math.max(0, o * 100)], top: Math.max(0, o * 100), soluk: sayi(hd) && o < hd, ip: [AY[i], 'oran ' + yz(x.o), 'geçen yıl ' + yz(T.gyAylar[i].o)] }; });
      B.kolonlar(kO, { H: 220, veri: veri, renk: [RENK[2]], cizgi: sayi(hd) ? hd * 100 : null, etiket: function (i) { return Math.round(veri[i].top) + ''; } });
      var pAy = B.panel('tsay', 'Ay ay oran', 'yüzde · çizgi hedef; hedefin altındaki ay soluk', kO);
      var p = T.ytd.p, g = T.ytd.gel, yol = [['Arınma', -p[2]], ['Vecibe', -p[3]], ['Masraf', -p[4]], ['Hasene', -p[5]], ['Kalan', T.ytd.kal]].map(function (x, i) { return { ad: x[0], v: g ? x[1] / g * 100 : 0, renk: i === 4 ? '#C9D0DA' : KR[i + 2] }; });
      var pYol = B.panel('tsyol', '100 liranın yolu', 'Oca–' + AY[son - 1], [yatay(yol, function (v) { return eksi(v.toLocaleString('tr-TR', { maximumFractionDigits: 1 })) + ' ₺'; }), h('div', { class: 'pn-not' }, 'Gelirin her 100 lirasından kademelere giden; arınma, vecibe ve hasene haktır, iyi ya da kötü sayılmaz.')]);
      var ls = function (L) { return L.length ? yatay(L.map(function (x) { return { ad: x.ad, v: x.d * 100, alt: yz(x.gy) + ' → ' + yz(x.bu), tikla: function () { cariAc(x.ad); } }; }), function (v) { return (v > 0 ? '+' : '−') + Math.abs(v).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' puan'; }) : h('div', { class: 'pn-bos' }, 'yok'); };
      var pNe = B.panel('tsne', 'Oranı ne oynattı', 'masraf carilerinin gelirdeki payı, geçen yılın aynı dönemine göre', [h('div', { class: 'pn-ara-bas' }, 'Payı artan'), ls(T.artan), h('div', { class: 'pn-ara-bas' }, 'Payı azalan'), ls(T.azalan)]);
      return h('div', null, serit, h('div', { class: 'pn-iki' }, h('div', { class: 'pn-yigin' }, pAy, pYol), h('div', { class: 'pn-yigin' }, pNe)));
    }

    // ================================================================ Bütçe 2027
    function butce27(H) {
      var B27 = H.R.b27 || []; if (B27.length < 3) return B.panel('b27', 'Bütçe 2027', null, h('div', { class: 'pn-bos' }, 'Bütçe 2027 sayfası okunamadı'));
      var bas = B27[0], not = B27[1] && B27[1][1], L = B27.slice(2), satir = function (ad) { return L.filter(function (r) { return String(r[1]).trim() === ad; })[0]; };
      var ms = satir('Masraf'), ve = satir('Vecibe'), ha = satir('Hasene');
      var kpiS = function (r, et) { return r ? B.kpi({ et: et + ' · 2027', buyuk: sayi(r[4]) ? tl(r[4] * 1000) : '—', alt1: '2026 ' + (sayi(r[3]) ? tl(r[3] * 1000) : '—') + (sayi(r[11]) ? ' · ' + yz(r[11], true) : '') + (sayi(r[5]) ? ' · ayda ' + kisa(r[5] * 1000) : '') }) : null; };
      var serit = h('div', { class: 'pn-serit' }, kpiS(ms, 'Masraf'), kpiS(ve, 'Vecibe'), kpiS(ha, 'Hasene'),
        B.kpi({ et: 'Çeyrekler · Masraf', buyuk: null, ek: ms ? yatay([6, 7, 8, 9].map(function (c, i) { return { ad: 'Ç' + (i + 1), v: sayi(ms[c]) ? ms[c] : 0 }; }), function (v) { return Math.round(v).toLocaleString('tr-TR') + ' bin'; }) : null, alt1: 'aylık bütçe, bin TL' }));
      // satır türü: kademe (1. sütunda rakam), toplam (Σ), bölüm başlığı (rakam yerine sütun adları), dip not (rakamsız uzun metin), sınıf (rakamlı, notsuz), cari/kalem (notlu)
      var dip = [], sat = [];
      L.forEach(function (r) {
        var a = String(r[0] == null ? '' : r[0]).trim(), b = String(r[1] == null ? '' : r[1]).trim(), bos = [2, 3, 4, 5].every(function (c) { return r[c] === '' || r[c] == null; }), yaziBas = typeof r[2] === 'string' && /^\d{4}$/.test(r[2].trim());
        if (bos && !r[12] && b.length > 40) { dip.push(b); return; }
        var tip = /^\d$/.test(a) ? 'kademe' : a === 'Σ' ? 'top' : yaziBas ? 'altbas' : !bos && !r[12] ? 'sinif' : 'satir';
        var f = function (c) { return sayi(r[c]) ? Math.round(r[c]).toLocaleString('tr-TR') : String(r[c] == null ? '' : r[c]); };
        sat.push({ ad: b, tip: tip, d: [f(2), f(3), h('span', { class: r[4] === '' && tip !== 'altbas' ? 'rp-gri' : '' }, f(4)), f(5), f(6), f(7), f(8), f(9), sayi(r[11]) ? yz(r[11], true) : tip === 'altbas' ? f(11) : '', h('span', { class: 'rp-not' }, String(r[12] || ''))] });
      });
      return h('div', null, serit, B.panel('genis', 'Bütçe 2027', 'bin TL · senin sayfan', [matris({ bas: [''].concat([2, 3, 4, 5, 6, 7, 8, 9, 11, 12].map(function (c) { return String(bas[c] || ''); })), sat: sat, etiket: 'Bütçe 2027', sinif: 'rp-genis rp-b27 rp-uzun' }),
        not ? h('div', { class: 'pn-not' }, String(not)) : null].concat(dip.map(function (t) { return h('div', { class: 'pn-not' }, t); })).concat([H.acik ? h('div', { class: 'pn-not' }, 'Gelire göre bölüm maaşı ele verdiği için kapalı.') : null])));
    }

    // ================================================================ Varlık
    function varlik(H) {
      var R = H.R, vb = M.ix(R.vr.b), V = R.vr.r, deg = function (r) { return bitis(r[vb['Değer']]); }, sn = function (r) { return String(r[vb['Sınıf']] || ''); }, ayr = function (r) { return String(r[vb['Ayrılmış']] || '') === 'E'; };
      var fin = topla(V.filter(function (r) { return !ayr(r) && ['Gayrimenkul', 'Araç', 'Borç', 'Alacak'].indexOf(sn(r)) < 0; }), deg), gm = topla(V.filter(function (r) { return sn(r) === 'Gayrimenkul' || sn(r) === 'Araç'; }), deg), brc = topla(V.filter(function (r) { return sn(r) === 'Borç'; }), deg);
      var seyir = M.tablo(R, 'seyir'), bakiye = M.tablo(R, 'bakiye') || [];
      var serit = h('div', { class: 'pn-serit' },
        B.kpi({ et: 'Net varlık', buyuk: tl(M.ozet(R, 'Net varlık (nominal)')), alt1: 'finansal + mülk + alacak − borç' }),
        B.kpi({ et: 'Finansal varlık', buyuk: tl(fin), alt1: 'hesap, fon, döviz, altın, BES' }),
        B.kpi({ et: 'Ev ve araç', buyuk: tl(gm), alt1: 'bugünkü değer (tanımdan)' }),
        sayi(M.ozet(R, 'Net varlık · alacak')) ? (function () {
          var al = bitis(M.ozet(R, 'Net varlık · alacak')), kb = Math.abs(bitis(M.ozet(R, 'Net varlık · kişilere borç'))), kr = Math.abs(bitis(M.ozet(R, 'Net varlık · kredi'))), ka = Math.abs(bitis(M.ozet(R, 'Net varlık · kart')));
          return B.kpi({ et: 'Alacak − borç', buyuk: B.tlIsaret(al - kb - kr - ka), alt1: 'alacak ' + tl(al) + ' · kişilere borç ' + tl(kb) + (kr ? ' · kredi ' + tl(kr) : '') + ' · kart ' + tl(ka) });
        })() : B.kpi({ et: 'Borç', buyuk: tl(Math.abs(brc) + Math.abs(bitis(M.ozet(R, 'Kart borcu')))), alt1: 'kişilere ' + tl(Math.abs(brc)) + ' · kart ' + tl(Math.abs(bitis(M.ozet(R, 'Kart borcu')))) }));
      var pSey;
      if (seyir && seyir.length > 2) {
        var bir = durum.vBirim || 'Net varlık', S0 = seyir.filter(function (r) { return sayi(r.Tarih) && sayi(r[bir]); }).sort(function (a, b) { return a.Tarih - b.Tarih; }), kS = grafikKutu('Net varlık seyri');
        cizgi(kS, { H: 240, x: S0.map(function (r) { var d = seriTarih(r.Tarih); return AY[d.getUTCMonth()] + ' ’' + String(d.getUTCFullYear()).slice(2); }), seriler: [{ ad: bir, d: S0.map(function (r) { return r[bir]; }), renk: RENK[0] }], sifir: false, bicim: bir === 'Gram altın' ? function (v) { return Math.round(v).toLocaleString('tr-TR') + ' gr'; } : bir === 'USD' ? function (v) { return '$' + kisa(v); } : kisa });
        pSey = B.panel('sey', 'Net varlık seyri', seg([['Net varlık', 'TL'], ['Reel', 'Reel'], ['Gram altın', 'Altın'], ['USD', 'Dolar']], bir, function (b) { durum.vBirim = b; ciz('varlik', true); }), [kS, h('div', { class: 'pn-not' }, 'Reel: 2025 TL’siyle (TÜFE). Her nokta o günün kuru ve fiyatıyla.')]);
      } else pSey = kilitPanel('sey', 'Net varlık seyri', 'Net varlığın değişimi maaşı ele verdiği için kapalı.');
      var gk = durum.vGrup || 'Nakde dönüş', grp = {}; V.forEach(function (r) { if (sn(r) === 'Borç' || sn(r) === 'Alacak' || ayr(r)) return; var k = String(r[vb[gk]] || '—'); grp[k] = (grp[k] || 0) + deg(r); });
      var gL = Object.keys(grp).map(function (k) { return { ad: k, v: grp[k] }; }).sort(function (a, b) { return b.v - a.v; });
      var pDag = B.panel('dag', 'Dağılım', seg([['Nakde dönüş', 'Nakde dönüş'], ['Sınıf', 'Sınıf'], ['Kişi', 'Kişi']], gk, function (k) { durum.vGrup = k; ciz('varlik', true); }), [yatay(gL), h('div', { class: 'pn-not' }, 'Varlıklar; borç düşülmeden, ayrılmış hesaplar (zekat, arınma) hariç. Nakde dönüş hızı: hazır (vadesiz TL), çabuk (döviz, maden, fon, katılım), yavaş (araç), durağan (ev). BES ayrı.')]);
      var sinifler = [], sifirN = 0; V.forEach(function (r) { if (sinifler.indexOf(sn(r)) < 0) sinifler.push(sn(r)); });
      var vsat = []; sinifler.forEach(function (s) {
        var G = V.filter(function (r) { return sn(r) === s; });
        if (G.every(function (r) { return Math.abs(deg(r)) < 0.5 && !(Number(r[vb['Miktar']]) || 0); })) { sifirN += G.length; return; }
        vsat.push({ ad: s, tip: 'sinif', d: ['', '', '', bin(topla(G, deg)), ''], tam: [null, null, null, topla(G, deg)] });
        G.sort(function (a, b) { return deg(b) - deg(a); }).forEach(function (r) {
          if (Math.abs(deg(r)) < 0.5 && !(Number(r[vb['Miktar']]) || 0)) { sifirN++; return; }
          var gun = sayi(r[vb['Fiyat tarihi']]) ? Math.round((Number(H.R.bugun) || 0) - r[vb['Fiyat tarihi']]) : null;
          vsat.push({ ad: String(r[vb['Ad']] || r[vb['Alt']] || ''), alt: [r[vb['Kişi']], r[vb['Banka']]].filter(Boolean).join(' · '), d: [r[vb['Birim']] && r[vb['Birim']] !== 'TRY' ? B.miktar(r[vb['Miktar']]) + ' ' + r[vb['Birim']] : '', sayi(r[vb['Fiyat']]) && r[vb['Birim']] !== 'TRY' ? B.miktar(r[vb['Fiyat']]) : '', gun != null && gun > 7 ? h('span', { class: 'sari' }, '◆ ' + gun + ' gün') : '', bin(deg(r)) || '0', notDuzen(r[vb['Not']])], sinif: [null, null, null, null, 'rp-sol'], tam: [null, null, null, deg(r)] });
        });
      });
      var pTab = B.panel('genis', 'Varlıklar', 'bin TL · bugünkü değer', [matris({ bas: ['', 'Miktar', 'Fiyat', 'Fiyat yaşı', 'Değer', 'Not'], sat: vsat, etiket: 'Varlıklar' }),
        sifirN ? h('div', { class: 'pn-not' }, sifirN + ' sıfır bakiyeli hesap listede yok.') : null,
        sinifler.some(function (s) { return s === 'Borç' || s === 'Alacak'; }) ? h('div', { class: 'pn-not' }, 'Borç ve alacak sınıfı hane içidir (ortak birikim ile aile fertleri arası); net varlığa ve finansal varlığa girmez.') : null,
        H.acik ? h('div', { class: 'pn-not' }, 'Vadesiz TL hesaplar tek satırda: maaşın yattığı hesabın bakiyesi maaşı ele verir; hesap hesap ' + (B.kurum() ? 'telefondan onayla' : 'şifreyle') + ' görünür.') : null]);
      var bsat = bakiye.map(function (b) { return { ad: String(b.Cari), alt: [b.Grup, M.sade(b['Sınıf'])].filter(function (x, i, L) { return x && L.indexOf(x) === i; }).join(' · '), tikla: function () { cariAc(b.Cari); }, sinif: ['rp-metin', '', '', '', 'rp-metin'], d: [birimDuzen(b.Birim), bin(b.Bakiye), bin(b['Açık plan']), bin(b['Plan sonrası']), String(b.Durum || '')], tam: [null, b.Bakiye, b['Açık plan'], b['Plan sonrası']] }; });
      var pBak = B.panel('genis', 'Kişiler · borç ve alacak', 'bin TL', [matris({ bas: ['', 'Birim', 'Bakiye', 'Açık plan', 'Plan sonrası', 'Durum'], sat: bsat, etiket: 'Bakiyeler' }), h('div', { class: 'pn-not' }, 'Bakiye defterdeki tarihsel TL’dir ve defter yönündedir: eksi bakiye alacak (verilen), artı bakiye borç (alınan). Birim sütunu borcun ya da alacağın kendi cinsidir.')]);
      return h('div', null, serit, h('div', { class: 'pn-iki' }, h('div', { class: 'pn-yigin' }, pSey), h('div', { class: 'pn-yigin' }, pDag)), pTab, pBak);
    }

    // ================================================================ Yatırım ve emeklilik
    function yatirim(H) {
      var Y0 = M.tablo(H.R, 'yatırım') || [], BS = M.tablo(H.R, 'bes') || [], ytop = function (k) { return topla(Y0, function (r) { return bitis(r[k]); }); };
      var bes = BS.filter(function (r) { return r['Sözleşme'] && !/^Toplam/i.test(String(r['Sözleşme'])); }), btop = function (k) { return topla(bes, function (r) { return bitis(r[k]); }); };
      var serit = h('div', { class: 'pn-serit' },
        B.kpi({ et: 'Yatırım değeri', buyuk: tl(ytop('Değer')), alt1: 'maliyet ' + tl(ytop('Maliyet')) }),
        B.kpi({ et: 'Fark', buyuk: B.tlIsaret(ytop('Fark')), alt1: ytop('Maliyet') ? yz(ytop('Fark') / ytop('Maliyet'), true) + ' maliyete göre' : '' }),
        B.kpi({ et: 'Bu yıl kazanç', buyuk: B.tlIsaret(ytop('Bu yıl kazanç')), alt1: 'satışlarda FIFO ile; onay bekleyen ' + tl(ytop('Onay bekleyen kazanç')) }),
        B.kpi({ et: 'BES · bugün ayrılsam', buyuk: tl(btop('Ele geçen')), alt1: 'brüt ' + tl(btop('Brüt')) + ' · devlet katkısı ' + tl(btop('Devlet katkısı')) }));
      var ysG = 0, ys = Y0.filter(function (r) { var bos = Math.abs(bitis(r['Değer'])) < 0.5 && Math.abs(bitis(r['Bu yıl kazanç'])) < 0.5 && Math.abs(bitis(r['Onay bekleyen kazanç'])) < 0.5; if (bos) ysG++; return !bos; }).map(function (r) { return { ad: String(r['Araç']), alt: [r['Tür'], r.Hesap].filter(Boolean).join(' · '), d: [B.miktar(r.Adet), bin(r.Maliyet), bin(r['Değer']), h('span', { class: r.Fark < 0 ? 'kirmizi' : 'tp' }, bin(r.Fark)), yz(r['Fark %'], true), bin(r['Bu yıl kazanç']), /^bakiye tuttu$/i.test(String(r['Doğrulama'] || '')) ? h('span', { class: 'tp', title: 'bakiye tuttu', 'aria-label': 'bakiye tuttu' }, '✓') : String(r['Doğrulama'] || '')], tam: [null, r.Maliyet, r['Değer'], r.Fark, null, r['Bu yıl kazanç']] }; });
      var tg = {}; Y0.forEach(function (r) { tg[r['Tür']] = (tg[r['Tür']] || 0) + bitis(r['Değer']); });
      var pY = B.panel('genis', 'Yatırımlar', 'bin TL', [yatay(Object.keys(tg).filter(function (k) { return Math.abs(tg[k]) >= 0.5; }).map(function (k) { return { ad: k, v: tg[k] }; }).sort(function (a, b) { return b.v - a.v; }), function (v) { return bin(v) || '0'; }), matris({ bas: ['Araç', 'Adet', 'Maliyet', 'Değer', 'Fark', 'Fark %', 'Bu yıl kâr', 'Doğrulama'], sat: ys, etiket: 'Yatırımlar' }),
        h('div', { class: 'pn-not' }, 'Bu yıl kâr: bu yıl satılanların FIFO kârı (eldeki adet sıfır olsa da). ✓: hesap bakiyesi defterle tuttu.' + (ysG ? ' Bu yıl hareketi olmayan ' + ysG + ' boş araç listede yok.' : ''))]);
      var bs = BS.map(function (r) { var top = /^Toplam/i.test(String(r['Sözleşme'] || '')); return { ad: String(r['Sözleşme'] || ''), alt: String(r['Kişi'] || ''), tip: top ? 'top' : '', d: [bin(r['Brüt']), bin(r['Devlet katkısı']), bin(r['Kesinti']), bitis(r['Brüt']) >= 50 && Math.abs(bitis(r['Ele geçen'])) < 50 ? '0' : bin(r['Ele geçen'])].concat(H.acik ? [] : [bin(r['Bu yıl katkı'])]).concat([sayi(r['Sonraki hak ediş']) ? B.tarihTam(r['Sonraki hak ediş']) : String(r['Sonraki hak ediş'] || '')]), tam: [r['Brüt'], r['Devlet katkısı'], r['Kesinti'], r['Ele geçen']].concat(H.acik ? [] : [r['Bu yıl katkı']]) }; });
      var kp = {}; bes.forEach(function (r) { var k = String(r['Kişi'] || '—'); kp[k] = kp[k] || { b: 0, e: 0 }; kp[k].b += bitis(r['Brüt']); kp[k].e += bitis(r['Ele geçen']); });
      var kB = grafikKutu('BES kişi kişi'), kv = Object.keys(kp).map(function (k) { return { ad: k, deg: [kp[k].e / 1000, Math.max(0, kp[k].b - kp[k].e) / 1000], top: kp[k].b / 1000, ip: [k, 'brüt ' + tl(kp[k].b), 'ele geçen ' + tl(kp[k].e)] }; });
      if (kv.length) B.kolonlar(kB, { H: 200, veri: kv, renk: [KR[6], '#3b4a5e'], etiket: function () { return null; } });
      var pB = B.panel('genis', 'Bireysel emeklilik', 'bin TL', [kv.length ? kB : null, kv.length ? lejant([{ ad: 'ele geçen', renk: KR[6] }, { ad: 'ayrılınca kaybedilen', renk: '#3b4a5e' }]) : null,
        matris({ bas: ['Sözleşme', 'Brüt', 'Devlet katkısı', 'Kesinti', 'Ele geçen'].concat(H.acik ? [] : ['Bu yıl katkı']).concat(['Sonraki hak ediş']), sat: bs, etiket: 'BES' }),
        h('div', { class: 'pn-not' }, 'Ele geçen: bugün ayrılınca; brütten hak edilmemiş devlet katkısı ve kesinti düşülür.' + (H.acik ? ' “Bu yıl katkı” sütunu maaş kesintisini ele verdiği için yok.' : ''))]);
      return h('div', null, serit, pY, pB);
    }

    // ================================================================ Mülkler
    function mulk(H) {
      var bir = durum.mBirim || 'TL', L = M.mulkler(H, bir), f = bir === 'Gram altın' ? function (v) { return sayi(v) ? Math.round(v).toLocaleString('tr-TR') + ' gr' : '—'; } : bir === 'USD' ? function (v) { return sayi(v) ? '$' + Math.round(v).toLocaleString('tr-TR') : '—'; } : tl;
      if (!L.length) return B.panel('ml', 'Mülkler', null, h('div', { class: 'pn-bos' }, 'Mülk yok'));
      var deger = topla(L, function (m) { return bitis(m.deger); }), mal = topla(L, function (m) { return bitis(m.top['net maliyet']); }), net = topla(L, function (m) { return bitis(m.top['net']); });
      var sgB = seg([['TL', 'TL'], ['Reel (2025 TL)', 'Reel'], ['Gram altın', 'Altın'], ['USD', 'Dolar']], bir, function (b) { durum.mBirim = b; ciz('mulk', true); });
      var serit = h('div', { class: 'pn-serit' },
        B.kpi({ et: 'Bugünkü değer', buyuk: f(deger), alt1: L.length + ' mülk' }), B.kpi({ et: 'Net maliyet', buyuk: f(mal), alt1: 'mülke konan − geri gelen + kur farkı (altın ya da dövizle borçlanılan alımda)' }),
        B.kpi({ et: 'Toplam maliyet', buyuk: f(net), alt1: 'net maliyet + bağlı gider − bağlı gelir (kira, aidat, vergi, bakım)' }), B.kpi({ et: 'Birim', buyuk: null, ek: sgB, alt: bir === 'TL' ? 'her yıl kendi TL’siyle' : bir === 'Reel (2025 TL)' ? 'TÜFE ile 2025 TL’si' : 'o günün fiyatıyla' }));
      var kartlar = L.map(function (m) {
        var yl = m.yil.filter(function (y) { return Object.keys(y).length > 1; }), kY = grafikKutu(m.ad + ' yıl yıl');
        var veri = yl.map(function (y) { var a = Math.max(0, bitis(y['mülke konan'])), g = Math.max(0, bitis(y['bağlı gider']) * -1); return { ad: String(y.y).slice(-2), deg: [a / 1000, g / 1000], top: (a + g) / 1000, ip: [y.y, 'mülke konan ' + f(y['mülke konan']), 'bağlı gelir ' + f(y['bağlı gelir']), 'bağlı gider ' + f(y['bağlı gider'])] }; });
        if (veri.length) B.kolonlar(kY, { H: 160, veri: veri, renk: [KR[7], KR[4]], etiket: function () { return null; } });
        return B.panel('mk', m.ad, String(m.sinif || ''), [h('div', { class: 'rp-mk' },
          h('div', null, h('div', { class: 'pn-et' }, 'Bugünkü değer'), h('div', { class: 'pn-orta num' }, f(m.deger)), m.degerNot && !/bugünkü/.test(m.degerNot) ? h('div', { class: 'pn-alt sari' }, String(m.degerNot)) : null),
          h('div', null, h('div', { class: 'pn-et' }, 'Net maliyet'), h('div', { class: 'pn-orta num' }, f(m.top['net maliyet'])), h('div', { class: 'pn-alt' }, 'konan ' + f(m.top['mülke konan']) + ' · geri ' + f(m.top['geri gelen']) + (Math.abs(bitis(m.top['kur farkı'])) >= 1 ? ' · kur farkı ' + f(m.top['kur farkı']) : ''))),
          h('div', null, h('div', { class: 'pn-et' }, 'Toplam maliyet'), h('div', { class: 'pn-orta num' }, f(m.top['net'])), h('div', { class: 'pn-alt' }, 'bağlı gider ' + f(Math.abs(bitis(m.top['bağlı gider']))) + ' · bağlı gelir ' + f(m.top['bağlı gelir'])))),
          veri.length ? kY : null, veri.length ? lejant([{ ad: 'mülke konan', renk: KR[7] }, { ad: 'bağlı gider', renk: KR[4] }]) : null,
          m.evre.length ? h('div', { class: 'pn-ara-bas' }, 'Evreler') : null, m.evre.length ? yatay(m.evre.map(function (x) { return { ad: x.ad, v: bitis(x.v) }; }), f) : null]);
      });
      var a = [], b2 = []; kartlar.forEach(function (k, i) { (i % 2 ? b2 : a).push(k); });
      return h('div', null, serit, h('div', { class: 'pn-iki' }, h('div', { class: 'pn-yigin' }, a), h('div', { class: 'pn-yigin' }, b2)));
    }

    // ================================================================ Hak
    function hak(H) {
      var Z = M.tablo(H.R, 'zekat') || [], A = M.tablo(H.R, 'arınma'), hk = M.hakAy(H), kd = M.kademe(H), ve = kd[2], ha = kd[4];
      var top = Z.filter(function (r) { return /^Toplam/i.test(String(r['Kişi'])); })[0], kisiler = Z.filter(function (r) { return !/^(Toplam|Hedef)/i.test(String(r['Kişi'])); });
      var serit = h('div', { class: 'pn-serit' },
        B.kpi({ et: 'Zekat farzı', buyuk: tl(top ? top.Farz : topla(kisiler, function (r) { return bitis(r.Farz); })), alt1: 'ödenen ' + tl(top ? top['Ödenen'] : topla(kisiler, function (r) { return bitis(r['Ödenen']); })) }),
        B.kpi({ et: 'Zekat kalan', buyuk: tl(top ? top.Kalan : topla(kisiler, function (r) { return bitis(r.Kalan); })), kirmizi: (top ? top.Kalan : 0) > 0, alt1: 'nafile ' + tl(top ? top.Nafile : 0) }),
        B.kpi({ et: 'Vecibe · bu yıl', buyuk: tl(-ve.ger), alt1: ve.bt > 0 ? 'bütçe ' + tl(ve.bt) + (ve.pln ? ' · yıl sonu ' + tl(-(ve.ger + ve.pln)) : '') : '', cubuk: B.cubuk({ h: -ve.ger, p: -ve.pln, b: ve.bt }) }),
        B.kpi({ et: 'Hasene · bu yıl', buyuk: tl(-ha.ger), alt1: ha.bt > 0 ? 'bütçe ' + tl(ha.bt) + (ha.pln ? ' · yıl sonu ' + tl(-(ha.ger + ha.pln)) : '') : '', cubuk: B.cubuk({ h: -ha.ger, p: -ha.pln, b: ha.bt }) }));
      var zs = Z.map(function (r) { var t = /^(Toplam|Hedef)/i.test(String(r['Kişi'])); return { ad: String(r['Kişi']), tip: t ? 'top' : '', alt: t ? '' : String(r.Sebep || ''), d: [bin(r.Matrah), bin(r.Nisap), sayi(r['Nisap katı']) ? r['Nisap katı'].toLocaleString('tr-TR', { maximumFractionDigits: 1 }) : '', bin(r.Farz), bin(r['Ödenen']), bin(r.Kalan), bin(r.Nafile)], tam: [r.Matrah, r.Nisap, null, r.Farz, r['Ödenen'], r.Kalan, r.Nafile] }; });
      var pZ = B.panel('genis', 'Zekat', 'bin TL · ' + String((Z[0] || {})['Zekat yılı'] || ''), [matris({ bas: ['Kişi', 'Matrah', 'Nisap', 'Nisap katı', 'Farz', 'Ödenen', 'Kalan', 'Nafile'], sat: zs, etiket: 'Zekat' }), h('div', { class: 'pn-not' }, 'Hesaplar ve hatırlatır; hüküm vermez. Fert fert ayrı matrah ve nisap; çocukta farz yok (bilgi). Ödenen ve kalan zekat yılınadır (Ramazan’dan Ramazan’a); Ay ay tablosu takvim yılıdır.' + (H.acik ? ' Gelir hedefi satırı maaşı ele verdiği için kapalı.' : ''))]);
      var pA;
      if (A && A.length) {
        var As = A.filter(function (r) { return sayi(r['Birikimli hedef']); }), kA = grafikKutu('Arınma birikimli');
        cizgi(kA, { H: 200, x: As.map(function (r) { var d = String(r['Dönem']); return AY[Number(d.slice(4, 6)) - 1] + ' ’' + d.slice(2, 4); }), seriler: [{ ad: 'birikimli hedef', d: As.map(function (r) { return r['Birikimli hedef']; }), renk: GRI, kesik: true }, { ad: 'birikimli ayrılan', d: As.map(function (r) { return r['Birikimli ayrılan']; }), renk: KR[2] }] });
        pA = B.panel('ar', 'Arınma', 'dönem dönem', [kA, lejant([{ ad: 'birikimli hedef', kesik: true }, { ad: 'birikimli ayrılan', renk: KR[2] }])]);
      } else pA = kilitPanel('ar', 'Arınma', 'Arınma gelirin oranıdır; maaşı ele verdiği için kapalı.');
      var tb = function (L) { return L.map(function (x) { return { ad: x.ad, tip: x.tip, tikla: x.cari ? function () { cariAc(x.cari); } : null, d: [bin(x.ger)].concat(aySira(H, x.m).slice(0, H.a).map(bin)), tam: [x.ger].concat(aySira(H, x.m).slice(0, H.a)) }; }); };
      var kip = durum.hak || 've', sgH = seg([['ve', 'Vecibe'], ['ha', 'Hasene']], kip, function (k) { durum.hak = k; ciz('hak', true); });
      var pD = B.panel('genis', 'Ay ay', sgH, matris({ bas: ['', 'Toplam'].concat(ayBas(H).slice(0, H.a)), sat: tb(hk[kip === 've' ? 0 : 1]), etiket: 'Hak ay ay', sinif: 'rp-genis' }));
      var pY = null;
      if (H.yVar) { var Yl = M.yillar(H, 'tl'), kY = grafikKutu('Vecibe ve hasene yıl yıl'), hi0 = Math.max(0, Yl.yillar.length - 10), vv = Yl.yillar.slice(hi0).map(function (y, j) { var i = j + hi0, d = Yl.d[i], cur = Number(y) === H.yil; return { ad: y.slice(-2) + (cur ? '*' : ''), deg: [Math.max(0, -d[3]) / 1000, Math.max(0, -d[5]) / 1000], top: Math.max(0, -d[3] - d[5]) / 1000, soluk: cur, ip: [y, 'vecibe ' + tl(-d[3]), 'hasene ' + tl(-d[5])] }; }); B.kolonlar(kY, { H: 200, veri: vv, renk: [KR[3], KR[5]], etiket: function () { return null; } }); pY = B.panel('hy', 'Yıl yıl', 'son on yıl · bin TL, her yıl kendi TL’siyle', [kY, lejant([{ ad: 'Vecibe', renk: KR[3] }, { ad: 'Hasene', renk: KR[5] }])]); }
      return h('div', null, serit, pZ, h('div', { class: 'pn-iki' }, h('div', { class: 'pn-yigin' }, pY || pA), h('div', { class: 'pn-yigin' }, pY ? pA : null)), pD);
    }

    // ================================================================ Projeler
    function projeler(H) {
      var L = M.projeler(H); if (!L.length) return B.panel('pr', 'Projeler', null, h('div', { class: 'pn-bos' }, 'Proje yok'));
      var acik = L.filter(function (p) { return !sayi(p.bit) || p.bit === ''; });
      var btVar = L.some(function (p) { return sayi(p.butce) && p.butce > 0; });
      var serit = h('div', { class: 'pn-serit' },
        B.kpi({ et: 'Projeler', buyuk: String(L.length), alt1: acik.length + ' süren' }),
        B.kpi({ et: 'Süren projelerde harcanan', buyuk: tl(topla(acik, function (p) { return p.harcanan; })), alt1: btVar ? 'bütçe ' + tl(topla(acik, function (p) { return bitis(p.butce); })) : 'bütçe yazılmamış' }),
        B.kpi({ et: 'Yazılı plan', buyuk: tl(topla(acik, function (p) { return p.plan; })), alt1: 'süren projelerde ödenecek' }),
        B.kpi({ et: 'Bütün projeler · dolar', buyuk: '$' + Math.round(topla(L, function (p) { return p.usd; })).toLocaleString('tr-TR'), alt1: 'iş $' + Math.round(topla(L, function (p) { return p.usd - p.fin; })).toLocaleString('tr-TR') + ' · finansman $' + Math.round(topla(L, function (p) { return p.fin; })).toLocaleString('tr-TR') + ' (kredi ve kur farkı) · TL ' + kisa(topla(L, function (p) { return p.harcanan; })) }));
      var kart = L.map(function (p) {
        var bt = sayi(p.butce) && p.butce > 0 ? p.butce : null;
        return h('button', { class: 'pn-panel rp-pr', onclick: function () { projeAc(H, p); } }, h('div', { class: 'pn-p-bas' }, h('h2', null, p.ad), h('span', { class: 'pn-p-sag' }, [p.tur, p.mulk].filter(Boolean).join(' · '))),
          h('div', { class: 'rp-mk' }, h('div', null, h('div', { class: 'pn-et' }, 'Harcanan'), h('div', { class: 'pn-orta num' }, tl(p.harcanan)), h('div', { class: 'pn-alt' }, '$' + Math.round(p.usd).toLocaleString('tr-TR') + (p.fin >= 1 && p.usd ? ' · finansman %' + Math.round(p.fin / p.usd * 100) : ''))),
            btVar ? h('div', null, h('div', { class: 'pn-et' }, 'Bütçe'), h('div', { class: 'pn-orta num' }, bt ? tl(bt) : '—'), h('div', { class: 'pn-alt' }, bt ? yuzde((p.harcanan + p.plan) / bt) + ' kullanıldı' : 'bütçe yazılmamış')) : null,
            h('div', null, h('div', { class: 'pn-et' }, 'Dönem'), h('div', { class: 'pn-alt1' }, (sayi(p.bas) ? B.tarihTam(p.bas) : '?') + ' – ' + (sayi(p.bit) ? B.tarihTam(p.bit) : 'sürüyor')))),
          bt ? B.cubuk({ h: p.harcanan, p: p.plan, b: bt }) : null, p.hikaye ? h('div', { class: 'pn-not' }, String(p.hikaye)) : null);
      });
      return h('div', null, serit, h('div', { class: 'rp-kartlar' }, kart));
    }
    function projeAc(H, p) {
      var I = H.I;
      B.cekmece(p.ad, function (gov) {
        gov.appendChild(h('div', { class: 'rp-mk' }, h('div', null, h('div', { class: 'pn-et' }, 'Harcanan'), h('div', { class: 'pn-orta num' }, tl(p.harcanan))), h('div', null, h('div', { class: 'pn-et' }, 'Yazılı plan'), h('div', { class: 'pn-orta num' }, tl(p.plan))), h('div', null, h('div', { class: 'pn-et' }, 'Dolar'), h('div', { class: 'pn-orta num' }, '$' + Math.round(p.usd).toLocaleString('tr-TR')))));
        if (p.cari.length) gov.appendChild(B.panel('pc', 'Carilere göre', null, yatay(p.cari)));
        if (p.yil.length > 1) gov.appendChild(B.panel('py', 'Yıllara göre', null, yatay(p.yil.map(function (y) { return { ad: y.y, v: y.v }; }))));
        gov.appendChild(B.panel('ph', 'Hareketler', h('button', { class: 'pn-btn', onclick: function () { B.csvIndir(p.ad + ' hareketleri', H.R.sb, p.satir, [I['Tarih']]); } }, 'CSV indir'), h('div', { class: 'pn-tablo' }, p.satir.map(function (r) {
          var pl = r[I['Durum']] !== 'gerçekleşen';
          return h('div', { class: 'pn-hr' + (pl ? ' plan' : '') }, h('span', { class: 'pn-hr-g' }, B.tarihTam(r[I['Tarih']]), h('small', null, pl ? 'plan' : String(r[I['Cari']] || ''))), h('span', { class: 'pn-hr-a' }, String(r[I['Açıklama']] || ''), h('small', null, [r[I['Etiket-1']], r[I['Etiket-2']]].filter(Boolean).join(' · '))), h('span', { class: 'sag num' }, B.tlIsaret(r[I['Tutar']])));
        }))));
      });
    }

    var EKRAN = { selale: selale, aylar: aylar, yillar: yillar, nakit: nakit, cari: cari, tasarruf: tasarruf, butce27: butce27, varlik: varlik, yatirim: yatirim, mulk: mulk, hak: hak, projeler: projeler };
    return { var: var_, ekran: ekran, liste: function () { return GRUP; }, ad: function (a) { return AD[a]; }, kisa: function (a) { return KISA[a] || AD[a]; }, baslik: baslik };
  };
})(window);
