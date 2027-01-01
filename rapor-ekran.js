/* MizanSK Pano · Cep 2.21 (sunucu 3.79, K-463), 2.25 (sunucu 3.82: altın; yıl yıl şelale; dokununca ayrıntı): rapor ekranları. Bugün ve Nereye pano.js'te; buradakiler e-tablo raporlarının yerine geçer:
 * Aylar (Kademe, KademeD, MasrafD, EtiketD, Ötekiler, Hangi ay, Genel Pano ve Harcama), Yıllar (KademeY, MasrafY), Nakit ve planlar (Gelecek, Nakit, Akış, Planlar,
 * Kartlar), Cari (Masraf'ın sınıf sayfaları ve Cari Raporu), Tasarruf, Bütçe 2027, Varlık (Pano, Varlıklar, VarlıkD, Birikim, Bakiyeler, MaliD), Yatırım ve
 * emeklilik, Mülkler (MülkY dahil), Hak (Hak, Farz, Dönem), Projeler.
 * Hesap rapor.js'tedir (saf; e-tablo formüllerinin aynısı). Maaşı ele veren her şey izinsiz takımda sunucuda yoktur: burada kilit gösterilir, sahte rakam çizilmez.
 * Güvenlik: metin yalnız metin düğümü; innerHTML yok. Biçim pano.css. */
(function (kok) {
  'use strict';
  // 2.25 (sahip 16.12): uygulama şelaleyi yansıtır. Alt çubuk kademe kademe (her biri kendi renginde, yana kayar); kademenin ekranları üstte sekme.
  // Grup: [ad, [[ekran, sekme adı]], kademe no (0: kademe dışı)]. İşler (soru, oneri, islem) app.js ekranlarıdır; Diğer'de sekme olarak durur, kurumda yok.
  var HIZLI = [['yatirim', 'Portföy', 'portfoy'], ['nereye', 'Masraf', 'nereye']];   // 2.39: alt çubukta ve yan menüde sabit iki kısayol
  var GRUP = [['Şelale', [['selale', 'Şelale'], ['bugun', 'Bugün'], ['slyil', 'Yıl yıl'], ['kdAy', 'Aylar']], 0],
    ['Gelir', [['tasarruf', 'Tasarruf'], ['gelirAy', 'Ay ay'], ['gelirYil', 'Yıl yıl']], 1],
    ['Arınma', [['arinmaAy', 'Ay ay'], ['arinmaYil', 'Yıl yıl']], 2],
    ['Vecibe', [['hak', 'Zekat'], ['vecibeAy', 'Ay ay'], ['vecibeYil', 'Yıl yıl']], 3],
    ['Masraf', [['nereye', 'Bu ay'], ['aylar', 'Aylar'], ['cari', 'Cariler'], ['yillar', 'Yıllar'], ['butce27', 'Bütçe 2027']], 4],
    ['Hasene', [['haseneAy', 'Ay ay'], ['haseneYil', 'Yıl yıl']], 5],
    ['Mali', [['mDurum', 'Bugün'], ['varlik', 'Varlık'], ['katman', 'Katmanlar'], ['nakit', 'Nakit'], ['yatirim', 'Yatırım'], ['bes', 'BES'], ['kisiler', 'Kişiler'], ['maliAy', 'Ay ay'], ['maliYil', 'Yıl yıl']], 6],
    ['Mülk', [['mulk', 'Mülkler']], 7],
    ['Diğer', [['projeler', 'Projeler'], ['soru', 'Sorular'], ['oneri', 'Öneriler'], ['islem', 'İşlemler']], 0]];
  var ISLER = { soru: 1, oneri: 1, islem: 1 };
  var AD = {}, KISA = {}, GRUP_AD = {}, KD = {}; GRUP.forEach(function (g) { g[1].forEach(function (x) { KISA[x[0]] = x[1]; GRUP_AD[x[0]] = g[0]; KD[x[0]] = g[2]; AD[x[0]] = x[0] === 'selale' ? 'Şelale' : g[0] + ' · ' + x[1]; }); });
  AD.cd = 'Cari'; KISA.cd = 'Cari';
  AD.ana = 'Ana sayfa'; KISA.ana = 'Mizan'; AD.raporlar = 'Raporlar'; KISA.raporlar = 'Raporlar';   // 2.40: menüde değil, alt çubukta
  var ANA = [['ana', 'Ana sayfa', 'ana'], ['yatirim', 'Portföy', 'portfoy'], ['nereye', 'Masraf', 'nereye'], ['raporlar', 'Raporlar', 'rapor'], ['isler', 'İşler', 'isler']];   // 2.40: alt çubuk   // 2.30: cari ayrıntısı menüde yok; her kademeden ve aramadan açılır, rengi ve alt çubuğu carinin kademesinin
  var RENK = ['#338ced', '#e76624', '#00a888'], GRI = '#8792A2';   // kademe anlamı taşımayan seriler (senaryo, birim); kademe renkleri B.KR

  kok.MizanRaporEkran = function (K, B) {
    var h = B.h, S = K.S, M = kok.MizanRapor, bolum = B.bolum, gitBolum = B.gitBolum, tik = B.tik, sayi = B.sayi, tl = B.tl, kisa = B.kisa, yuzde = B.yuzde, AY = B.AY, KR = B.KR, SR = B.SINIF_RENK, surer = false, ySurer = false, onH = null, durum = {};
    function var_(ad) { return !!AD[ad] && ad !== 'bugun' && ad !== 'nereye' && !ISLER[ad]; }
    function eksi(t) { t = String(t); if (/^-0([.,]0+)?$/.test(t)) t = t.slice(1); return t.replace(/^-/, '−'); }   // 2.42: sayı dili, "−0" yok
    /** Tablo hücresi: bin TL (2.31: seçili ölçüde bin dolar ya da gram altın; küçük değer boş). */
    function bin(v) {
      if (!sayi(v)) return ''; var o = B.olcu();
      if (o === 'altin') return Math.abs(v) < 0.5 ? '' : B.grMetin(v);
      if (Math.abs(v) < (o === 'usd' ? 1 : 50)) return ''; var b = v / 1000; return eksi(Math.abs(b) < 10 ? b.toLocaleString('tr-TR', { maximumFractionDigits: 1 }) : Math.round(b).toLocaleString('tr-TR'));
    }
    function BA() { return B.binAd(); }
    /** 2.31: bugünün çevirme ölçüsünün adı (Reel'de TÜFE, öteki ölçülerde kur). */
    function bkAd() { return B.olcu() === 'reel' ? 'bugünün TÜFE’siyle' : B.olcu() === 'altin' ? 'bugünün altın fiyatıyla' : 'bugünün kuruyla'; }
    /** 2.31: ölçü düğmesi (eski yerel TL/Dolar/Altın düğmelerinin yerine; seçim bütün ekranlarda geçerli ve hatırlanır). */
    function olcuSeg() { return seg([['tl', 'TL'], ['reel', 'Reel'], ['usd', 'Dolar'], ['altin', 'Altın']], B.olcu(), function (b) { B.olcuYaz(b); }); }
    /** Ölçünün tablo notu. cok: çok yıllık görünüm (TL'de enflasyon uyarısı). */
    function olcuNot(cok) {
      var o = B.olcu();
      return o === 'usd' ? 'Bin dolar; her satır kendi işlem gününün dolar kuruyla, enflasyonun büyük kısmını ayıklar.'
        : o === 'altin' ? 'Gram altın; her satır kendi işlem gününün altın fiyatıyla, enflasyonun büyük kısmını ayıklar.'
          : o === 'reel' ? 'Bin TL, 2025 fiyatlarıyla: her satır kendi ayının TÜFE’siyle enflasyondan arındı.'
            : 'Bin TL, her yıl kendi TL’siyle (enflasyon düzeltmesi yok).' + (cok ? ' Yıllar arası gerçek değişim için Reel, Dolar ya da Altın seç.' : '');
    }
    function yz(v, isaret) { if (!sayi(v)) return ''; var p = Math.round(v * 100); return (p < 0 ? '−' : isaret && p > 0 ? '+' : '') + '%' + Math.abs(p); }
    function gr(v) { return sayi(v) ? eksi(Math.round(v).toLocaleString('tr-TR')) + ' gr' : '—'; }   // 2.25: gram altın
    /** 2.31: öteki ölçüler (işlem günü kuruyla): x {tlN: asıl TL, usd, altin}; seçili ölçü yazılmaz. */
    function karsiL(x) {
      var o = B.olcu(); return [['tl', 'TL', x.tlN, tlHam], ['usd', 'Dolar', x.usd, dolar], ['altin', 'Altın', x.altin, gr]].filter(function (z) { return z[0] !== o && sayi(z[2]); });
    }
    function karsiMetin(x) { return karsiL(x).map(function (z) { return z[3](z[2]); }).join(' · '); }
    function karsiKutu(x) { return karsiL(x).map(function (z) { return h('div', null, h('div', { class: 'pn-et' }, z[1]), h('div', { class: 'pn-orta num' }, z[3](z[2]))); }); }
    function tlHam(v) { return sayi(v) ? eksi(Math.round(v).toLocaleString('tr-TR')) + ' TL' : '—'; }   // 2.31: ölçüden bağımsız asıl TL
    function dolar(v) { return sayi(v) ? (v < 0 ? '−' : '') + '$' + Math.abs(Math.round(v)).toLocaleString('tr-TR') : '—'; }
    /** 2.31: TL cinsinden eşik, seçili ölçüde (bugünün kuruyla; yalnız gösterim eşikleri için). */
    function es(v) { var k = onH && onH.H && onH.H.kat; return v * (k || 1); }
    /** 2.31: grafik birimi bölücüsü (TL, Reel, Dolar binlik; altın gram). */
    function bd() { return B.olcu() === 'altin' ? 1 : 1000; }
    /** 2.31: tutar ve birimi (TL ve Reel'de ' TL' eklenir; dolar ve altın kendi işaretini taşır). */
    function tlB(v) { var o = B.olcu(); return tl(v) + (o === 'tl' || o === 'reel' ? ' TL' : ''); }
    /** Fark büyüklüğe göre: aynı işaretli iki tutarda + geçen yıldan çok (giderde daha çok harcandı, gelirde daha çok geldi). */
    function fb(f, ref) { return f == null ? null : ref < 0 ? -f : f; }
    function seriTarih(s) { return new Date(Math.round((s - 25569) * 86400000)); }
    function genis() { return !!(kok.matchMedia && kok.matchMedia('(min-width:1100px)').matches); }

    // ---------------------------------------------------------------- veri
    function Hal() {
      var r = B.rGecerli('r'), y = B.rGecerli('y'); if (!r) return null;
      var sec = B.olcuSec(), k = r.vk + '|' + (y ? y.vk : '-') + '|' + sec; if (onH && onH.k === k) return onH.H;
      var C = M.olcuCevir(r.T, y ? y.T : null, sec);   // 2.31: seçili ölçüye çevrilmiş takım (TL'de aynı nesne)
      var H = M.hazirla(C.T, C.Y); H.z = r.z; H.acik = r.k === 'ra'; H.olcu = C.olcu; H.kat = C.kat; onH = { k: k, H: H }; arinmaBak(H); return H;
    }
    /** 2.42 (K-467): arınma kademesi 2027'den izlenmiyor. Bu yıl arınma hareketi ve planı yoksa kademe ana sayfada, Raporlar'da, menüde ve kaydırmada görünmez;
     *  Arınma › Ay ay geçmiş yıllar için açık kalır ve bunu söyler. */
    var arinmaGizli = false;
    function arinmaYok(H) { if (!(H.yil >= 2027)) return false; var x = M.kademe(H).filter(function (z) { return z.kod === 2; })[0]; return !x || (Math.abs(x.ger) < 1 && Math.abs(x.pln) < 1); }
    function arinmaBak(H) { arinmaGizli = arinmaYok(H); document.querySelectorAll('.nav button[data-g="Arınma"]').forEach(function (b) { b.hidden = arinmaGizli; }); }
    function ekran(ad) {
      var kap = K.ekranHazir(false); kap.classList.add('pn-ekran');
      var r = B.rGecerli('r');
      if (r) { ciz(ad); donus(ad, kap); if (!r.t || Date.now() - r.t > 60000) tazele(ad); else if (!B.rGecerli('y')) yGetir(ad); return; }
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
      var y = koru ? kap.scrollTop : 0; B.temizle(); B.olcuKur(H.olcu, 1);
      var govde; try { govde = EKRAN[ad](H); } catch (e) { govde = h('div', { class: 'pn-bos' }, 'Bu ekran çizilemedi: ' + String(e && e.message || e)); if (kok.console) console.error(e); }
      var kd = ad === 'cd' ? cdKd(H) : KD[ad];
      kap.replaceChildren(h('div', { class: 'pn' + (H.acik ? ' pn-acik' : '') }, ust(ad, H), h('div', { class: 'rp-gov' + (kd ? ' krc kr' + kd : '') }, govde)));
      B.sonra(kap); if (koru) kap.scrollTop = y;
    }
    function ust(ad, H) {
      if (ad === 'cd') {   // 2.30: geri, kademe › sınıf, carinin adı; grubun sekmeleri yok
        var c = durum.cd, D = c && H ? cdVeri(H, c.ad) : null;
        return B.ustKur({ ad: ad, baslik: c ? c.ad : 'Cari', yol: D ? cdYol(D) || ' ' : ' ', geri: cdGeri, y: H ? B.yas(H.z) : null, kapali: H && H.acik, yazdir: !!H, yenile: function () { tazele(ad); }, sekme: false });
      }
      return B.ustKur({ ad: ad, baslik: AD[ad], y: H ? B.yas(H.z) : null, kapali: H && H.acik, yazdir: !!H, yenile: function () { tazele(ad); }, sekme: ad === 'mulk' && H ? mulkSekme(H) : null, sekmeAd: 'Mülkler',
        yasEk: H && !H.yVar ? h('span', { class: 'pn-yas' }, 'önceki yıllar yükleniyor…') : null });
    }
    // ---------------------------------------------------------------- parçalar
    function seg(secenek, secili, fn, sinif) {
      return h('div', { class: 'seg pn-kseg ' + (sinif || '') }, secenek.map(function (x) { return h('button', { class: secili === x[0] ? 'on' : '', 'aria-pressed': String(secili === x[0]), onclick: function () { fn(x[0]); } }, x[1]); }));
    }
    function kilitPanel(sinif, baslik, metin) {   // 2.42: tek kilit kutusu
      return h('div', { class: 'pn-' + sinif + ' pn-nak-kilit' }, kilitKutu(baslik, metin + (B.kurum() ? ' Telefondan onayla açılır.' : ' Şifreyle açılır.')));
    }
    /** Matris tablo: sabit ilk sütun, rakamlar bin TL (üzerine gelince tam). o: {bas: [..], sat: [{ad, alt, tip, d: [..], tam: [..], tikla, kilit}], sinif} */
    /** Birim metni: "-331660,62 TRL, -8000 USD" → "−331.661 TL, −8.000 USD" (bin üstü tam sayı, altı en çok 2 ondalık). */
    function birimDuzen(v, ters) {   // ters (2.30): cari ayrıntısının ölçeği (artı = sana borçlu)
      return String(v || '').split(/,\s+/).map(function (p) {
        var m = /^(-?)(\d+(?:,\d+)?)\s*(.*)$/.exec(p.trim()); if (!m) return p;
        var n = Number(m[2].replace(',', '.')); return (!m[1] === !ters ? '' : '−') + n.toLocaleString('tr-TR', { maximumFractionDigits: n >= 1000 ? 0 : 2 }) + ' ' + (m[3] === 'TRL' ? 'TL' : m[3] === 'XAGg' ? 'gr gümüş' : m[3]);
      }).join(', ');
    }
    /** Sunucu notundaki ISO tarihi gg.aa.yyyy, uzun ondalık sayıyı binlik ayraçlı yazar. */
    function notDuzen(v) {
      return String(v || '').replace(/\b(\d{4,})\.(\d{1,2})\b(?![.\d])/g, function (_, a, b) { return Math.round(Number(a + '.' + b)).toLocaleString('tr-TR'); })
        .replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, '$3.$2.$1');
    }
    function kilitYazi() { return B.kurum() ? 'maaşı ele verir; telefondan onayla açılır.' : 'maaşı ele verir; dokununca şifreyle açılır.'; }
    function matris(o0) {
      // 2.25 (sahip 16.12 "sütunlara göre tıklayınca veri sıralansın"): başlığa dokununca sıralar; üçüncü dokunuş ilk sıraya döner. Kademe, sınıf ve
      // toplam satırları yerinde kalır, aralarındaki satırlar kendi içinde sıralanır. Sıra ekran değişse de durur (tablonun adıyla).
      var kap = h('div', { class: 'rp-kap' + (o0.sinif ? ' ' + o0.sinif : ''), tabindex: '0', role: 'region', 'aria-label': o0.etiket || 'tablo' });
      var anah = o0.etiket || '', sirD = durum.sir || (durum.sir = {});
      function kur() {
        var o = o0, bosV = function (v) { return v == null || (!v.nodeType && String(v) === ''); };
        var dolu = o.bas.map(function (_, i) { return !i || o.sat.some(function (r) { return r.kilit || (r.d && !bosV(r.d[i - 1])); }); });
        ileriN = 0; for (var q = 1; q <= (o0.ileri || 0) && q < dolu.length; q++) if (dolu[q]) ileriN++;   // 2.27: kalan öngörü sütunu sayısı
        if (dolu.some(function (x) { return !x; })) o = Object.assign({}, o, { bas: o.bas.filter(function (_, i) { return dolu[i]; }), sat: o.sat.map(function (r) { if (!r.d) return r; var k = function (L) { return L ? L.filter(function (_, i) { return dolu[i + 1]; }) : L; }; return Object.assign({}, r, { d: k(r.d), tam: k(r.tam), sinif: k(r.sinif) }); }) });
        var siralanir = o0.sirala !== false && !!anah && sirKosu(o.sat), sk = siralanir ? sirD[anah] : null; if (sk && sk.c >= o.bas.length) sk = null;
        var sat = sk ? sirala(o.sat, sk.c, sk.y) : o.sat;
        var solS = o.bas.map(function (_, i) { return i > 0 && o.sat.some(function (r) { return r.sinif && /rp-(metin|sol)/.test(r.sinif[i - 1] || ''); }); });
        var tb = h('tbody'), thead = h('thead', null, h('tr', null, o.bas.map(function (b, i) {
          var on = sk && sk.c === i, th = h('th', { class: (!i ? '' : solS[i] ? 'rp-sol' : 'sag') + (siralanir ? ' rp-th-sir' : ''), scope: 'col', 'aria-sort': on ? (sk.y > 0 ? 'ascending' : 'descending') : null });
          if (!siralanir) { th.textContent = b == null ? '' : String(b); return th; }
          th.appendChild(h('button', { class: 'rp-sir' + (on ? ' on' : ''), 'aria-label': (b || 'Ad') + ': sırala', onclick: function () {
            var y0 = i ? -1 : 1;   // ilk dokunuş: rakamda büyükten küçüğe, adda A'dan Z'ye
            sirD[anah] = !on ? { c: i, y: y0 } : sk.y === y0 ? { c: i, y: -y0 } : null; kur();
          } }, String(b == null ? '' : b) || 'Ad', h('span', { class: 'rp-ok', 'aria-hidden': 'true' }, on ? (sk.y > 0 ? '▲' : '▼') : '↕')));
          return th;
        })));
        sat.forEach(function (r) {
          var hg = (r.tip === 'kademe' || r.tip === 'top') && !r.tikla && !r.kilit && KADEME_GIT[r.kod];   // 2.25: kademe satırı kendi raporunu açar
          if (hg && hg !== S.ekran) r = Object.assign({}, r, { tikla: function () { K.git(hg); } });
          var tr = h('tr', { class: 'rp-t-' + (r.tip || 'satir') + (r.tikla ? ' rp-tik' : '') + (r.tip === 'kademe' && r.kod >= 1 && r.kod <= 7 ? ' kr kr' + r.kod : '') }), ilk = h('th', { scope: 'row' }, r.tikla ? h('button', { class: 'rp-ad', onclick: r.tikla }, r.ad) : h('span', { class: 'rp-ad' }, r.ad), r.alt ? h('small', null, r.alt) : null);
          tr.appendChild(ilk);
          if (r.tikla) tr.addEventListener('click', function (e) { if (!e.target.closest('button, a')) r.tikla(); });   // 2.25: satırın her yeri
          if (r.kilit) tr.appendChild(h('td', { colspan: o.bas.length - 1, class: 'rp-kilit' }, h('button', { class: 'rp-kilit-i rp-kilit-b', 'aria-label': kilitYazi(), title: kilitYazi(), onclick: function () { B.ac(); } }, K.ic('kilit', 16))));   // 2.33: satırda yalnız kilit; açıklama tablonun altında bir kez
          else r.d.forEach(function (v, i) {
            var td = h('td', { class: 'num sag' + (r.sinif && r.sinif[i] ? ' ' + r.sinif[i] : '') }, v == null ? '' : v.nodeType ? v : String(v));
            if (r.tam && sayi(r.tam[i])) td.title = o.tamF ? o.tamF(r.tam[i]) : tlB(r.tam[i]);
            tr.appendChild(td);
          });
          tb.appendChild(tr);
        });
        var tbl = h('table', { class: 'rp-mt' }, thead, tb);
        if (o.sat.some(function (r) { return r.kilit; })) kap.replaceChildren(tbl, h('div', { class: 'pn-not rp-kilit-not' }, K.ic('kilit', 14), ' Kilitli satırlar ' + kilitYazi())); else kap.replaceChildren(tbl);
      }
      var ileriN = 0;
      kur();
      // 2.27 (sahip 21.12 "güncel sene ilk görülen olmalı, geçmiş ve gelecek yana kaydırarak"): soldaki öngörü sütunları varsa tablo ilk çizimde
      // bu yıla kaydırılır; sola kaydırınca gelecek, sağa kaydırınca geçmiş. Tablo sığıyorsa (bilgisayar) kaydırma yok.
      if (o0.ileri) { var den = 0, kay = function () {
        if (!kap.isConnected) { if (++den < 40) requestAnimationFrame(kay); return; }
        var th = kap.querySelectorAll('thead th'), hd = th[ileriN + 1];
        if (th[0]) kap.style.setProperty('--rp-ad', Math.round(th[0].getBoundingClientRect().width) + 'px');   // kilit yazısı yapışık Ad sütununun hemen sağında
        if (ileriN && hd && kap.scrollWidth > kap.clientWidth + 1) kap.scrollLeft = Math.max(0, kap.scrollLeft + hd.getBoundingClientRect().left - th[0].getBoundingClientRect().right);
      }; requestAnimationFrame(kay); }
      return kap;
    }
    // Sıralama ağacı: toplam ve bölüm başlığı satırları yerinde durur; kademe > sınıf > satır > etiket bloğu başıyla birlikte sıralanır.
    var SIR_SABIT = { top: 1, altbas: 1 }, SIR_SEVIYE = { kademe: 1, sinif: 2, etiket: 4 };
    function sirSeviye(r) { return SIR_SEVIYE[r.tip] || 3; }
    function sirBloklar(L, i, sev) {
      var bl = [];
      while (i < L.length && !SIR_SABIT[L[i].tip] && sirSeviye(L[i]) > sev) { var r = L[i], alt = sirBloklar(L, i + 1, sirSeviye(r)); bl.push({ r: r, alt: alt.bl }); i = alt.i; }
      return { bl: bl, i: i };
    }
    function sirAgac(L) { var seg = [], i = 0; while (i < L.length) { if (SIR_SABIT[L[i].tip]) { seg.push({ s: L[i] }); i++; } else { var b = sirBloklar(L, i, 0); seg.push({ bl: b.bl }); i = b.i; } } return seg; }
    /** Sıralanacak bir şey var mı: aynı düzeyde en az iki kardeş blok. */
    function sirKosu(L) { var var_ = false, gez = function (bl) { if (bl.length >= 2) var_ = true; bl.forEach(function (b) { gez(b.alt); }); }; sirAgac(L).forEach(function (s) { if (s.bl) gez(s.bl); }); return var_; }
    /** Sıralama değeri: tam rakam, yoksa görünen metinden sayı (−1,5 bin, %12, $3.000, 12 gr), sayı değilse metin. */
    function sirDeger(r, c) {
      if (!c) return { t: String(r.ad == null ? '' : r.ad) };
      var i = c - 1; if (r.tam && sayi(r.tam[i])) return { n: r.tam[i] };
      var v = r.d ? r.d[i] : null, t = v == null ? '' : v.nodeType ? v.textContent : String(v); t = t.trim(); if (!t) return {};
      var m = t.replace(/[−–]/g, '-').replace(/[^\d,.\-]/g, '');
      if (/\d/.test(m)) { var x = Number(m.replace(/\./g, '').replace(',', '.')); if (isFinite(x)) return { n: x }; }
      return { t: t };
    }
    function sirala(L, c, y) {
      var out = [];
      var kar = function (a, b) {
        var x = a.k, z = b.k, bx = x.n == null && x.t == null, bz = z.n == null && z.t == null;
        if (bx !== bz) return bx ? 1 : -1;   // boş hep sonda
        var d = x.n != null && z.n != null ? x.n - z.n : x.n != null ? -1 : z.n != null ? 1 : String(x.t || '').localeCompare(String(z.t || ''), 'tr');
        return d ? d * y : a.i - b.i;
      };
      var diz = function (bl) { bl.map(function (b, i) { return { b: b, i: i, k: sirDeger(b.r, c) }; }).sort(kar).forEach(function (x) { out.push(x.b.r); diz(x.b.alt); }); };
      sirAgac(L).forEach(function (s) { if (s.s) out.push(s.s); else diz(s.bl); });
      return out;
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
    function ayBas(H) { var L = []; for (var j = H.a; j >= 1; j--) L.push(AY[j - 1] + (j === H.a && !H.tam ? '*' : '')); for (var k = H.a + 1; k <= 12; k++) L.push(AY[k - 1] + ' plan'); return L; }
    function aySira(H, m) { var L = []; for (var j = H.a; j >= 1; j--) L.push(m[j - 1]); for (var k = H.a + 1; k <= 12; k++) L.push(m[k - 1]); return L; }
    function kademeKilit(H, kod) { return H.acik && (kod === 1 || kod === 2 || kod === 'K' || kod === 'H'); }
    function bitis(v) { return sayi(v) ? v : 0; }
    function hukumU(u) { if (!sayi(u)) return ''; var p = Math.round(u * 100); return p > 100 ? '▲ %' + (p - 100) + ' aştı' : p >= 90 ? '◆ %' + (100 - p) + ' kaldı' : '✓ %' + (100 - p) + ' kaldı'; }

    // ================================================================ Şelale (2.22): MizanSK'nın merkezi. Gelir kademe kademe akar; her kademe kendi raporunu açar.
    // Rakamlar Aylar'daki kademe tablosunun aynısı (M.kademe; bu yıl gerçekleşen). Şifresizde Gelir, Arınma, Kalan ve Hesaplarda kalan kilitli (maaşı ele verir); dokununca şifre sorulur.
    var KADEME_GIT = { 1: 'gelirAy', 2: 'arinmaAy', 3: 'vecibeAy', 4: 'nereye', 5: 'haseneAy', K: 'tasarruf', 6: 'varlik', 7: 'mulk', H: 'nakit' };
    function selale(H) {
      var kd = M.kademe(H), buAy = {}, kurum = B.kurum();
      M.kademeAy(H).forEach(function (x) { if (x.tip !== 'sinif') buAy[x.kod] = x.m[H.a - 1]; });
      var adim = kd.map(function (x) {
        var top = x.kod === 'K' || x.kod === 'H', kilit = kademeKilit(H, x.kod), git = KADEME_GIT[x.kod], sg = x.ys < 0 ? -1 : 1, alt = [];
        if (!kilit) {
          if (x.bt > 0 && !top) alt.push('bütçe ' + kisa(x.bt));   // ara toplamın bütçesi (gelir + gider bütçeleri) anlamsız
          if (x.pln) alt.push('yıl sonu ' + kisa(x.ys));
          if (sayi(buAy[x.kod]) && Math.abs(buAy[x.kod]) >= es(1)) alt.push('bu ay ' + kisa(buAy[x.kod]));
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
      return h('div', null, raporHukum(H, kd), selaleKartlar(H, kd), H.acik || !(kd[0].ger > 0) ? liste : h('div', { class: 'pn-iki pn-sl-iki' }, selaleGrafik(kd, H), liste));
    }
    /** 2.39 (sahip 30.12: "portföy yönetimi ve masraf yönetimi en önemli iki konu"): açılışın en üstünde iki büyük kart; dokununca Mali › Yatırım › Portföy ve Masraf › Bu ay açılır. */
    function portfoyAc() { durum.pf = null; durum.pfT = null; durum.pfE = null; durum.pfSek = 'portfoy'; K.git('yatirim'); }
    function hizliKart(sinif, ad, et, govde, fn) {
      var k = h('section', { class: 'pn-panel hz-kart ' + sinif }, h('button', { class: 'hz-et', 'aria-label': et + ': ' + ad + ' ekranını aç', onclick: fn }, h('span', null, et), h('span', { class: 'hz-ok', 'aria-hidden': 'true' }, '›')), govde);
      k.addEventListener('click', function (e) { if (!e.target.closest('button, a')) fn(); });
      return k;
    }
    function hizliPortfoy(H) {
      var pf = pfBekUygula(H.R.pf); if (!pf) return null;
      var B0 = pf.basamaklar || [], dur = pf.durum === 'kaydır' ? ['◆', 'kaydırma gerekiyor'] : ['✓', 'hedefte'], uz = null;
      B0.forEach(function (b) { var f = (b.oran || 0) - (b.hedef || 0); if (!uz || Math.abs(f) > Math.abs(uz.f)) uz = { b: b, f: f }; });
      var cub = h('div', { class: 'pf-yigin hz-yigin', role: 'img', 'aria-label': 'Bugünkü paylar: ' + B0.map(function (b) { return b.ad + ' ' + pfYz(b.oran) + ' (hedef ' + pfYz(b.hedef) + ')'; }).join(', ') });
      B0.forEach(function (b, i) { var s = h('span', { class: 'pf-dilim' }); s.style.flexGrow = String(Math.max(0.0001, b.oran || 0)); s.style.background = pfRenk(i); cub.appendChild(s); });
      var puan = uz ? Math.round(Math.abs(uz.f) * 100) : 0, cum = !uz ? 'Basamak yok.' : puan < 1 ? 'Bütün basamaklar hedefinde.' : 'Hedeften en uzak: ' + uz.b.ad + ', hedefin ' + puan + ' puan ' + (uz.f < 0 ? 'altında' : 'üstünde') + '.';
      var ad = h('div', { class: 'hz-adlar' }, B0.map(function (b, i) { return h('span', null, pfNokta(i), ' ' + b.ad + ' ', h('b', { class: 'num' }, pfYz(b.oran)), h('small', null, ' / ' + pfYz(b.hedef))); }));
      return hizliKart('hz-pf', 'Mali · Yatırım · Portföy', 'Portföy', [h('div', { class: 'hz-deger' }, h('div', { class: 'pn-buyuk num' }, mkK(pf.toplam)), B.rozet(dur[0], dur[1])),
        B0.length ? cub : null, h('div', { class: 'pn-alt1' }, cum), B0.length ? ad : null], portfoyAc);
    }
    function hizliMasraf(H, kd) {
      var mA = M.masrafAylar(H), ma = mA.aylar[H.a - 1] || { top: 0 }, mk = kd[3], ytd = -mk.ger;
      var rz = mA.pay > 0 ? (ma.top > mA.pay ? ['▲', 'bu ay payı ' + kisa(ma.top - mA.pay) + ' aştı'] : ['✓', 'bu ay paydan ' + kisa(mA.pay - ma.top) + ' kaldı']) : null;
      var c = B.cubuk({ h: -mk.ger, p: -mk.pln, b: mk.bt }); if (c) c.classList.add('krc', 'kr4');
      return hizliKart('hz-ms krc kr4', 'Masraf · Bu ay', 'Masraf · ' + AY[H.a - 1], [h('div', { class: 'hz-deger' }, h('div', { class: 'pn-buyuk num' + (mA.pay > 0 && ma.top > mA.pay ? ' kirmizi' : '') }, tl(ma.top)), rz ? B.rozet(rz[0], rz[1]) : null),
        h('div', { class: 'pn-alt1' }, mA.pay > 0 ? 'aylık bütçe payı ' + kisa(mA.pay) : 'bu ay için bütçe yazılmamış'), c,
        h('div', { class: 'pn-alt1' }, 'Yıl başından ' + kisa(ytd) + (mk.bt > 0 ? ' · yıllık bütçe ' + kisa(mk.bt) : '') + ' · yıl sonu tahmini ' + kisa(-mk.ys) + (mk.bt > 0 && mk.u != null ? ' · ' + hukumU(mk.u) : ''))], function () { K.git('nereye'); });
    }
    function hizliKartlar(H, kd) { var p = hizliPortfoy(H); return h('div', { class: 'hz-iki' + (p ? '' : ' hz-tek') }, p, hizliMasraf(H, kd)); }
    /** 2.25: ana sayfanın üst kartları; 2.39: masraf iki kartı büyük Masraf kartına geçti, burada hesaplar ve net varlık kaldı. */
    function selaleKartlar(H, kd) {
      var R = H.R;
      return h('div', { class: 'pn-serit hz-serit' },
        B.kpi({ git: 'nakit', et: 'Hesaplardaki para', buyuk: tl(M.ozet(R, 'Hesaplardaki para (Hazır + Çabuk)')), alt1: 'kart borcu ' + tl(M.ozet(R, 'Kart borcu')) }),
        B.kpi({ git: 'varlik', et: 'Net varlık', buyuk: tl(M.ozet(R, 'Net varlık (nominal)')), alt1: 'finansal + mülk + alacak − borç' }));
    }
    /** 2.25: Şelale › Yıl yıl: yıl yıl şelale ve kademelerin bu yıl ↔ geçen yıl tablosu. */
    function slyil(H) {
      if (!H.yVar) return K.yukleniyor('Önceki yıllar yükleniyor…');
      var ky = M.kademeYil(H), sat = ky.map(function (x) { return { ad: x.ad, kod: x.kod, tip: x.tip, kilit: kademeKilit(H, x.kod), d: [bin(x.ec), bin(x.fp), yz(fb(x.f1, x.ec), true), bin(x.ys), bin(x.gy), yz(fb(x.f2, x.ys), true)], tam: [x.ec, x.fp, null, x.ys, x.gy] }; });
      var pKy = B.panel('genis', 'Bu yıl ve geçen yıl', BA(), [matris({ bas: ['', 'Oca–' + AY[H.a - 1] + ' ' + H.yil, 'aynı dönem ' + (H.yil - 1), 'Fark', 'Yıl sonu ' + H.yil, String(H.yil - 1), 'Fark'], sat: sat, etiket: 'Kademeler yıl yıl', sinif: 'rp-sik' }), h('div', { class: 'pn-not' }, 'Yıl sonu = gerçekleşen + yazılı plan. Fark büyüklüğe göredir: + geçen yıldan çok (giderde daha çok harcandı). Kademeye dokununca raporu açılır.')]);
      return h('div', null, selaleYil(H), pKy);
    }
    /** 2.25: yıl yıl şelale, "nereden nereye": kademe kademe her yılın gerçekleşeni (TL, dolar ya da gram altın; dolar ve altın her satırın kendi işlem günü kuruyla).
     *  Seyir sütunu biten yılların çizgisidir (gider büyüdükçe yukarı). Şifresizde Gelir, Arınma ve toplamlar kilitli. */
    function selaleYil(H) {
      if (!H.yVar) return B.panel('sly', 'Yıl yıl şelale', null, K.yukleniyor('Önceki yıllar yükleniyor…'));
      var Y = M.selaleYil(H, 'tl');   // 2.31: Tutar seçili ölçüdedir (rapor.js olcuCevir)
      if (!Y || Y.yillar.length < 2) return null;
      var nI = (Y.ileri || []).length, yl = Y.yillar.slice(0, 10 + nI), n0 = yl.length;   // 2.27: gelecek yıllar (öngörü) en başta
      var f = bin, tamF = null;
      var sat = Y.sat.map(function (x) {
        var top = x.kod === 'K' || x.kod === 'H', v = x.v.slice(0, n0), sg = !top && x.kod >= 2 ? -1 : 1;
        var tam = v.filter(function (_, i) { return Number(yl[i]) < H.yil; }).reverse().map(function (t) { return t * sg; });   // biten yıllar, eskiden yeniye
        return { ad: x.ad, kod: x.kod, tip: top ? 'top' : 'kademe', kilit: kademeKilit(H, x.kod), d: v.slice(0, nI).map(function (t, i) { return top ? f(t) : ogHucre(f(t), function () { ogKaynak(H, yl[i], { kod: x.kod }); }); }).concat([seyirIz(tam, top ? '#C9D0DA' : KR[x.kod])]).concat(v.slice(nI).map(f)), tam: v.slice(0, nI).concat([null]).concat(v.slice(nI)) };   // 2.27: öngörü | seyir | bu yıl ve geçmiş
      });
      var eks = yl.filter(function (y) { return Y.eksik[y]; }).map(function (y) { return y + ' ' + Y.eksik[y]; });
      var sgB = olcuSeg();
      return B.panel('genis rp-sly', 'Yıl yıl şelale', sgB, [matris({ bas: [''].concat(yl.slice(0, nI).map(function (y) { return y + '·'; })).concat(['Seyir']).concat(yl.slice(nI).map(function (y) { return Number(y) === H.yil ? y + '*' : y; })), sat: sat, etiket: 'Yıl yıl şelale', sinif: 'rp-genis', tamF: tamF, ileri: nI }),
        h('div', { class: 'pn-not' }, olcuNot(true) +
          ' Gider eksi. * bu yıl şimdiye dek.' + (nI ? ' · öngörü (tablonun solunda, sola kaydır): bütçe; yazılı plan bütçeyi aşarsa plan' + (B.olcu() !== 'tl' ? ', ' + bkAd() + '.' : '.') : '') + ' Seyir: biten yıllar, gider büyüdükçe çizgi yükselir. Kademeye dokununca raporu açılır.' + (eks.length ? ' Kuru bilinmediği için sayılmayan satır: ' + eks.join(', ') + '.' : ''))]);   // 2.33: kilit açıklaması tablonun altında
    }
    /** Küçük seyir çizgisi (60×22): son nokta dolu daire. */
    function seyirIz(L, renk) {
      var N = L.length; if (N < 2) return '';
      var lo = Math.min.apply(null, L), hi = Math.max.apply(null, L); if (hi === lo) { hi += 1; lo -= 1; }
      var w = 60, hh = 22, sx = function (i) { return 3 + i / (N - 1) * (w - 6); }, sy = function (v) { return 3 + (hi - v) / (hi - lo) * (hh - 6); };
      var svg = B.sv('svg', { class: 'rp-seyir', width: w, height: hh, viewBox: '0 0 ' + w + ' ' + hh, 'aria-hidden': 'true' });
      var p = B.sv('path', { d: L.map(function (v, i) { return (i ? 'L' : 'M') + B.yuvarla(sx(i)) + ' ' + B.yuvarla(sy(v)); }).join(''), class: 'rp-cz' }); p.style.stroke = renk; svg.appendChild(p);
      var c = B.sv('circle', { cx: B.yuvarla(sx(N - 1)), cy: B.yuvarla(sy(L[N - 1])), r: 2.5 }); c.style.fill = renk; svg.appendChild(c);
      return svg;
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
        if (KADEME_GIT[x.kod]) tik(r, function () { K.git(KADEME_GIT[x.kod]); });   // 2.25: dokununca kademenin raporu
        return r;
      });
      return B.panel('sg', 'Gelirden hesaplara · ' + H.yil, 'Oca–' + AY[H.a - 1], [h('div', { class: 'sg', role: 'list', 'aria-label': 'Şelale: gelirden hesaplarda kalana' }, sat),
        h('div', { class: 'pn-not' }, 'Her satır bir kademenin gelirden düştüğü parçadır, kademe kendi renginde; kesik çizgi bir önceki kalanı gösterir. Kalan ve hesaplarda kalan sıfırdan çizilen ara toplamlardır (açık gri).')]);
    }

    // ================================================================ Aylar
    function aylar(H0) {
      var H = yilH(H0, ayYil(H0)), gec = !!H.tam;   // 2.33: yıl seçici
      var kd = M.kademe(H), mA = M.masrafAylar(H), mk = kd[3], ma = mA.aylar[H.a - 1] || { top: 0 }, ky = M.kademeYil(H).filter(function (x) { return x.kod === 4 && x.tip === 'kademe'; })[0];
      var bitmis = mA.aylar.slice(0, H.a), asan = bitmis.filter(function (x) { return mA.pay > 0 && x.top > mA.pay; }).length;
      var ort = gec ? topla(bitmis, function (x) { return x.top; }) / 12 : H.a > 1 ? (topla(bitmis, function (x) { return x.top; }) - ma.top) / (H.a - 1) : ma.top;
      // 2.33: açılış kartı: bu ay, tek cümle (pay, aşan aylar, ay ortalaması), altında yıl başından, aşan ay, geçen yıl
      var cum = [AYDA[H.a - 1] + ' ', h('b', null, mkK(ma.top)), ' harcadın' + (mA.pay > 0 ? (ma.top > mA.pay ? ', aylık payı ' + mkK(ma.top - mA.pay) + ' aştın' : ', aylık paydan ' + mkK(mA.pay - ma.top) + ' kaldı') : '')]
        .concat(mA.pay > 0 ? ['; bu yıl ' + (asan ? H.a + ' ayın ' + yek(asan).slice(1) + ' payı aştı' : 'hiçbir ay payı aşmadı')] : []).concat([', ay ortalaması ', h('b', null, mkK(ort)), '.']);
      if (gec) {   // biten yıl: yılın toplamı, ay ortalaması, payı aşan ay, önceki yıl
        var tY = topla(bitmis, function (x) { return x.top; }), enB = bitmis.slice().sort(function (a, b) { return b.top - a.top; })[0];
        cum = [yilDe(H.yil) + ' ', h('b', null, mkK(tY)), ' harcadın; ay ortalaması ', h('b', null, mkK(ort))].concat(enB ? ['; en çok ' + AYU[enB.ay - 1] + ' ayında ', h('b', null, mkK(enB.top))] : [])
          .concat(mA.pay > 0 ? ['; 12 ayın ' + yek(asan).slice(1) + ' payı aştı'] : []).concat(H.yVar && ky && ky.f1 != null ? ['; ' + oncekiYil(gecenYarim(fb(ky.f1, ky.ec)))] : []).concat(['.']);
      }
      var serit = gec ? acilis(cum, [
        { git: bolum('Ay ay masraf'), et: 'Masraf · ' + H.yil, buyuk: tl(-mk.ger), alt1: mk.bt > 0 ? 'yıllık bütçe ' + kisa(mk.bt) + (mk.u != null ? ' · ' + hukumU(mk.u) : '') : 'yılın tamamı, gerçekleşen' },
        { git: bolum('Ay ay masraf'), et: 'Ay ortalaması', buyuk: tl(ort), alt1: '12 ay' },
        { git: 'yillar', et: (H.yil - 1) + ' yılı', buyuk: H.yVar && ky ? tl(-ky.fp) : '…', alt1: H.yVar && ky && ky.f1 != null ? H.yil + ' ' + yilFark(ky) : '' }]) : acilis(cum, [
        { git: 'nereye', et: 'Bu ay masraf · ' + AY[H.a - 1], buyuk: tl(ma.top), kirmizi: mA.pay > 0 && ma.top > mA.pay, alt1: 'aylık bütçe payı ' + kisa(mA.pay) + ' · ay ortalaması ' + kisa(ort), rozet: mA.pay > 0 ? (ma.top > mA.pay ? ['▲', 'payı ' + kisa(ma.top - mA.pay) + ' aştı'] : ['✓', 'paydan ' + kisa(mA.pay - ma.top) + ' kaldı']) : null },
        { git: gitBolum('nereye', 'Bu yıl'), et: 'Yıl başından masraf', buyuk: tl(-mk.ger), kirmizi: mk.u != null && mk.u > 1, alt1: (mk.bt > 0 ? 'yıllık bütçe ' + kisa(mk.bt) : 'bütçe yok') + (mk.u != null ? ' · ' + hukumU(mk.u) : '') },
        { git: bolum('Ay ay masraf'), et: 'Payı aşan ay', buyuk: asan + ' / ' + H.a, kirmizi: asan > H.a / 2, alt1: 'bu yıl ' + H.a + ' ayın ' + asan + ' tanesi' },
        { git: 'yillar', et: 'Geçen yıla göre', buyuk: H.yVar && ky && ky.f1 != null ? yz(-ky.f1, true) : '—', kirmizi: H.yVar && ky && ky.f1 != null && ky.f1 < 0, alt1: H.yVar && ky ? 'geçen yılın aynı dönemi ' + kisa(-ky.fp) : 'önceki yıllar yükleniyor' }]);
      // ay ay masraf grafiği (sınıflara göre, pay çizgisi)
      var kutu = grafikKutu('Aylık masraf, sınıflara göre'), veri = mA.aylar.map(function (x) { var cur = !gec && x.ay === H.a, gel = x.ay > H.a; return { ad: AY[x.ay - 1] + (cur ? '*' : gel ? '·' : ''), deg: x.s.map(function (v) { return Math.max(0, v / bd()); }), top: Math.max(0, x.top / bd()), soluk: cur || gel, ip: [AY[x.ay - 1] + (gel ? ' (plan)' : cur ? ' (sürüyor)' : ''), 'toplam ' + kisa(x.top)].concat(mA.siniflar.map(function (s, j) { return s + ' ' + kisa(x.s[j]); })).concat(H.yVar ? ['geçen yıl ' + kisa(x.gy)] : []) }; });
      B.kolonlar(kutu, { H: genis() ? 330 : 230, veri: veri, renk: SR, cizgi: mA.pay > 0 ? mA.pay / bd() : null, etiket: function (i) { return i === H.a - 1 ? Math.round(veri[i].top).toLocaleString('tr-TR') : null; } });
      var pAylar = B.panel('aylar', 'Ay ay masraf' + (gec ? ' · ' + H.yil : ''), BA() + (gec ? '' : ' · * sürüyor · · plan'), [kutu, h('div', { class: 'pn-lejant' }, mA.siniflar.map(function (m, j) { return h('span', null, h('i', { class: 'pn-kare s' + j }), m); }), mA.pay > 0 ? h('span', null, h('i', { class: 'pn-lj-kesik' }), 'aylık bütçe payı ' + kisa(mA.pay)) : null)]);
      pAylar.classList.add('rp-sira0');   // 2.33: grafik (özet) ayrıntılı tablonun üstünde; .pn-aylar'ın pano sırası (order 3) burada geçmez
      return h('div', null, yilSecici(H0), serit, pAylar, ayAyPanel(H));
    }
    /** Kademeler tablosu (bu yıl): Şelale › Aylar. */
    function kademePanel(H) {
      var kd = M.kademe(H);
      var kdSat = kd.map(function (x) {
        var top = x.kod === 'K' || x.kod === 'H';
        return { ad: x.ad, kod: x.kod, tip: top ? 'top' : 'kademe', kilit: kademeKilit(H, x.kod), d: [bin(x.ger), bin(x.pln), bin(x.ys), x.bt > 0 ? bin(x.bt) : '', x.u != null ? h('span', { class: x.u > 1 ? 'kirmizi' : '' }, yz(x.u)) : '', H.yVar ? bin(x.gy) : '…', H.yVar && x.fk != null ? yz(fb(x.fk, x.ys), true) : ''],
          tam: [x.ger, x.pln, x.ys, x.bt, null, x.gy] };
      });
      return B.panel('kad', 'Kademeler', BA() + (H.tam ? ' · ' + H.yil : ' · bu yıl'), [matris({ bas: ['Kademe', 'Gerçekleşen', 'Plan', 'Yıl sonu', 'Bütçe', 'Kullanım', 'Geçen yıl', 'Fark'], sat: kdSat, etiket: 'Kademeler', sinif: 'rp-sik' }),
        h('div', { class: 'pn-not' }, 'Gider eksi, gelir artı. Fark büyüklüğe göredir: + geçen yıldan çok (giderde daha çok harcandı). Kalan: gelirden şelalenin beş kademesi düşülünce kalan; hesaplarda kalan: yedi kademenin toplamı. Kademeye dokununca raporu açılır.' + (H.acik ? ' Maaşı ele veren satırlar kapalı; Mali kademede maaşa bağlı satırlar sayılmadı.' : ''))]);
    }
    /** Şelale › Aylar: kademeler ve kademe kademe ay ay. */
    function kdAy(H0) {
      var H = yilH(H0, ayYil(H0));   // 2.33: yıl seçici
      var L = M.kademeAy(H).map(function (x) { return { ad: x.ad, kod: x.kod, tip: x.tip, kilit: kademeKilit(H, x.kod), d: [bin(x.ger), bin(x.O), bin(x.KK), bin(x.T), bin(x.V), bin(x.pln), x.bt > 0 ? bin(x.bt) : ''].concat(aySira(H, x.m).map(bin)), tam: [x.ger, x.O, x.KK, x.T, x.V, x.pln, x.bt].concat(aySira(H, x.m)) }; });
      return h('div', null, raporHukum(H, M.kademe(H)), yilSecici(H0), kademePanel(H), B.panel('genis', 'Kademeler ay ay' + (H.tam ? ' · ' + H.yil : ''), BA(), [matris({ bas: ['', 'Gerçekleşen', 'Ödeme', 'Kart', 'Aktarım', 'Diğer', 'Plan', 'Bütçe'].concat(ayBas(H)), sat: L, etiket: 'Kademeler ay ay', sinif: 'rp-genis rp-sik' }),
        h('div', { class: 'pn-not' }, 'Gerçekleşen, ödeme türüne göre ayrılır: ödeme (banka), kart, aktarım ve diğer. Gider eksi. Aylar en yeniden eskiye; gelecek aylar yazılı plandır.' + (H.acik ? ' Gelir, Arınma ve toplamlar maaşı ele verdiği için kapalı.' : ''))]));
    }
    /** Etiket tablosu (M.etiketAy): başlık ve satırlar; Masraf › Aylar ve 2.26'dan Hasene › Ay ay. Gider artı; geçen yıl sütunu geçen yılın aynı ayları. */
    function etiketBas(H) { return ['', 'Toplam', 'Geçen yıl', 'Fark', 'Ay ort.'].concat(ayBas(H).slice(0, H.a)); }
    function etiketSatirlari(H, kad, esik) {
      return M.etiketAy(H, kad, esik).map(function (x) { return { ad: x.ad, tip: x.tip === 'etiket' ? 'etiket' : x.tip, tikla: x.cari && x.tip === 'cari' ? function () { cariAc(x.cari); } : null, d: [bin(x.ger), H.yVar ? bin(x.gy) : '…', H.yVar ? yz(x.fk, true) : '', bin(x.ort)].concat(aySira(H, x.m).slice(0, H.a).map(bin)), tam: [x.ger, x.gy, null, x.ort].concat(aySira(H, x.m).slice(0, H.a)) }; });
    }
    /** Masraf › Aylar'ın ay ay tablosu (Masraf, Etiket, Ötekiler). */
    function ayAyPanel(H) {
      var kip = durum.aylar === 'etiket' || durum.aylar === 'oteki' ? durum.aylar : 'masraf', gov = h('div'), sgK = h('div');
      function tabloCiz() {
        sgK.replaceChildren(seg([['masraf', 'Masraf'], ['etiket', 'Etiket'], ['oteki', 'Ötekiler']], kip, function (k) { kip = durum.aylar = k; tabloCiz(); }));
        var bas = ['', 'Toplam', 'Ay ort.'].concat(ayBas(H)), L;
        if (kip === 'masraf') L = M.masrafAy(H).map(function (x) { return { ad: x.ad, tip: x.tip, alt: x.tip === 'cari' && x.bt > 0 ? 'bütçe ' + kisa(x.bt) : '', tikla: x.cari ? function () { cariAc(x.cari); } : null, d: [bin(x.ger), bin(x.ort)].concat(aySira(H, x.m).map(bin)), tam: [x.ger, x.ort].concat(aySira(H, x.m)) }; });
        else if (kip === 'etiket') { bas = etiketBas(H); L = etiketSatirlari(H); }
        else { bas = ['', 'Toplam', 'Geçen yıl', 'Pay', 'Fark', 'Ay ort.'].concat(ayBas(H).slice(0, H.a)); L = M.oteki(H).map(function (x) { return { ad: x.ad, tip: x.tip, d: [bin(x.ger), H.yVar || x.tip !== 'kademe' ? bin(x.gy) : '…', sayi(x.pay) ? yz(x.pay) : '', yz(x.fk, true), bin(x.ort)].concat(aySira(H, x.m).slice(0, H.a).map(bin)), tam: [x.ger, x.gy, null, null, x.ort].concat(aySira(H, x.m).slice(0, H.a)) }; }); }
        B.doldur(gov, L.length ? matris({ bas: bas, sat: L, etiket: 'Ay ay tablo', sinif: 'rp-genis' }) : h('div', { class: 'pn-bos' }, 'Bu yıl satır yok'),
          h('div', { class: 'pn-not' }, kip === 'masraf' ? 'Masraf kademesi sınıf ve cari; gider artı. Aylar en yeniden eskiye; gelecek aylar yazılı plandır. Ay ortalaması süren ayı saymaz. Cariye tıklayınca ayrıntısı açılır.'
            : kip === 'etiket' ? 'Etiketlerinin en az yarısı dolu masraf carileri; carinin en büyük yedi etiketi, kalanı ve etiketsiz kısmı “diğer”. Geçen yıl sütunu geçen yılın aynı aylarıdır.'
                : 'Masraf kademesi dışındaki giderler: yatırım masrafı ve vergisi, mülk harcaması, mali gider; masrafla birlikte izlenir. Pay: masraf ve öteki toplamındaki payı. Geçen yıl sütunu geçen yılın aynı aylarıdır.'));
      }
      tabloCiz();
      return B.panel('genis', 'Ay ay', sgK, gov);
    }
    function topla(L, f) { var s = 0; L.forEach(function (x) { s += f(x); }); return s; }

    // ================================================================ 2.25: kademe sekmeleri (Gelir, Arınma, Vecibe, Masraf, Hasene): ay ay ve yıl yıl
    var KADEME_AY = { 1: 'gelirAy', 2: 'arinmaAy', 3: 'vecibeAy', 4: 'aylar', 5: 'haseneAy' }, KADEME_YIL = { 1: 'gelirYil', 2: 'arinmaYil', 3: 'vecibeYil', 4: 'yillar', 5: 'haseneYil', 6: 'maliYil' };
    var KADEME_ETIKET = { 5: 1 };   // 2.26: Ay ay'daki Cari cari tablosunda Etiket görünümü olan kademeler
    /** Şifresizde (ve kurumda izinsiz) Gelir ve Arınma kapalıdır: gelir maaşı, arınma gelirin oranını ele verir. */
    function kademeKapali(H, kod) {
      if (!H.acik || (kod !== 1 && kod !== 2)) return null;
      return h('div', null, kilitPanel('kl', M.KADEME_AD[kod - 1], kod === 1 ? 'Gelir maaşı ele verdiği için kapalı.' : 'Arınma gelirin oranıdır; maaşı ele verdiği için kapalı.'));
    }
    function yilFark(x) { return x && x.f1 != null ? yz(fb(x.f1, x.ec), true) : ''; }
    /** Kademe › Ay ay: bu yıl, bu ay, yıl sonu, geçen yılın aynı dönemi; ay ay grafik (bütçe payı çizgisi) ve cari cari ay ay tablo. Gider artı gösterilir. */
    /** 2.33 (22.12 listesi "Ay ay ekranlarına yıl seçici"): biten bir yılın görünümü. Takımın aynı satırları; yıl Y, bütün aylar biter (H.tam), geçen yıl Y−1. */
    function yilH(H, Y) {
      if (Y === H.yil || !H.yVar) return H;
      var c = H._yh || (H._yh = {}); if (c[Y]) return c[Y];
      var D = H.I['Dönem'], yo = function (r) { return String(r[D]).slice(0, 4); }, yS = String(Y), yO = String(Y - 1);
      var H2 = Object.assign({}, H, { yil: Y, a: 12, tam: true, ge: [], bu: H.eski.filter(function (r) { return yo(r) === yS; }), once: H.eski.filter(function (r) { return yo(r) === yO; }), eski: H.eski.filter(function (r) { return yo(r) < yS; }) });
      Object.keys(H2).forEach(function (k) { if (k.charAt(0) === '_') delete H2[k]; });   // önbellekler (öngörü, yıl görünümleri) yeni yılda yeniden kurulur
      return (c[Y] = H2);
    }
    function yilMin(H) { if (!H.yVar) return H.yil; if (H._ymin) return H._ymin; var D = H.I['Dönem'], m = H.yil; H.eski.forEach(function (r) { var y = Number(String(r[D]).slice(0, 4)); if (y && y < m) m = y; }); return (H._ymin = m); }
    function ayYil(H) { var y = durum.ayY; return sayi(y) && y < H.yil && y >= yilMin(H) ? y : H.yil; }
    /** Yılın bulunma eki: 2025’te, 2026’da, 2022’de. */
    function yilDe(y) { var s = String(y), d = s.slice(-1), on = s.slice(-2); return s + (on === '10' || on === '30' ? '’da' : { 0: '’de', 1: '’de', 2: '’de', 3: '’te', 4: '’te', 5: '’te', 6: '’da', 7: '’de', 8: '’de', 9: '’da' }[d]); }
    function oncekiYil(t) { return t.replace('geçen yılın aynı döneminden', 'önceki yıldan').replace('geçen yılın aynı dönemiyle', 'önceki yılla'); }
    function yilSecici(H) {
      var Y = ayYil(H), mn = yilMin(H), git = function (y) { durum.ayY = y; ciz(S.ekran, true); };
      var b = function (y, et, ad, kapali) { return h('button', { class: 'pn-btn rp-ysec-b', 'aria-label': ad, disabled: kapali ? true : null, onclick: function () { git(y); } }, et); };
      return h('div', { class: 'rp-ysec', role: 'group', 'aria-label': 'Yıl seçimi' }, b(Y - 1, '‹', 'önceki yıl', Y <= mn), h('b', { class: 'num', 'aria-live': 'polite' }, String(Y)),
        b(Y + 1, '›', 'sonraki yıl', Y >= H.yil), Y < H.yil ? b(H.yil, 'Bu yıl', 'bu yıla dön', false) : h('span', { class: 'rp-ysec-n' }, H.yVar ? 'önceki yıllar için ‹' : 'önceki yıllar yükleniyor…'));
    }
    function kademeAyEkran(H0, kod, ust) {
      var kapali = kademeKapali(H0, kod); if (kapali) return kapali;
      var H = yilH(H0, ayYil(H0)), gec = !!H.tam;   // 2.33: yıl seçici; gec = biten yıl
      var kad = M.KADEME[kod - 1], ad = M.KADEME_AD[kod - 1], f = kod === 1 ? -1 : 1, sg = kod === 1 ? 1 : -1;   // masrafAy gideri artı verir; gelirde işaret döner
      var x = M.kademe(H).filter(function (k) { return k.kod === kod; })[0], L = M.masrafAy(H, kad), top = L.filter(function (r) { return r.tip === 'top'; })[0] || { m: [] };
      var ky = M.kademeYil(H).filter(function (k) { return k.kod === kod && k.tip === 'kademe'; })[0], buAy = (top.m[H.a - 1] || 0) * f, pay = x.bt > 0 ? x.bt / 12 : 0;
      // 2.33: açılış kartı: yıl başından toplam, tek cümle (bütçe, bu ay, geçen yıl), altında bu ay, yıl sonu, geçen yıl satırları
      var fGec = H.yVar && ky ? fb(ky.f1, ky.ec) : null, ne = kod === 1 ? 'geldi' : kod === 6 ? 'aktı' : 'gitti';
      var bY = gec ? yilDe(H.yil) + ' ' : 'Bu yıl ', ort12 = sg * x.ger / 12;
      var cum = (kod === 6 && sg * x.ger < 0 ? [bY + 'Mali’den net ', h('b', null, mkK(-sg * x.ger)), ' geri geldi'] : [kod === 6 ? bY + 'Mali kademeye ' : bY, h('b', null, mkK(sg * x.ger)), ' ' + ne]).concat(x.bt > 0 && kod !== 6 ? [', ' + butceYarim(x.u)] : [])
        .concat(gec ? (kod === 6 ? [] : ['; ay ortalaması ', h('b', null, mkK(ort12))]) : kod === 6 && buAy < 0 ? ['; ' + AYDA[H.a - 1] + ' Mali’den ', h('b', null, mkK(-buAy)), ' geri geldi'] : ['; ' + AYDA[H.a - 1] + ' ', h('b', null, mkK(buAy)), pay > 0 ? (buAy > pay ? ', aylık payın üstünde' : ', aylık payın içinde') : ''])
        .concat(sayi(fGec) ? ['; ' + (gec ? oncekiYil(gecenYarim(fGec)) : gecenYarim(fGec))] : []).concat(['.']);
      var serit = acilis(cum, [
        { git: bolum('Ay ay'), et: ad + (gec ? ' · ' + H.yil : ' · Oca–' + AY[H.a - 1]), buyuk: tl(sg * x.ger), alt1: x.bt > 0 ? 'yıllık bütçe ' + tl(x.bt) + ' · ' + hukumU(x.u) : gec ? 'yılın tamamı, gerçekleşen' : 'bütçe yazılmamış', cubuk: x.bt > 0 ? B.cubuk({ h: sg * x.ger, p: sg * x.pln, b: x.bt }) : null },
        gec ? { git: bolum('Ay ay'), et: 'Ay ortalaması · ' + H.yil, buyuk: tl(ort12), alt1: pay ? 'aylık bütçe payı ' + kisa(pay) : '12 ay' } : { git: bolum('Cari cari'), et: 'Bu ay · ' + AY[H.a - 1], buyuk: tl(buAy), kirmizi: pay > 0 && buAy > pay, alt1: pay ? 'aylık bütçe payı ' + kisa(pay) : '' },
        gec ? null : { git: bolum('Cari cari'), et: 'Yıl sonu tahmini', buyuk: tl(sg * x.ys), alt1: x.pln ? 'yazılı plan ' + tl(sg * x.pln) : 'yazılı plan yok' },
        { git: KADEME_YIL[kod], et: gec ? (H.yil - 1) + ' yılı' : 'Geçen yılın aynı dönemi', buyuk: H.yVar && ky ? tl(sg * ky.fp) : '…', alt1: H.yVar ? (yilFark(ky) ? (gec ? H.yil + ' ' : 'bu yıl ') + yilFark(ky) : '') : 'önceki yıllar yükleniyor' }]);
      var kutu = grafikKutu(ad + ' ay ay'), veri = (top.m.length ? top.m : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]).map(function (v, i) {
        var vv = v * f, cur = !gec && i + 1 === H.a, gel = i + 1 > H.a;
        return { ad: AY[i] + (cur ? '*' : gel ? '·' : ''), deg: [Math.max(0, vv / bd())], top: Math.max(0, vv / bd()), soluk: cur || gel, ip: [AY[i] + (gel ? ' (plan)' : cur ? ' (sürüyor)' : ''), tlB(vv)] };
      });
      B.kolonlar(kutu, { H: genis() ? 300 : 220, veri: veri, renk: [KR[kod]], cizgi: pay ? pay / bd() : null, etiket: function (i) { return i === H.a - 1 && veri[i].top ? Math.round(veri[i].top).toLocaleString('tr-TR') : null; } });
      var pAy = B.panel('kay', 'Ay ay · ' + H.yil, BA() + (gec ? '' : ' · * sürüyor · · plan'), [kutu, pay ? h('div', { class: 'pn-lejant' }, h('span', null, h('i', { class: 'pn-lj-kesik' }), 'aylık bütçe payı ' + kisa(pay))) : null]);
      var sat = L.map(function (r) { return { ad: r.ad, tip: r.tip, alt: r.tip === 'cari' && r.bt > 0 ? 'bütçe ' + kisa(r.bt) : '', tikla: r.cari ? function () { cariAc(r.cari); } : null, d: [bin(r.ger * f), bin(r.ort * f)].concat(aySira(H, r.m).map(function (v) { return bin(v * f); })), tam: [r.ger * f, r.ort * f].concat(aySira(H, r.m).map(function (v) { return v * f; })) }; });
      var cariTablo = function () { return L.length > 1 ? matris({ bas: ['', 'Toplam', 'Ay ort.'].concat(ayBas(H)), sat: sat, etiket: ad + ' cari cari', sinif: 'rp-genis' }) : h('div', { class: 'pn-bos' }, 'Bu yıl satır yok'); };
      var notC = h('div', { class: 'pn-not' }, (kod === 1 ? 'Gelir artı. ' : kod === 6 ? 'Birikime, krediye ve kişilere giden artı; geri gelen eksi. ' : 'Gider artı. ') + (KADEME_ETIKET[kod] ? BA().charAt(0).toUpperCase() + BA().slice(1) + '. ' : '') + (gec ? 'Aylar en yeniden eskiye; yılın tamamı. ' : 'Aylar en yeniden eskiye; gelecek aylar yazılı plandır. Ay ortalaması süren ayı saymaz. ') + 'Cariye dokununca ayrıntısı açılır.' + (kod === 6 && H.acik ? ' Maaşa bağlı satırlar (BES kesintisi gibi) kapalı.' : ''));
      var pC;
      if (KADEME_ETIKET[kod]) {   // 2.26: Hasene'de Cari | Etiket (carinin Etiket-1 kırılımı; eşik yok: etiketi az dolu cari de gelir)
        var anT = 'ke' + kod, kipT = durum[anT] === 'etiket' ? 'etiket' : 'cari', govT = h('div'), sgT = h('div');
        var tCiz = function () {
          sgT.replaceChildren(seg([['cari', 'Cari'], ['etiket', 'Etiket']], kipT, function (k) { kipT = durum[anT] = k; tCiz(); }));
          if (kipT === 'cari') { B.doldur(govT, cariTablo(), notC); return; }
          var ES = etiketSatirlari(H, kad, 0);
          B.doldur(govT, ES.length ? matris({ bas: etiketBas(H), sat: ES, etiket: ad + ' etiket etiket', sinif: 'rp-genis' }) : h('div', { class: 'pn-bos' }, 'Bu yıl etiketli satır yok'),
            h('div', { class: 'pn-not' }, 'Gider artı, ' + BA() + ', gerçekleşen. Her carinin en büyük yedi etiketi (Etiket-1), kalanı ve etiketsiz kısmı “diğer”. Geçen yıl sütunu geçen yılın aynı aylarıdır. Cariye dokununca ayrıntısı açılır.'));
        };
        tCiz(); pC = B.panel('genis', 'Cari cari', sgT, govT);
      } else pC = B.panel('genis', 'Cari cari', BA(), [cariTablo(), notC]);
      return h('div', null, yilSecici(H0), serit, gec ? null : ust || null, h('div', { class: 'pn-iki' }, h('div', { class: 'pn-yigin' }, pAy), h('div', { class: 'pn-yigin' }, pC)));
    }
    /** Kademe › Yıl yıl: bu yıl ↔ geçen yıl, yıl sonu, dolar ve altın karşılığı; son on yıl grafiği (TL, dolar, altın) ve cari cari yıl yıl. */
    function kademeYilEkran(H, kod) {
      var kapali = kademeKapali(H, kod); if (kapali) return kapali;
      if (!H.yVar) return h('div', { class: 'pn-bos' }, K.yukleniyor('Önceki yıllar yükleniyor…'));
      var kad = M.KADEME[kod - 1], ad = M.KADEME_AD[kod - 1], ekr = KADEME_YIL[kod], f = kod === 1 ? 1 : -1, av = M.altinVar(H);
      var bir = B.olcu(), bf = kisa, mn = bir === 'tl' || bir === 'reel';   // 2.31: Tutar seçili ölçüde; yan kutular öteki ölçüler (işlem günü kuruyla)
      var deger = function (b) { var Y = M.yillar(H, b), i = Y.yillar.length - 1; return { son: i >= 0 ? f * Y.d[i][kod] : 0, once: i >= 1 ? f * Y.d[i - 1][kod] : 0 }; };
      var ky = M.kademeYil(H).filter(function (k) { return k.kod === kod && k.tip === 'kademe'; })[0];
      var karsi = [['tlN', 'tl', 'TL karşılığı', tlHam, ' · işlem günündeki TL'], ['usd', 'usd', 'Dolar karşılığı', dolar, ' · işlem günü kuruyla'], ['altin', 'altin', 'Altın karşılığı', gr, ' · işlem günü fiyatıyla']]
        .filter(function (x) { return x[1] !== bir && (x[1] !== 'tl' || bir !== 'reel') && (x[1] !== 'altin' || av); }).slice(0, 2);
      // 2.33: açılış kartı: yıl başından toplam, tek cümle (geçen yılın aynı dönemi, yıl sonu, öteki ölçüler), altında yıl sonu ve öteki ölçüler
      var ne = kod === 1 ? 'geldi' : kod === 6 ? 'Mali kademeye aktı' : 'gitti', kD = karsi.map(function (x) { return [x, deger(x[0])]; });
      var geri = kod === 6 && f * ky.ec < 0;   // Mali'den geri gelen gidenden çoksa
      var cum = (geri ? ['Bu yıl Mali’den net ', h('b', null, mkK(-f * ky.ec)), ' geri geldi'] : ['Bu yıl ', h('b', null, mkK(f * ky.ec)), ' ' + ne]).concat(ky.f1 != null ? [', ' + gecenYarim(fb(ky.f1, ky.ec))] : []).concat(['; yıl sonu tahmini ', h('b', null, mkK(f * ky.ys))])
        .concat(kD.length ? ['; ' + kD.map(function (z) { return z[0][2].replace(' karşılığı', 'la').replace('Altınla', 'altınla').replace('Dolarla', 'dolarla').replace('TLla', 'TL ile') + ' ' + z[0][3](z[1].son); }).join(', ')] : []).concat(['.']);
      var serit = acilis(cum, [
        { git: KADEME_AY[kod], et: ad + ' · Oca–' + AY[H.a - 1] + ' ' + H.yil, buyuk: tl(f * ky.ec), alt1: 'geçen yılın aynı dönemi ' + tl(f * ky.fp), rozet: ky.f1 != null ? [f * ky.ec > f * ky.fp && f < 0 ? '▲' : '✓', yilFark(ky) + ' geçen yıla göre'] : null },
        { git: bolum('Cari cari'), et: 'Yıl sonu tahmini', buyuk: tl(f * ky.ys), alt1: 'geçen yıl ' + kisa(f * ky.gy) + (ky.f2 != null ? ' · ' + yz(fb(ky.f2, ky.ys), true) : '') }]
        .concat(kD.map(function (z) { var x = z[0], d = z[1]; return { git: function () { B.olcuYaz(x[1]); setTimeout(bolum('Yıl yıl'), 30); }, et: x[2] + ' · ' + H.yil, buyuk: x[3](d.son), alt1: 'geçen yıl ' + x[3](d.once) + x[4] }; })));
      var Y = M.yillar(H, 'tl'), ilk = Math.max(0, Y.yillar.length - 10), kutu = grafikKutu(ad + ' yıl yıl');
      var veri = Y.yillar.slice(ilk).map(function (y, j) { var v = f * Y.d[j + ilk][kod], cur = Number(y) === H.yil, g = Math.max(0, v) / (mn ? 1e6 : 1); return { ad: (cur ? y + '*' : y).slice(-3).replace(/^0/, '’'), deg: [g], top: g, soluk: cur, ip: [y + (cur ? ' (şimdiye dek)' : ''), bf(v)] }; });
      var og = M.ongoru(H), ogY = og.yillar.filter(function (y) { return og.k[y][kod]; });   // 2.27: gelecek yıllar (öngörü); 2.31: her ölçüde (bugünün kuruyla)
      ogY.forEach(function (y) { var v = f * og.k[y][kod], g = Math.max(0, v) / (mn ? 1e6 : 1); veri.push({ ad: (y + '·').slice(-3), deg: [g], top: g, soluk: true, ip: [y + ' (öngörü)', bf(v)] }); });
      var iki = kod === 6;   // 2.33 (22.12 listesi): Mali'de iki yönlü grafik: üstte Mali'ye giden, altta geri gelen; öngörü yönüne göre
      if (iki) {
        var YY = M.yonYil(H, 6, 'tl'), i0 = Math.max(0, YY.yillar.length - 10), bol = mn ? 1e6 : 1;
        veri = YY.yillar.slice(i0).map(function (y, j) { var d = YY.d[j + i0], cur = Number(y) === H.yil; return { ad: (cur ? y + '*' : y).slice(-3).replace(/^0/, '’'), deg: [d.giden / bol], top: d.giden / bol, asagi: d.gelen / bol, soluk: cur, ip: [y + (cur ? ' (şimdiye dek)' : ''), 'giden ' + bf(d.giden), 'geri gelen ' + bf(d.gelen), 'net ' + bf(d.giden - d.gelen)] }; });
        ogY.forEach(function (y) { var v = f * og.k[y][kod]; veri.push({ ad: (y + '·').slice(-3), deg: [Math.max(0, v) / bol], top: Math.max(0, v) / bol, asagi: Math.max(0, -v) / bol, ileri: true, ip: [y + ' (öngörü, yazılı plan)', (v >= 0 ? 'net giden ' : 'net gelen ') + bf(Math.abs(v))] }); });
      }
      B.kolonlar(kutu, { H: iki ? 280 : 240, veri: veri, renk: iki ? [KR[kod], GRI] : [KR[kod]], etiket: function (i) { return !iki && i >= veri.length - 2 ? (mn ? veri[i].top.toLocaleString('tr-TR', { maximumFractionDigits: 1 }) : kisa(veri[i].top)) : null; } });
      var pYil = B.panel('yil', 'Yıl yıl', olcuSeg(), [kutu, iki ? lejant([{ ad: 'Mali’ye giden (üstte)', renk: KR[6] }, { ad: 'geri gelen (altta)', renk: GRI }]) : null, h('div', { class: 'pn-not' }, (bir === 'usd' ? 'Son on yıl; her satır kendi işlem gününün dolar kuruyla, enflasyonun büyük kısmını ayıklar.' : bir === 'altin' ? 'Son on yıl; gram altın, her satır kendi işlem gününün altın fiyatıyla, enflasyonun büyük kısmını ayıklar.' : bir === 'reel' ? 'Son on yıl; milyon TL, 2025 fiyatlarıyla (her satır kendi ayının TÜFE’siyle).' : 'Son on yıl; milyon TL, her yıl kendi TL’siyle (enflasyon düzeltmesi yok).') + ' * bu yıl şimdiye dek.' + (ogY.length ? (iki ? ' · öngörü (kesik çerçeve): yazılı plan, net yönüne göre' : ' · öngörü: bütçe; yazılı plan bütçeyi aşarsa plan') + (bir !== 'tl' ? ', bugünün kuruyla.' : '.') : ''))]);
      var my = M.masrafYil(H, 8, kad, 'tl'), g2 = kod === 1 ? -1 : 1, fmt = bin;
      var msat = my.satirlar.map(function (x) { return { ad: x.ad, tip: x.tip, tikla: x.cari ? function () { cariAc(x.cari); } : null, d: x.f.map(function (v, i) { var y = my.ileri[i], so = x.tip === 'cari' ? { cari: x.cari } : x.tip === 'sinif' ? { kod: kod, sinif: x.ad } : { kod: kod }; return ogHucre(bin(g2 * v), function () { ogKaynak(H, y, so); }); }).concat([bin(g2 * x.ys)]).concat(x.v.map(function (v) { return fmt(g2 * v); })), tam: x.f.map(function (v) { return g2 * v; }).concat([g2 * x.ys]).concat(x.v.map(function (v) { return g2 * v; })) }; });
      var pC = B.panel('genis', 'Cari cari · yıl yıl', BA() + (my.ileri.length ? ' · gerçekleşen ve öngörü' : ' · gerçekleşen'), [matris({ bas: [''].concat(my.ileri.map(function (y) { return y + '·'; })).concat(['Yıl sonu ' + H.yil]).concat(my.yillar.map(function (y, i) { return i ? y : y + '*'; })), sat: msat, etiket: ad + ' yıl yıl', sinif: 'rp-genis', tamF: null, ileri: my.ileri.length }),
        h('div', { class: 'pn-not' }, '* bu yıl şimdiye dek.' + (my.ileri.length ? ' · öngörü (tablonun solunda, sola kaydır): bütçe; yazılı plan bütçeyi aşarsa plan.' : '') + (bir !== 'tl' ? ' Plan ve öngörü ' + bkAd() + '.' : '') + ' Cariye dokununca ayrıntısı açılır.')]);
      return h('div', null, serit, h('div', { class: 'pn-iki' }, h('div', { class: 'pn-yigin' }, pYil), h('div', { class: 'pn-yigin' }, ky ? kademeOzet(H, kod) : null)), pC);
    }
    /** Yıl yıl ekranının sağ paneli: kademenin sınıfları bu yıl ↔ geçen yıl (sınıfı yoksa kademe satırı). */
    function kademeOzet(H, kod) {
      var L = M.kademeYil(H).filter(function (k) { return k.kod === kod; }), f = kod === 1 ? 1 : -1;
      var sat = L.map(function (x) { return { ad: x.ad, tip: x.tip === 'kademe' ? 'top' : 'satir', d: [bin(f * x.ec), bin(f * x.fp), yz(fb(x.f1, x.ec), true), bin(f * x.ys), bin(f * x.gy)], tam: [f * x.ec, f * x.fp, null, f * x.ys, f * x.gy] }; });
      return B.panel('ky', 'Bu yıl ve geçen yıl', BA(), [matris({ bas: ['', 'Oca–' + AY[H.a - 1], 'aynı dönem ' + (H.yil - 1), 'Fark', 'Yıl sonu', String(H.yil - 1)], sat: sat.slice(1).concat(sat.slice(0, 1)), etiket: 'Bu yıl ve geçen yıl', sinif: 'rp-sik' }),
        h('div', { class: 'pn-not' }, 'Yıl sonu = gerçekleşen + yazılı plan. Fark büyüklüğe göredir: + geçen yıldan çok.')]);
    }
    function yillar(H) { return kademeYilEkran(H, 4); }
    function gelirAy(H) { return kademeAyEkran(H, 1); }
    function gelirYil(H) { return kademeYilEkran(H, 1); }
    function arinmaAy(H) {
      var A = M.tablo(H.R, 'arınma'), ust = null;
      if (A && A.length) {
        var As = A.filter(function (r) { return sayi(r['Birikimli hedef']); }), kA = grafikKutu('Arınma birikimli');
        cizgi(kA, { H: 200, x: As.map(function (r) { var d = String(r['Dönem']); return AY[Number(d.slice(4, 6)) - 1] + ' ’' + d.slice(2, 4); }), seriler: [{ ad: 'birikimli hedef', d: As.map(function (r) { return r['Birikimli hedef']; }), renk: GRI, kesik: true }, { ad: 'birikimli ayrılan', d: As.map(function (r) { return r['Birikimli ayrılan']; }), renk: KR[2] }] });
        ust = B.panel('ar', 'Hedef ve ayrılan', 'dönem dönem', [kA, lejant([{ ad: 'birikimli hedef', kesik: true }, { ad: 'birikimli ayrılan', renk: KR[2] }])]);
      }
      var e = kademeAyEkran(H, 2, ust);
      return arinmaYok(H) && ayYil(H) === H.yil ? h('div', null, hukum('Bu yıl arınma izlenmiyor.', 'Arınma kademesi 2026’da kapandı; geçmiş yılları üstteki yıl seçiciyle görebilirsin.'), e) : e;
    }
    function arinmaYil(H) { return kademeYilEkran(H, 2); }
    function vecibeAy(H) { return kademeAyEkran(H, 3); }
    function vecibeYil(H) { return kademeYilEkran(H, 3); }
    function haseneAy(H) { return kademeAyEkran(H, 5); }
    function haseneYil(H) { return kademeYilEkran(H, 5); }

    // ================================================================ Nakit ve planlar
    function nakit(H) {
      var R = H.R, oz = function (a) { return M.ozet(R, a); }, gh = R.gh, tamP = B.izin() && B.P.tam && B.P.tam.k === 'tam' ? B.P.tam.T : null;
      var plan = M.tablo(R, 'plan') || [], kart = M.tablo(R, 'kart') || [], kartD = M.tablo(R, 'kartD') || [];
      var ihH = oz('İhtiyat akçesi hedefi'), ihM = oz('İhtiyat akçesi mevcut');
      // 2.33: açılış kartı: hesaplardaki para, tek cümle (kart borcu, ihtiyat akçesi), altında kart, ihtiyat ve 12 ay sonrası
      var hp = oz('Hesaplardaki para (Hazır + Çabuk)'), kb = oz('Kart borcu'), ihO = sayi(ihM) && sayi(ihH) && ihH > 0 ? ihM / ihH : null;
      var cum = ['Hesaplarında ', h('b', null, mkK(hp)), ' var'].concat(sayi(kb) && kb > 0 ? ['; kart borcu ', h('b', null, mkK(kb)), ', düşülünce ', h('b', null, mkK(hp - kb)), ' kalıyor'] : [])
        .concat(sayi(ihO) ? ['; ihtiyat akçesi hedefinin ' + yek(ihO * 100) + (ihO >= 1 ? ', hedef tamam' : '')] : []).concat(['.']);
      var serit = acilis(cum, [
        { git: gitBolum('varlik', 'Varlıklar'), et: 'Hesaplardaki para', buyuk: tl(hp), alt1: 'hazır ve çabuk; ayrılmış hesaplar sayılmaz' },
        { git: bolum('Kartlar'), et: 'Kart borcu', buyuk: tl(kb), alt1: kart.filter(function (k) { return k.Durum === 'ödenmedi'; }).length + ' kartta ödenmemiş ekstre' },
        { git: bolum('Nakit seyri'), et: 'İhtiyat akçesi · hedefe göre', buyuk: sayi(ihO) ? yuzde(ihO) : '—', alt1: 'hedef ' + kisa(ihH) + ' (6 aylık zorunlu gider)', rozet: sayi(ihM) && sayi(ihH) ? (ihM >= ihH ? ['✓', 'hedefin ' + kisa(ihM - ihH) + ' üstünde'] : ['◆', kisa(ihH - ihM) + ' eksik']) : null },
        gh && sayi(gh.X14) ? { git: bolum('Önümüzdeki 12 ay'), et: '12 ay sonra hesaplar', buyuk: tl(gh.Y14 * 1e6), alt1: 'bütçe tutarsa · bu yılın hızıyla ' + kisa(gh.Z14 * 1e6) + ' · yalnız planla ' + kisa(gh.X14 * 1e6) }
          : { git: bolum('Önümüzdeki 12 ay'), et: '12 ay sonra hesaplar', buyuk: null, kilit: true, alt1: 'maaş girişlerini içerir' }]);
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
      var pf = durum.plan || 'hepsi', gPl = h('div'), sPl = h('div'), cVar = {}; M.cariler(H).forEach(function (x) { cVar[x.ad] = 1; });
      function planCiz() {
        sPl.replaceChildren(seg([['hepsi', 'Hepsi'], ['giden', 'Giden'], ['gelen', 'Gelen'], ['kart', 'Kart']], pf, function (k) { pf = durum.plan = k; planCiz(); }));
        var L = plan.filter(function (p) { var t = p['Tür']; if (t === 'KP') return false; if (pf === 'kart') return t === 'KART' || t === 'KARTD'; if (t === 'KART' || t === 'KARTD') return pf === 'hepsi'; return pf === 'hepsi' || (pf === 'giden' ? p.Tutar < 0 : p.Tutar > 0); })
          .sort(function (a, b) { return bitis(a.Vade) - bitis(b.Vade); }), ayk = null, yk = null;
        // 2.33 (22.12 listesi): yıl şeridi: vadesi geçen, bu yıl kalan, gelecek yıl, sonrası; her birinde gelen, giden, net. Dokununca liste o dilime süzülür.
        var bug = sayi(R.bugun) ? Math.floor(R.bugun) : 25569 + Math.floor(Date.now() / 86400000), yilOf = function (p) { return sayi(p.Vade) ? seriTarih(p.Vade).getUTCFullYear() : 0; };
        var dilim = function (p) { var y = yilOf(p); return !sayi(p.Vade) ? 'v' : p.Vade < bug ? 'g' : y <= H.yil ? 'b' : y === H.yil + 1 ? 'i' : 's'; };
        var DL = [['g', 'Vadesi geçen'], ['b', H.yil + ' kalan'], ['i', String(H.yil + 1)], ['s', (H.yil + 2) + ' ve sonrası'], ['v', 'Vadesiz']].map(function (x) {
          var P = L.filter(function (p) { return dilim(p) === x[0]; }); return { k: x[0], ad: x[1], n: P.length, gel: topla(P, function (p) { return Math.max(0, bitis(p.Tutar)); }), git: topla(P, function (p) { return Math.min(0, bitis(p.Tutar)); }) };
        }).filter(function (x) { return x.n; });
        var sd = DL.some(function (x) { return x.k === durum.planDil; }) ? durum.planDil : null;
        var serY = DL.length > 1 ? h('div', { class: 'rp-yserit', role: 'group', 'aria-label': 'Yıllara göre planlar' }, DL.map(function (x) {
          return h('button', { class: 'rp-ys-k' + (sd === x.k ? ' on' : '') + (x.k === 'g' ? ' rp-ys-gec' : ''), 'aria-pressed': String(sd === x.k), onclick: function () { durum.planDil = sd === x.k ? null : x.k; durum.planTum = false; planCiz(); } },
            h('span', { class: 'rp-ys-a' }, x.ad, h('small', null, x.n + ' plan')), h('b', { class: 'num' + (x.gel + x.git < 0 ? ' kirmizi' : '') }, B.tlIsaret(x.gel + x.git)), h('small', { class: 'num' }, 'gelen ' + kisa(Math.abs(x.gel)) + ' · giden ' + kisa(Math.abs(x.git))));
        })) : null;
        if (sd) L = L.filter(function (p) { return dilim(p) === sd; });
        var n = durum.planTum ? L.length : 15;
        var t = h('div', { class: 'pn-tablo' });
        L.slice(0, n).forEach(function (p) {
          var d = seriTarih(p.Vade), k = sayi(p.Vade) ? d.getUTCFullYear() * 100 + d.getUTCMonth() : 0, yy = yilOf(p);
          if (yy !== yk) {   // yıl başlığı ve ara toplamı (listenin tamamı üzerinden)
            yk = yy; var PY = L.filter(function (q) { return yilOf(q) === yy; }), gl = topla(PY, function (q) { return Math.max(0, bitis(q.Tutar)); }), gd = topla(PY, function (q) { return Math.min(0, bitis(q.Tutar)); });
            t.appendChild(h('div', { class: 'rp-pl-yil' }, h('b', null, yy ? String(yy) : 'Vadesiz'), h('span', { class: 'num' }, PY.length + ' plan · gelen ' + kisa(Math.abs(gl)) + ' · giden ' + kisa(Math.abs(gd)) + ' · net ' + B.tlIsaret(gl + gd))));
          }
          if (k !== ayk) { ayk = k; t.appendChild(h('div', { class: 'pn-ara-bas' }, sayi(p.Vade) ? AY[d.getUTCMonth()] + ' ' + d.getUTCFullYear() : 'vadesiz')); }
          var ps = h('div', { class: 'rp-pl' + (p.Durum && p.Durum !== 'açık' ? ' sari' : '') }, h('span', { class: 'pn-ys-g' }, B.gunAy(p.Vade), h('small', null, B.gunSonra(p.Vade))),
            h('span', { class: 'rp-pl-a' }, String(p.Cari || ''), h('small', null, [p['Açıklama'], p.Durum && p.Durum !== 'açık' ? p.Durum : ''].filter(Boolean).join(' · '))),
            h('span', { class: 'sag num' }, B.tlIsaret(p.Tutar), p['Döviz'] && p['Döviz'] !== 'TRY' && p['Döviz'] !== 'TL' ? h('small', null, B.miktar(Number(p['Döviz Tutar'])) + ' ' + p['Döviz']) : null));
          if (p['Tür'] === 'KART' || p['Tür'] === 'KARTD') tik(ps, bolum('Kartlar')); else if (cVar[p.Cari]) tik(ps, function () { cariAc(String(p.Cari)); });   // 2.25: dokununca ayrıntı
          t.appendChild(ps);
        });
        if (!L.length) t.appendChild(h('div', { class: 'pn-bos' }, 'Plan yok'));
        B.doldur(gPl, serY, h('div', { class: 'pn-alt1' }, L.length + ' plan · toplam ' + B.tlIsaret(topla(L, function (p) { return bitis(p.Tutar); })) + (sd ? ' · süzgeç: ' + DL.filter(function (x) { return x.k === sd; })[0].ad : '')), t,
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
      return h('div', null, serit, h('div', { class: 'pn-iki' }, h('div', { class: 'pn-yigin' }, pGel, pPl), h('div', { class: 'pn-yigin' }, pNak, pKart)));
    }
    /** 2.25: Mali › Ay ay: kademe ekranının aynısı (birikime, krediye, kişilere giden artı). */
    function maliAy(H) { return kademeAyEkran(H, 6); }
    function maliYil(H) { return kademeYilEkran(H, 6); }

    // ================================================================ Cari
    function cari(H) {
      var L = M.cariler(H), sec = durum.cari && L.some(function (x) { return x.ad === durum.cari; }) ? durum.cari : genis() && L.length ? L[0].ad : null, ara = durum.cariAra || '';   // bilgisayarda ilk cari açık gelir
      var liste = h('div', { class: 'rp-cliste' }), giris = h('input', { class: 'rp-ara', type: 'search', placeholder: 'Cari ara', value: ara, 'aria-label': 'Cari ara' });
      function listeCiz() {
        var q = M.katla(ara), son = null, kutu = h('div');
        L.filter(function (x) { return !q || M.katla(x.ad).indexOf(q) >= 0; }).forEach(function (x) {
          var g = M.KADEME_AD[M.kno(x.kademe) - 1] + (x.sinif && x.sinif !== M.KADEME_AD[M.kno(x.kademe) - 1] ? ' · ' + M.sade(x.sinif) : '');
          if (g !== son) { son = g; kutu.appendChild(h('div', { class: 'pn-ara-bas' }, g)); }
          var bk = cariBakiye(H, x.ad, x.kademe, x.sinif), sag = bk ? (bk.kapali ? 'kapalı' : bk.durum.toLocaleLowerCase('tr') + ' ' + kisa(Math.abs(bk.v))) : (x.ger ? (M.kno(x.kademe) >= 6 ? (x.ger > 0 ? '+' : '−') : '') + kisa(Math.abs(x.ger)) : '');   // 2.24: borç-alacak carisinde bakiye
          kutu.appendChild(h('button', { class: 'rp-ci' + (x.ad === sec ? ' on' : ''), onclick: function () { if (!genis()) { cariAc(x.ad); return; } durum.cari = x.ad; ciz('cari', true); } }, h('span', null, x.ad), h('span', { class: 'num muted' }, sag)));   // 2.30: telefonda ayrıntı ekranı
        });
        liste.replaceChildren(kutu);
      }
      giris.addEventListener('input', function () { ara = durum.cariAra = giris.value; listeCiz(); });
      listeCiz();
      var sol = B.panel('cl', 'Cariler', L.length + ' cari', [giris, liste]);
      if (sec && genis() && !(durum.cd && durum.cd.ad === sec && durum.cd.ekr === 'cari')) durum.cd = { ad: sec, geri: { ad: 'cari', y: 0 }, ekr: 'cari', mod: 'ay', sira: 'tarih' };
      var sag = sec && genis() ? h('div', null, h('h2', { class: 'rp-cbas' }, sec, h('small', null, cdYol(cdVeri(H, sec)))), cd(H)) : B.panel('cd', 'Cari seç', null, h('div', { class: 'pn-bos' }, 'Bir cariye dokun: yıl toplamı, ay ay, gün gün hareketler, geçmiş yıllar açılır.'));
      var cAs = L.filter(function (x) { return x.bt > 0 && -x.ger > x.bt; });
      var hkC = hukum(cAs.length ? [L.length + ' cariden ', { t: cAs.length + '’i bütçesini aştı', c: 'kotu' }, '.'] : [L.length + ' cari; ', { t: 'bütçesini aşan yok', c: 'iyi' }, '.'], 'Cariye dokun: yıl toplamı, ay ay ve harcamalar.');
      return h('div', null, hkC, h('div', { class: 'rp-cari' }, h('div', { class: 'rp-cari-sol' }, sol), genis() ? h('div', { class: 'rp-cari-sag' }, sag) : null));
    }
    // ================================================================ 2.30: Cari ayrıntısı (sahip 23.12: "sade görünümden başlayıp ayrıntıya")
    // Her kademenin cari satırından ve başlıktaki aramadan açılır; geri düğmesi geldiği ekrana, aynı yere döner. Açılış: yıl toplamı, bütçe çubuğu, bir cümle;
    // altında ay ay grafik (dokununca ay seçilir) ve seçili ayın gün gün listesi (Tarihe göre / İş yerine göre). Harcamaya dokununca alttan kart açılır.
    // Kart satırının ayı ekstreye (Dönem) göredir: o ay tarihli olmayan satırlar ayrı grupta. Yıllar görünümü altınla açılır. Borç-alacak carisi bakiye düzeninde.
    var AYU = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'], GUNU = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
    function cariAc(ad) {
      var kap = document.getElementById('ek'), geri = S.ekran === 'cd' && durum.cd ? durum.cd.geri : { ad: S.ekran, y: kap ? kap.scrollTop : 0 };
      durum.cd = { ad: ad, geri: geri, ekr: 'cd', mod: 'ay', sira: 'tarih' };
      K.git('cd');
    }
    function cdGeri() {
      var g = durum.cd && durum.cd.geri, hedef = g && g.ad && g.ad !== 'cd' && (var_(g.ad) || g.ad === 'bugun' || g.ad === 'nereye') ? g.ad : 'selale';
      durum.donus = g && hedef === g.ad ? g : null; K.git(hedef);
    }
    /** Geri dönülen ekranda eski yere iner (grafikler çizildikten sonra da). */
    function donus(ad, kap) {
      var d = durum.donus; if (!d || d.ad !== ad || !kap) return; durum.donus = null;
      kap.scrollTop = d.y; setTimeout(function () { kap.scrollTop = d.y; }, 120);
    }
    function cdKd(H) { var c = durum.cd; return c ? cdVeri(H, c.ad).kno : 0; }
    /** Alt çubukta hangi kademe yanar: ayrıntıda carinin kademesi. */
    function grupOf(ad) { if (ad !== 'cd') return undefined; var H = Hal(), k = H && durum.cd ? cdKd(H) : 0, g = null; liste().forEach(function (x) { if (!g && x[2] === k && k) g = x; }); return g; }
    function cdVeri(H, ad) { var c = durum.cdV; if (c && c.H === H && c.ad === ad) return c.D; var D = M.cariSatirlar(H, ad); durum.cdV = { H: H, ad: ad, D: D }; return D; }
    function cdYol(D) { var k = D.kno ? M.KADEME_AD[D.kno - 1] : '', s = M.sade(D.sinif); return [k, s && s !== k ? s : ''].filter(Boolean).join(' › '); }
    function ciz2() { var c = durum.cd; ciz(c && c.ekr || 'cd', true); }
    function topV(L, f) { var s = 0; L.forEach(function (x) { var v = f ? f(x) : x.v; if (sayi(v)) s += v; }); return s; }
    function gunPay(H) { var d = sayi(H.R.bugun) ? seriTarih(H.R.bugun) : new Date(); return d.getUTCDate() / new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); }
    function tutarYaz(D, v) { return D.gider ? (v < 0 ? '+' + tl(-v) : tl(v)) : B.tlIsaret(v); }
    function cd(H) {
      var c = durum.cd; if (!c) return cariListe(H, null, function (ad) { cariAc(ad); });   // durum yoksa (yeniden açılış) arama listesi
      var D = cdVeri(H, c.ad);
      if (!D.X.length) return B.panel('cdb', c.ad, null, h('div', { class: 'pn-bos' }, 'Bu cariye ait satır yok' + (H.acik ? ' ya da kilitli görünümde gizli' : '') + '.'));
      var bk = cariBakiye(H, c.ad, D.kademe, D.sinif);
      if (bk) return h('div', { class: 'rp-cd' }, cdBakiye(H, D, bk));
      var mod = seg([['ay', 'Aylar'], ['yil', 'Yıllar']], c.mod, function (m) { c.mod = m; ciz2(); }, 'rp-cd-mod');
      return h('div', { class: 'rp-cd' }, mod, c.mod === 'yil' ? cdYillar(H, D) : cdAylar(H, D));
    }
    // ---------------------------------------------------------------- Aylar: yıl, bütçe, cümle; ay ay grafik; seçili ayın listesi
    function cdAylar(H, D) {
      var c = durum.cd, ys = D.X.map(function (x) { return x.y; }).filter(Boolean), yMin = Math.min.apply(null, ys.concat([H.yil])), yMax = Math.max.apply(null, ys.concat([H.yil]));
      var y = c.yil && c.yil >= yMin && c.yil <= yMax ? c.yil : H.yil, bu = y === H.yil, ileri = y > H.yil, son = bu ? H.a : ileri ? 0 : 12;
      var fIs = c.isy ? function (x) { return M.katla(x.is) === c.isy; } : function () { return true; };
      var G = D.G.filter(function (x) { return x.y === y && fIs(x); }), P = D.P.filter(function (x) { return x.y === y && fIs(x); }), Bt = c.isy ? [] : D.Bt.filter(function (x) { return x.y === y; });
      var m = M.yilAy(G, y), mp = M.yilAy(P, y), bt = M.yilAy(Bt, y), hY = topV(G), pY = topV(P), btY = topV(Bt);
      var dolu = G.filter(function (x) { return x.m <= son; }).map(function (x) { return x.m; });   // bu ay boşsa (ayın başı) son hareketli ay
      var ay = c.ay >= 1 && c.ay <= 12 ? c.ay : son && !dolu.some(function (z) { return z === son; }) && dolu.length ? Math.max.apply(null, dolu) : Math.max(1, son), gecen = bu ? Math.min(1, (H.a - 1 + gunPay(H)) / 12) : ileri ? 0 : 1, cr = KR[D.kno] || RENK[0];
      var isy = M.grupla(G, function (x) { return M.katla(x.is); }), isAd = c.isy && isy[0] ? isy[0].L[0].is : (c.isy || '');
      // açılış kartı: büyük sayı + bütçe çubuğu + bir cümle
      var etk = D.gider ? 'harcanan' : D.kno === 1 ? 'gelen' : 'net hareket', cumle = [];
      if (D.gider && btY > 0 && !ileri) {
        var bek = btY * gecen;
        if (hY > btY) cumle.push('Yılın bütçesini ', h('b', null, kisa(hY - btY)), ' aştın. ');
        else if (bu && hY > bek) cumle.push('Bugüne düşen bütçe payını ', h('b', null, kisa(hY - bek)), ' aştın. ');
        else if (bu) cumle.push('Bugüne düşen bütçe payının ', h('b', null, kisa(bek - hY)), ' altındasın. ');
        else cumle.push('Yıl bütçenin ', h('b', null, kisa(btY - hY)), ' altında kapandı. ');
      }
      if ((D.gider || D.kno === 1) && !c.isy && isy.length > 1 && hY > 0 && isy[0].v > 0) cumle.push('En çok ' + (D.gider ? 'giden' : 'gelen') + ' yer ', h('b', null, isy[0].L[0].is), ', toplamın ' + yz(isy[0].v / hY) + ' kadarı.');
      if (bu && pY && !c.isy) cumle.push(' Yıl sonuna dek yazılı plan ', h('b', null, kisa(pY)), '.');
      var kart = h('section', { class: 'pn-panel rp-cd-kart' },
        h('div', { class: 'pn-et' }, (c.isy ? isAd + ' · ' : '') + y + (ileri ? ' · yazılı plan ve bütçe' : ' yılında ' + etk + (bu ? ' · bugüne dek' : ''))),
        h('div', { class: 'pn-buyuk num' }, ileri ? tl(Math.max(pY, btY)) : D.gider || D.kno === 1 ? tl(hY) : B.tlIsaret(hY)),
        btY > 0 && !ileri ? h('div', { class: 'pn-alt1' }, 'yıllık bütçe ' + tl(btY) + ' · ', h('span', { class: hY > btY ? 'rp-kirmizi' : 'rp-yesil' }, hY > btY ? yz(hY / btY - 1) + ' aştı' : yz(1 - hY / btY) + ' kaldı')) : null,
        btY > 0 && !ileri ? B.cubuk({ h: hY, p: bu ? pY : 0, b: btY, o: bu ? gecen : null }) : null,
        cumle.length ? h('p', { class: 'rp-cumle' }, cumle) : null,
        c.isy ? h('button', { class: 'pn-cip-btn rp-cd-sus', onclick: function () { c.isy = null; ciz2(); } }, '× ' + isAd + ' süzgecini kaldır') : null);
      // ay ay grafik: dokununca ay seçilir; gelecek aylar yazılı plan (kesik çerçeve)
      var kA = grafikKutu(c.ad + ' ay ay'), veri = m.map(function (v, i) {
        var gel = i + 1 > son, d = gel ? mp[i] : v;
        return { ad: AY[i], deg: [Math.max(0, d)], top: Math.max(0, d), sec: i + 1 === ay, ileri: gel && d > 0, ip: [AYU[i] + ' ' + y + (gel ? ' · yazılı plan' : ''), tl(d) + ' ₺'].concat(bt[i] ? ['bütçe ' + tl(bt[i])] : []) };
      });
      B.kolonlar(kA, { H: 170, veri: veri, renk: [cr], secVar: true, cizgi: bt[ay - 1] > 0 ? bt[ay - 1] : null, tikla: function (i) { c.ay = i + 1; ciz2(); }, etiket: function (i) { return i + 1 === ay && veri[i].top > 0 ? bin(veri[i].top) : null; } });
      var adim = function (d, et) { var hy = y + d; return h('button', { class: 'pn-btn rp-adim', disabled: hy < yMin || hy > yMax ? true : null, 'aria-label': hy + ' yılı', onclick: function () { c.yil = hy; c.ay = null; ciz2(); } }, et); };
      var pAy = B.panel('cday', 'Ay ay', h('div', { class: 'rp-yil-adim' }, adim(-1, '‹'), h('span', { class: 'num' }, String(y)), adim(1, '›')), [kA,
        h('div', { class: 'pn-lejant' }, h('span', null, 'dokun: ay seçilir'), bt[ay - 1] > 0 ? h('span', null, h('i', { class: 'pn-lj-kesik' }), 'seçili ayın bütçesi') : null, son < 12 && topV(P) ? h('span', null, h('i', { class: 'rp-lj-ileri' }), 'yazılı plan') : null)]);
      // seçili ay
      var Lm = G.filter(function (x) { return x.m === ay; }), Pm = P.filter(function (x) { return x.m === ay; }), aylik = m[ay - 1];
      var alt = [Lm.length + ' işlem', bu && ay === H.a ? 'bugüne dek' : '', bt[ay - 1] ? 'bütçe ' + kisa(bt[ay - 1]) : '', Pm.length ? Pm.length + ' plan ' + kisa(topV(Pm)) : ''].filter(Boolean).join(' · ');
      var sira = seg([['tarih', 'Tarihe göre'], ['isyeri', 'İş yerine göre']], c.sira, function (s) { c.sira = s; c.acIs = null; ciz2(); }, 'rp-cd-sira');
      var govde = !Lm.length && !Pm.length ? [h('div', { class: 'pn-bos' }, ay > son ? 'Bu ay için yazılı plan yok.' : 'Bu ay hareket yok.')] : c.sira === 'isyeri' ? cdIsyeri(D, Lm) : cdGunler(D, Lm, ay);
      if (Pm.length) govde = govde.concat([h('div', { class: 'rp-gun' }, h('span', null, 'Yazılı plan · ' + Pm.length), h('span', { class: 'num' }, tutarYaz(D, topV(Pm)))), h('div', { class: 'rp-ic' }, Pm.map(function (x) { return cdSatir(D, x, { tarih: true }); }))]);
      var pL = B.panel('cdl', AYU[ay - 1] + ' ' + y, h('span', { class: 'pn-p-sag num' + (bt[ay - 1] && aylik > bt[ay - 1] ? ' rp-kirmizi' : '') }, tutarYaz(D, aylik)), [h('div', { class: 'pn-alt1 rp-cd-ayalt' }, alt), Lm.length > 1 ? sira : null].concat(govde));
      return h('div', { class: 'pn-iki rp-cd-iki' }, h('div', { class: 'pn-yigin' }, kart, pAy), h('div', { class: 'pn-yigin' }, pL));
    }
    /** Gün gün liste; o ay tarihli olmayan satırlar (geç gelen ekstre, plandan dönem) ayrı grupta. */
    function cdGunler(D, L, ay) {
      var ic = L.filter(function (x) { return x.t && seriTarih(x.t).getUTCMonth() + 1 === ay; }), dis = L.filter(function (x) { return ic.indexOf(x) < 0; }), out = [], gun = {}, sira = [];
      ic.forEach(function (x) { var k = Math.floor(x.t); if (!gun[k]) { gun[k] = []; sira.push(k); } gun[k].push(x); });
      sira.forEach(function (k) {
        var d = seriTarih(k), L2 = gun[k];
        out.push(h('div', { class: 'rp-gun' }, h('span', null, d.getUTCDate() + ' ' + AYU[d.getUTCMonth()] + ' ' + GUNU[d.getUTCDay()]), h('span', { class: 'num' }, tutarYaz(D, topV(L2)))));
        out.push(h('div', { class: 'rp-ic' }, L2.map(function (x) { return cdSatir(D, x); })));
      });
      if (dis.length) {
        var aylar = {}; dis.forEach(function (x) { aylar[x.t ? seriTarih(x.t).getUTCMonth() : -1] = 1; }); var ak = Object.keys(aylar), kk = dis.every(function (x) { return x.tur === 'KK'; });
        var bas = (ak.length === 1 && ak[0] !== '-1' ? AYU[+ak[0]] + ' tarihli' : 'Başka ay tarihli') + ', ' + AYU[ay - 1] + (kk ? ' ekstresine giren' : ' dönemine yazılan') + ' · ' + dis.length;
        out.push(h('div', { class: 'rp-gun rp-dis' }, h('span', null, bas), h('span', { class: 'num' }, tutarYaz(D, topV(dis)))));
        out.push(h('div', { class: 'rp-ic' }, dis.map(function (x) { return cdSatir(D, x, { tarih: true }); })));
      }
      return out;
    }
    /** İş yerine göre: sıralı çubuklar; dokununca o iş yerinin satırları açılır. */
    function cdIsyeri(D, L) {
      var c = durum.cd, g = M.grupla(L, function (x) { return M.katla(x.is); }), top = topV(L), n = c.isTum ? g.length : 8, out = [];
      g.slice(0, n).forEach(function (z) {
        var ac = c.acIs === z.k, sat = h('div', { class: 'rp-sb' + (ac ? ' on' : '') }, h('div', { class: 'rp-sb-a' }, z.L[0].is, h('small', null, z.L.length + ' işlem · ' + yz(top ? z.v / top : 0))), h('div', { class: 'rp-sb-t num' }, tutarYaz(D, z.v)), h('div', { class: 'rp-sb-ok' }, ac ? '⌄' : '›'), h('div', { class: 'rp-sb-c' }, rpCubuk(top ? z.v / top : 0)));
        sat.setAttribute('aria-expanded', String(ac));
        out.push(B.tik(sat, function () { c.acIs = ac ? null : z.k; ciz2(); }));
        if (ac) out.push(h('div', { class: 'rp-ic rp-ic-ic' }, z.L.map(function (x) { return cdSatir(D, x, { tarih: true, isyeri: true }); })));
      });
      if (g.length > 8) out.push(h('button', { class: 'pn-daha', onclick: function () { c.isTum = !c.isTum; ciz2(); } }, c.isTum ? 'Daha az' : 'Öteki ' + (g.length - 8) + ' iş yeri · ' + tutarYaz(D, topV(g.slice(8)))));
      return [h('div', { class: 'rp-ic' }, out)];
    }
    function rpCubuk(o) { var b = h('i'); b.style.width = Math.max(1, Math.min(100, o * 100)) + '%'; return h('span', { class: 'rp-cb' }, b); }
    /** Hareket satırı: etiket zinciri büyük, alıcı (banka metninden) ve kart/hesap küçük; etiketsiz satırda alıcı büyük.
     *  2.34 (sahip 23.12: "Etiket silsilesi büyük, banka alıcı/açıklama küçük olsun"). İş yerine göre listede alıcı başlıkta yazılı olduğundan altta yinelenmez. Dokununca alttan kart. */
    function cdSatir(D, x, o) {
      o = o || {};
      var et = x.et.filter(Boolean).join(' · '), ust = et || x.is || '—', iade = D.gider && x.v < 0;
      var alt = [et && !o.isyeri ? x.is : '', x.bk].filter(Boolean).join(' · ');
      var el = h('div', { class: 'rp-hr' + (x.d !== 'gerçekleşen' ? ' plan' : '') }, h('div', { class: 'rp-hr-a' }, h('b', null, ust), alt ? h('small', null, alt) : null),
        h('div', { class: 'rp-hr-t num' + (iade ? ' rp-yesil' : '') }, tutarYaz(D, x.v), o.tarih && x.t ? h('small', null, B.gunAy(x.t)) : x.d !== 'gerçekleşen' ? h('small', null, 'plan') : null));
      return B.tik(el, function () { cdKart(D, x); });
    }
    /** Alttan kart: tutar, tarih, kart/hesap, etiketler, proje, taksit, ekstre, banka metni; aynı iş yerinin yılına kısayol.
     *  2.35 (sahip 23.12 "Bunu anlamadım"): kısayol ne yaptığını söyler; aynı ayın bütünü düğmesi kalktı (kart o ayın listesinden açılır). */
    function cdKart(D, x) {
      var c = durum.cd, d = x.t ? seriTarih(x.t) : null, farkli = d && d.getUTCMonth() + 1 !== x.m, iade = D.gider && x.v < 0, k = M.katla(x.is);
      var tk = x.ac.match(/(\d+)\s*\/\s*(\d+)\s*(taksit|tak)/i) || x.ac.match(/(\d+)\s*\.\s*taksit/i);
      var ayni = D.G.filter(function (z) { return z.y === x.y && M.katla(z.is) === k; }), kim = D.gider ? 'Bu alıcının' : D.kno === 1 ? 'Bu kaynağın' : 'Bu karşı tarafın';
      var sat = function (et, deger) { return h('div', { class: 'rp-sh-r' }, h('span', null, et), h('span', null, deger)); };
      var metin = h('span', { class: 'rp-sh-m' }, x.ac || '—');   // 2.34: banka metni kart açılınca görünür
      var gov = [h('div', { class: 'rp-sh-is' }, h('b', null, x.is), h('small', null, d ? d.getUTCDate() + ' ' + AYU[d.getUTCMonth()] + ' ' + d.getUTCFullYear() + ' ' + GUNU[d.getUTCDay()] : 'tarihsiz')),
        h('div', { class: 'rp-sh-t num' + (iade ? ' rp-yesil' : '') }, tutarYaz(D, x.v) + (B.olcu() === 'tl' || B.olcu() === 'reel' ? ' TL' : ''), iade ? h('small', null, ' iade') : x.d !== 'gerçekleşen' ? h('small', null, ' yazılı plan') : null),
        sat('Kart / hesap', x.bk || '—'),
        sat('Etiketler', x.et.filter(Boolean).length ? x.et.filter(Boolean).map(function (e) { return h('span', { class: 'rp-et-c' }, e); }) : h('span', { class: 'rp-gri' }, 'etiket yok')),
        x.pr ? sat('Proje', x.pr) : null, tk ? sat('Taksit', tk[2] ? tk[1] + ' / ' + tk[2] : tk[1] + '. taksit') : null,
        farkli ? sat(x.tur === 'KK' ? 'Ekstre' : 'Dönem', AYU[x.m - 1] + ' ' + x.y + (x.tur === 'KK' ? ' ekstresine girdi' : ' dönemine yazıldı')) : null,
        h('div', { class: 'rp-sh-r' }, h('span', null, 'Banka metni'), metin),
        x.no ? sat('Satır No', h('span', { class: 'rp-gri num' }, x.no)) : null];
      var kapat = altSayfa(x.is, gov.concat([
        ayni.length > 1 ? h('button', { class: 'rp-bag', onclick: function () { kapat(); c.mod = 'ay'; c.yil = x.y; c.isy = k; c.ay = x.m; c.sira = 'tarih'; ciz2(); } }, h('span', null, kim + ' ' + x.y + ' işlemleri · ' + ayni.length + ' işlem · ' + tutarYaz(D, topV(ayni))), h('span', null, '›')) : null]));
    }
    /** Alttan açılan sayfa (telefonda başparmak bölgesi; bilgisayarda ortada). -> kapat */
    /** 2.33 (22.12 listesi "öngörü rakamına dokununca kaynağı çıkar"): öngörünün kaynağı alttan sayfada. s: { cari } ya da { kod, sinif }.
     *  Kural M.ongoru'nunkidir: kademe 1–5'te carinin bütçesi, yazılı plan bütçeyi aşarsa plan; bütçesi olmayan caride yazılı plan. */
    function ogKaynak(H, y, s) {
      var og = M.ongoru(H), A = og.ham[y] || {}, kod = s.kod || M.kno(og.kad[s.cari]), sg = kod === 1 ? 1 : -1;
      var L = Object.keys(A).filter(function (c) { return s.cari ? c === s.cari : M.kno(og.kad[c]) === kod && (!s.sinif || M.sade(og.sn[c] || '') === s.sinif); }).map(function (c) {
        var x = A[c], q = M.kno(og.kad[c]), b = Math.abs(x.b), p = sg * x.p, v = sg * (og.c[y][c] || 0), butce = q >= 1 && q <= 5 && !!x.b;
        return { c: c, b: b, p: p, v: v, ne: !butce ? 'yazılı plan (bütçe yok)' : Math.abs(p) > Math.abs(b) ? 'yazılı plan (bütçeyi aşıyor)' : 'bütçe' };
      }).sort(function (a, b) { return Math.abs(b.v) - Math.abs(a.v); });
      var ad = s.cari || (s.sinif ? s.sinif : M.KADEME_AD[kod - 1]), top = topla(L, function (x) { return x.v; });
      var sat = L.map(function (x) { return { ad: x.c, alt: 'kaynak: ' + x.ne, d: [bin(x.b), bin(x.p), bin(x.v)], tam: [x.b, x.p, x.v] }; });
      if (L.length > 1) sat.push({ ad: 'Toplam', tip: 'top', d: [bin(topla(L, function (x) { return x.b; })), bin(topla(L, function (x) { return x.p; })), bin(top)], tam: [null, null, top] });
      var cum = L.length === 1 ? [ad + ' ' + y + ' öngörüsü ', h('b', null, mkK(L[0].v)), '; kaynağı ' + L[0].ne + '.'] : [ad + ' ' + y + ' öngörüsü ', h('b', null, mkK(top)), '; ' + L.length + ' carinin toplamı.'];
      altSayfa(ad + ' · ' + y + ' öngörüsü', [h('div', { class: 'rp-cd-kart' }, h('div', { class: 'pn-et' }, ad + ' · ' + y + ' öngörüsü'), h('p', { class: 'rp-cumle' }, cum)),
        L.length ? matris({ bas: ['', 'Bütçe', 'Yazılı plan', 'Öngörü'], sat: sat, etiket: 'Öngörünün kaynağı', sirala: false }) : h('div', { class: 'pn-bos' }, 'Bu yıl için bütçe ya da yazılı plan yok'),
        h('div', { class: 'pn-not' }, BA() + (B.olcu() !== 'tl' ? ', ' + bkAd() : '') + (kod === 1 ? '' : ', gider artı') + '. Öngörü kuralı: carinin bütçesi; yazılı plan bütçeyi aşarsa plan. Bütçesi olmayan caride (Mali, Mülk) yazılı plan. Yazılı plan: plan sayfasındaki açık planlar ve dönemi gelmemiş kart taksitleri.')]);
    }
    /** 2.33: öngörü hücresi: dokununca kaynağı açılır. */
    function ogHucre(metin, fn) { return metin ? h('button', { class: 'rp-og-b', 'aria-label': metin + ': öngörünün kaynağı', onclick: fn }, metin) : ''; }
    function altSayfa(baslik, govde, sinif) {
      var ort = h('div', { class: 'pn-ort pn-ort-alt rp-as-ort' }), once = document.activeElement;
      function kapat() { ort.remove(); document.removeEventListener('keydown', esc); document.body.classList.remove('pn-cek-acik'); B.ipGizle(); if (once && once.focus && document.contains(once)) once.focus(); }
      function esc(e) { if (e.key === 'Escape') kapat(); }
      ort.addEventListener('click', function (e) { if (e.target === ort) kapat(); }); document.addEventListener('keydown', esc);
      var kutu = h('div', { class: 'pn-alt-sayfa rp-as' + (sinif ? ' ' + sinif : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': baslik, tabindex: '-1' }, h('div', { class: 'pn-alt-tut' }),
        h('div', { class: 'rp-as-bas' }, h('button', { class: 'pn-btn', onclick: kapat }, 'Kapat')), h('div', { class: 'rp-as-gov' }, govde));
      ort.appendChild(kutu); document.body.appendChild(ort); document.body.classList.add('pn-cek-acik'); kutu.focus();
      return kapat;
    }
    // ---------------------------------------------------------------- Yıllar: altınla açılır; yıl seçilir; o yılın en çok giden yerleri
    function cdYillar(H, D) {
      var c = durum.cd;
      if (!H.yVar) return K.yukleniyor('Önceki yıllar yükleniyor…');
      var bi = B.olcu(), cr = KR[D.kno] || RENK[0], tlMi = bi === 'tl' || bi === 'reel';   // 2.31: satırlar seçili ölçüde (rapor.js olcuCevir)
      var f = function (x) { return x.v; };
      var fmt = function (v) { return tl(v) + (tlMi ? ' TL' : ''); };
      var gy = D.G.map(function (x) { return x.y; }), y0 = Math.max(H.yil - 19, Math.min.apply(null, gy.concat([H.yil]))), yl = [];
      for (var y = y0; y <= H.yil; y++) yl.push(y);
      // öngörü: bütçe; yazılı plan bütçeyi aşarsa plan (2.27 ile aynı); TL dışında bugünün kuruyla
      var il = {};
      D.X.forEach(function (x) { if (x.y > H.yil && (x.d === 'bütçe' || x.d === 'plan' || x.d === 'dönemi gelmemiş')) { var o = il[x.y] || (il[x.y] = { b: 0, p: 0, bt: 0, pt: 0 }); if (x.d === 'bütçe') { o.b += x.v; o.bt += x.tl; } else { o.p += x.v; o.pt += x.tl; } } });
      var ileri = Object.keys(il).map(Number).sort().map(function (z) { var o = il[z], p = o.p > o.b; return { y: z, v: p ? o.p : o.b, tl: p ? o.pt : o.bt, plan: p }; }).filter(function (z) { return z.v > 0; });
      var deg = yl.map(function (z) { return topV(D.G.filter(function (x) { return x.y === z; }), f); }), eksik = D.G.filter(function (x) { return x.y >= y0 && !sayi(f(x)); }).length;
      var sy = c.yy || H.yil, sIl = ileri.filter(function (z) { return z.y === sy; })[0]; if (sy > H.yil && !sIl) sy = H.yil;
      // karşılaştırma: bu yıl geçen yılın aynı dönemiyle (dönem ayı, ayın içinde işlem günü), geçmiş yıl bir öncekinin tamamıyla
      var bug = sayi(H.R.bugun) ? seriTarih(H.R.bugun) : new Date(), am = bug.getUTCMonth() + 1, gg = bug.getUTCDate(), ayniDonem = sy === H.yil;
      var oncekiVar = function (x) { return x.y === sy - 1 && (!ayniDonem || x.m < am || (x.m === am && (!sayi(x.t) || seriTarih(x.t).getUTCDate() <= gg))); };
      var Ls = D.G.filter(function (x) { return x.y === sy; }), vS = sIl ? sIl.v : topV(Ls, f), vO = topV(D.G.filter(oncekiVar), f), art = !sIl && vO > 0 && sy > y0 ? vS / vO - 1 : null;
      var olc = bi === 'tl' ? 'TL olarak' : bi === 'reel' ? 'Reel (2025 fiyatıyla)' : bi === 'usd' ? 'Dolar karşılığı' : 'Altın karşılığı';
      var cumle = art == null ? null : h('p', { class: 'rp-cumle' }, olc + ' ' + (ayniDonem ? 'geçen yılın aynı dönemine' : (sy - 1) + ' yılına') + ' göre ', h('b', null, '%' + Math.round(Math.abs(art) * 100) + (art >= 0 ? ' fazla' : ' az')), bi === 'tl' ? ' (enflasyon dahil).' : '.');
      var kart = h('section', { class: 'pn-panel rp-cd-kart' },
        h('div', { class: 'pn-et' }, sIl ? sy + ' · öngörü' : sy + (sy === H.yil ? ' · bugüne dek' : '') + ' · ' + Ls.length + ' işlem'),
        h('div', { class: 'pn-buyuk num' }, fmt(vS)),
        h('div', { class: 'pn-alt1' }, sIl ? 'kaynak: ' + (sIl.plan ? 'yazılı plan (bütçeyi aşıyor)' : 'bütçe') + ' · bütçe ' + tl(il[sy].b) + ' · yazılı plan ' + tl(il[sy].p) + (bi === 'tl' ? '' : ' · ' + tlHam(sIl.tl) + ', ' + bkAd()) : (bi === 'tl' ? '' : tlHam(topV(Ls, function (x) { return x.tl; })) + ' (işlem günündeki TL)')), cumle);
      var veri = yl.map(function (z, i) { return { ad: String(z).slice(2), deg: [Math.max(0, deg[i])], top: Math.max(0, deg[i]), sec: z === sy, ip: [z + (z === H.yil ? ' (bugüne dek)' : ''), fmt(deg[i])] }; })
        .concat(ileri.map(function (z) { return { ad: String(z.y).slice(2) + '·', deg: [z.v], top: z.v, sec: z.y === sy, ileri: true, ip: [z.y + ' öngörü', fmt(z.v)] }; }));
      var kY = grafikKutu(c.ad + ' yıl yıl');
      B.kolonlar(kY, { H: 180, veri: veri, renk: [cr], secVar: true, tikla: function (i) { var z = i < yl.length ? yl[i] : ileri[i - yl.length].y; c.yy = z; ciz2(); }, etiket: function (i) { return veri[i].sec && veri[i].top > 0 ? (bi === 'usd' ? '$' + bin(veri[i].top) : bin(veri[i].top)) : null; } });
      var pY = B.panel('cdyil', 'Yıl yıl', olcuSeg(), [kY,
        h('div', { class: 'pn-not' }, (bi === 'tl' ? 'TL uzun yıllarda enflasyonu da gösterir; Reel, Dolar ve Altın gerçek değişimi. ' : bi === 'reel' ? 'Her satır kendi ayının TÜFE’siyle 2025 fiyatına çevrildi. ' : 'Her satır kendi gününün fiyatıyla. ') + (ileri.length ? 'Kesik çerçeve: öngörü (bütçe ya da yazılı plan' + (bi === 'tl' ? '' : ', bugünün kuruyla') + '). ' : '') + (eksik ? eksik + ' satırın kuru bilinmediği için sayılmadı.' : ''))]);
      var g = M.grupla(Ls, function (x) { return M.katla(x.is); }), top = topV(Ls);
      var pE = sIl ? null : B.panel('cdyen', sy + ' yılında en çok', g.length + ' iş yeri', [h('div', { class: 'rp-ic' }, g.slice(0, 6).map(function (z) {
        return B.tik(h('div', { class: 'rp-sb' }, h('div', { class: 'rp-sb-a' }, z.L[0].is, h('small', null, z.L.length + ' işlem · ' + yz(top ? z.v / top : 0))), h('div', { class: 'rp-sb-t num' }, tutarYaz(D, z.v)), h('div', { class: 'rp-sb-ok' }, '›'), h('div', { class: 'rp-sb-c' }, rpCubuk(top ? z.v / top : 0))),
          function () { c.mod = 'ay'; c.yil = sy; c.isy = z.k; c.ay = null; ciz2(); });
      })), h('button', { class: 'rp-bag', onclick: function () { c.mod = 'ay'; c.yil = sy; c.ay = null; c.isy = null; ciz2(); } }, h('span', null, sy + ' ay ay'), h('span', null, '›'))]);
      return h('div', { class: 'pn-iki rp-cd-iki' }, h('div', { class: 'pn-yigin' }, kart, pY), h('div', { class: 'pn-yigin' }, pE));
    }
    // ---------------------------------------------------------------- Borç-alacak carisi: bakiye, seyri, planlar, yıl yıl
    function cdBakiye(H, D, bk) {
      var c = durum.cd, now = -bk.v, L = M.bakiyeSeyri(H, c.ad, now), yil = H.yil, birikim = String(D.sinif) === '1.Birikim';
      var P = (M.tablo(H.R, 'plan') || []).filter(function (p) { return String(p.Cari) === c.ad && /^(TP|ÖP|KP)$/.test(String(p['Tür'])) && sayi(p.Vade); }).sort(function (a, b) { return a.Vade - b.Vade; });
      if (c.yy) return cdBakiyeYil(H, D, L, c.yy);
      var et = bk.kapali ? 'Bakiye' : now > 0 ? 'Sana borçlu' : birikim ? 'Sende duran birikimi' : 'Senin borcun';
      var kart = h('section', { class: 'pn-panel rp-cd-kart' }, h('div', { class: 'pn-et' }, et),
        h('div', { class: 'pn-buyuk num' + (now > 0.5 ? ' rp-yesil' : '') }, bk.kapali ? 'Kapalı' : tl(Math.abs(now))),
        h('div', { class: 'pn-alt1' }, [bk.birimT, L.length + ' hareket', L[0] && L[0].t ? seriTarih(L[0].t).getUTCFullYear() + ' yılından beri' : ''].filter(Boolean).join(' · ')),
        P.length ? (function () { var fb = now - topV(P, function (p) { return p.Tutar; }), kur = P.some(function (p) { return p['Tür'] === 'KP'; }) ? ' (bugünkü kurla)' : '';
          return h('p', { class: 'rp-cumle' }, Math.abs(fb) < es(1000) ? ['Açık planlar gerçekleşince bakiye ', h('b', null, 'kapanır'), kur + '.'] : ['Açık planlar gerçekleşince ', fb > 0 ? 'alacağın ' : 'borcun ', h('b', null, tl(Math.abs(fb))), ' kalır' + kur + '.']); })() : null);
      // bakiye seyri: son iki yıl; kesik çizgi planlar
      var kS = grafikKutu(c.ad + ' bakiye seyri');
      if (L.length) B.grafik(kS, function (w) { kS.replaceChildren(bakiyeCiz(w, L, P, now, yil)); });
      var pS = B.panel('cdsy', 'Bakiye seyri', 'artı: sana borçlu · kesik: planlar', L.length ? kS : h('div', { class: 'pn-bos' }, 'Hareket yok'));
      var pP = P.filter(function (p) { return p['Tür'] !== 'KP'; }), kp = topV(P.filter(function (p) { return p['Tür'] === 'KP'; }), function (p) { return p.Tutar; });
      var pPl = pP.length ? B.panel('cdpl', 'Planlı', pP.length + ' plan', [h('div', { class: 'rp-ic' }, pP.map(function (p) {
        var tp = p.Tutar > 0;
        return h('div', { class: 'rp-hr' }, h('div', { class: 'rp-hr-a' }, h('b', null, (tp ? 'Alacağın · ' : 'Ödeyeceğin · ') + B.gunAy(p.Vade) + ' ' + seriTarih(p.Vade).getUTCFullYear()),
          h('small', null, String(p['Açıklama'] || '').replace(/\s*\(.*\)/, '') + (p['Döviz'] && p['Döviz'] !== 'TRL' && p['Döviz'] !== 'TRY' ? ' · ' + B.miktar(Math.abs(p['Döviz Tutar'])) + ' ' + p['Döviz'] : ''))),
          h('div', { class: 'rp-hr-t num' + (tp ? ' rp-yesil' : '') }, (tp ? '+' : '−') + tl(Math.abs(p.Tutar))));
      })), Math.abs(kp) >= es(1) ? h('div', { class: 'pn-not' }, 'Dövizli ve altınlı planların bugünkü kurla farkı ' + B.tlIsaret(kp) + ' (kur farkı planı).') : null]) : null;
      var ys = {}; L.forEach(function (x) { var o = ys[x.y] || (ys[x.y] = { n: 0, b: 0 }); o.n++; o.b = x.b; });
      var pYil = B.panel('cdyy', 'Yıl yıl', 'yıl sonu · bu yıl bugün', h('div', { class: 'rp-ic' }, Object.keys(ys).sort().reverse().map(function (y) {
        return B.tik(h('div', { class: 'rp-sb' }, h('div', { class: 'rp-sb-a' }, y, h('small', null, ys[y].n + ' hareket')), h('div', { class: 'rp-sb-t num' }, B.tlIsaret(ys[y].b)), h('div', { class: 'rp-sb-ok' }, '›')), function () { c.yy = Number(y); ciz2(); });
      })));
      return h('div', { class: 'pn-iki rp-cd-iki' }, h('div', { class: 'pn-yigin' }, kart, pS), h('div', { class: 'pn-yigin' }, pPl, pYil));
    }
    function cdBakiyeYil(H, D, L, y) {
      var c = durum.cd, Ly = L.filter(function (x) { return x.y === y; }).reverse(), ver = Ly.filter(function (x) { return x.v < 0; }), al = Ly.filter(function (x) { return x.v > 0; });
      var kart = h('section', { class: 'pn-panel rp-cd-kart' }, h('button', { class: 'pn-cip-btn rp-cd-sus', onclick: function () { c.yy = null; ciz2(); } }, '‹ Bütün yıllar'),
        h('div', { class: 'pn-et' }, y + ' · ' + Ly.length + ' hareket'), h('div', { class: 'pn-buyuk num' }, (y === H.yil ? 'bugün ' : 'yıl sonu ') + B.tlIsaret(Ly.length ? Ly[0].b : 0)),
        h('div', { class: 'pn-alt1' }, 'verdin ' + tl(-topV(ver)) + ' · aldın ' + tl(topV(al))));
      var n = durum.cTum ? Ly.length : 40;
      var pL = B.panel('cdyl', 'Hareketler', 'artı: sana borçlu', [h('div', { class: 'rp-ic' }, Ly.slice(0, n).map(function (x) {
        return h('div', { class: 'rp-hr' }, h('div', { class: 'rp-hr-a' }, h('b', null, (x.d === 'devir' ? 'Devir' : x.v < 0 ? 'Verdin' : 'Aldın') + ' · ' + B.gunAy(x.t)), h('small', null, [x.ac, x.et, x.bk].filter(Boolean).join(' · '))),
          h('div', { class: 'rp-hr-t num' + (x.v > 0 ? ' rp-yesil' : '') }, tl(Math.abs(x.v)), h('small', null, 'sonra ' + B.tlIsaret(x.b))));
      })), Ly.length > 40 ? h('button', { class: 'pn-daha', onclick: function () { durum.cTum = !durum.cTum; ciz2(); } }, durum.cTum ? 'Daha az' : 'Tümü (' + Ly.length + ')') : null]);
      return h('div', { class: 'pn-iki rp-cd-iki' }, h('div', { class: 'pn-yigin' }, kart), h('div', { class: 'pn-yigin' }, pL));
    }
    /** Basamaklı bakiye çizgisi (son iki yıl) ve planlarla kesik devamı. */
    function bakiyeCiz(W, L, P, now, yil) {
      var Hh = 200, sv = B.sv, gs = function (y) { return Date.UTC(y, 0, 1) / 864e5 + 25569; }, t0 = gs(yil - 2), son = L[L.length - 1];
      var Lg = L.filter(function (x) { return x.t >= t0; }), b0 = Lg.length ? Lg[0].b + Lg[0].v : son.b;
      var pts = [[t0, b0]].concat(Lg.map(function (x) { return [x.t, x.b]; })), tN = Math.max(son.t, pts[pts.length - 1][0]);
      var fut = [[tN, now]], fb = now; P.forEach(function (p) { fb -= p.Tutar; fut.push([Math.max(tN, p.Vade), fb]); });
      var t1 = Math.max(fut[fut.length - 1][0], tN) + 30, vs = pts.concat(fut).map(function (p) { return p[1]; }).concat([0]), lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs); if (hi === lo) { hi += 1; lo -= 1; }
      var sx = function (t) { return 8 + (W - 16) * (t - t0) / Math.max(1, t1 - t0); }, sy = function (v) { return 16 + (Hh - 44) * (1 - (v - lo) / (hi - lo)); }, r1 = B.yuvarla;
      var yol = function (A) { return A.map(function (p, i) { return (i ? 'L' + r1(sx(p[0])) + ' ' + r1(sy(A[i - 1][1])) + ' L' : 'M') + r1(sx(p[0])) + ' ' + r1(sy(p[1])); }).join(' '); };
      var svg = sv('svg', { class: 'pn-svg', width: W, height: Hh, viewBox: '0 0 ' + W + ' ' + Hh, 'aria-hidden': 'true' });
      for (var y = yil - 2; y <= yil + 2; y++) { var xt = sx(gs(y)); if (xt > 4 && xt < W - 40) { svg.appendChild(sv('line', { class: 'rp-izgara', x1: r1(xt), x2: r1(xt), y1: 10, y2: Hh - 24 })); svg.appendChild(sv('text', { class: 'pn-t pn-t2', x: r1(xt + 4), y: Hh - 6 }, String(y))); } }
      svg.appendChild(sv('line', { class: 'pn-eksen', x1: 0, x2: W, y1: r1(sy(0)), y2: r1(sy(0)) }));
      var d = yol(pts);
      svg.appendChild(sv('path', { class: 'rp-bk-alan', d: d + ' L' + r1(sx(pts[pts.length - 1][0])) + ' ' + r1(sy(0)) + ' L' + r1(sx(pts[0][0])) + ' ' + r1(sy(0)) + ' Z' }));
      svg.appendChild(sv('path', { class: 'rp-bk-cizgi', d: d }));
      if (fut.length > 1) svg.appendChild(sv('path', { class: 'rp-bk-cizgi rp-bk-plan', d: yol(fut) }));
      svg.appendChild(sv('circle', { class: 'pn-nokta', cx: r1(sx(tN)), cy: r1(sy(now)), r: 5 }));
      var ox = sx(tN), sag = ox > W * 0.6;
      svg.appendChild(sv('text', { class: 'pn-t rp-hale', x: r1(sag ? ox - 10 : ox + 10), y: r1(Math.max(14, sy(now) - 10)), 'text-anchor': sag ? 'end' : 'start' }, 'bugün ' + kisa(now)));
      if (fut.length > 1) svg.appendChild(sv('text', { class: 'pn-t rp-hale', x: W - 8, y: r1(Math.min(Hh - 30, Math.max(14, sy(fb) + (fb > now ? -8 : 18)))), 'text-anchor': 'end' }, 'planlar sonrası ' + kisa(fb)));
      return svg;
    }
    // ---------------------------------------------------------------- arama (başlıkta, her rapor ekranında)
    function cariListe(H, giris, sec) {
      var L = M.cariler(H), kutu = h('div', { class: 'rp-cliste rp-ara-l' }), q = '';
      function ciz_() {
        var k = M.katla(q.trim()), son = null, out = [];
        var S2 = k ? L.filter(function (x) { return M.katla(x.ad).indexOf(k) >= 0; }).sort(function (a, b) { return M.katla(a.ad).indexOf(k) - M.katla(b.ad).indexOf(k); }) : L;
        S2.forEach(function (x) {
          var g = M.KADEME_AD[M.kno(x.kademe) - 1] + (x.sinif && x.sinif !== M.KADEME_AD[M.kno(x.kademe) - 1] ? ' · ' + M.sade(x.sinif) : '');
          if (!k && g !== son) { son = g; out.push(h('div', { class: 'pn-ara-bas' }, g)); }
          var bk = cariBakiye(H, x.ad, x.kademe, x.sinif), sag = bk ? (bk.kapali ? 'kapalı' : bk.durum.toLocaleLowerCase('tr') + ' ' + kisa(Math.abs(bk.v))) : (x.ger ? (M.kno(x.kademe) >= 6 ? (x.ger > 0 ? '+' : '−') : '') + kisa(Math.abs(x.ger)) : '');
          out.push(h('button', { class: 'rp-ci', onclick: function () { sec(x.ad); } }, h('span', null, x.ad, k ? h('small', null, g) : null), h('span', { class: 'num muted' }, sag)));
        });
        if (!out.length) out.push(h('div', { class: 'pn-bos' }, 'Bu adla cari yok'));
        kutu.replaceChildren.apply(kutu, out);
      }
      var inp = giris || h('input', { class: 'rp-ara', type: 'search', placeholder: 'Cari ara', 'aria-label': 'Cari ara', autocomplete: 'off' });
      inp.addEventListener('input', function () { q = inp.value; ciz_(); }); ciz_();
      return giris ? kutu : h('div', null, B.panel('cl', 'Cariler', L.length + ' cari', [inp, kutu]));
    }
    function araAc() {
      var H = Hal(); if (!H) { K.toast('Rapor yükleniyor…'); return; }
      var inp = h('input', { class: 'rp-ara', type: 'search', placeholder: 'Cari ara (her kademe)', 'aria-label': 'Cari ara', autocomplete: 'off' }), kapat = null;
      kapat = altSayfa('Cari ara', [inp, cariListe(H, inp, function (ad) { kapat(); cariAc(ad); })], 'rp-as-ara');
      setTimeout(function () { inp.focus(); }, 60);
    }
    function araDugme() { return h('button', { class: 'pn-btn pn-ara-d', 'aria-label': 'Cari ara', onclick: araAc }, K.ic('ara', 20), h('span', { class: 'pn-dt' }, 'Cari ara')); }
    /** 2.24: Mali kademede borç-alacak carisinin bakiyesi (sunucunun `bakiye` tablosu; bütün yıllar). Tabloda yoksa kapalıdır. Kasa ve kredi borç-alacak değildir: null. */
    function cariBakiye(H, ad, kademe, sinif) {
      if (M.kno(kademe) !== 6) return null;
      var b = (M.tablo(H.R, 'bakiye') || []).filter(function (r) { return String(r.Cari) === ad; })[0];
      if (!b && (ad === 'Kasa' || ['1.Birikim', '5.Akraba', '7.DışBA', '9.Pasif'].indexOf(String(sinif || '')) < 0)) return null;
      var v = b ? bitis(b.Bakiye) : 0, d = b && /^(Borç|Alacak)$/.test(String(b.Durum)) ? String(b.Durum) : (v > 0 ? 'Borç' : 'Alacak');
      return { v: v, kapali: Math.abs(v) < 0.5, durum: d, birim: b ? birimDuzen(b.Birim) : '', birimT: b ? birimDuzen(b.Birim, true) : '', plan: b ? bitis(b['Açık plan']) : 0 };
    }

    // ================================================================ Tasarruf (yalnız izinle)
    function tasarruf(H) {
      if (H.acik) return h('div', null, kilitPanel('ts', 'Tasarruf', 'Tasarruf oranı gelirin oranıdır; maaşı ele verdiği için kapalı.'));
      if (!H.yVar) return K.yukleniyor('Önceki yıllar yükleniyor…');
      var hedefE = sayi(H.R.tsH) ? H.R.tsH : null, T = M.tasarruf(H, hedefE), son = T.son;
      if (son < 1) return B.panel('ts', 'Tasarruf', null, h('div', { class: 'pn-bos' }, 'Yılın ilk ayı bitmeden oran yok.'));
      var hd = T.hedef, fark = sayi(T.ytd.o) && sayi(hd) ? T.ytd.o - hd : null;
      // 2.33: açılış kartı: tasarruf oranı, tek cümle (hedef, son 12 ay), altında hedef, son 12 ay, biriken
      var cum = ['Bu yıl tasarruf oranın ', h('b', null, yz(T.ytd.o))].concat(sayi(hd) ? ['; hedef ', h('b', null, yz(hd)), fark != null ? (fark >= 0 ? ', hedefin ' + Math.round(fark * 100) + ' puan üstünde' : ', hedefin ' + Math.abs(Math.round(fark * 100)) + ' puan altında') : ''] : [])
        .concat(sayi(T.son12.o) ? ['; son 12 ayda ', h('b', null, yz(T.son12.o))] : []).concat(['.']);
      var serit = acilis(cum, [
        { git: bolum('Ay ay oran'), et: 'Tasarruf oranı · Oca–' + AY[son - 1], buyuk: yz(T.ytd.o), rozet: fark != null ? [fark >= 0 ? '✓' : '▲', (fark >= 0 ? '+' : '−') + Math.abs(Math.round(fark * 100)) + ' puan ' + (T.hedefElle ? 'hedefe' : 'geçen yıla') + ' göre'] : null, alt1: 'biten aylar; gelirden şelalenin beş kademesi düşülünce kalan' },
        { git: bolum('Oranı ne oynattı'), et: T.hedefElle ? 'Hedef (senin yazdığın)' : 'Hedef (geçen yılın aynı dönemi)', buyuk: yz(hd), alt1: 'geçen yıl aynı dönem ' + yz(T.gy.o) },
        { git: bolum('Ay ay oran'), et: 'Son 12 ay', buyuk: yz(T.son12.o), alt1: 'biriken ' + kisa(T.son12.kal) },
        { git: bolum('100 liranın yolu'), et: 'Bu yıl biriken', buyuk: tl(T.ytd.kal), alt1: 'yıl sonu tahmini oran ' + yz(T.ys.o) + ' (yazılı planla)' }]);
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
      var bas = B27[0], not = B27[1] && B27[1][1], L = B27.slice(2);
      if (not && B.olcu() !== 'tl') not = String(not).replace(/^Her yıl kendi TL['’]siyle \(enflasyon düzeltmesi yok\)\.\s*/, '').replace(/;?\s*bütün 2027 aylık tutarları tam bin/, '');   // 2.31: TL'ye özgü cümleler öteki ölçüde yok
      var satir = function (ad) { return L.filter(function (r) { return String(r[1]).trim() === ad; })[0]; };
      var ms = satir('Masraf'), ve = satir('Vecibe'), ha = satir('Hasene');
      var kpiS = function (r, et) { return r ? { git: bolum('Bütçe 2027'), et: et + ' · 2027', buyuk: sayi(r[4]) ? tl(r[4] * 1000) : '—', alt1: '2026 ' + (sayi(r[3]) ? kisa(r[3] * 1000) : '—') + (sayi(r[11]) ? ' · ' + yz(r[11], true) : '') + (sayi(r[5]) ? ' · ayda ' + kisa(r[5] * 1000) : '') } : null; };
      // 2.33: açılış kartı: Masraf 2027 bütçesi ve çeyrekleri, tek cümle, altında Vecibe ve Hasene
      var kM = kpiS(ms, 'Masraf'); if (kM && ms) kM.ek = h('div', { class: 'rp-ac-ek' }, h('div', { class: 'pn-alt1' }, 'çeyrek çeyrek aylık bütçe'), yatay([6, 7, 8, 9].map(function (c, i) { return { ad: 'Ç' + (i + 1), v: sayi(ms[c]) ? ms[c] : 0 }; }), function (v) { return kisa(v * 1000); }));
      var cum = ms && sayi(ms[4]) ? ['2027’de Masraf’a ', h('b', null, mkK(ms[4] * 1000)), ' ayırdın' + (sayi(ms[11]) && Math.round(ms[11] * 100) ? ', 2026’dan %' + Math.abs(Math.round(ms[11] * 100)) + (ms[11] > 0 ? ' fazla' : ' az') : '') + (sayi(ms[5]) ? '; ayda ortalama ' : '.'), sayi(ms[5]) ? h('b', null, mkK(ms[5] * 1000)) : null, sayi(ms[5]) ? '.' : null] : null;
      var serit = acilis(cum, [kM || { et: 'Masraf · 2027', buyuk: '—' }, kpiS(ve, 'Vecibe'), kpiS(ha, 'Hasene')]);
      // satır türü: kademe (1. sütunda rakam), toplam (Σ), bölüm başlığı (rakam yerine sütun adları), dip not (rakamsız uzun metin), sınıf (rakamlı, notsuz), cari/kalem (notlu)
      var dip = [], sat = [], gelB = false, olc = B.olcu();
      L.forEach(function (r) {
        var a = String(r[0] == null ? '' : r[0]).trim(), b = String(r[1] == null ? '' : r[1]).trim(); if (/^Gelire göre/i.test(b)) gelB = true; else if (gelB && a) gelB = false;
        var bos = [2, 3, 4, 5].every(function (c) { return r[c] === '' || r[c] == null; }), yaziBas = typeof r[2] === 'string' && /^\d{4}$/.test(r[2].trim());
        if (bos && !r[12] && b.length > 40) { dip.push(b); return; }
        var tip = /^\d$/.test(a) ? 'kademe' : a === 'Σ' ? 'top' : yaziBas ? 'altbas' : !bos && !r[12] ? 'sinif' : 'satir';
        var f = function (c) { return sayi(r[c]) ? (olc === 'altin' && !(gelB && c >= 6) ? B.grMetin(r[c] * 1000) : Math.round(r[c]).toLocaleString('tr-TR')) : String(r[c] == null ? '' : r[c]); };   // 2.31: altında gram
        sat.push({ ad: b, tip: tip, d: [f(2), f(3), h('span', { class: r[4] === '' && tip !== 'altbas' ? 'rp-gri' : '' }, f(4)), f(5), f(6), f(7), f(8), f(9), sayi(r[11]) ? yz(r[11], true) : tip === 'altbas' ? f(11) : '', h('span', { class: 'rp-not' }, String(r[12] || ''))] });
      });
      return h('div', null, serit, B.panel('genis', 'Bütçe 2027', BA() + ' · senin sayfan', [matris({ bas: [''].concat([2, 3, 4, 5, 6, 7, 8, 9, 11, 12].map(function (c) { return String(bas[c] || ''); })), sat: sat, etiket: 'Bütçe 2027', sinif: 'rp-genis rp-b27 rp-uzun' }),
        olc !== 'tl' ? h('div', { class: 'pn-not' }, 'Bu görünümde biten yıllar o yılın ortalama ' + (olc === 'reel' ? 'TÜFE’siyle' : olc === 'altin' ? 'altın fiyatıyla' : 'kuruyla') + ', bu yıl, 2027 ve aylıklar ' + bkAd() + ' çevrildi; sayfadaki tutarlar TL’dir.') : null,
        not ? h('div', { class: 'pn-not' }, String(not)) : null].concat(dip.map(function (t) { return h('div', { class: 'pn-not' }, t); })).concat([H.acik ? h('div', { class: 'pn-not' }, 'Gelire göre bölüm maaşı ele verdiği için kapalı.') : null])));
    }

    // ================================================================ Varlık
    function varlik(H) {
      var R = H.R, vb = M.ix(R.vr.b), V = R.vr.r, deg = function (r) { return bitis(r[vb['Değer']]); }, sn = function (r) { return String(r[vb['Sınıf']] || ''); }, ayr = function (r) { return String(r[vb['Ayrılmış']] || '') === 'E'; };
      var fin = topla(V.filter(function (r) { return !ayr(r) && ['Gayrimenkul', 'Araç', 'Borç', 'Alacak'].indexOf(sn(r)) < 0; }), deg), gm = topla(V.filter(function (r) { return sn(r) === 'Gayrimenkul' || sn(r) === 'Araç'; }), deg), brc = topla(V.filter(function (r) { return sn(r) === 'Borç'; }), deg);
      var seyir = M.tablo(R, 'seyir'), bakiye = M.tablo(R, 'bakiye') || [];
      // 2.33: açılış kartı (bir büyük sayı, tek cümle, altında dokununca ayrıntıya inen satırlar)
      var net = M.ozet(R, 'Net varlık (nominal)'), cum = ['Net varlığın ', h('b', null, mkK(net)), '; ev ve araç ', h('b', null, mkK(gm)), ', finansal varlık ', h('b', null, mkK(fin)), ', gerisi alacak ve borç farkı.'];
      var serit = acilis(cum, [
        { git: bolum('Net varlık seyri'), et: 'Net varlık', buyuk: tl(M.ozet(R, 'Net varlık (nominal)')), alt1: 'finansal + mülk + alacak − borç' },
        { git: bolum('Varlıklar'), et: 'Finansal varlık', buyuk: tl(fin), alt1: 'hesap, fon, döviz, altın, BES' },
        { git: 'mulk', et: 'Ev ve araç', buyuk: tl(gm), alt1: 'bugünkü değer (tanımdan)' },
        sayi(M.ozet(R, 'Net varlık · alacak')) ? (function () {
          var al = bitis(M.ozet(R, 'Net varlık · alacak')), kb = ozIlk(R, ['Net varlık · yazılı ödeme planları', 'Net varlık · kişilere borç']), kr = Math.abs(bitis(M.ozet(R, 'Net varlık · kredi'))), ka = Math.abs(bitis(M.ozet(R, 'Net varlık · kart')));
          return { git: 'kisiler', et: 'Alacak − borç', buyuk: B.tlIsaret(al - kb - kr - ka), alt1: 'alacak ' + tl(al) + ' · yazılı ödeme planları ' + tl(kb) + (kr ? ' · kredi ' + tl(kr) : '') + ' · kart ' + tl(ka) };
        })() : { git: 'kisiler', et: 'Borç', buyuk: tl(Math.abs(brc) + Math.abs(bitis(M.ozet(R, 'Kart borcu')))), alt1: 'kişilere ' + tl(Math.abs(brc)) + ' · kart ' + tl(Math.abs(bitis(M.ozet(R, 'Kart borcu')))) }]);
      var pSey;
      if (seyir && seyir.length > 2) {
        var bir = 'Net varlık', S0 = seyir.filter(function (r) { return sayi(r.Tarih) && sayi(r[bir]); }).sort(function (a, b) { return a.Tarih - b.Tarih; }), kS = grafikKutu('Net varlık seyri');
        cizgi(kS, { H: 240, x: S0.map(function (r) { var d = seriTarih(r.Tarih); return AY[d.getUTCMonth()] + ' ’' + String(d.getUTCFullYear()).slice(2); }), seriler: [{ ad: 'Net varlık', d: S0.map(function (r) { return r[bir]; }), renk: RENK[0] }], sifir: false, bicim: kisa });   // 2.31: seyir tablosu seçili ölçüde (her nokta o günün kuru ve TÜFE'siyle)
        pSey = B.panel('sey', 'Net varlık seyri', olcuSeg(), [kS, h('div', { class: 'pn-not' }, { tl: 'TL; her nokta kendi günündeki değer (enflasyon dahil). Gerçek değişim için Reel, Dolar ya da Altın seç.', reel: 'Reel: 2025 fiyatlarıyla (her nokta kendi ayının TÜFE’siyle).', usd: 'Dolar: her nokta o günün kuruyla.', altin: 'Gram altın: her nokta o günün altın fiyatıyla.' }[B.olcu()])]);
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
      var pTab = B.panel('genis', 'Varlıklar', BA() + ' · bugünkü değer', [matris({ bas: ['', 'Miktar', 'Fiyat', 'Fiyat yaşı', 'Değer', 'Not'], sat: vsat, etiket: 'Varlıklar' }),
        sifirN ? h('div', { class: 'pn-not' }, sifirN + ' sıfır bakiyeli hesap listede yok.') : null,
        sinifler.some(function (s) { return s === 'Borç' || s === 'Alacak'; }) ? h('div', { class: 'pn-not' }, 'Borç ve alacak sınıfı hane içidir (ortak birikim ile aile fertleri arası); net varlığa ve finansal varlığa girmez.') : null,
        H.acik ? h('div', { class: 'pn-not' }, 'Vadesiz TL hesaplar tek satırda: maaşın yattığı hesabın bakiyesi maaşı ele verir; hesap hesap ' + (B.kurum() ? 'telefondan onayla' : 'şifreyle') + ' görünür.') : null]);
      return h('div', null, serit, h('div', { class: 'pn-iki' }, h('div', { class: 'pn-yigin' }, pSey), h('div', { class: 'pn-yigin' }, pDag)), pTab);
    }
    // ================================================================ Katmanlar (2.29; sunucu 3.87 katman modeli `km`; sahibin 21.12.2026 kararı: ekran ve uyarılar)
    function katman(H) {
      var km = H.R.km; if (!km || !km.katman) return B.panel('km', 'Katmanlar', null, h('div', { class: 'pn-bos' }, 'Katman verisi henüz gelmedi (sunucu 3.87 sonrası ilk özetle gelir).'));
      var AYU = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'], KT = ['Kısa', 'Orta', 'Uzun', 'Mülk'], KRK = { 'Kısa': KR[6], 'Orta': KR[7], 'Uzun': KR[1], 'Mülk': KR[4] }, isoAy = function (t) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t || '')); return m ? Number(m[3]) + ' ' + PF_AY[Number(m[2]) - 1] + ' ' + m[1] : ''; };
      var yzd = function (v) { return sayi(v) ? (v < 0 ? '−%' : '%') + (Math.abs(Math.round(v * 1000)) / 10).toLocaleString('tr-TR') : '—'; }, ayM = function (v) { return sayi(v) ? v.toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' ay' : '—'; };
      var K0 = km.konut || {}, sn = K0.sonraki, pd = km.pistDurum, pSem = pd === 'kırmızı' ? '▲' : pd === 'sarı' ? '◆' : pd ? '✓' : '';
      // 2.33: açılış kartı (bir büyük sayı, tek cümle, altında dokununca ayrıntıya inen satırlar)
      var cum = (km.kisaNet < 0 ? ['Kart borcu düşülünce kısa vadeli para ', h('b', { class: 'kirmizi' }, mkK(-km.kisaNet) + ' eksiye'), ' iniyor'] : ['Kart borcu düşülünce kısa vadede ', h('b', null, mkK(km.kisaNet)), ' kalıyor']).concat(['; elindeki parayla ', h('b', null, ayM(km.pist)), ' geçinirsin', sayi(km.alacakOran) ? '; alacak, Kısa ile Orta’nın ' + yek(km.alacakOran * 100) : '', '.']);
      var serit = acilis(cum, [
        { git: bolum('Kısa katman hedefi'), et: 'Kısa · net', buyuk: tl(km.kisaNet), alt1: 'hedef ' + tl(km.kisa.hedef) + ' · ödenmemiş ekstre düşülmüş', rozet: sayi(km.kisa.doluluk) ? [km.kisa.doluluk >= 1 ? '✓' : '◆', 'hedefe göre ' + yzd(km.kisa.doluluk)] : null, ek: olcek(km.kisa.doluluk, [{ v: 1, ad: 'hedef' }], 1.25, km.kisa.doluluk >= 1 ? 'tp' : 'sari') },
        { git: bolum('Kısa katman hedefi'), et: 'Pist ayı', buyuk: ayM(km.pist), kirmizi: pd === 'kırmızı', alt1: 'Kısa + Orta’nın %' + Math.round((sayi(km.ortaOran) ? km.ortaOran : 1) * 100) + '’i kaç aylık gideri karşılar', rozet: pSem ? [pSem, 'sarı < ' + km.pistSari + ' · kırmızı < ' + km.pistKirmizi + ' ay'] : null, ek: olcek(km.pist, [{ v: km.pistKirmizi, ad: 'kırmızı' }, { v: km.pistSari, ad: 'sarı' }], 12, pd === 'kırmızı' ? 'kirmizi' : pd === 'sarı' ? 'sari' : 'tp') },
        { git: bolum('Mülk payı'), et: 'Mülk payı', buyuk: yzd(K0.pay), alt1: sn ? isoAy(sn.tarih) + ' hedefi ≤ ' + yzd(sn.oran) : 'hedef yok', rozet: sn && sayi(K0.pay) ? (K0.asim ? ['◆', 'hedefe ' + tl(sn.fark) + ' satış'] : ['✓', 'hedefin altında']) : null, ek: olcek(K0.pay, sn ? [{ v: sn.oran, ad: sn.tarih.slice(0, 4) }] : [], 1, K0.asim ? 'sari' : 'tp') },
        { git: bolum('Katmanlar'), et: 'Alacak / (Kısa + Orta)', buyuk: yzd(km.alacakOran), kirmizi: !!km.alacakAsim, alt1: 'alacak ' + tl(km.alacak) + ' · sınır ' + yzd(km.alacakSinir), rozet: [km.alacakAsim ? '▲' : '✓', km.alacakAsim ? 'sınır aşıldı: yeni borç verme' : 'sınırın içinde'], ek: olcek(km.alacakOran, [{ v: km.alacakSinir, ad: 'sınır' }], 1, km.alacakAsim ? 'kirmizi' : 'tp') }]);
      var L = KT.map(function (k) { return { ad: k, v: km.katman[k] || 0, alt: yzd(km.pay && km.pay[k]), renk: KRK[k] }; }).concat([{ ad: 'Alacak', v: km.alacak || 0, alt: yzd(km.pay && km.pay.alacak) + ' · yoldaki para', renk: GRI }]);
      var pKat = B.panel('kat', 'Katmanlar', 'bugünkü değer · servet ' + tl(km.servet), [yatay(L, function (v) { return tl(v); }),
        h('div', { class: 'pn-not' }, 'Nakde dönüş süresine göre: Kısa hesap, fon, döviz, hesaptaki maden; Orta ziynet; Uzun BES, araç ve satışı bekleyen mülk; Mülk ev ve arsa. Alacak katman değildir, tahsil edilene dek planda sıfır sayılır. Ayrılmış hesaplar (zekat, arınma) girmez. Katmanı sabit>varlik’in Katman sütunu değiştirir.')]);
      var tekSat = (km.kisa.tek || []).map(function (x) { return { ad: x.aciklama || x.cari, alt: [isoAy(x.tarih), x.aciklama ? x.cari : ''].filter(Boolean).join(' · '), d: [tl(x.tutar)], tam: [x.tutar] }; });
      var pKisa = B.panel('kisa', 'Kısa katman hedefi', km.kisa.ay + ' ay gider + tek seferlik ödemeler', [
        yatay([{ ad: 'Net Kısa', v: km.kisaNet, renk: KRK['Kısa'] }, { ad: 'Hedef', v: km.kisa.hedef, renk: GRI }], function (v) { return tl(v); }),
        matris({ bas: ['', 'Tutar'], sat: [{ ad: km.kisa.ay + ' aylık zorunlu gider', alt: 'ayda ' + tl(km.aylikIleri) + ' (ileriye dönük düzeltmeli)', d: [tl(km.kisa.gider)], tam: [km.kisa.gider] }].concat(tekSat).concat([{ ad: 'Hedef', tip: 'top', d: [tl(km.kisa.hedef)], tam: [km.kisa.hedef] }]), etiket: 'Kısa hedefi' }),
        h('div', { class: 'pn-not' }, 'Tek seferlik ödeme: bir yıl içinde vadesi gelen büyük açık plan (mülk ve borç carileri). Pist ayı Orta katmanın bir kısmını da sayar.')].concat((km.notlar || []).map(function (t) { return h('div', { class: 'pn-not' }, t); })));
      var hsat = (K0.hedefler || []).map(function (x) { return { ad: isoAy(x.tarih), d: ['≤ ' + yzd(x.oran), x.fark > 0 ? tl(x.fark) : h('span', { class: 'tp' }, 'hedefte')], tam: [null, x.fark] }; });   // satış: payı o güne dek hedefe indiren
      var pMulk = B.panel('mulk', 'Mülk payı', 'ev ve arsa ÷ (dört katman + alacak)', [olcek(K0.pay, (K0.hedefler || []).map(function (x) { return { v: x.oran, ad: x.tarih.slice(0, 4) }; }), 1, K0.asim ? 'sari' : 'tp', true),
        matris({ bas: ['Gün', 'Pay', 'Satış'], sat: [{ ad: 'Bugün', alt: 'ev ve arsa ' + tl(K0.deger), d: [yzd(K0.pay), ''], tam: [null, null] }].concat(hsat), etiket: 'Mülk payı' }),
        h('div', { class: 'pn-not' }, 'Pay sütunu üst sınırdır. Satış: bedeli başka katmana geçerse payı o günün hedefine indiren mülk satışı. Pay sıradaki hedefi aşarsa ayda bir uyarı gelir.')]);
      var kr = km.kopru || {}, ksat = [{ ad: 'Bugün · net Kısa', d: ['', tl(km.kisaNet)], tam: [null, km.kisaNet] }].concat((kr.kalemler || []).map(function (x) {
        var t = x.tur === 'tahsilat' ? x.tutar : -x.tutar; return { ad: x.aciklama || x.cari, alt: [x.gecikmis ? 'vadesi geçti' : isoAy(x.tarih), x.aciklama ? x.cari : (x.tur === 'tahsilat' ? 'tahsilat' : 'ödeme')].filter(Boolean).join(' · '), d: [h('span', { class: t < 0 ? 'kirmizi' : 'tp' }, B.tlIsaret(t)), h('span', { class: x.bakiye < 0 ? 'kirmizi' : '' }, tl(x.bakiye))], tam: [t, x.bakiye] };
      }));
      var kAy = /^(\d{4})-(\d{2})/.exec(kr.son || ''), pKopru = kAy ? B.panel('kopru', AYU[Number(kAy[2]) - 1] + ' köprüsü', 'net Kısa + beklenen tahsilat − tek seferlik ödemeler', [matris({ bas: ['', 'Tutar', 'Kalan'], sat: ksat, etiket: 'Köprü' }),
        h('div', { class: 'pn-not' }, 'Gelir artığı ve prim sayılmadan, yalnız bugünkü Kısa katman ve yazılı planlarla. Kalan eksiye inerse ödeme gününe dek Kısa’yı doldurmak gerekir.')]) : null;
      return h('div', null, serit, h('div', { class: 'pn-iki' }, h('div', { class: 'pn-yigin' }, pKat, pMulk), h('div', { class: 'pn-yigin' }, pKisa, pKopru)));
    }
    /** 2.29: oran ölçeği (0 … ust): dolgu bugünkü değer, çentikler hedef ya da sınır. buyuk: panel içinde etiketli. */
    function olcek(v, cent, ust, renk, buyuk) {
      if (!sayi(v)) return null;
      var olc = function (x) { return Math.max(0, Math.min(1, x / ust)) * 100; }, c = h('div', { class: 'km-olcek' + (buyuk ? ' km-buyuk' : '') }), d = h('i', { class: 'km-dolu km-' + (renk || 'tp') });
      d.style.width = olc(v) + '%'; c.appendChild(d);
      cent.forEach(function (x, i) { if (!sayi(x.v)) return; var e = h('b', { class: 'km-cent' + (i % 2 ? ' km-alt' : '') }, buyuk ? h('span', null, x.ad + ' ≤ %' + Math.round(x.v * 100)) : null); e.style.left = 'calc(' + olc(x.v) + '% - 1px)'; c.appendChild(e); });
      c.setAttribute('role', 'img'); c.setAttribute('aria-label', '%' + Math.round(v * 100) + cent.map(function (x) { return ', ' + x.ad + ' %' + Math.round(x.v * 100); }).join(''));
      return c;
    }
    // ================================================================ Mali › Bugünkü durum (2.30; sahibin 23.12.2026 onayı: sadeden ayrıntıya)
    // Açılışta net varlık ve tek cümle; kaç ay yeter (dokununca köprü); varlıklar nakde dönüş süresine göre (dokununca kalemler); kişiler; borçlar (dokununca planlar).
    var KAT4 = [['Kısa', 'hesap, fon, döviz, hesaptaki maden', 'günler içinde'], ['Orta', 'ziynet altını', 'haftalar içinde'], ['Uzun', 'BES, araç, satışı bekleyen mülk', 'aylar, yıllar'], ['Mülk', 'oturulan ve kiralık ev, arsa', 'yıllar']];
    var KAT_RENK = { 'Kısa': KR[6], 'Orta': KR[7], 'Uzun': KR[1], 'Mülk': KR[4] };   // 2.29 Katmanlar ekranıyla aynı
    function katAd(k) { return k === 'Mülk' ? 'Mülk' : k + ' vade'; }
    function ozIlk(R, adlar) { for (var i = 0; i < adlar.length; i++) { var v = M.ozet(R, adlar[i]); if (sayi(v)) return Math.abs(v); } return 0; }   // 3.88 adı önce, eski ad yedek
    /** İki sütun (bilgisayarda yan yana); dış sarmal, .rp-gov>div kuralı pn-iki'yi ezmesin diye. */
    function mIki(a, b) { return h('div', null, h('div', { class: 'pn-iki rp-md' }, h('div', { class: 'pn-yigin' }, a), h('div', { class: 'pn-yigin' }, b))); }
    function mGeri() { return h('button', { class: 'pn-cip-btn rp-cd-sus', onclick: function () { durum.mD = null; ciz('mDurum', true); } }, '‹ Bugünkü durum'); }
    function mAc(s) { return function () { durum.mD = s; var kap = document.getElementById('ek'); if (kap) kap.scrollTop = 0; ciz('mDurum', true); }; }
    function sbSatir(ad, alt, deger, o) {
      o = o || {}; var c = h('div', { class: 'rp-sb-c' }), bar = h('span', { class: 'rp-cb' }), i = h('i', o.tarali ? { class: 'rp-tarali' } : null);
      if (sayi(o.pay)) { i.style.width = Math.max(0.6, Math.min(100, o.pay * 100)) + '%'; if (o.renk) i.style.background = o.renk; bar.appendChild(i); c.appendChild(bar); }
      var el = h('div', { class: 'rp-sb' }, h('div', { class: 'rp-sb-a' }, ad, alt ? h('small', null, alt) : null), h('div', { class: 'rp-sb-t num' + (o.cls ? ' ' + o.cls : '') }, deger), h('div', { class: 'rp-sb-ok' }, o.tikla ? '›' : ''), sayi(o.pay) ? c : null);
      return o.tikla ? B.tik(el, o.tikla) : el;
    }
    /** 2.33 (sahip 23.12 "sade görünümden başlayıp ayrıntıya", bütün rapor ekranları): açılış kartı. İlk kutu büyük sayı ve tek cümleyle; öteki kutular
     *  (en çok üç) kartın altında dokununca ayrıntıya inen satırlardır. k: B.kpi ayarları (et, buyuk, alt1, kirmizi, rozet, cubuk, git, kilit). */
    function acilis(cumle, k) {
      k = k.filter(Boolean); var a = k[0];
      var gitF = function (g) { return typeof g === 'function' ? g : g ? function () { K.git(g); } : null; }, fa = gitF(a.git);
      var rz = function (x) { return x.rozet && typeof x.rozet[1] === 'string' && x.rozet[1] ? (x.rozet[0] ? x.rozet[0] + ' ' : '') + x.rozet[1] : ''; };
      var bas = h('div', { class: 'rp-ac-u' }, h('div', { class: 'pn-et' }, a.et, fa ? h('span', { class: 'rp-ac-ok', 'aria-hidden': 'true' }, ' ›') : null),
        a.kilit ? B.kilitNot() : h('div', { class: 'pn-buyuk num' + (a.kirmizi ? ' kirmizi' : '') }, a.buyuk),
        a.alt1 ? h('div', { class: 'pn-alt1' }, a.alt1) : null, rz(a) ? B.rozet(a.rozet[0], a.rozet[1]) : null, a.cubuk || null, a.ek || null);
      if (fa) B.tik(bas, fa);
      var sat = k.slice(1).map(function (x) {
        var alt = [x.alt1 && typeof x.alt1 === 'string' ? x.alt1 : '', rz(x)].filter(Boolean).join(' · ');
        var el = sbSatir(x.et, alt || null, x.kilit ? K.ic('kilit', 16) : x.buyuk, { cls: x.kirmizi ? 'rp-kirmizi' : '', tikla: gitF(x.git) });
        if (x.ek) el.appendChild(h('div', { class: 'rp-sb-c rp-ac-ek2' }, x.ek));   // ölçek satırda da kalır (Katmanlar)
        return el;
      });
      return h('div', { class: 'rp-ac-k' }, cumle ? h('div', { class: 'hk' }, h('p', { class: 'hk-c rp-cumle' }, cumle)) : null,   // 2.42: hüküm cümlesi ekranın ilk satırı
        h('section', { class: 'pn-panel rp-cd-kart rp-ac' }, bas, sat.length ? h('div', { class: 'rp-ic rp-ac-l' }, sat) : null));
    }
    var AYDA = ['Ocak’ta', 'Şubat’ta', 'Mart’ta', 'Nisan’da', 'Mayıs’ta', 'Haziran’da', 'Temmuz’da', 'Ağustos’ta', 'Eylül’de', 'Ekim’de', 'Kasım’da', 'Aralık’ta'];
    /** Bütçe kullanımı yarım cümlesi: "yıllık bütçenin %87’si" ya da "yıllık bütçeyi %13 aştı". */
    function butceYarim(u, ne) { if (!sayi(u)) return ''; var p = Math.round(u * 100); return p > 100 ? (ne || 'yıllık bütçe') + 'yi %' + (p - 100) + ' aştı' : (ne || 'yıllık bütçe') + 'nin ' + yek(p); }
    /** Geçen yılın aynı dönemine göre yarım cümle: "geçen yılın aynı döneminden %12 fazla". f: oran farkı (artı = fazla). */
    function gecenYarim(f, fazla, az) { if (!sayi(f)) return ''; var p = Math.round(f * 100); return p === 0 ? 'geçen yılın aynı dönemiyle aynı' : 'geçen yılın aynı döneminden %' + Math.abs(p) + ' ' + (p > 0 ? fazla || 'fazla' : az || 'az'); }
    var BIR = { USD: 'dolar', EUR: 'avro', GBP: 'sterlin', GAU: 'gr altın', XAG: 'gr gümüş', XAGg: 'gr gümüş', '22Ayar': 'gr ziynet' };
    /** Plan açıklamasının kendine özgü kısmı: parantez ve "… tahsil(at) / ödeme planı" kalıbı atılır. */
    function planNot(a) { return String(a || '').replace(/\s*\(.*\)/, '').replace(/^(alacak|borç)?\s*(tahsil|tahsilat|ödeme)\s+planı$/i, '').replace(/\s+(tahsil|tahsilat|ödeme)\s+planı$/i, '').trim(); }
    /** Yüzde sayısının iyelik eki (%83’ü, %90’ı, %26’sı): sayının okunuşunun son hecesine göre. */
    function yek(n) {
      n = Math.abs(Math.round(n)); var b = n % 10, o = n % 100;
      var e = n === 0 ? 'ı' : b ? ['', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u'][b] : o ? ['', 'u', 'si', 'u', 'ı', 'si', 'ı', 'i', 'i', 'ı'][o / 10] : n % 1000 ? 'ü' : 'i';
      return '%' + n + '’' + e;
    }
    function ayM(v) { return sayi(v) ? v.toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' ay' : '—'; }
    function isoGun(t) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t || '')); return m ? Number(m[3]) + ' ' + AY[Number(m[2]) - 1] + ' ' + m[1] : ''; }
    function mDurum(H) {
      var R = H.R, km = R.km, s = durum.mD;
      if (!km || !km.katman) return B.panel('md', 'Bugünkü durum', null, h('div', { class: 'pn-bos' }, 'Katman verisi henüz gelmedi.'));
      if (s && s.k === 'kopru') return mKopru(H, km);
      if (s && s.k === 'kat') return mKat(H, km, s.kat);
      if (s && s.k === 'plan') return mPlanlar(H, s.tur);
      var net = bitis(M.ozet(R, 'Net varlık (nominal)')), kart = ozIlk(R, ['Net varlık · kart']), yp = ozIlk(R, ['Net varlık · yazılı ödeme planları', 'Net varlık · kişilere borç']), kredi = ozIlk(R, ['Net varlık · kredi']);
      var K = km.katman, al = km.alacak || 0, varT = KAT4.reduce(function (t, k) { return t + (K[k[0]] || 0); }, 0) + al, borT = kart + yp + kredi, diger = varT - borT - net, borH = borT + (Math.abs(diger) > es(1000) ? diger : 0);
      // 1. net varlık: büyük sayı, iki çubuk (varlıklar katman katman + alacak; borçlar aynı ölçekte), bir cümle
      var cV = h('div', { class: 'rp-yig', role: 'img', 'aria-label': 'Varlıklar ' + tl(varT) }), cB = h('div', { class: 'rp-yig rp-yig-b', role: 'img', 'aria-label': 'Borçlar ' + tl(borH) });
      KAT4.forEach(function (k) { if (!(K[k[0]] > 0)) return; var e = h('i'); e.style.flex = String(K[k[0]]); e.style.background = KAT_RENK[k[0]]; cV.appendChild(e); });
      if (al > 0) { var ea = h('i', { class: 'rp-tarali' }); ea.style.flex = String(al); cV.appendChild(ea); }
      var eb = h('i'); eb.style.width = Math.max(1, Math.min(100, 100 * borH / Math.max(1, varT))) + '%'; cB.appendChild(eb); cB.appendChild(h('span', { class: 'num' }, 'borçlar ' + kisa(borH)));
      var lej = h('div', { class: 'pn-lejant' }, KAT4.map(function (k) { var b = h('i', { class: 'rp-kare' }); b.style.background = KAT_RENK[k[0]]; return h('span', null, b, katAd(k[0])); }), h('span', null, h('i', { class: 'rp-kare rp-tarali' }), 'alacak'));
      var kp = km.konut || {}, sn = kp.sonraki, cum = sayi(kp.pay) ? ['Servetinin ', h('b', null, yek(kp.pay * 100)), ' gayrimenkulde' + (sn ? '; ' + sn.tarih.slice(0, 4) + ' hedefi en çok %' + Math.round(sn.oran * 100) + '.' : '.')] : null;
      var kNet = h('section', { class: 'pn-panel rp-cd-kart' }, h('div', { class: 'pn-et' }, 'Net varlık · bugünkü değerle'), h('div', { class: 'pn-buyuk num' }, tl(net)),
        h('div', { class: 'pn-alt1' }, 'varlıklar ' + kisa(varT) + ' − borçlar ' + kisa(borH)), cV, cB, lej, cum ? h('p', { class: 'rp-cumle' }, cum) : null);
      // 2. kaç ay yeter (pist): dokununca köprü
      var pd = km.pistDurum, kartTop = (km.ekstre || 0) + (km.donemIci || 0), oO = Math.round((sayi(km.ortaOran) ? km.ortaOran : 1) * 100);
      var kPist = B.tik(h('section', { class: 'pn-panel rp-cd-kart rp-dok' }, h('div', { class: 'pn-et' }, 'Elindeki parayla kaç ay geçinirsin'),
        h('div', { class: 'pn-buyuk num' + (pd === 'kırmızı' ? ' kirmizi' : pd === 'sarı' ? ' sari' : ' rp-yesil') }, ayM(km.pist)),
        h('div', { class: 'pn-alt1' }, 'kısa vade' + (kartTop > 0 ? ' − kart borcu' : '') + ' + ziynetin ' + yek(oO) + ', ayda ' + kisa(km.aylikIleri) + ' zorunlu gidere'),
        pistOlcek(km),
        h('p', { class: 'rp-cumle' }, km.kisaNet < 0 ? ['Kart borcu (gelecek taksitler dahil) düşülünce kısa vadeli para ', h('b', { class: 'kirmizi' }, kisa(-km.kisaNet) + ' eksiye'), ' iniyor; hedef ' + km.kisa.ay + ' ay.']
          : ['Kart borcu düşülünce kısa vadede ', h('b', null, kisa(km.kisaNet)), ' kalıyor; hedef ' + km.kisa.ay + ' ay.']),
        h('div', { class: 'rp-bag rp-bag-ic' }, h('span', null, (km.kopru && km.kopru.son ? 'Önümüzdeki aylar · ' + AY[Number(km.kopru.son.slice(5, 7)) - 1] + ' ' + km.kopru.son.slice(0, 4) + ' sonu' : 'Önümüzdeki aylar')), h('span', null, '›'))), mAc({ k: 'kopru' }));
      // 3. varlıklar nakde dönüş süresine göre
      var pVar = B.panel('mvar', 'Varlıklar', 'nakde dönüş süresine göre · ' + kisa(varT), h('div', { class: 'rp-ic' }, KAT4.map(function (k) {
        return sbSatir(katAd(k[0]), k[1] + ' · ' + k[2], tl(K[k[0]] || 0), { pay: (K[k[0]] || 0) / Math.max(1, varT), renk: KAT_RENK[k[0]], tikla: mAc({ k: 'kat', kat: k[0] }) });
      }).concat([sbSatir('Alacak', 'yazılı tahsil planları · yoldaki para', tl(al), { pay: al / Math.max(1, varT), tarali: true, tikla: mAc({ k: 'plan', tur: 'TP' }) })])));
      // 4. kişiler (defterdeki bakiye; net varlığa yazılı tahsil planı girer)
      var KB = kisiBakiye(H), sA = topla(KB.al, function (b) { return Math.abs(bitis(b.Bakiye)); }), sB = topla(KB.bir, function (b) { return bitis(b.Bakiye); }), sO = topla(KB.bor, function (b) { return bitis(b.Bakiye); });
      var pKis = B.panel('mkis', 'Kişiler', 'defterdeki bakiye', [h('div', { class: 'rp-ic' }, sbSatir('Sana borçlu olanlar', KB.al.length + ' kişi', tl(sA), { cls: 'rp-yesil', tikla: function () { K.git('kisiler'); } }),
        sbSatir('Aile birikimi', KB.bir.length + ' kişi · sende duran', tl(sB), { tikla: function () { K.git('kisiler'); } }), KB.bor.length ? sbSatir('Senin borcun', KB.bor.length + ' kişi', tl(sO), { cls: 'rp-kirmizi', tikla: function () { K.git('kisiler'); } }) : null),
        h('div', { class: 'pn-not' }, 'Net varlığa defterdeki bakiye değil, yazılı tahsil planı (' + kisa(al) + ') girer. Aile birikimi hane içidir, net varlığı değiştirmez.')]);
      // 5. borçlar
      var pBor = B.panel('mbor', 'Borçlar', kisa(borH), h('div', { class: 'rp-ic' },
        sbSatir('Kart borcu', 'ödenmemiş ekstre ve dönem içi, gelecek taksitler dahil', tl(kart), { cls: 'rp-kirmizi', tikla: gitBolum('nakit', 'Kart') }),
        sbSatir('Yazılı ödeme planları', 'mülk ve kişilere, açık', tl(yp), { cls: 'rp-kirmizi', tikla: mAc({ k: 'plan', tur: 'ÖP' }) }),
        kredi ? sbSatir('Kredi', 'açık taksit planları', tl(kredi), { cls: 'rp-kirmizi' }) : null,
        Math.abs(diger) > es(1000) ? sbSatir('Öteki', 'plan ve kur farkı', B.tlIsaret(diger), {}) : null));
      var hkN = hukum(['Net varlık ' + mkK(net) + '; kısa vadeli para ', { t: ayM(km.pist), c: km.pistDurum === 'kırmızı' ? 'kotu' : km.pistDurum === 'sarı' ? 'uy' : 'iyi' }, ' yetiyor.'], 'Hedef ' + km.kisa.ay + ' ay; varlıklar nakde dönüş süresine göre aşağıda.');
      return h('div', null, hkN, mIki([kNet, kPist], [pVar, pKis, pBor]));
    }
    /** Pist ölçeği (HTML; yazılar ölçeklenmesin): kırmızı, sarı, yeşil bölgeler, hedef çizgisi, bugünkü nokta (0–12 ay). */
    function pistOlcek(km) {
      var mx = 12, x = function (v) { return (100 * Math.max(0, Math.min(v, mx)) / mx) + '%'; }, pk = km.pistKirmizi || 0, ps = km.pistSari || 0;
      var kap = h('div', { class: 'rp-pist', role: 'img', 'aria-label': 'Pist ' + ayM(km.pist) + ', hedef ' + km.kisa.ay + ' ay' }), bar = h('div', { class: 'rp-ps-bar' });
      [['k', pk], ['s', ps - pk], ['y', mx - ps]].forEach(function (z) { var e = h('i', { class: 'rp-ps-' + z[0] }); e.style.flex = String(Math.max(0, z[1])); bar.appendChild(e); });
      kap.appendChild(bar);
      var hc = h('i', { class: 'rp-ps-h' }), hy = h('span', { class: 'rp-ps-hy' }, 'hedef ' + km.kisa.ay + ' ay'); hc.style.left = x(km.kisa.ay); hy.style.left = x(km.kisa.ay); kap.appendChild(hc); kap.appendChild(hy);
      if (sayi(km.pist)) { var n = h('i', { class: 'rp-ps-n ' + (km.pistDurum === 'kırmızı' ? 'k' : km.pistDurum === 'sarı' ? 's' : 'y') }); n.style.left = x(km.pist); kap.appendChild(n); }
      [0, 2, 4, 6, 8, 10, 12].forEach(function (v) { var t = h('span', { class: 'rp-ps-t num' }, String(v)); t.style.left = x(v); kap.appendChild(t); });
      return kap;
    }
    /** Köprü: bugünkü net Kısa + beklenen tahsilat − tek seferlik büyük ödemeler, ay ay. */
    function mKopru(H, km) {
      var kr = km.kopru || {}, L = kr.kalemler || [], son = kr.son ? AYU[Number(kr.son.slice(5, 7)) - 1] + ' ' + kr.son.slice(0, 4) : '';
      var kart = h('section', { class: 'pn-panel rp-cd-kart' }, mGeri(), h('div', { class: 'pn-et' }, 'Kısa vadeli para · bugün, kart borcu düşülmüş'), h('div', { class: 'pn-buyuk num' + (km.kisaNet < 0 ? ' kirmizi' : '') }, B.tlIsaret(km.kisaNet)),
        h('div', { class: 'pn-alt1' }, son ? 'beklenen tahsilat ve büyük ödemelerle ' + son + ' sonuna dek' : 'bir yıl içinde büyük ödeme yok'),
        L.length ? h('p', { class: 'rp-cumle' }, 'Son ödemeden sonra ', h('b', null, B.tlIsaret(kr.kalan)), ' kalır' + (kr.kalan < 0 ? '; o güne dek kısa vadeyi doldurmak gerekir.' : '.')) : null);
      var ay = {}, sira = []; L.forEach(function (x) { var k = String(x.tarih).slice(0, 7); if (!ay[k]) { ay[k] = []; sira.push(k); } ay[k].push(x); });
      var gov = []; sira.forEach(function (k) {
        var G = ay[k], v = topla(G, function (x) { return x.tur === 'tahsilat' ? x.tutar : -x.tutar; });
        gov.push(h('div', { class: 'rp-gun' }, h('span', null, AYU[Number(k.slice(5, 7)) - 1] + ' ' + k.slice(0, 4)), h('span', { class: 'num ' + (v >= 0 ? 'rp-yesil' : 'kirmizi') }, B.tlIsaret(v))));
        gov.push(h('div', { class: 'rp-ic' }, G.map(function (x) {
          var t = x.tur === 'tahsilat';
          return B.tik(h('div', { class: 'rp-hr' }, h('div', { class: 'rp-hr-a' }, h('b', null, x.cari), h('small', null, [x.gecikmis ? 'vadesi geçti' : isoGun(x.tarih), t ? 'tahsilat' : 'ödeme', planNot(x.aciklama)].filter(Boolean).join(' · '))),
            h('div', { class: 'rp-hr-t num' + (t ? ' rp-yesil' : '') }, (t ? '+' : '−') + tl(x.tutar), h('small', { class: x.bakiye < 0 ? 'kirmizi' : '' }, 'sonra ' + B.tlIsaret(x.bakiye)))), function () { cariAc(x.cari); });
        })));
      });
      var pL = B.panel('mkp', 'Önümüzdeki aylar', L.length + ' kalem', gov.length ? gov.concat([h('div', { class: 'pn-not' }, 'Gelir artığı ve prim sayılmaz; yalnız bugünkü kısa vade ve yazılı planlar. Satıra dokununca cari açılır.')]) : h('div', { class: 'pn-bos' }, 'Bir yıl içinde vadesi gelen büyük ödeme yok.'));
      return mIki([kart], [pL]);
    }
    /** Bir katmanın kalemleri (varlık tablosu; ayrılmış hesaplar girmez), sınıf sınıf. */
    function mKat(H, km, kat) {
      var R = H.R, vb = M.ix(R.vr.b), d = KAT4.filter(function (k) { return k[0] === kat; })[0] || [kat, '', ''], deg = function (r) { return bitis(r[vb['Değer']]); };
      var L = R.vr.r.filter(function (r) { return String(r[vb['Katman']] || '') === kat && String(r[vb['Ayrılmış']] || '') !== 'E' && deg(r) > 0.5; });
      var top = km.katman[kat] || 0, sv0 = km.servet || 1;
      var kart = h('section', { class: 'pn-panel rp-cd-kart' }, mGeri(), h('div', { class: 'pn-et' }, katAd(kat) + ' · ' + d[1]), h('div', { class: 'pn-buyuk num' }, tl(top)),
        h('div', { class: 'pn-alt1' }, 'servetin %' + Math.round(100 * top / sv0) + '’i · nakde dönüş: ' + d[2]));
      var gr = {}, sira = []; L.forEach(function (r) { var k = String(r[vb['Sınıf']] || '—'); if (!gr[k]) { gr[k] = []; sira.push(k); } gr[k].push(r); });
      sira.sort(function (a, b) { return topla(gr[b], deg) - topla(gr[a], deg); });
      var gov = [];
      sira.forEach(function (k) {
        var G = gr[k].sort(function (a, b) { return deg(b) - deg(a); }), adS = {}; G.forEach(function (r) { var a = String(r[vb['Ad']] || ''); adS[a] = (adS[a] || 0) + 1; });
        gov.push(h('div', { class: 'rp-gun' }, h('span', null, k), h('span', { class: 'num' }, tl(topla(G, deg)))));
        gov.push(h('div', { class: 'rp-ic' }, G.map(function (r) {
          var a = String(r[vb['Ad']] || r[vb['Alt']] || ''), bi = String(r[vb['Birim']] || ''), mk = bi && bi !== 'TRY' && sayi(r[vb['Miktar']]) ? B.miktar(r[vb['Miktar']]) + ' ' + (BIR[bi] || bi) : '';
          return h('div', { class: 'rp-hr' }, h('div', { class: 'rp-hr-a' }, h('b', null, a + (adS[a] > 1 && bi ? ' · ' + (bi === 'TRY' ? 'TL' : bi) : '')), h('small', null, [r[vb['Kişi']], r[vb['Banka']], mk].filter(Boolean).join(' · '))), h('div', { class: 'rp-hr-t num' }, tl(deg(r))));
        })));
      });
      var pL = B.panel('mkt', 'Kalemler', L.length + ' kalem · bugünkü değer', gov.length ? gov.concat(H.acik && kat === 'Kısa' ? [h('div', { class: 'pn-not' }, 'Vadesiz TL hesaplar kişi başına tek satırda; hesap hesap ' + (B.kurum() ? 'telefondan onayla' : 'şifreyle') + ' görünür.')] : []) : h('div', { class: 'pn-bos' }, 'Bu katmanda kalem yok.'));
      return mIki([kart], [pL]);
    }
    /** Yazılı açık planlar (net varlığa giren): TP tahsil, ÖP ödeme; Mali (birikim dışı) ve Mülk carileri, vadeye göre. */
    function mPlanlar(H, tur) {
      var P = (M.tablo(H.R, 'plan') || []).filter(function (p) { var kn = M.kno(p.Kademe); return String(p['Tür']) === tur && (kn === 7 || (kn === 6 && String(p['Sınıf']) !== '1.Birikim')) && sayi(p.Tutar); }).sort(function (a, b) { return (a.Vade || 0) - (b.Vade || 0); });
      var tp = tur === 'TP', top = topla(P, function (p) { return Math.abs(p.Tutar); });
      var kart = h('section', { class: 'pn-panel rp-cd-kart' }, mGeri(), h('div', { class: 'pn-et' }, tp ? 'Yazılı tahsil planları · alacak' : 'Yazılı ödeme planları · borç'), h('div', { class: 'pn-buyuk num' + (tp ? ' rp-yesil' : '') }, tl(top)),
        h('div', { class: 'pn-alt1' }, P.length + ' plan · dövizli ve altınlı olanlar bugünkü kurla'));
      var gov = P.map(function (p) {
        var dv = p['Döviz'] && p['Döviz'] !== 'TRL' && p['Döviz'] !== 'TRY' ? B.miktar(Math.abs(p['Döviz Tutar'])) + ' ' + (BIR[p['Döviz']] || p['Döviz']) : '';
        return B.tik(h('div', { class: 'rp-hr' }, h('div', { class: 'rp-hr-a' }, h('b', null, String(p.Cari) + ' · ' + (sayi(p.Vade) ? B.gunAy(p.Vade) + ' ' + seriTarih(p.Vade).getUTCFullYear() : '')), h('small', null, [planNot(p['Açıklama']), p['Etiket-1'], dv].filter(Boolean).join(' · ') || (tp ? 'tahsil planı' : 'ödeme planı'))),
          h('div', { class: 'rp-hr-t num' + (tp ? ' rp-yesil' : '') }, (tp ? '+' : '−') + tl(Math.abs(p.Tutar)))), function () { cariAc(String(p.Cari)); });
      });
      var pL = B.panel('mpl', tp ? 'Tahsil planları' : 'Ödeme planları', P.length + ' plan', gov.length ? [h('div', { class: 'rp-ic' }, gov), h('div', { class: 'pn-not' }, 'Satıra dokununca cari açılır. Aile birikimine geri ödeme planları hane içidir, burada yok.')] : h('div', { class: 'pn-bos' }, 'Açık plan yok.'));
      return mIki([kart], [pL]);
    }
    /** Kişi bakiyeleri (sunucunun `bakiye` tablosu): sana borçlu, aile birikimi, senin borcun; mülk ve pasif girmez. */
    function kisiBakiye(H) {
      var L = (M.tablo(H.R, 'bakiye') || []).filter(function (b) { return String(b.Grup) !== 'Mülke konan' && String(b['Sınıf']) !== '9.Pasif' && Math.abs(bitis(b.Bakiye)) >= es(100); });
      var v = function (b) { return bitis(b.Bakiye); };
      return { al: L.filter(function (b) { return v(b) < 0; }).sort(function (a, b) { return v(a) - v(b); }), bir: L.filter(function (b) { return v(b) > 0 && String(b['Sınıf']) === '1.Birikim'; }).sort(function (a, b) { return v(b) - v(a); }),
        bor: L.filter(function (b) { return v(b) > 0 && String(b['Sınıf']) !== '1.Birikim'; }).sort(function (a, b) { return v(b) - v(a); }), hepsi: L };
    }

    /** 2.25: Mali › Kişiler; 2.30: sade liste önce (sana borçlu, aile birikimi, senin borcun; dokununca cari ayrıntısı), tablo ayrıntıda. Mülke konan satırlar Mülk sekmesinde. */
    function birimTur(v) { var u = []; String(v || '').split(/,\s+/).forEach(function (p) { var m = p.trim().split(/\s+/).pop(); var a = { GAU: 'altın', XAGg: 'gümüş', XAG: 'gümüş', '22Ayar': 'ziynet', TRY: 'TL', TRL: 'TL', USD: 'dolar', EUR: 'avro' }[m] || m; if (m && u.indexOf(a) < 0) u.push(a); }); return u.join(' + '); }
    function kisiler(H) {
      var KB = kisiBakiye(H), L = (M.tablo(H.R, 'bakiye') || []).filter(function (b) { return String(b.Grup) !== 'Mülke konan'; }), v = function (b) { return bitis(b.Bakiye); };
      var sA = topla(KB.al, function (b) { return -v(b); }), sB = topla(KB.bir, v), sO = topla(KB.bor, v), tp = ozIlk(H.R, ['Net varlık · alacak']);
      // 2.33: açılış kartı (bir büyük sayı, tek cümle, altında dokununca ayrıntıya inen satırlar)
      var cum = [KB.al.length + ' kişiden ', h('b', null, mkK(sA)), ' alacağın var'].concat(sayi(tp) && Math.round(tp) ? ['; yazılı tahsil planı ', h('b', null, mkK(tp))] : []).concat(KB.bir.length ? ['; ' + KB.bir.length + ' kişinin ', h('b', null, mkK(sB)), ' birikimi sende'] : []).concat(KB.bor.length ? ['; senin borcun ', h('b', null, mkK(sO))] : []).concat(['.']);
      var serit = acilis(cum, [
        { git: bolum('Sana borçlu olanlar'), et: 'Defterde alacak', buyuk: tl(sA), alt1: KB.al.length + ' kişiden alınacak' },
        { git: bolum('Aile birikimi'), et: 'Aile birikimi', buyuk: tl(sB), alt1: KB.bir.length + ' kişinin sende duran parası' },
        { git: gitBolum('mDurum', 'Varlıklar'), et: 'Yazılı tahsil planı', buyuk: tl(tp), alt1: 'net varlığa giren alacak' },
        KB.bor.length ? { git: bolum('Senin borcun'), et: 'Senin borcun', buyuk: tl(sO), alt1: KB.bor.length + ' kişiye' } : null]);
      var SN = { '5.Akraba': 'akraba', '7.DışBA': 'aile dışı', '1.Birikim': 'aile birikimi' };
      var satir = function (b) {
        var x = v(b), sp = bitis(b['Son plan']), al = x < 0, bir = String(b['Sınıf']) === '1.Birikim';
        return B.tik(h('div', { class: 'rp-hr' }, h('div', { class: 'rp-hr-a' }, h('b', null, String(b.Cari)), h('small', null, [bir ? '' : SN[String(b['Sınıf'])] || M.sade(b['Sınıf']), birimTur(b.Birim)].filter(Boolean).join(' · '))),
          h('div', { class: 'rp-hr-t num' + (al ? ' rp-yesil' : '') }, tl(Math.abs(x)), h('small', null, sp > 0 ? 'plan ' + B.gunAy(sp) + ' ’' + String(seriTarih(sp).getUTCFullYear()).slice(2) : 'plan yok'))), function () { cariAc(String(b.Cari)); });
      };
      var grup = function (ad, G, alt) { return G.length ? B.panel('kis' + ad.length, ad, G.length + ' kişi · ' + alt, h('div', { class: 'rp-ic' }, G.map(satir))) : null; };
      var bsat = L.map(function (b) { return { ad: String(b.Cari), alt: [b.Grup, M.sade(b['Sınıf'])].filter(function (x, i, L2) { return x && L2.indexOf(x) === i; }).join(' · '), tikla: function () { cariAc(b.Cari); }, sinif: ['rp-metin', '', '', '', 'rp-metin'], d: [birimDuzen(b.Birim), bin(b.Bakiye), bin(b['Açık plan']), bin(b['Plan sonrası']), String(b.Durum || '')], tam: [null, b.Bakiye, b['Açık plan'], b['Plan sonrası'], null] }; });
      var pBak = B.panel('genis', 'Bakiye tablosu', BA() + ' · defter yönünde', [L.length ? matris({ bas: ['', 'Birim', 'Bakiye', 'Açık plan', 'Plan sonrası', 'Durum'], sat: bsat, etiket: 'Bakiyeler' }) : h('div', { class: 'pn-bos' }, 'Borç ya da alacak yok'),
        h('div', { class: 'pn-not' }, (B.olcu() === 'tl' ? 'Bakiye defterdeki tarihsel TL’dir:' : 'Bakiye defterdeki tarihsel TL’nin ' + bkAd() + ' karşılığıdır:') + ' eksi alacak (verilen), artı borç (alınan). Birim sütunu kendi cinsidir. Yukarıdaki listede tutarlar işaretsiz, yön başlıktadır.')]);
      return h('div', null, serit, h('div', { class: 'pn-iki' }, h('div', { class: 'pn-yigin' }, grup('Sana borçlu olanlar', KB.al, 'defterdeki bakiye')), h('div', { class: 'pn-yigin' }, grup('Aile birikimi', KB.bir, 'sende duran'), grup('Senin borcun', KB.bor, 'defterdeki bakiye'))), pBak);
    }

    // ================================================================ Yatırım ve emeklilik
    // ================================================================ Mali › Yatırım › Portföy basamakları (2.36; sunucu 3.91 `pf`; sahip 29–30.12.2026)
    // Portföy: toplam, hedefte / kaydırma rozeti, hedef oranların yığılmış çubuğu, basamak kartları, basamağı olmayan varlık, kurallar. Düzenle: sıra (oklar) = masrafta bozma sırası,
    // ad, oran, tür, vade günü, dokunulmaz, listeden enstrüman; toplam 100 değilse kaydedilmez. Enstrüman listesi: gruplu katalog, yeni ekle, dokununca değiştir.
    var PF_RENK = ['#4A93EE', '#E8702F', '#1EAB8D', '#D49A16', '#E0558F', '#9C7BE0', '#5FB8C9'], PF_TUR = { 'kısa': 'Kısa', orta: 'Orta', uzun: 'Uzun' };
    var PF_SIRA = ['ilk', 'ikinci', 'üçüncü', 'dördüncü', 'beşinci', 'altıncı', 'yedinci', 'sekizinci', 'dokuzuncu', 'onuncu'];
    var PF_AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
    function pfRenk(i) { return PF_RENK[i % PF_RENK.length]; }
    function pfNokta(i) { var e = h('i', { class: 'pf-nokta', 'aria-hidden': 'true' }); e.style.background = pfRenk(i); return e; }
    function pfYz(v, n) { return sayi(v) ? '%' + (Math.round(v * 100 * Math.pow(10, n || 0)) / Math.pow(10, n || 0)).toLocaleString('tr-TR', { minimumFractionDigits: n || 0, maximumFractionDigits: n || 0 }) : '—'; }
    function pfTarih(t) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t || '')); return m ? Number(m[3]) + ' ' + AY[Number(m[2]) - 1] + ' ' + m[1] : ''; }
    function pfGozden(t) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t || '')); if (!m) return ''; var son = new Date(Date.UTC(+m[1], +m[2], 0)).getUTCDate(); return Number(m[3]) === son ? PF_AY[Number(m[2]) - 1] + ' ' + m[1] + ' sonu' : pfTarih(t); }
    function pfSiraAd(n) { return n ? 'Masrafta ' + (PF_SIRA[n - 1] || n + '.') + (n === 1 ? ' bozulan' : '') : 'Dokunulmaz'; }
    function pfGit(s) { return function () { durum.pf = s; durum.pfT = null; durum.pfE = null; var kap = document.getElementById('ek'); if (kap) kap.scrollTop = 0; ciz('yatirim'); }; }
    // 2.37 (sahip 30.12 "Kaydet çalışmıyor"): sunucu kaydı yazar, rakamlar sonraki özetle gelir. O gelene dek (en çok 10 dk) kaydedilen basamaklar ve enstrümanlar
    // gelen görüntünün üstüne yerelde konur, ekranda "rakamlar yenileniyor" yazar; görüntü kaydı yansıtınca bekleyen düşer.
    var PF_BEK_SN = 600;
    function pfTazelePlanla() { if (durum.pfZam) return; durum.pfZam = setTimeout(function () { durum.pfZam = null; if (!durum.pfBek) return; if (S.ekran === 'yatirim') tazele('yatirim'); if (durum.pfBek) pfTazelePlanla(); }, 45000); }
    function pfBasAyni(pf, d) {
      var L = pf.basamaklar || []; if (L.length !== d.basamaklar.length) return false;
      return d.basamaklar.every(function (n, i) { var b = L[i]; return b.ad === n.ad && b.tur === n.tur && Math.abs(Number(b.hedef) * 100 - n.hedef) < 0.05 && !!b.dokunulmaz === !!n.dokunulmaz && String(b.vade == null ? '' : b.vade) === String(n.vade); });
    }
    function pfEnsAyni(pf, x) { return (pf.katalog || []).some(function (e) { return e.ad === x.ad && (e.basamak || '') === (x.basamak || '') && (e.esleme || '') === (x.esleme || '') && (e.grup || '') === (x.grup || '') && (e.aciklama || '') === (x.aciklama || ''); }); }
    function pfBekUygula(pf) {
      var K0 = durum.pfBek; if (!K0 || !pf) return pf;
      if (pf._bek === K0) return pf;
      if (Date.now() - K0.z > PF_BEK_SN * 1000) { durum.pfBek = null; return pf; }
      if (K0.d && pfBasAyni(pf, K0.d)) K0.d = null;
      K0.ens = K0.ens.filter(function (x) { return !pfEnsAyni(pf, x); });
      if (!K0.d && !K0.ens.length) { durum.pfBek = null; return pf; }
      if (K0.d) {
        var eskiB = {}; (pf.basamaklar || []).forEach(function (b) { eskiB[b.ad] = b; });
        var m = 0, atama = {};
        pf.basamaklar = K0.d.basamaklar.map(function (n, i) {
          var o = eskiB[K0.eski[i]] || { deger: 0, oran: null, fark: null, enstrumanlar: [] }, x = {}; Object.keys(o).forEach(function (k) { x[k] = o[k]; });
          x.ad = n.ad; x.tur = n.tur; x.vade = n.vade === '' ? null : n.vade; x.hedef = n.hedef / 100; x.dokunulmaz = !!n.dokunulmaz; x.sira = i + 1; x.masraf = n.dokunulmaz ? null : ++m;
          n.enstrumanlar.forEach(function (e) { atama[e] = n.ad; }); return x;
        });
        (pf.katalog || []).forEach(function (e) { e.basamak = atama[e.ad] || ''; });
        if (sayi(K0.d.sapma)) pf.sapma = K0.d.sapma; if (K0.d.gozden) { pf.tarih = pf.tarih || {}; pf.tarih.gozden = K0.d.gozden; }
      }
      K0.ens.forEach(function (x) {
        var L = pf.katalog || (pf.katalog = []), e = L.filter(function (z) { return z.ad === (x.eski || x.ad); })[0];
        if (!e) { e = { elde: 0 }; L.push(e); } e.ad = x.ad; e.grup = x.grup; e.aciklama = x.aciklama; e.basamak = x.basamak; e.esleme = x.esleme; e.gecerli = true;
      });
      pf._bek = K0; pfTazelePlanla(); return pf;
    }
    /** 3.94: basamağın bugünkü hedef payı (öteki basamaklar: masraf basamağının dışında kalanın tablodaki oranı; masraf basamağı: tablodaki yüzde). */
    function pfHg(b) { return sayi(b.hedefGuncel) ? b.hedefGuncel : b.hedef; }
    function pfAy(v) { return sayi(v) ? (Math.round(v * 10) / 10).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) : '—'; }
    /** 2.41 (sunucu 3.94, sahip 31.12): masraf basamağının ay ölçüsü: eldeki kaç aylık gidere yetiyor, hedef ve alt sınır çentikli ölçek; masraf kaynağı. */
    function pfMasrafAy(pf, b, i) {
      var m = pf.masraf; if (!m || !b.masrafBasamak || !sayi(m.ay)) return null;
      var ust = Math.max(m.hedefAy * 1.25, m.ay * 1.05, 1), olc = h('div', { class: 'km-olcek pf-olcek' }), d = h('i', { class: 'km-dolu' }), c1 = h('b', { class: 'km-cent' }), c2 = h('b', { class: 'km-cent pf-cent-alt' });
      d.style.width = Math.min(100, Math.max(0, m.ay) / ust * 100) + '%'; d.style.background = pfRenk(i); c1.style.left = 'calc(' + Math.min(100, m.hedefAy / ust * 100) + '% - 1px)'; c2.style.left = 'calc(' + Math.min(100, m.altAy / ust * 100) + '% - 1px)';
      olc.appendChild(d); olc.appendChild(c2); olc.appendChild(c1); olc.setAttribute('role', 'img'); olc.setAttribute('aria-label', pfAy(m.ay) + ' aylık gider var, hedef ' + m.hedefAy + ' ay, alt sınır ' + m.altAy + ' ay');
      var rz = m.durum === 'kritik' ? ['▲', m.kritikAy + ' aydan az'] : m.durum === 'alt' ? ['◆', m.altAy + ' aydan az'] : m.ay >= m.hedefAy ? ['✓', 'hedefte'] : ['○', 'alt sınırın üstünde'];
      var sira = (m.sira || []).filter(function (x) { return x !== m.kaynak; });
      return h('div', { class: 'pf-ay' },
        h('div', { class: 'pf-deger' }, h('div', null, h('span', { class: 'pn-buyuk num' }, pfAy(m.ay)), h('span', { class: 'pf-ay-b' }, ' aylık gider var · hedef ' + m.hedefAy)), B.rozet(rz[0], rz[1])), olc,
        h('div', { class: 'pn-not' }, 'Çentikler: alt sınır ' + m.altAy + ' ay, hedef ' + m.hedefAy + ' ay. Aylık gider ' + kisaTL(m.aylik) + ': önümüzdeki 12 ayın masraf, vecibe ve hasene bütçesi ile tek seferlik ödemeler. Eldeki ' + kisaTL(m.eldeki) + (m.kart > 0.5 ? ' (kart borcu düşüldü)' : '') + (m.alacak > 0.5 ? '; alacaklar ayrıca ' + pfAy(m.alacakAy) + ' ay' : '') + '. Basamak harcandıkça küçülür; bu uyarı değildir.'),
        m.kaynak ? h('div', { class: 'pf-kaynak' }, 'Masraf şu an buradan karşılanıyor: ', h('b', null, m.kaynak), sira.length ? ' · sonra ' + sira.join(', ') : '') : null);
    }
    function pfFarkMetni(b) {
      if (!sayi(b.oran)) return '';
      if (b.masrafBasamak) return 'Bugün ' + pfYz(b.oran, 1) + ' · yüzde hedefi ' + pfYz(b.hedef) + ' (masraf harcandıkça payı küçülür)';
      var f = b.fark, es0 = es(5000), ne = Math.abs(f) < es0 ? 'hedefle aynı' : 'hedefin ' + kisaTL(Math.abs(f)) + ' ' + (f > 0 ? 'üstünde' : 'altında');
      return 'Bugün ' + pfYz(b.oran, 1) + ' · ' + ne;
    }
    /** Enstrümanın yeri: kalemlerin yerleri (banka), tek kalemde adı enstrümandan farklıysa ad. */
    function pfYer(e) {
      var y = []; (e.kalem || []).forEach(function (k) { var x = k.sinif === 'Alacak' ? 'kendi cinsinden' : (k.yer || ''); if (x && y.indexOf(x) < 0) y.push(x); });
      return (y.length > 2 ? y.slice(0, 2).join(', ') + ' +' + (y.length - 2) : y.join(', ')) || e.aciklama || '';
    }
    // ---------------------------------------------------------------- pasta (2.38, sahip 30.12: "bunu mobil uygulamaya da koyalım, gerçek rakamlara dayalı olsun")
    /** Dilimler: basamak sırasıyla, basamağın içinde büyükten küçüğe enstrüman; alacak enstrümanı soluk. */
    function pfDilimler(pf) {
      var L = [];
      (pf.basamaklar || []).forEach(function (b, bi) {
        (b.enstrumanlar || []).filter(function (e) { return e.deger >= 0.5; }).map(function (e) { var K = e.kalem || []; return { e: e, al: K.length > 0 && K.every(function (k) { return k.alacak || k.sinif === 'Alacak'; }) }; })
          .sort(function (x, y) { return (x.al ? 1 : 0) - (y.al ? 1 : 0) || y.e.deger - x.e.deger; }).forEach(function (o) {   // elde önce, alacak basamağın sonunda
          var e = o.e, K = e.kalem || [], al = K.length > 0 && K.every(function (k) { return k.alacak || k.sinif === 'Alacak'; });
          L.push({ bi: bi, b: b, e: e, ad: e.ad, deger: e.deger, alacak: al, yer: al ? 'alacak' : pfYer(e), vade: e.vade || '' });
        });
      });
      return L;
    }
    function pfYay(cx, cy, r0, r1, a0, a1) {
      var p = function (r, a) { return B.yuvarla(cx + r * Math.sin(a)) + ' ' + B.yuvarla(cy - r * Math.cos(a)); }, buyuk = a1 - a0 > Math.PI ? 1 : 0;
      if (a1 - a0 >= 2 * Math.PI - 1e-6) a1 = a0 + 2 * Math.PI - 1e-4;
      return 'M' + p(r1, a0) + ' A' + r1 + ' ' + r1 + ' 0 ' + buyuk + ' 1 ' + p(r1, a1) + ' L' + p(r0, a1) + ' A' + r0 + ' ' + r0 + ' 0 ' + buyuk + ' 0 ' + p(r0, a0) + ' Z';
    }
    var PF_VADE_RENK = { 'kısa': '#E4E4E4', orta: '#B4B4B4', uzun: '#8A8A8A' };
    function pfPasta(pf) {
      var D = pfDilimler(pf), T = D.reduce(function (t, d) { return t + d.deger; }, 0);
      if (!(T > 0)) return null;
      var pv = null, sec = function (i) { return function () { if (pv) pv.querySelectorAll('[data-pfd]').forEach(function (x) { x.classList.toggle('pf-pv-sec', x.getAttribute('data-pfd') === String(i) && !x.classList.contains('pf-pv-sec')); }); }; };
      var a = 0; D.forEach(function (d) { d.a0 = a; a += d.deger / T * 2 * Math.PI; d.a1 = a; d.am = (d.a0 + d.a1) / 2; d.pay = d.deger / T; });
      var halka = function (cx, cy, R) {
        var g = B.sv('g', null), w = R * 0.3, ri = R - w - R * 0.1, wi = R * 0.07;
        D.forEach(function (d, i) { var p = B.sv('path', { d: pfYay(cx, cy, R - w, R, d.a0, d.a1), class: 'pf-pv-d' + (d.alacak ? ' pf-pv-al' : ''), fill: pfRenk(d.bi), 'data-pfd': String(i) }); p.addEventListener('click', sec(i)); p.appendChild(B.sv('title', null, d.ad + ' ' + pfYz(d.pay, 1))); g.appendChild(p); });
        (pf.basamaklar || []).forEach(function (b, bi) { var X = D.filter(function (d) { return d.bi === bi; }); if (!X.length) return; g.appendChild(B.sv('path', { d: pfYay(cx, cy, ri - wi, ri, X[0].a0, X[X.length - 1].a1), class: 'pf-pv-v', fill: PF_VADE_RENK[b.tur] || PF_VADE_RENK.uzun })); });
        g.appendChild(B.sv('text', { class: 'pf-pv-top num', x: cx, y: cy + R * 0.02, 'text-anchor': 'middle' }, mkK(T)));
        g.appendChild(B.sv('text', { class: 'pf-pv-alt', x: cx, y: cy + R * 0.2, 'text-anchor': 'middle' }, 'portföy'));
        return g;
      };
      // vade özeti (iç halka) ve basamak başına gerçek pay / hedef
      var vd = {}; (pf.basamaklar || []).forEach(function (b) { var t = b.tur || 'uzun'; vd[t] = (vd[t] || 0) + (b.deger || 0); });
      var vadeS = ['kısa', 'orta', 'uzun'].filter(function (t) { return vd[t] > 0.5; }).map(function (t) { var i = h('i', { class: 'pf-nokta pf-pv-vn', 'aria-hidden': 'true' }); i.style.background = PF_VADE_RENK[t]; return h('span', { class: 'pf-pv-cip' }, i, ' ' + PF_TUR[t] + ' vade ', h('b', { class: 'num' }, pfYz(vd[t] / T)), ' · ' + mkK(vd[t])); });
      var basS = (pf.basamaklar || []).map(function (b, bi) { return h('span', { class: 'pf-pv-cip' + (b.asim ? ' pf-pv-asim' : '') }, pfNokta(bi), ' ' + b.ad + ' ', h('b', { class: 'num' }, pfYz(b.oran)), h('small', null, ' hedef ' + pfYz(pfHg(b)))); });
      // geniş ekran: halka ortada, etiketler kendi tarafında, çizgiyle bağlı; küçük dilimler (%1,5 altı) tarafının "Küçük kalemler" etiketinde
      var W = 1000, R = 150, cx = W / 2, sat = 25, yan = { sag: [], sol: [] }, kucuk = { sag: [], sol: [] };
      D.forEach(function (d, i) { d.i = i; d.t = Math.sin(d.am) >= 0 ? 'sag' : 'sol'; (d.pay >= 0.015 ? yan : kucuk)[d.t].push(d); });
      var etiket = function (d) { d.satir = [d.ad, mkK(d.deger), [d.yer, d.vade ? 'vade ' + d.vade : ''].filter(Boolean).join(' · ')].filter(Boolean); d.yuk = d.satir.length * sat + 16; return d; };
      yan.sag.forEach(etiket); yan.sol.forEach(etiket);
      ['sag', 'sol'].forEach(function (t) {
        var K = kucuk[t]; if (!K.length) return;
        var top = K.reduce(function (x, d) { return x + d.deger; }, 0), adl = K.map(function (d) { return d.ad; });
        var g = { i: K[0].i, bi: K[0].bi, alacak: false, am: K.reduce(function (x, d) { return x + d.am; }, 0) / K.length, pay: top / T, kume: K, satir: ['Küçük kalemler', mkK(top), adl.length > 3 ? adl.slice(0, 3).join(', ') + ' +' + (adl.length - 3) : adl.join(', ')] };
        g.yuk = g.satir.length * sat + 16; yan[t].push(g);
      });
      var yer = function (L) {
        L.sort(function (x, y) { return Math.cos(y.am) - Math.cos(x.am); });
        L.forEach(function (d) { d.ist = -Math.cos(d.am) * (R + 40) - d.yuk / 2; });
        var y = -Infinity; L.forEach(function (d) { d.y = Math.max(d.ist, y); y = d.y + d.yuk; });   // aşağı it
        var kay = L.reduce(function (t, d) { return t + (d.y - d.ist); }, 0) / Math.max(1, L.length); L.forEach(function (d) { d.y -= kay; });   // yığını istenen yerlerin ortasına al
        y = -Infinity; L.forEach(function (d) { d.y = Math.max(d.y, y); y = d.y + d.yuk; });
        return L.length ? { ust: L[0].y, alt: y } : { ust: 0, alt: 0 };
      };
      var s1 = yer(yan.sag), s2 = yer(yan.sol), ust = Math.min(-R - 20, s1.ust, s2.ust), alt = Math.max(R + 20, s1.alt, s2.alt), Hh = Math.ceil(alt - ust + 20), cy = -ust + 10;
      var svg = B.sv('svg', { class: 'pf-pv-genis', viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': 'Portföy dağılımı' });
      svg.appendChild(halka(cx, cy, R));
      [['sag', 1], ['sol', -1]].forEach(function (t) {
        yan[t[0]].forEach(function (d) {
          var yo = cy + d.y + d.yuk / 2 - 8, x0 = cx + (R + 2) * Math.sin(d.am), y0 = cy - (R + 2) * Math.cos(d.am), xe = cx + t[1] * (R + 46), xt = cx + t[1] * (R + 78);
          var c = B.sv('polyline', { class: 'pf-pv-cz', points: [B.yuvarla(x0), B.yuvarla(y0), B.yuvarla(xe), B.yuvarla(yo), B.yuvarla(xt - t[1] * 10), B.yuvarla(yo)].join(' '), stroke: d.kume ? '#8792A2' : pfRenk(d.bi), 'data-pfd': d.kume ? null : String(d.i) }); svg.appendChild(c);
          svg.appendChild(B.sv('rect', { x: t[1] > 0 ? xt - 6 : xt + 2, y: B.yuvarla(cy + d.y), width: 4, height: d.yuk - 16, fill: d.kume ? '#8792A2' : pfRenk(d.bi), class: d.alacak ? 'pf-pv-al' : null }));
          var an = t[1] > 0 ? 'start' : 'end', x = t[1] > 0 ? xt + 8 : xt - 8;
          d.satir.forEach(function (m, j) { svg.appendChild(B.sv('text', { class: j === 0 ? 'pf-pv-e1' : j === 1 ? 'pf-pv-e2 num' : 'pf-pv-e3', x: x, y: B.yuvarla(cy + d.y + 20 + j * sat), 'text-anchor': an }, m)); });
          svg.appendChild(B.sv('text', { class: 'pf-pv-e1 num', x: t[1] > 0 ? W - 6 : 6, y: B.yuvarla(cy + d.y + 20), 'text-anchor': t[1] > 0 ? 'end' : 'start' }, pfYz(d.pay, 1)));
        });
      });
      // dar ekran: halka, altında aynı sırada liste
      var dar = B.sv('svg', { class: 'pf-pv-dar', viewBox: '0 0 340 340', role: 'img', 'aria-label': 'Portföy dağılımı' }); dar.appendChild(halka(170, 170, 160));
      var liste = h('div', { class: 'pf-pv-liste' }, D.map(function (d) {
        var n = h('i', { class: 'pf-nokta' + (d.alacak ? ' pf-pv-al' : ''), 'aria-hidden': 'true' }); n.style.background = pfRenk(d.bi);
        var r = h('button', { class: 'pf-pv-sat', 'data-pfd': String(d.i), onclick: sec(d.i) }, n, h('span', { class: 'pf-pv-sad' }, h('b', null, d.ad), h('small', null, [d.yer, d.vade ? 'vade ' + d.vade : ''].filter(Boolean).join(' · '))), h('span', { class: 'pf-pv-sdeg' }, h('b', { class: 'num' }, pfYz(d.pay, 1)), h('small', { class: 'num' }, mkK(d.deger))));
        return r;
      }));
      // kuruma göre: eldeki kalemler yerine göre; alacak ayrı
      var ku = {}; D.forEach(function (d) { (d.e.kalem || []).forEach(function (k) { var y = k.alacak || k.sinif === 'Alacak' ? 'Alacak' : (k.yer || 'Öteki'); ku[y] = (ku[y] || 0) + k.deger; }); });
      var KL = Object.keys(ku).map(function (k) { return [k, ku[k]]; }).sort(function (x, y) { return y[1] - x[1]; }), ilk = KL.filter(function (x) { return x[0] !== 'Alacak' && x[0] !== 'Öteki'; }).slice(0, 3), ilkA = ilk.map(function (x) { return x[0]; });
      var oteki = KL.filter(function (x) { return ilkA.indexOf(x[0]) < 0; }).reduce(function (t, x) { return t + x[1]; }, 0); if (oteki >= 0.5) ilk.push(['Öteki', oteki]);
      var kurum = h('div', { class: 'pf-pv-kurum' }, ilk.map(function (x) { return h('div', { class: 'pf-pv-ku' }, h('span', null, x[0]), h('b', { class: 'num' }, pfYz(x[1] / T)), h('small', { class: 'num' }, mkK(x[1]))); }));
      var alVar = D.some(function (d) { return d.alacak; });
      pv = h('section', { class: 'pn-panel pf-pv' }, h('div', { class: 'pf-ust' }, h('div', { class: 'pn-et' }, 'DAĞILIM'), h('div', { class: 'pn-alt1' }, 'bugün elde ve alacakta olan')),
        h('div', { class: 'pf-pv-ciper' }, basS), h('div', { class: 'pf-pv-ciper' }, vadeS), svg, dar, liste,
        h('div', { class: 'pn-et pf-pv-ket' }, 'KURUMA GÖRE'), kurum,
        h('div', { class: 'pn-not' }, (alVar ? 'Soluk dilimler alacaktır (henüz elde değil), kendi cinsinin basamağında sayılır. ' : '') + 'İç halka vadeyi gösterir. Kuruma göre kutularda Öteki: alacaklar ve öteki kurumlar. Dokunduğunuz dilim öne çıkar.'));
      return pv;
    }
    function portfoy(H, pf) {
      var B0 = pf.basamaklar || [], kur = !B.kurum(), dur = pf.durum === 'kaydır' ? ['◆', 'kaydırma gerekiyor'] : ['✓', 'hedefte'];
      var cub = h('div', { class: 'pf-yigin', role: 'img', 'aria-label': 'Hedef oranlar: ' + B0.map(function (b) { return b.sira + '. ' + b.ad + ' ' + pfYz(b.hedef); }).join(', ') });
      var adl = h('div', { class: 'pf-yigin-ad' });
      B0.forEach(function (b, i) { var s = h('span', { class: 'pf-dilim' }, b.sira + ' · ' + pfYz(b.hedef)); s.style.flexGrow = String(Math.max(0.0001, b.hedef)); s.style.background = pfRenk(i); cub.appendChild(s); var a = h('span', null, b.ad); a.style.flexGrow = String(Math.max(0.0001, b.hedef)); adl.appendChild(a); });
      var tr = pf.tarih || {}, tarihler = [tr.karar ? 'Karar ' + pfTarih(tr.karar) : '', tr.kurulus ? 'kuruluş ' + pfTarih(tr.kurulus) : '', tr.gozden ? 'gözden geçirme ' + pfGozden(tr.gozden) : ''].filter(Boolean).join(' · ');
      var bas = h('section', { class: 'pn-panel pf-bas' }, h('div', { class: 'pf-ust' }, h('div', { class: 'pn-et' }, 'PORTFÖY BASAMAKLARI'), B.rozet(dur[0], dur[1])),
        h('div', { class: 'pn-buyuk num' }, mkK(pf.toplam)), h('p', { class: 'pf-acik' }, 'Basamaklardaki varlık: kısa vade, ziynet ve alacaklardan basamağa bağlananlar. BES, araç ve mülk bu portföyün dışında.' + (sayi(pf.tumu) && Math.abs(pf.tumu - pf.toplam) >= 0.5 ? ' Basamaksız varlık yüzdelere girmez, altta ayrı görünür.' : '')),
        B0.length ? cub : null, B0.length ? adl : null, tarihler ? h('div', { class: 'pn-not' }, tarihler) : null,
        kur ? h('div', { class: 'pf-dugmeler' }, h('button', { class: 'pn-btn', onclick: pfGit('duzen') }, 'Basamakları düzenle'), h('button', { class: 'pn-btn', onclick: pfGit('liste') }, 'Enstrüman listesi')) : null);
      var kartlar = B0.map(function (b, i) {
        var hg = pfHg(b), ust = Math.max(hg * 2, (b.oran || 0) * 1.1, 0.05), olc = h('div', { class: 'km-olcek pf-olcek' }), d = h('i', { class: 'km-dolu' }), c = h('b', { class: 'km-cent' });
        d.style.width = Math.min(100, (b.oran || 0) / ust * 100) + '%'; d.style.background = pfRenk(i); c.style.left = 'calc(' + Math.min(100, hg / ust * 100) + '% - 1px)'; olc.appendChild(d); olc.appendChild(c);
        olc.setAttribute('role', 'img'); olc.setAttribute('aria-label', 'bugün ' + pfYz(b.oran, 1) + ', hedef ' + pfYz(hg));
        var rz = b.masrafBasamak ? ['●', 'masraf basamağı'] : b.asim ? ['◆', (b.fark > 0 ? 'fazla ' : 'eksik ') + kisaTL(Math.abs(b.fark))] : ['✓', 'hedefte'];
        var ens = (b.enstrumanlar || []).filter(function (e) { return Math.abs(e.deger) >= 0.5; }).sort(function (x, y) { return y.deger - x.deger; }).map(function (e) { return sbSatir(e.ad, pfYer(e) || null, mkK(e.deger)); });
        return h('section', { class: 'pn-panel pf-kart' + (b.asim ? ' pf-asim' : '') }, h('div', { class: 'pf-ust' }, h('div', null, h('div', { class: 'pn-et' }, pfNokta(i), ' ' + b.sira + '. BASAMAK'), h('h2', { class: 'pf-ad' }, b.ad)),
          h('div', { class: 'pf-hedef' }, h('b', { class: 'num' }, pfYz(hg)), h('small', null, b.masrafBasamak ? 'hedef · ' + ((pf.masraf && pf.masraf.hedefAy) || 12) + ' ay' : sayi(b.otekiPay) ? 'hedef · kalanın ' + pfYz(b.otekiPay) : 'hedef'))),
          h('div', { class: 'pf-cipler' }, h('span', { class: 'pf-cip' }, (PF_TUR[b.tur] || b.tur || '—') + ' vade'), sayi(b.vade) ? h('span', { class: 'pf-cip' }, 'vade ' + b.vade + ' gün') : null), h('div', { class: 'pn-alt1' }, pfSiraAd(b.masraf)),
          h('div', { class: 'pf-deger' }, h('div', { class: 'pn-buyuk num' }, mkK(b.deger)), B.rozet(rz[0], rz[1])), olc, h('div', { class: 'pn-not' }, pfFarkMetni(b)), pfMasrafAy(pf, b, i),
          ens.length ? h('div', { class: 'rp-ic' }, ens) : h('div', { class: 'pn-not' }, 'Bu basamakta henüz varlık yok.'));
      });
      var bs = pf.basamaksiz || {}, dolu = function (e) { return Math.abs(e.deger) >= 0.5; }, bsl = (bs.enstrumanlar || []).filter(dolu).map(function (e) { return sbSatir(e.ad, (pfYer(e) ? pfYer(e) + ' · ' : '') + 'listede, basamağı yok', mkK(e.deger)); })
        .concat((bs.eslesmeyen || []).filter(dolu).map(function (k) { return sbSatir(k.ad, (k.yer ? k.yer + ' · ' : '') + 'listede eşi yok', mkK(k.deger)); }));
      var pBs = h('section', { class: 'pn-panel pf-kart' }, h('div', { class: 'pf-ust' }, h('h2', { class: 'pf-ad' }, 'Basamaksız'), B.rozet(bsl.length ? '◆' : '✓', bsl.length ? mkK(bs.deger) : 'yok')),
        bsl.length ? [h('p', { class: 'pf-acik' }, 'Kesinleşmemiş varlık burada izlenir: yüzdelere ve hedeflere girmez. Basamağa almak için Enstrüman listesinden basamak seçin; eşi olmayan için yeni enstrüman ekleyin.' + (sayi(pf.tumu) ? ' Basamaklarla birlikte toplam ' + mkK(pf.tumu) + '.' : '')), h('div', { class: 'rp-ic' }, bsl)]
          : h('p', { class: 'pf-acik' }, 'Eldeki her varlık listedeki bir enstrümanla ve onun basamağıyla eşleşti. Eşleşmeyen çıkarsa burada görünür.'));
      var sira = B0.filter(function (b) { return b.masraf; }).map(function (b) { return b.sira + '.'; }), dok = B0.filter(function (b) { return b.dokunulmaz; });
      var kural = [['Masraf sırası', sira.length ? 'Basamak sırasıyla: önce ' + sira.join(', sonra ') + ' basamak bozulur.' : 'Bozulacak basamak yok.']]
        .concat(dok.length ? [['Dokunulmaz', dok.map(function (b) { return b.sira + '. basamak'; }).join(', ') + (sayi(dok[0].vade) && dok.length === 1 ? ' vadesine kadar durur.' : ' vadesine kadar durur.')]] : [])
        .concat((pf.kurallar || []).map(function (x) { var j = String(x).indexOf(':'); return j > 0 ? [x.slice(0, j).trim(), x.slice(j + 1).trim()] : ['', x]; }));
      var pK = B.panel('pf-kural', 'Kurallar', 'sahibin kararları', [h('div', { class: 'pf-kurallar' }, kural.map(function (k) { return h('div', { class: 'pf-kr' }, h('b', null, k[0]), h('span', null, k[1])); })),
        h('div', { class: 'pn-not' }, 'Beyaz çizgi hedefi gösterir. Bir basamak hedefinden ' + String(pf.sapma).replace('.', ',') + ' puandan fazla saparsa kartı sararır ve kaç TL kaydırılacağı yazılır.')].concat((pf.notlar || []).map(function (t) { return h('div', { class: 'pn-not' }, t); })));
      var bekN = durum.pfBek ? h('div', { class: 'pn-not pf-bek', role: 'status' }, 'Kaydedildi. Adlar ve oranlar yeni; tutarlar birkaç dakika içinde yeniden hesaplanır.') : null;
      return h('div', { class: 'pf' }, bekN, pfPasta(pf), bas, kartlar, pBs, pK);
    }
    // ---------------------------------------------------------------- düzenleme (yerel taslak; Kaydet sunucuya portfoyKaydet ile gider)
    function pfTaslak(pf) {
      var es0 = {}; (pf.basamaklar || []).forEach(function (b) { es0[b.ad] = []; });
      (pf.katalog || []).forEach(function (e) { if (e.basamak && es0[e.basamak]) es0[e.basamak].push(e.ad); });
      return { basamaklar: (pf.basamaklar || []).map(function (b) { return { eski: b.ad, ad: b.ad, tur: b.tur || 'kısa', vade: sayi(b.vade) ? b.vade : '', hedef: Math.round(b.hedef * 1000) / 10, dokunulmaz: !!b.dokunulmaz, enstrumanlar: es0[b.ad].slice() }; }),
        sapma: pf.sapma, gozden: (pf.tarih || {}).gozden || '' };
    }
    function pfSayiKutu(deger, adim, enAz, enCok, yaz, etiket, onEk) {
      var inp = h('input', { class: 'pf-sayi num', type: 'number', inputmode: 'decimal', step: String(adim), min: String(enAz), max: String(enCok), value: String(deger === '' ? '' : deger), 'aria-label': etiket });
      inp.onchange = function () { var v = inp.value === '' ? '' : Number(inp.value); yaz(v); };
      var art = function (k) { return function () { var v = Number(inp.value) || 0; v = Math.min(enCok, Math.max(enAz, Math.round((v + k * adim) * 10) / 10)); inp.value = String(v); yaz(v); }; };
      return h('div', { class: 'pf-arti' }, h('button', { class: 'pn-btn pf-pm', 'aria-label': etiket + ' azalt', onclick: art(-1) }, '−'), onEk ? h('span', { class: 'pf-on' }, onEk) : null, inp, h('button', { class: 'pn-btn pf-pm', 'aria-label': etiket + ' artır', onclick: art(1) }, '+'));
    }
    function pfDuzen(H, pf) {
      var T = durum.pfT || (durum.pfT = pfTaslak(pf)), yeniden = function () { ciz('yatirim', true); };
      var katalog = (pf.katalog || []).map(function (e) { return e.ad; });
      var top = Math.round(T.basamaklar.reduce(function (t, b) { return t + (Number(b.hedef) || 0); }, 0) * 10) / 10;
      var kartlar = T.basamaklar.map(function (b, i) {
        var tas = function (k) { return function () { var L = T.basamaklar, j = i + k; if (j < 0 || j >= L.length) return; var x = L[i]; L[i] = L[j]; L[j] = x; yeniden(); }; };
        var ad = h('input', { class: 'pf-metin', type: 'text', maxlength: '60', value: b.ad, 'aria-label': (i + 1) + '. basamağın adı' }); ad.onchange = function () { b.ad = ad.value.trim(); };
        var dk = h('input', { type: 'checkbox', class: 'pf-anahtar', 'aria-label': 'Dokunulmaz' }); dk.checked = !!b.dokunulmaz; dk.onchange = function () { b.dokunulmaz = dk.checked; };
        var cip = b.enstrumanlar.map(function (e) { return h('button', { class: 'pf-cip pf-cip-x', 'aria-label': e + ' çıkar', onclick: function () { b.enstrumanlar = b.enstrumanlar.filter(function (x) { return x !== e; }); yeniden(); } }, e, h('span', { class: 'pf-x', 'aria-hidden': 'true' }, '×')); });
        var secici = durum.pfSec === i ? h('div', { class: 'pf-secici' }, katalog.filter(function (e) { return b.enstrumanlar.indexOf(e) < 0; }).map(function (e) {
          var baska = T.basamaklar.filter(function (x) { return x !== b && x.enstrumanlar.indexOf(e) >= 0; })[0];
          return h('button', { class: 'pf-cip', onclick: function () { if (baska) baska.enstrumanlar = baska.enstrumanlar.filter(function (x) { return x !== e; }); b.enstrumanlar.push(e); yeniden(); } }, e, baska ? h('small', null, ' (' + baska.ad + ')') : null);
        }), h('button', { class: 'pf-cip pf-cip-yeni', onclick: function () { durum.pfSec = null; yeniden(); } }, 'Kapat')) : null;
        return h('section', { class: 'pn-panel pf-kart' }, h('div', { class: 'pf-ust' }, h('div', { class: 'pn-et' }, pfNokta(i), ' ' + (i + 1) + '. BASAMAK'),
          h('div', { class: 'pf-oklar' }, h('button', { class: 'pn-btn pf-pm', 'aria-label': 'yukarı taşı', disabled: i === 0, onclick: tas(-1) }, '↑'), h('button', { class: 'pn-btn pf-pm', 'aria-label': 'aşağı taşı', disabled: i === T.basamaklar.length - 1, onclick: tas(1) }, '↓'))),
          ad,
          h('div', { class: 'pf-satir' }, h('span', null, 'Hedef oran'), pfSayiKutu(b.hedef, 1, 0, 100, function (v) { b.hedef = v; ciz('yatirim', true); }, 'Hedef oran', '%')),
          h('div', { class: 'pf-satir pf-dik' }, h('span', null, 'Basamak türü'), seg([['kısa', 'Kısa'], ['orta', 'Orta'], ['uzun', 'Uzun']], b.tur, function (t) { b.tur = t; yeniden(); }, 'pf-seg')),
          h('div', { class: 'pf-satir' }, h('span', null, 'Vade günü'), pfSayiKutu(b.vade, 1, 0, 36500, function (v) { b.vade = v; }, 'Vade günü')),
          h('label', { class: 'pf-satir' }, h('span', null, 'Dokunulmaz', h('small', null, 'Masraf için bozulmaz, pist ayına girmez')), dk),
          h('div', { class: 'pf-satir pf-dik' }, h('span', null, 'Enstrümanlar'), h('div', { class: 'pf-cipler' }, cip, durum.pfSec === i ? null : h('button', { class: 'pf-cip pf-cip-yeni', onclick: function () { durum.pfSec = i; yeniden(); } }, '+ Listeden seç')), secici),
          T.basamaklar.length > 1 ? h('button', { class: 'pf-sil', onclick: function () { T.basamaklar.splice(i, 1); durum.pfSec = null; yeniden(); } }, 'Bu basamağı kaldır') : null);
      });
      var gz = h('input', { class: 'pf-metin pf-tarih', type: 'date', value: T.gozden || '', 'aria-label': 'Gözden geçirme günü' }); gz.onchange = function () { T.gozden = gz.value; };
      var kaydet = function () {
        if (Math.abs(top - 100) > 0.05) { K.toast('Toplam oran %' + String(top).replace('.', ',') + ': 100 olmalı'); return; }
        if (!B.izin()) { B.ac(); return; }
        if (durum.pfKayit) return;
        var d = { basamaklar: T.basamaklar.map(function (b) { return { ad: b.ad, tur: b.tur, vade: b.vade === '' ? '' : Number(b.vade), hedef: Number(b.hedef), dokunulmaz: !!b.dokunulmaz, enstrumanlar: b.enstrumanlar.slice() }; }), sapma: Number(T.sapma), gozden: T.gozden || '' };
        durum.pfKayit = true; yeniden();
        K.api('portfoyKaydet', d).then(function (r) {
          durum.pfKayit = false; if (r && r.kuru) { K.toast('Sunucu kuru çalışıyor: yazılmadı'); yeniden(); return; }
          if (r && r.degisti) durum.pfBek = { z: Date.now(), d: d, eski: T.basamaklar.map(function (b) { return b.eski || ''; }), ens: (durum.pfBek && durum.pfBek.ens) || [] };   // 2.37: kaydedilen hemen görünür, sunucu yetişene dek
          durum.pf = null; durum.pfT = null; K.toast(r && r.degisti ? 'Kaydedildi' : 'Değişiklik yok'); ciz('yatirim'); if (r && r.degisti) pfTazelePlanla();
        }, function (e) { durum.pfKayit = false; yeniden(); K.toast(K.hataMetni(e)); });
      };
      var alt = h('section', { class: 'pn-panel pf-kart' },
        h('div', { class: 'pf-satir' }, h('span', null, 'Toplam oran'), B.rozet(Math.abs(top - 100) <= 0.05 ? '✓' : '▲', '%' + String(top).replace('.', ','))),
        h('div', { class: 'pf-satir' }, h('span', null, 'Sapma uyarısı (puan)'), pfSayiKutu(T.sapma, 0.5, 0.5, 50, function (v) { T.sapma = v; }, 'Sapma uyarısı')),
        h('label', { class: 'pf-satir' }, h('span', null, 'Gözden geçirme'), gz));
      return h('div', { class: 'pf' }, h('button', { class: 'pn-cip-btn rp-cd-sus', onclick: pfGit(null) }, '‹ Portföy'),
        h('section', { class: 'pn-panel pf-bas' }, h('h2', { class: 'pf-ad' }, 'Basamakları düzenle'), h('p', { class: 'pf-acik' }, 'Basamak sırası masrafta bozma sırasıdır. Oklarla yeri değişir.')),
        kartlar, h('button', { class: 'pn-btn pf-genis', onclick: function () { T.basamaklar.push({ ad: (T.basamaklar.length + 1) + '. basamak', tur: 'kısa', vade: '', hedef: 0, dokunulmaz: false, enstrumanlar: [] }); yeniden(); } }, '+ Alta yeni basamak ekle'),
        h('div', { class: 'pn-not' }, 'Basamak sayısında sınır yok; yeni basamak en alta eklenir, okla yukarı taşınır.'), alt,
        h('button', { class: 'pn-btn pf-genis pf-birincil', onclick: kaydet, disabled: !!durum.pfKayit, 'aria-busy': durum.pfKayit ? 'true' : 'false' }, durum.pfKayit ? 'Kaydediliyor…' : B.izin() ? 'Kaydet' : 'Şifreyle aç ve kaydet'), h('button', { class: 'pn-btn pf-genis', onclick: pfGit(null), disabled: !!durum.pfKayit }, 'Vazgeç'),
        h('div', { class: 'pn-not' }, 'Toplam 100 olmadan kaydedilmez. Kaydedince hedefler ve uyarılar yeni değerlere göre hesaplanır; eski değerler olay günlüğünde kalır.'));
    }
    // ---------------------------------------------------------------- enstrüman listesi ve formu
    var PF_ES_TUR = [['fon', 'Fon kodu', 'fon:'], ['sinif', 'Varlık sınıfı', 'sınıf:'], ['birim', 'Birim', 'birim:'], ['alacak', 'Alacak birimi', 'alacak:'], ['ad', 'Varlık adı', 'ad:'], ['elle', 'Elle', '']];
    function pfEsCoz(s) { s = String(s || '').trim(); if (/[&|]/.test(s)) return { t: 'elle', v: s }; for (var i = 0; i < PF_ES_TUR.length - 1; i++) { var r = new RegExp('^' + PF_ES_TUR[i][2].replace(':', '\\s*:'), 'i'); if (r.test(s) || (PF_ES_TUR[i][0] === 'sinif' && /^s[ıi]n[ıi]f\s*:/i.test(s))) return { t: PF_ES_TUR[i][0], v: s.slice(s.indexOf(':') + 1).trim() }; } return { t: 'elle', v: s }; }
    function pfListe(H, pf) {
      var bAd = {}; (pf.basamaklar || []).forEach(function (b, i) { bAd[b.ad] = { i: i, sira: b.sira }; });
      if (durum.pfE) return pfForm(pf, bAd);
      var gruplar = [], G = {}; (pf.katalog || []).forEach(function (e) { var g = e.grup || 'Diğer'; if (!G[g]) { G[g] = []; gruplar.push(g); } G[g].push(e); });
      var kur = !B.kurum();
      var bolumler = gruplar.map(function (g) {
        return h('div', null, h('div', { class: 'pf-grup' }, g), h('section', { class: 'pn-panel pf-liste' }, G[g].map(function (e) {
          var b = e.basamak && bAd[e.basamak], pil = b ? h('span', { class: 'pf-pil' }, pfNokta(b.i), ' ' + b.sira + '. basamak') : h('span', { class: 'pf-pil pf-pil-yok' }, 'basamağı yok');
          var el = h('div', { class: 'pf-es' }, h('div', { class: 'pf-es-a' }, h('b', null, e.ad), h('small', null, [e.aciklama, Math.abs(e.elde) >= 0.5 ? 'elde var' : 'elde yok'].filter(Boolean).join(' · ') + (e.gecerli ? '' : ' · eşleme tanınmadı'))), pil);
          return kur ? B.tik(el, function () { durum.pfE = { eski: e.ad, ad: e.ad, grup: e.grup, aciklama: e.aciklama || '', basamak: e.basamak || '', esleme: e.esleme || '' }; ciz('yatirim'); }) : el;
        })));
      });
      return h('div', { class: 'pf' }, h('button', { class: 'pn-cip-btn rp-cd-sus', onclick: pfGit(null) }, '‹ Portföy'),
        h('section', { class: 'pn-panel pf-bas' }, h('h2', { class: 'pf-ad' }, 'Enstrüman listesi'), h('p', { class: 'pf-acik' }, 'İhtimal dahilindeki her şey buraya eklenir. Basamağı seçilen enstrüman portföyde sayılır; eldeki varlıklar bu listeyle eşleşir.')),
        bolumler.length ? bolumler : h('div', { class: 'pn-bos' }, 'Liste boş.'),
        kur ? h('button', { class: 'pn-btn pf-genis pf-birincil', onclick: function () { durum.pfE = { eski: '', ad: '', grup: '', aciklama: '', basamak: '', esleme: 'fon:' }; ciz('yatirim'); } }, '+ Yeni enstrüman ekle') : null,
        h('div', { class: 'pn-not' }, 'Basamağı olmayan enstrüman Portföy ekranında “Basamaksız” kartında görünür; yüzdelere girmez.'));
    }
    function pfForm(pf, bAd) {
      var E = durum.pfE, ec = pfEsCoz(E.esleme), alan = function (et, k, ipucu) { var i = h('input', { class: 'pf-metin', type: 'text', maxlength: k === 'aciklama' ? '120' : '60', value: E[k] || '', placeholder: ipucu || '', 'aria-label': et }); i.onchange = function () { E[k] = i.value.trim(); }; return h('label', { class: 'pf-satir pf-dik' }, h('span', null, et), i); };
      var deg = h('input', { class: 'pf-metin', type: 'text', maxlength: '200', value: ec.v, 'aria-label': 'Eşleme değeri', placeholder: ec.t === 'fon' ? 'ör. KTV' : ec.t === 'sinif' ? 'ör. Katılım hesabı' : ec.t === 'birim' || ec.t === 'alacak' ? 'TRY, USD, EUR, GAU, XAG ya da maden' : ec.t === 'ad' ? 'varlık adının bir parçası' : 'fon:KOD | birim:USD & sınıf:Döviz' });
      var esYaz = function () { var t = PF_ES_TUR.filter(function (x) { return x[0] === ec.t; })[0]; E.esleme = (t ? t[2] : '') + deg.value.trim(); }; deg.onchange = esYaz;
      var bsec = h('select', { class: 'pf-metin', 'aria-label': 'Basamak' }, h('option', { value: '' }, 'Basamağı yok'), (pf.basamaklar || []).map(function (b) { var o = h('option', { value: b.ad }, b.sira + '. ' + b.ad); if (b.ad === E.basamak) o.selected = true; return o; }));
      bsec.onchange = function () { E.basamak = bsec.value; };
      var kaydet = function () {
        esYaz(); if (!E.ad) { K.toast('Ad boş'); return; } if (!B.izin()) { B.ac(); return; }
        if (durum.pfKayit) return; durum.pfKayit = true; ciz('yatirim', true);
        K.api('enstrumanYaz', { ad: E.ad, grup: E.grup, aciklama: E.aciklama, basamak: E.basamak, esleme: E.esleme, eskiAd: E.eski || '' }).then(function (r) {
          durum.pfKayit = false; if (r && r.kuru) { K.toast('Sunucu kuru çalışıyor: yazılmadı'); ciz('yatirim', true); return; }
          var B1 = durum.pfBek || (durum.pfBek = { z: Date.now(), d: null, eski: [], ens: [] }); B1.z = Date.now(); B1.ens.push({ eski: E.eski || '', ad: E.ad, grup: E.grup, aciklama: E.aciklama, basamak: E.basamak, esleme: E.esleme });
          var L = pf.katalog || (pf.katalog = []), x = E.eski ? L.filter(function (z) { return z.ad === E.eski; })[0] : null;
          if (!x) { x = { elde: 0, gecerli: true }; L.push(x); } x.ad = E.ad; x.grup = E.grup; x.aciklama = E.aciklama; x.basamak = E.basamak; x.esleme = E.esleme; x.gecerli = true;   // yerelde hemen; rakamlar sonraki özetle
          durum.pfE = null; K.toast('Kaydedildi'); ciz('yatirim'); pfTazelePlanla();
        }, function (e) { durum.pfKayit = false; ciz('yatirim', true); K.toast(K.hataMetni(e)); });
      };
      return h('div', { class: 'pf' }, h('button', { class: 'pn-cip-btn rp-cd-sus', onclick: function () { durum.pfE = null; ciz('yatirim'); } }, '‹ Enstrüman listesi'),
        h('section', { class: 'pn-panel pf-kart' }, h('h2', { class: 'pf-ad' }, E.eski ? E.eski : 'Yeni enstrüman'),
          alan('Ad', 'ad'), alan('Grup (listedeki başlık)', 'grup', 'ör. TL fonlar'), alan('Açıklama', 'aciklama', 'ör. Kısa vadeli katılım fonu'),
          h('label', { class: 'pf-satir pf-dik' }, h('span', null, 'Basamak'), bsec),
          h('div', { class: 'pf-satir pf-dik' }, h('span', null, 'Neyle eşleşir', h('small', null, 'Eldeki varlık satırı bu ölçüyle bu enstrümana bağlanır')),
            seg(PF_ES_TUR.map(function (x) { return [x[0], x[1]]; }), ec.t, function (t) { var v = deg.value; E.esleme = (PF_ES_TUR.filter(function (x) { return x[0] === t; })[0][2]) + (t === 'elle' ? E.esleme : v); ciz('yatirim', true); }, 'pf-seg pf-seg-cok'), deg),
          h('button', { class: 'pn-btn pf-genis pf-birincil', onclick: kaydet, disabled: !!durum.pfKayit, 'aria-busy': durum.pfKayit ? 'true' : 'false' }, durum.pfKayit ? 'Kaydediliyor…' : B.izin() ? 'Kaydet' : 'Şifreyle aç ve kaydet'),
          h('button', { class: 'pn-btn pf-genis', disabled: !!durum.pfKayit, onclick: function () { durum.pfE = null; ciz('yatirim'); } }, 'Vazgeç')));
    }
    function yatirim(H) {
      var Y0 = M.tablo(H.R, 'yatırım') || [], BS = M.tablo(H.R, 'bes') || [], ytop = function (k) { return topla(Y0, function (r) { return bitis(r[k]); }); };
      var bes = BS.filter(function (r) { return r['Sözleşme'] && !/^Toplam/i.test(String(r['Sözleşme'])); }), btop = function (k) { return topla(bes, function (r) { return bitis(r[k]); }); };
      // 2.33: açılış kartı (bir büyük sayı, tek cümle, altında dokununca ayrıntıya inen satırlar)
      var yD = ytop('Değer'), yM = ytop('Maliyet'), yF = ytop('Fark'), yK = ytop('Bu yıl kazanç'), cum = ['Yatırımların ', h('b', null, mkK(yD)), ' ediyor'].concat(yM ? [Math.round(yF / yM * 100) === 0 ? ', maliyetiyle hemen hemen aynı' : ', maliyetin ' + (yF >= 0 ? '%' + Math.round(yF / yM * 100) + ' üstünde' : '%' + Math.round(-yF / yM * 100) + ' altında')] : []).concat(sayi(yK) && Math.round(yK) ? ['; bu yıl satışlardan ', h('b', null, (yK > 0 ? '+' : '−') + mkK(Math.abs(yK))), yK > 0 ? ' kazanç' : ' kayıp'] : []).concat(['.']);
      var serit = acilis(cum, [
        { git: bolum('Yatırımlar'), et: 'Yatırım değeri', buyuk: tl(ytop('Değer')), alt1: 'maliyet ' + tl(ytop('Maliyet')) },
        { git: bolum('Yatırımlar'), et: 'Fark', buyuk: B.tlIsaret(ytop('Fark')), alt1: ytop('Maliyet') ? yz(ytop('Fark') / ytop('Maliyet'), true) + ' maliyete göre' : '' },
        { git: bolum('Yatırımlar'), et: 'Bu yıl kazanç', buyuk: B.tlIsaret(ytop('Bu yıl kazanç')), alt1: 'satışlarda FIFO ile; onay bekleyen ' + tl(ytop('Onay bekleyen kazanç')) },
        { git: 'bes', et: 'BES · bugün ayrılsam', buyuk: tl(btop('Ele geçen')), alt1: 'brüt ' + tl(btop('Brüt')) + ' · devlet katkısı ' + tl(btop('Devlet katkısı')) }]);
      var ysG = 0, ys = Y0.filter(function (r) { var bos = Math.abs(bitis(r['Değer'])) < 0.5 && Math.abs(bitis(r['Bu yıl kazanç'])) < 0.5 && Math.abs(bitis(r['Onay bekleyen kazanç'])) < 0.5; if (bos) ysG++; return !bos; }).map(function (r) { return { ad: String(r['Araç']), alt: [r['Tür'], r.Hesap].filter(Boolean).join(' · '), d: [B.miktar(r.Adet), bin(r.Maliyet), bin(r['Değer']), h('span', { class: r.Fark < 0 ? 'kirmizi' : 'tp' }, bin(r.Fark)), yz(r['Fark %'], true), bin(r['Bu yıl kazanç']), /^bakiye tuttu$/i.test(String(r['Doğrulama'] || '')) ? h('span', { class: 'tp', title: 'bakiye tuttu', 'aria-label': 'bakiye tuttu' }, '✓') : String(r['Doğrulama'] || '')], tam: [null, r.Maliyet, r['Değer'], r.Fark, null, r['Bu yıl kazanç']] }; });
      var tg = {}; Y0.forEach(function (r) { tg[r['Tür']] = (tg[r['Tür']] || 0) + bitis(r['Değer']); });
      var pY = B.panel('genis', 'Yatırımlar', BA(), [yatay(Object.keys(tg).filter(function (k) { return Math.abs(tg[k]) >= 0.5; }).map(function (k) { return { ad: k, v: tg[k] }; }).sort(function (a, b) { return b.v - a.v; }), function (v) { return bin(v) || '0'; }), matris({ bas: ['Araç', 'Adet', 'Maliyet', 'Değer', 'Fark', 'Fark %', 'Bu yıl kâr', 'Doğrulama'], sat: ys, etiket: 'Yatırımlar' }),
        h('div', { class: 'pn-not' }, 'Bu yıl kâr: bu yıl satılanların FIFO kârı (eldeki adet sıfır olsa da). ✓: hesap bakiyesi defterle tuttu.' + (ysG ? ' Bu yıl hareketi olmayan ' + ysG + ' boş araç listede yok.' : '') + (B.olcu() !== 'tl' ? ' Maliyet, değer ve fark TL tutarlarının bugünün ' + (B.olcu() === 'reel' ? 'TÜFE’siyle' : 'kuruyla') + ' karşılığıdır; ' + (B.olcu() === 'reel' ? 'reel' : B.olcu() === 'usd' ? 'dolar' : 'altın') + ' cinsinden getiriyi göstermez.' : ''))]);
      // 2.36 (sunucu 3.91): üç bölüm: Portföy (basamaklar; varsayılan), Kalemler (bugünkü tablo), Kazanç (bugünkü göstergeler)
      var pf = pfBekUygula(H.R.pf), sek = pf ? (durum.pfSek || 'portfoy') : 'kalem';
      if (pf && durum.pf === 'duzen' && !B.kurum()) return pfDuzen(H, pf);
      if (pf && durum.pf === 'liste') return pfListe(H, pf);
      var ust = pf ? seg([['portfoy', 'Portföy'], ['kalem', 'Kalemler'], ['kazanc', 'Kazanç']], sek, function (k) { durum.pfSek = k; ciz('yatirim'); }, 'pf-bolum') : null;
      return h('div', null, ust, sek === 'portfoy' ? portfoy(H, pf) : sek === 'kazanc' ? serit : pY);
    }
    /** 2.25: Mali › BES: sözleşme sözleşme bireysel emeklilik (maaş kesintisini ele veren "bu yıl katkı" izinsiz yok). */
    function bes(H) {
      var BS = M.tablo(H.R, 'bes') || [], bes = BS.filter(function (r) { return r['Sözleşme'] && !/^Toplam/i.test(String(r['Sözleşme'])); }), btop = function (k) { return topla(bes, function (r) { return bitis(r[k]); }); }, git = bolum('Bireysel emeklilik');
      // 2.33: açılış kartı (bir büyük sayı, tek cümle, altında dokununca ayrıntıya inen satırlar)
      var eg = btop('Ele geçen'), br = btop('Brüt'), cum = ['Bugün ayrılsan ', h('b', null, mkK(eg)), ' eline geçer; brüt birikim ', h('b', null, mkK(br)), br > eg ? ', ayrılınca ' + mkK(br - eg) + ' geri gider' : '', '.'];
      var serit = acilis(cum, [
        { git: git, et: 'Bugün ayrılsam ele geçen', buyuk: tl(btop('Ele geçen')), alt1: bes.length + ' sözleşme' },
        { git: git, et: 'Brüt birikim', buyuk: tl(btop('Brüt')), alt1: 'kesinti ' + tl(btop('Kesinti')) },
        { git: git, et: 'Devlet katkısı', buyuk: tl(btop('Devlet katkısı')), alt1: 'hak edilmemişi ayrılınca geri gider' },
        { git: git, et: 'Ayrılınca kaybedilen', buyuk: tl(Math.max(0, btop('Brüt') - btop('Ele geçen'))), alt1: 'brüt − ele geçen' }]);
      var bs = BS.map(function (r) { var top = /^Toplam/i.test(String(r['Sözleşme'] || '')); return { ad: String(r['Sözleşme'] || ''), alt: String(r['Kişi'] || ''), tip: top ? 'top' : '', d: [bin(r['Brüt']), bin(r['Devlet katkısı']), bin(r['Kesinti']), bitis(r['Brüt']) >= es(50) && Math.abs(bitis(r['Ele geçen'])) < es(50) ? '0' : bin(r['Ele geçen'])].concat(H.acik ? [] : [bin(r['Bu yıl katkı'])]).concat([sayi(r['Sonraki hak ediş']) ? B.tarihTam(r['Sonraki hak ediş']) : String(r['Sonraki hak ediş'] || '')]), tam: [r['Brüt'], r['Devlet katkısı'], r['Kesinti'], r['Ele geçen']].concat(H.acik ? [] : [r['Bu yıl katkı']]) }; });
      var kp = {}; bes.forEach(function (r) { var k = String(r['Kişi'] || '—'); kp[k] = kp[k] || { b: 0, e: 0 }; kp[k].b += bitis(r['Brüt']); kp[k].e += bitis(r['Ele geçen']); });
      var kB = grafikKutu('BES kişi kişi'), kv = Object.keys(kp).map(function (k) { return { ad: k, deg: [kp[k].e / bd(), Math.max(0, kp[k].b - kp[k].e) / bd()], top: kp[k].b / bd(), ip: [k, 'brüt ' + tl(kp[k].b), 'ele geçen ' + tl(kp[k].e)] }; });
      if (kv.length) B.kolonlar(kB, { H: 200, veri: kv, renk: [KR[6], '#3b4a5e'], etiket: function () { return null; } });
      var pB = B.panel('genis', 'Bireysel emeklilik', BA(), [kv.length ? kB : null, kv.length ? lejant([{ ad: 'ele geçen', renk: KR[6] }, { ad: 'ayrılınca kaybedilen', renk: '#3b4a5e' }]) : null,
        matris({ bas: ['Sözleşme', 'Brüt', 'Devlet katkısı', 'Kesinti', 'Ele geçen'].concat(H.acik ? [] : ['Bu yıl katkı']).concat(['Sonraki hak ediş']), sat: bs, etiket: 'BES' }),
        h('div', { class: 'pn-not' }, 'Ele geçen: bugün ayrılınca; brütten hak edilmemiş devlet katkısı ve kesinti düşülür.' + (H.acik ? ' “Bu yıl katkı” sütunu maaş kesintisini ele verdiği için yok.' : ''))]);
      return h('div', null, serit, pB);
    }

    // ================================================================ Mülkler (2.32; sahip 23.12: "sade ve en önemli bilgiden başlayıp hangi ayrıntıya gitmek istiyorsan")
    // Açılış: bütün mülklerin bugünkü değeri ve konan paranın bugün kaç ettiği (dört ölçüde bir cümle); mülk kartları; gayrimenkul payı; satılanlar.
    // Mülke dokununca değer, konan, fark ve konan paradan bugünkü değere basamaklar (evre evre, kur farkı); evreye dokununca kalemler, kaleme dokununca harcamaları.
    // Sayılar sunucunun ölçü sütunlarından: her ödeme kendi gününün kuru ve TÜFE'siyle, değer bugünün kuruyla. Konan = net maliyet (mülke konan − geri gelen + kur farkı).
    var MK_OL = ['tl', 'reel', 'usd', 'altin'], MK_AD = { tl: 'TL', reel: 'TL (2025 fiyatıyla)', usd: 'dolar', altin: 'gram' }, MK_BR = { tl: 'TL', reel: 'TL', usd: 'dolar', altin: 'gram' };
    var MK_ILE = { tl: 'TL ile', reel: 'enflasyondan arındırınca', usd: 'dolarla', altin: 'altınla' }, MK_ALT = { tl: 'TL', reel: 'TL, 2025 fiyatıyla', usd: 'dolar', altin: 'gram altın' };
    function mkVeri(H) {
      var c = durum.mkV; if (c && c.H === H) return c.L;
      var o = B.olcu(), L = M.mulkler(H).map(function (m) {
        var u = function (z) { return m.u[z] || m.u.tl; }, x = u(o), t = function (z, k) { return bitis(u(z).top[k]); };
        var dz = function (z) { return u(z).deger; }, mz = function (z) { return t(z, 'net maliyet'); }, sat = !sayi(m.u.tl.deger), tam = !sat && mz('tl') > 0.05 * dz('tl');
        return { ad: m.ad, sinif: m.sinif, y0: m.y0, ySat: m.ySat, satildi: sat, tam: tam, x: x, dz: dz, mz: mz, deg: sat ? 0 : bitis(dz(o)), mal: mz(o),
          konan: t(o, 'mülke konan'), geri: t(o, 'geri gelen'), kf: t(o, 'kur farkı'), gider: -t(o, 'bağlı gider'), gelir: t(o, 'bağlı gelir'),
          kat: function (z) { z = z || o; return tam && mz(z) > 0 && sayi(dz(z)) ? dz(z) / mz(z) : null; },
          donus: function (z) { z = z || o; var k = t(z, 'mülke konan') + t(z, 'kur farkı'); return sat && k > 0 ? t(z, 'geri gelen') / k : null; } };
      });
      durum.mkV = { H: H, L: L }; return L;
    }
    function mkSec(L) { return durum.mSec && L.some(function (m) { return m.ad === durum.mSec; }) ? durum.mSec : null; }
    function mkGit(s) { return function () { Object.assign(durum, { mSec: null, mEv: null, mKl: null, mTab: false, mYil: false }, s); var kap = document.getElementById('ek'); if (kap) kap.scrollTop = 0; ciz('mulk'); }; }
    /** 2.25: Mülk kademesinde her mülk bir sekme (Hepsi + elde olan mülkler; satılanlar açılışta). */
    function mulkSekme(H) {
      var L = mkVeri(H), E = L.filter(function (m) { return !m.satildi; }), sec = mkSec(L); if (E.length < 2) return null;
      return [{ ad: 'Hepsi', on: !sec, fn: mkGit({}) }].concat(E.map(function (m) { return { ad: m.ad, on: sec === m.ad, fn: mkGit({ mSec: m.ad }) }; }));
    }
    function mulk(H) {
      var L = mkVeri(H); if (!L.length) return B.panel('ml', 'Mülkler', null, h('div', { class: 'pn-bos' }, 'Mülk tablosu henüz gelmedi.'));
      var sec = mkSec(L), x = sec ? L.filter(function (m) { return m.ad === sec; })[0] : null;
      if (x && durum.mEv && x.x.evre.some(function (e) { return e.ad === durum.mEv; })) return mkEvre(H, x, durum.mEv);
      if (x) return mkDetay(H, x);
      return durum.mTab ? mkTablo(H, L) : mkAcilis(H, L);
    }
    /** İz: Mülkler › mülk › evre (sonuncusu bulunulan yer). */
    function mkIz(L) {
      return h('nav', { class: 'rp-mkiz', 'aria-label': 'Konum' }, L.map(function (z, i) {
        var son = i === L.length - 1;
        return [i ? h('span', { class: 'rp-mkiz-ok', 'aria-hidden': 'true' }, '›') : null, h('button', { class: 'pn-cip-btn' + (son ? ' on' : ''), 'aria-current': son ? 'page' : null, onclick: son ? null : z[1] }, z[0])];
      }));
    }
    /** Kısa tutar, gereksiz sıfırsız (14 mn, 4,59 mn, 1,2 mn). */
    function mkK(v) { return kisa(v).replace(/,00(?= mn)/, '').replace(/(,\d)0(?= mn)/, '$1'); }
    function kisaTL(v) {
      var a = Math.abs(v); if (!sayi(v)) return '';
      return a >= 1e6 ? eksi((v / 1e6).toLocaleString('tr-TR', { maximumFractionDigits: 2 })) + ' mn TL' : a >= 1e3 ? eksi(Math.round(v / 1e3).toLocaleString('tr-TR')) + ' bin TL' : eksi(Math.round(v).toLocaleString('tr-TR')) + ' TL';
    }
    /** "Konan her 100 TL bugün 181 TL ediyor; enflasyondan arındırınca 127, dolarla 92, altınla 58." kz(ölçü) → oran. */
    function mkYuz(on, kz, ara, son) {
      var o = B.olcu(), k = kz(o); if (k == null) return null;
      var dig = MK_OL.filter(function (z) { return z !== o && kz(z) != null; }).map(function (z) { return MK_ILE[z] + ' ' + Math.round(100 * kz(z)); });
      return h('p', { class: 'rp-cumle' }, on + ' her 100 ' + MK_AD[o] + ' ' + ara + ' ', h('b', null, Math.round(100 * k) + ' ' + MK_BR[o]), ' ' + son + (dig.length ? '; ' + dig.join(', ') : '') + '.');
    }
    function mkFark(k, cls) { return k == null ? null : h('div', { class: 'pn-orta num ' + (k >= 1 ? 'rp-yesil' : 'rp-kirmizi') + (cls ? ' ' + cls : '') }, yz(k - 1, true)); }
    function mkGelirAd(m) { return m.sinif === 'Ev' ? 'kira' : 'gelir'; }
    // ---------------------------------------------------------------- açılış
    function mkAcilis(H, L) {
      var o = B.olcu(), E = L.filter(function (m) { return !m.satildi; }).sort(function (a, b) { return b.deg - a.deg; }), S = L.filter(function (m) { return m.satildi; }), T = E.filter(function (m) { return m.tam; });
      var td = topla(E, function (m) { return m.deg; }), tm = topla(T, function (m) { return m.mal; });
      var kz = function (z) { var d = topla(T, function (m) { return bitis(m.dz(z)); }), mm = topla(T, function (m) { return m.mz(z); }); return mm > 0 ? d / mm : null; };
      var kart = h('section', { class: 'pn-panel rp-cd-kart' }, h('div', { class: 'pn-et' }, E.length + ' mülk · bugünkü değer'), h('div', { class: 'pn-buyuk num' }, tl(td)),
        h('div', { class: 'pn-alt1' }, (o !== 'tl' ? kisaTL(topla(E, function (m) { return bitis(m.dz('tl')); })) + ' · ' : '') + 'maliyeti kayıtlı ' + T.length + ' mülke konan ' + mkK(tm)),
        T.length ? mkYuz('Maliyeti kayıtlı mülklerde konan', kz, 'bugün', 'ediyor') : null);
      var kartlar = E.map(function (m) {
        var k = m.kat(), gel = m.gelir >= es(1000) ? ' · ' + mkGelirAd(m) + ' ' + mkK(m.gelir) : '';
        return B.tik(h('section', { class: 'pn-panel rp-cd-kart rp-dok rp-mk-k' }, h('div', { class: 'pn-et' }, [m.ad, m.sinif, m.y0 ? m.y0 + ' alımı' : ''].filter(Boolean).join(' · ')),
          h('div', { class: 'rp-mk-r' }, h('div', { class: 'pn-orta num' }, mkK(m.deg)), mkFark(k), h('span', { class: 'rp-mk-ok', 'aria-hidden': 'true' }, '›')),
          h('div', { class: 'pn-alt1' }, (m.tam ? 'konan ' + mkK(m.mal) : 'maliyet kaydı eksik') + gel)), mkGit({ mSec: m.ad }));
      });
      var sag = [mkPay(H), h('button', { class: 'rp-bag', onclick: mkGit({ mTab: true }) }, h('span', null, 'Hepsi bir tabloda: değer, konan, fark'), h('span', null, '›'))];
      if (S.length) sag.push(B.panel('mks', 'Satılanlar', 'satıştan gelen − konan', h('div', { class: 'rp-ic' }, S.map(function (m) {
        var f = -m.mal; return sbSatir(m.ad, [m.sinif, m.y0 && m.ySat && m.ySat !== m.y0 ? m.y0 + '–' + m.ySat : m.y0].filter(Boolean).join(' · '), B.tlIsaret(f), { cls: f >= 0 ? 'rp-yesil' : 'rp-kirmizi', tikla: mkGit({ mSec: m.ad }) });
      }))));
      return mIki([kart].concat(kartlar), sag);
    }
    /** Gayrimenkul payı (sunucu 3.87 km.konut; tutarlar olcuCevir'de seçili ölçüde): bugünkü pay, sıradaki hedef, hedefe inecek satış (satış parası servette kalırsa). */
    function mkPay(H) {
      var kp = (H.R.km || {}).konut; if (!kp || !sayi(kp.pay)) return null;
      var sn = kp.sonraki, HL = kp.hedefler || [], bar = h('div', { class: 'rp-mp', role: 'img', 'aria-label': 'Gayrimenkul payı ' + yz(kp.pay) + (sn ? ', hedef ' + yz(sn.oran) : '') }), b = h('i');
      b.style.width = Math.max(1, Math.min(100, 100 * kp.pay)) + '%'; bar.appendChild(b);
      if (sn) { var m = h('i', { class: 'rp-mp-h' }); m.style.left = (100 * sn.oran) + '%'; bar.appendChild(m); }
      return B.panel('mkp', 'Gayrimenkul payı', 'servetin içinde', [
        h('div', { class: 'rp-mk-r' }, h('div', { class: 'pn-buyuk num ' + (kp.asim ? 'sari' : 'rp-yesil') }, yz(kp.pay)), sn ? h('div', { class: 'pn-alt1' }, 'hedef en çok ' + yz(sn.oran) + ' · ' + String(sn.tarih).slice(0, 4) + ' sonu') : null), bar,
        sn ? h('p', { class: 'rp-cumle' }, sn.fark > 0 ? ['Hedefe inmek için yaklaşık ', h('b', null, mkK(sn.fark)), ' mülk satışı yeter (satış parası servette kalırsa).'] : 'Sıradaki hedefin altındasın.') : null,
        HL.length > 1 ? h('div', { class: 'rp-ic rp-bag-ic' }, HL.map(function (z) { return sbSatir(String(z.tarih).slice(0, 4) + ' sonu', 'en çok ' + yz(z.oran), z.fark > 0 ? mkK(z.fark) + ' satış' : 'tamam', {}); })) : null,
        h('button', { class: 'rp-bag', onclick: function () { K.git('katman'); } }, h('span', null, 'Servetin katmanları'), h('span', null, '›'))]);
    }
    // ---------------------------------------------------------------- hepsi bir tabloda
    function mkTablo(H, L) {
      var E = L.filter(function (m) { return !m.satildi; }).sort(function (a, b) { return b.deg - a.deg; }), S = L.filter(function (m) { return m.satildi; });
      var sat = function (m) { var k = m.kat(); return { ad: m.ad, alt: [m.sinif, m.y0 ? m.y0 + (m.satildi && m.ySat && m.ySat !== m.y0 ? '–' + m.ySat : '') : ''].filter(Boolean).join(' · '),
        d: [m.satildi ? '' : bin(m.deg), bin(m.mal), k != null ? yz(k - 1, true) : '', bin(m.gider), bin(m.gelir)], tam: [m.satildi ? null : m.deg, m.mal, null, m.gider, m.gelir], tikla: mkGit({ mSec: m.ad }) }; };
      var top = function (G, ad) { var f = function (k) { return topla(G, function (m) { return m[k]; }); }; return { ad: ad, tip: 'top', d: [bin(f('deg')), bin(f('mal')), '', bin(f('gider')), bin(f('gelir'))], tam: [f('deg'), f('mal'), null, f('gider'), f('gelir')] }; };
      var R = E.map(sat).concat([top(E, 'Toplam')]); if (S.length) R = R.concat([{ ad: 'Satılanlar', tip: 'altbas', d: ['', '', '', '', ''] }], S.map(sat));
      var kart = h('section', { class: 'pn-panel rp-cd-kart' }, mkIz([['Mülkler', mkGit({})], ['Bir tabloda']]),
        matris({ bas: ['Mülk', 'Değer', 'Konan', 'Fark', 'Bağlı gider', 'Bağlı gelir'], sat: R, etiket: 'Mülkler' }),
        h('div', { class: 'pn-not' }, BA().charAt(0).toUpperCase() + BA().slice(1) + '. Konan: mülke konan − geri gelen + kur farkı (satılanda satıştan gelen düşülmüş). Bağlı gider ve gelir: aidat, vergi, bakım, kira; alımdan beri. ' + mkNot()));
      return kart;
    }
    function mkNot() {
      var o = B.olcu();
      return o === 'tl' ? 'Her ödeme kendi günündeki TL’siyle (enflasyon düzeltmesi yok); gerçek kazanç için Reel, Dolar ya da Altın seç.'
        : 'Her ödeme kendi gününün ' + { reel: 'TÜFE’siyle 2025 fiyatına', usd: 'kuruyla dolara', altin: 'altın fiyatıyla grama' }[o] + ', değer ' + bkAd() + ' çevrildi.';
    }
    // ---------------------------------------------------------------- bir mülk
    function mkDetay(H, x) {
      var o = B.olcu(), k = x.kat(), cVar = M.cariler(H).some(function (c) { return c.ad === x.ad; });
      var ust = [x.ad, x.sinif, x.y0 ? x.y0 + ' alımı' : '', x.satildi ? (x.ySat ? x.ySat + ' satışı' : 'satıldı') : 'bugünkü değer'].filter(Boolean).join(' · ');
      var kart = h('section', { class: 'pn-panel rp-cd-kart' }, mkIz([['Mülkler', mkGit({})], [x.ad]]), h('div', { class: 'pn-et' }, ust),
        x.satildi ? h('div', { class: 'pn-buyuk num ' + (-x.mal >= 0 ? 'rp-yesil' : 'kirmizi') }, B.tlIsaret(-x.mal))
          : h('div', { class: 'rp-mk-r' }, h('div', { class: 'pn-buyuk num' }, tl(x.deg)), mkFark(k)),
        h('div', { class: 'pn-alt1' }, x.satildi ? 'konan ' + mkK(x.konan + x.kf) + ' · satıştan gelen ' + mkK(x.geri)
          : (o !== 'tl' ? kisaTL(x.dz('tl')) + ' · ' : '') + 'konan ' + mkK(x.mal) + (x.tam ? '' : ' · maliyet kaydı eksik')),
        x.satildi ? mkYuz('Konan', x.donus, 'satışta', 'olarak döndü') : x.tam ? mkYuz('Konan', x.kat, 'bugün', 'ediyor')
          : h('p', { class: 'rp-cumle' }, 'Kayıtlı konan para bugünkü değerin %5’inden az: alımın ya da devrin maliyeti defterde yok, oran hesaplanmaz.'));
      var pBas = B.panel('mkb', x.satildi ? 'Konan paradan satışa' : x.tam ? 'Konan paradan bugünkü değere' : 'Konan para evre evre', MK_ALT[o], mkBasamak(x));
      return mIki([kart, pBas], [mkListe(H, x, cVar), mkPlan(H, x)]);
    }
    /** Basamak grafiği (HTML; yazılar ölçeklenmez, satırlar dokunulur): evre evre ve kur farkı birikir, sonra konan para ve bugünkü değer, aradaki fark kesik çizgiyle. */
    function mkBasamak(x) {
      var o = B.olcu(), adim = x.satildi ? [] : x.x.evre.map(function (e) { return { ad: e.ad, v: bitis(e.v), ev: true }; }).filter(function (e) { return Math.abs(e.v) >= es(1); });
      if (!x.satildi && Math.abs(x.kf) >= es(1)) adim.push({ ad: 'Kur farkı', v: x.kf, gri: true });
      var a = x.satildi ? x.konan + x.kf : x.mal, b = x.satildi ? x.geri : x.tam ? x.deg : null, uc = [0, a], cum = 0;
      adim.forEach(function (s) { cum += s.v; uc.push(cum); }); if (b != null) uc.push(b);
      var lo = Math.min.apply(null, uc), hi = Math.max.apply(null, uc), w = hi - lo || 1, X = function (v) { return 100 * (v - lo) / w; };
      function satir(ad, v0, v1, cls, deger, o2) {
        o2 = o2 || {}; var x0 = X(Math.min(v0, v1)), x1 = X(Math.max(v0, v1)), bar = h('i', { class: 'rp-bs-c ' + cls }), d = h('span', { class: 'rp-bs-d num' + (o2.dcls ? ' ' + o2.dcls : '') }, deger);
        bar.style.left = x0 + '%'; bar.style.width = Math.max(0.8, x1 - x0) + '%';
        if (x1 <= 62) d.style.left = 'calc(' + x1 + '% + 6px)'; else if (!o2.disari && x1 - x0 >= 36) { d.classList.add('ic'); d.style.right = 'calc(' + (100 - x1) + '% + 6px)'; } else d.style.right = 'calc(' + (100 - x0) + '% + 6px)';
        var el = h('div', { class: 'rp-bs' + (o2.kalin ? ' kalin' : '') + (o2.tikla ? ' rp-dok' : '') }, h('span', { class: 'rp-bs-a' + (o2.acls ? ' ' + o2.acls : '') }, ad, o2.tikla ? h('b', { 'aria-hidden': 'true' }, ' ›') : null), h('span', { class: 'rp-bs-iz' }, bar, d));
        if (o2.tikla) el.setAttribute('aria-label', ad + ' ' + deger + ', kalemleri aç');
        return o2.tikla ? B.tik(el, o2.tikla) : el;
      }
      var L = [], c = 0;
      adim.forEach(function (s) { L.push(satir(s.ad, c, c + s.v, s.gri ? 'gri' : 'kr', tl(s.v), s.ev ? { tikla: function () { durum.mEv = s.ad; durum.mKl = null; var kap = document.getElementById('ek'); if (kap) kap.scrollTop = 0; ciz('mulk'); } } : null)); c += s.v; });
      L.push(satir('Konan para', 0, a, 'sari', tl(a), { kalin: true }));
      if (b != null) {
        var f = b - a, iyi = f >= 0;
        L.push(satir(x.satildi ? 'Satıştan gelen' : 'Bugünkü değer', 0, b, iyi ? 'yesil' : 'kirmizi', tl(b), { kalin: true }));
        L.push(satir(iyi ? 'Kazanç' : 'Kayıp', Math.min(a, b), Math.max(a, b), 'kesik ' + (iyi ? 'yesil' : 'kirmizi'), (iyi ? '+' : '−') + tl(Math.abs(f)), { kalin: true, disari: true, acls: iyi ? 'rp-yesil' : 'rp-kirmizi', dcls: iyi ? 'rp-yesil' : 'rp-kirmizi' }));
      }
      return [h('div', { class: 'rp-bsk', role: 'list' }, L), h('div', { class: 'pn-not' }, mkNot() + (adim.some(function (s) { return s.gri; }) ? ' Kur farkı: dövizli ve altınlı borç ödenirken büyüyen kısım.' : '') + (adim.some(function (s) { return s.ev; }) ? ' Evreye dokun: kalemleri.' : ''))];
    }
    function mkGiderAd(x) { return x.sinif === 'Ev' ? 'Ev gideri' : x.sinif === 'Araba' ? 'Araç gideri' : 'Bağlı gider'; }
    /** Gider, gelir, yıl yıl (açılır) ve bütün hareketler. */
    function mkListe(H, x, cVar) {
      var ac = !!durum.mYil, yil = function () { durum.mYil = !ac; ciz('mulk', true); }, beri = x.y0 ? x.y0 + ' alımından beri' : 'bütün yıllar';
      var L = [sbSatir(mkGiderAd(x), beri + (x.sinif === 'Araba' ? ' · vergi, sigorta, bakım' : ' · aidat, vergi, bakım'), mkK(x.gider), { tikla: yil }),
        x.gelir >= es(1) ? sbSatir(x.sinif === 'Ev' ? 'Kira geliri' : 'Bağlı gelir', beri, '+' + mkK(x.gelir), { cls: 'rp-yesil', tikla: yil }) : null,
        sbSatir('Yıl yıl', 'hangi yıl ne kondu, ne harcandı', '', { tikla: yil })], yS = L[2];
      yS.setAttribute('aria-expanded', String(ac)); var yOk = yS.querySelector('.rp-sb-ok'); if (yOk) yOk.textContent = ac ? '⌄' : '›';
      var gov = [h('div', { class: 'rp-ic' }, L)];
      if (ac) {
        var yl = x.x.yil.filter(function (y) { return Object.keys(y).length > 1 && (Math.abs(bitis(y['mülke konan'])) >= es(1) || Math.abs(bitis(y['bağlı gider'])) >= es(1)); }), kY = grafikKutu(x.ad + ' yıl yıl');
        var veri = yl.map(function (y) { var a = Math.max(0, bitis(y['mülke konan'])), g = Math.max(0, -bitis(y['bağlı gider'])); return { ad: String(y.y).slice(-2), deg: [a / bd(), g / bd()], top: (a + g) / bd(), ip: [y.y, 'mülke konan ' + tl(y['mülke konan']), 'geri gelen ' + tl(y['geri gelen']), mkGiderAd(x).toLowerCase() + ' ' + tl(-bitis(y['bağlı gider'])), mkGelirAd(x) + ' ' + tl(y['bağlı gelir'])] }; });
        if (veri.length) { B.kolonlar(kY, { H: 170, veri: veri, renk: [KR[7], KR[4]], etiket: function () { return null; } }); gov.push(h('div', { class: 'pn-ara-bas' }, 'Yıl yıl · ' + BA()), kY, lejant([{ ad: 'mülke konan', renk: KR[7] }, { ad: mkGiderAd(x).toLowerCase(), renk: KR[4] }])); }
        else gov.push(h('div', { class: 'pn-bos' }, 'Yıl yıl kayıt yok.'));
      }
      if (cVar) gov.push(h('button', { class: 'rp-bag', onclick: function () { cariAc(x.ad); } }, h('span', null, 'Bütün hareketleri'), h('span', null, '›')));
      return B.panel('mkl', 'Mülkle birlikte', null, gov);
    }
    /** Sıradaki ödemeler: mülkün açık planları (kur farkı planı hariç), vadeye göre. */
    function mkPlan(H, x) {
      var P = (M.tablo(H.R, 'plan') || []).filter(function (p) { return p.Cari === x.ad && String(p['Tür']) !== 'KP' && sayi(p.Tutar); }).sort(function (a, b) { return (a.Vade || 0) - (b.Vade || 0); });
      if (!P.length) return null;
      var top = topla(P, function (p) { return -p.Tutar; });
      return B.panel('mkpl', 'Sıradaki ödemeler', P.length + ' açık plan · ' + tl(Math.abs(top)), h('div', { class: 'rp-ic' }, P.slice(0, 4).map(function (p) {
        var d = sayi(p.Vade) ? seriTarih(p.Vade) : null, ac = planNot(p['Açıklama']) || String(p['Açıklama'] || ''), ode = p.Tutar < 0;
        return h('div', { class: 'rp-hr' }, h('div', { class: 'rp-hr-a' }, h('b', null, ac.replace(/\s*\(.*$/, '') || String(p['Tür'])), h('small', null, [d ? d.getUTCDate() + ' ' + AYU[d.getUTCMonth()] + ' ' + d.getUTCFullYear() : '', p['Etiket-1']].filter(Boolean).join(' · '))),
          h('div', { class: 'rp-hr-t num' + (ode ? '' : ' rp-yesil') }, (ode ? '' : '+') + tl(Math.abs(p.Tutar))));
      }).concat(P.length > 4 ? [h('div', { class: 'pn-not' }, 'Öteki ' + (P.length - 4) + ' plan carinin ayrıntısında.')] : [])));
    }
    // ---------------------------------------------------------------- bir evre: kalemler; kaleme dokununca harcamaları (eskiden yeniye)
    function mkEvre(H, x, ev) {
      var K0 = x.x.kalem.filter(function (z) { return String(z.ad).indexOf(ev + ' ·') === 0; }).map(function (z) { return { ad: String(z.ad).slice(ev.length + 2).trim(), v: bitis(z.v) }; }).sort(function (a, b) { return Math.abs(b.v) - Math.abs(a.v); });
      var evV = bitis((x.x.evre.filter(function (e) { return e.ad === ev; })[0] || {}).v), mx = K0.length ? Math.abs(K0[0].v) || 1 : 1, D = cdVeri(H, x.ad);
      var kart = h('section', { class: 'pn-panel rp-cd-kart' }, mkIz([['Mülkler', mkGit({})], [x.ad, mkGit({ mSec: x.ad })], [ev]]), h('div', { class: 'pn-et' }, x.ad + ' · ' + ev), h('div', { class: 'pn-buyuk num' }, tl(evV)),
        h('div', { class: 'pn-alt1' }, K0.length + ' kalem' + (x.mal > 0 && evV > 0 ? ' · konan paradaki payı ' + yz(evV / x.mal) : '')));
      var gov = [];
      K0.forEach(function (z) {
        var G = D.G.filter(function (r) { return r.et[0] === ev && (r.et[1] || '(kalemsiz)') === z.ad; }).sort(function (a, b) { return a.t - b.t; }), ac = durum.mKl === z.ad;
        var sat = sbSatir(z.ad === '(kalemsiz)' ? 'Kalemsiz' : z.ad, G.length ? G.length + ' işlem' : '', z.v < 0 ? '+' + tl(-z.v) : tl(z.v), { pay: Math.abs(z.v) / mx, cls: z.v < 0 ? 'rp-yesil' : '', tikla: G.length ? function () { durum.mKl = ac ? null : z.ad; ciz('mulk', true); } : null });
        if (G.length) { sat.setAttribute('aria-expanded', String(ac)); var ok = sat.querySelector('.rp-sb-ok'); if (ok) ok.textContent = ac ? '⌄' : '›'; }
        gov.push(sat);
        if (ac) gov.push(h('div', { class: 'rp-ic rp-ic-ic' }, G.slice(0, durum.mKlTum ? G.length : 40).map(function (r) { return mkHr(D, r, x.ad); }),
          G.length > 40 ? h('button', { class: 'pn-daha', onclick: function () { durum.mKlTum = !durum.mKlTum; ciz('mulk', true); } }, durum.mKlTum ? 'Daha az' : 'Öteki ' + (G.length - 40) + ' işlem') : null));
      });
      var pL = B.panel('mkk', 'Kalemler', MK_ALT[B.olcu()], [h('div', { class: 'rp-ic' }, gov), h('div', { class: 'pn-not' }, 'Kaleme dokununca o kalemin harcamaları tarih sırasıyla açılır; harcamaya dokununca ayrıntısı. ' + mkNot())]);
      return mIki([kart], [pL]);
    }
    /** Mülk harcaması: konan para artı (geri gelen yeşil, artıyla); dokununca alttan kart. */
    function mkHr(D, r, ad) {
      var v = -r.v, d = r.t ? seriTarih(r.t) : null, alt = [d ? d.getUTCDate() + ' ' + AY[d.getUTCMonth()] + ' ' + d.getUTCFullYear() : '', r.et.slice(2).filter(Boolean).join(' · '), r.bk].filter(Boolean).join(' · ');
      return B.tik(h('div', { class: 'rp-hr' }, h('div', { class: 'rp-hr-a' }, h('b', null, r.is), alt ? h('small', null, alt) : null), h('div', { class: 'rp-hr-t num' + (v < 0 ? ' rp-yesil' : '') }, v < 0 ? '+' + tl(-v) : tl(v))), function () { mkHrKart(D, r, ad); });
    }
    function mkHrKart(D, r, ad) {
      var d = r.t ? seriTarih(r.t) : null, v = -r.v, sat = function (et, deger) { return h('div', { class: 'rp-sh-r' }, h('span', null, et), h('span', null, deger)); };
      var dig = karsiMetin({ tlN: -r.tl, usd: sayi(r.usd) ? -r.usd : null, altin: sayi(r.alt) ? -r.alt : null });
      var metin = h('span', { class: 'rp-sh-m' }, r.ac || '—');   // 2.34: banka metni kart açılınca görünür
      var kapat = altSayfa(r.is, [h('div', { class: 'rp-sh-is' }, h('b', null, r.is), h('small', null, d ? d.getUTCDate() + ' ' + AYU[d.getUTCMonth()] + ' ' + d.getUTCFullYear() + ' ' + GUNU[d.getUTCDay()] : 'tarihsiz')),
        h('div', { class: 'rp-sh-t num' + (v < 0 ? ' rp-yesil' : '') }, (v < 0 ? '+' + tl(-v) : tl(v)) + (B.olcu() === 'tl' || B.olcu() === 'reel' ? ' TL' : ''), v < 0 ? h('small', null, ' geri gelen') : null),
        dig ? sat('Öteki ölçüler', dig) : null, sat('Kart / hesap', r.bk || '—'),
        sat('Etiketler', r.et.filter(Boolean).length ? r.et.filter(Boolean).map(function (e) { return h('span', { class: 'rp-et-c' }, e); }) : h('span', { class: 'rp-gri' }, 'etiket yok')),
        r.pr ? sat('Proje', r.pr) : null, h('div', { class: 'rp-sh-r' }, h('span', null, 'Banka metni'), metin), r.no ? sat('Satır No', h('span', { class: 'rp-gri num' }, r.no)) : null,
        h('button', { class: 'rp-bag', onclick: function () { kapat(); cariAc(ad); } }, h('span', null, ad + ' · bütün hareketleri'), h('span', null, '›'))]);
    }

    // ================================================================ Hak
    function hak(H) {
      var Z = M.tablo(H.R, 'zekat') || [], kd = M.kademe(H), ve = kd[2], git = bolum('Zekat');
      var top = Z.filter(function (r) { return /^Toplam/i.test(String(r['Kişi'])); })[0], kisiler = Z.filter(function (r) { return !/^(Toplam|Hedef)/i.test(String(r['Kişi'])); });
      var tz = function (k) { return top ? top[k] : topla(kisiler, function (r) { return bitis(r[k]); }); };
      // 2.33: açılış kartı (bir büyük sayı, tek cümle, altında dokununca ayrıntıya inen satırlar)
      var cum = ['Bu zekat yılının farzı ', h('b', null, mkK(tz('Farz'))), ', ödenen ', h('b', null, mkK(tz('Ödenen'))), tz('Kalan') > 0 ? '; kalan ' + mkK(tz('Kalan')) : '; farz tamam' + (tz('Nafile') > 0 ? ', üstünde ' + mkK(tz('Nafile')) + ' nafile' : ''), '.'];
      var serit = acilis(cum, [
        { git: git, et: 'Zekat farzı', buyuk: tl(tz('Farz')), alt1: 'ödenen ' + tl(tz('Ödenen')) },
        { git: git, et: 'Zekat kalan', buyuk: tl(tz('Kalan')), kirmizi: tz('Kalan') > 0, alt1: 'zekat yılına (Ramazan’dan Ramazan’a)' },
        { git: git, et: 'Nafile', buyuk: tl(tz('Nafile')), alt1: 'farzın üstünde ödenen' },
        { git: 'vecibeAy', et: 'Vecibe · bu yıl', buyuk: tl(-ve.ger), alt1: ve.bt > 0 ? 'bütçe ' + tl(ve.bt) + (ve.pln ? ' · yıl sonu ' + tl(-(ve.ger + ve.pln)) : '') : 'zekat, kurban, fitre', cubuk: B.cubuk({ h: -ve.ger, p: -ve.pln, b: ve.bt }) }]);
      var zs = Z.map(function (r) { var t = /^(Toplam|Hedef)/i.test(String(r['Kişi'])); return { ad: String(r['Kişi']), tip: t ? 'top' : '', alt: t ? '' : String(r.Sebep || ''), d: [bin(r.Matrah), bin(r.Nisap), sayi(r['Nisap katı']) ? r['Nisap katı'].toLocaleString('tr-TR', { maximumFractionDigits: 1 }) : '', bin(r.Farz), bin(r['Ödenen']), bin(r.Kalan), bin(r.Nafile)], tam: [r.Matrah, r.Nisap, null, r.Farz, r['Ödenen'], r.Kalan, r.Nafile] }; });
      var pZ = B.panel('genis', 'Zekat', BA() + ' · ' + String((Z[0] || {})['Zekat yılı'] || ''), [Z.length ? matris({ bas: ['Kişi', 'Matrah', 'Nisap', 'Nisap katı', 'Farz', 'Ödenen', 'Kalan', 'Nafile'], sat: zs, etiket: 'Zekat' }) : h('div', { class: 'pn-bos' }, 'Zekat tablosu yok'), h('div', { class: 'pn-not' }, 'Hesaplar ve hatırlatır; hüküm vermez. Fert fert ayrı matrah ve nisap; çocukta farz yok (bilgi). Ödenen ve kalan zekat yılınadır (Ramazan’dan Ramazan’a); Ay ay sekmesi takvim yılıdır.' + (H.acik ? ' Gelir hedefi satırı maaşı ele verdiği için kapalı.' : ''))]);
      return h('div', null, serit, pZ);
    }

    // ================================================================ Projeler
    function projeler(H) {
      var L = M.projeler(H); if (!L.length) return B.panel('pr', 'Projeler', null, h('div', { class: 'pn-bos' }, 'Proje yok'));
      var acik = L.filter(function (p) { return !sayi(p.bit) || p.bit === ''; });
      var btVar = L.some(function (p) { return sayi(p.butce) && p.butce > 0; });
      // 2.33: açılış kartı (bir büyük sayı, tek cümle, altında dokununca ayrıntıya inen satırlar)
      var hS = topla(acik, function (p) { return p.harcanan; }), pS = topla(acik, function (p) { return p.plan; }), cum = [L.length + ' projenin ' + (acik.length ? yek(acik.length).slice(1) + ' sürüyor' : 'hiçbiri sürmüyor')].concat(acik.length ? ['; sürenlerde ', h('b', null, mkK(hS)), ' harcandı', pS ? ', ' + mkK(pS) + ' yazılı plan var' : ''] : []).concat(['.']);
      var serit = acilis(cum, [
        { git: bolum('.rp-kartlar'), et: 'Süren projelerde harcanan', buyuk: tl(topla(acik, function (p) { return p.harcanan; })), alt1: btVar ? 'bütçe ' + tl(topla(acik, function (p) { return bitis(p.butce); })) : 'bütçe yazılmamış' },
        { git: bolum('.rp-kartlar'), et: 'Yazılı plan', buyuk: tl(topla(acik, function (p) { return p.plan; })), alt1: 'süren projelerde ödenecek' },
        (function () {   // 2.31: ana rakam seçili ölçüde, altında öteki ölçüler (işlem günü kuruyla); finansman payı dolarla
          var u = topla(L, function (p) { return p.usd; }), fn = topla(L, function (p) { return p.fin; });
          return { git: bolum('.rp-kartlar'), et: 'Bütün projeler · harcanan', buyuk: tl(topla(L, function (p) { return p.harcanan; })), alt1: karsiMetin({ tlN: topla(L, function (p) { return p.tlN; }), usd: u, altin: L.some(function (p) { return sayi(p.altin); }) ? topla(L, function (p) { return bitis(p.altin); }) : null }) + (u ? ' · finansman (kredi ve kur farkı) %' + Math.round(fn / u * 100) : '') };
        })(), { git: bolum('.rp-kartlar'), et: 'Projeler', buyuk: String(L.length), alt1: acik.length + ' süren' }]);
      var kart = L.map(function (p) {
        var bt = sayi(p.butce) && p.butce > 0 ? p.butce : null;
        return h('button', { class: 'pn-panel rp-pr', onclick: function () { projeAc(H, p); } }, h('div', { class: 'pn-p-bas' }, h('h2', null, p.ad), h('span', { class: 'pn-p-sag' }, [p.tur, p.mulk].filter(Boolean).join(' · '))),
          h('div', { class: 'rp-mk' }, h('div', null, h('div', { class: 'pn-et' }, 'Harcanan'), h('div', { class: 'pn-orta num' }, tl(p.harcanan)), h('div', { class: 'pn-alt' }, karsiMetin(p) + (p.fin >= 1 && p.usd ? ' · finansman %' + Math.round(p.fin / p.usd * 100) : ''))),
            p.plan >= es(1) ? h('div', null, h('div', { class: 'pn-et' }, 'Yazılı plan'), h('div', { class: 'pn-orta num' }, tl(p.plan)), h('div', { class: 'pn-alt' }, 'ödenecek')) : null,   // 2.27: gelecek yılların planı da
            btVar ? h('div', null, h('div', { class: 'pn-et' }, 'Bütçe'), h('div', { class: 'pn-orta num' }, bt ? tl(bt) : '—'), h('div', { class: 'pn-alt' }, bt ? yuzde((p.harcanan + p.plan) / bt) + ' kullanıldı' : 'bütçe yazılmamış')) : null,
            h('div', null, h('div', { class: 'pn-et' }, 'Dönem'), h('div', { class: 'pn-alt1' }, (sayi(p.bas) ? B.tarihTam(p.bas) : '?') + ' – ' + (sayi(p.bit) ? B.tarihTam(p.bit) : 'sürüyor')))),
          bt ? B.cubuk({ h: p.harcanan, p: p.plan, b: bt }) : null, p.hikaye ? h('div', { class: 'pn-not' }, String(p.hikaye)) : null);
      });
      return h('div', null, serit, h('div', { class: 'rp-kartlar' }, kart));
    }
    function projeAc(H, p) {
      var I = H.I;
      B.cekmece(p.ad, function (gov) {
        gov.appendChild(h('div', { class: 'rp-mk' }, h('div', null, h('div', { class: 'pn-et' }, 'Harcanan'), h('div', { class: 'pn-orta num' }, tl(p.harcanan))), h('div', null, h('div', { class: 'pn-et' }, 'Yazılı plan'), h('div', { class: 'pn-orta num' }, tl(p.plan))), karsiKutu(p)));
        if (p.cari.length) gov.appendChild(B.panel('pc', 'Carilere göre', null, yatay(p.cari)));
        if (p.yil.length > 1) gov.appendChild(B.panel('py', 'Yıllara göre', null, yatay(p.yil.map(function (y) { return { ad: y.y, v: y.v }; }))));
        gov.appendChild(B.panel('ph', 'Hareketler', h('button', { class: 'pn-btn', onclick: function () { B.csvIndir(p.ad + ' hareketleri', H.R.sb, p.satir, [I['Tarih']]); } }, 'CSV indir'), h('div', { class: 'pn-tablo' }, p.satir.map(function (r) {
          var pl = r[I['Durum']] !== 'gerçekleşen';
          return h('div', { class: 'pn-hr' + (pl ? ' plan' : '') }, h('span', { class: 'pn-hr-g' }, B.tarihTam(r[I['Tarih']]), h('small', null, pl ? 'plan' : String(r[I['Cari']] || ''))), h('span', { class: 'pn-hr-a' }, String(r[I['Açıklama']] || ''), h('small', null, [r[I['Etiket-1']], r[I['Etiket-2']]].filter(Boolean).join(' · '))), h('span', { class: 'sag num' }, B.tlIsaret(r[I['Tutar']])));
        }))));
      });
    }

    // ================================================================ 2.40 (sahip 31.12: "hiç beğenmedim, toptan ele al, şık bir ana sayfa; içerik korunsun"):
    // Ana sayfa ve Raporlar. Alt çubuk beş düğme (Ana sayfa, Portföy, Masraf, Raporlar, İşler); kademe raporlarının hepsi Raporlar'dan, sekmeleriyle aynen açılır.
    function anaAc(ad) { return function () { K.git(ad); }; }
    /** Dokununca açılan kart (içindeki düğme ve bağlantılar kendi işini yapar). */
    function anaKart(sinif, fn, ic) {
      var k = h('section', { class: 'an-kart ' + (sinif || '') }, ic);
      if (fn) { k.classList.add('an-tik'); k.tabIndex = 0; k.setAttribute('role', 'button'); k.addEventListener('click', function (e) { if (!e.target.closest('button, a')) fn(); }); k.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } }); }
      return k;
    }
    /** Halka: dilimler [{v (0..1), renk}], ortada iki satır. */
    function halka(dilim, ust, alt, etiket) {
      var r = 15.9, C = 2 * Math.PI * r, svg = B.sv('svg', { class: 'an-halka', viewBox: '0 0 42 42', role: 'img', 'aria-label': etiket });
      svg.appendChild(B.sv('circle', { cx: 21, cy: 21, r: r, class: 'an-h-iz' }));
      var bas = 0; dilim.forEach(function (d) {
        var v = Math.max(0, Math.min(1, d.v || 0)); if (v <= 0) return;
        var c = B.sv('circle', { cx: 21, cy: 21, r: r, class: 'an-h-d', 'stroke-dasharray': B.yuvarla(v * C) + ' ' + B.yuvarla(C - v * C), 'stroke-dashoffset': B.yuvarla(C / 4 - bas * C) }); c.style.stroke = d.renk; svg.appendChild(c); bas += v;
      });
      return h('div', { class: 'an-halka-k' }, svg, h('div', { class: 'an-h-orta', 'aria-hidden': 'true' }, h('b', { class: 'num' }, ust), alt ? h('span', null, alt) : null));   // yazı HTML: SVG ölçeğinde küçülmesin
    }
    function anaSeyir(R) {
      var S0 = (M.tablo(R, 'seyir') || []).filter(function (r) { return sayi(r.Tarih) && sayi(r['Net varlık']); }).sort(function (a, b) { return a.Tarih - b.Tarih; }).slice(-24);
      if (S0.length < 3) return null;
      var L = S0.map(function (r) { return r['Net varlık']; }), lo = Math.min.apply(null, L), hi = Math.max.apply(null, L); if (hi === lo) { hi += 1; lo -= 1; }
      var w = 320, hh = 56, N = L.length, x = function (i) { return i / (N - 1) * w; }, y = function (v) { return 4 + (hi - v) / (hi - lo) * (hh - 8); };
      var d = L.map(function (v, i) { return (i ? 'L' : 'M') + B.yuvarla(x(i)) + ' ' + B.yuvarla(y(v)); }).join('');
      var svg = B.sv('svg', { class: 'an-seyir', viewBox: '0 0 ' + w + ' ' + hh, preserveAspectRatio: 'none', 'aria-hidden': 'true' });
      svg.appendChild(B.sv('path', { d: d + 'L' + w + ' ' + hh + 'L0 ' + hh + 'Z', class: 'an-s-alan' })); svg.appendChild(B.sv('path', { d: d, class: 'an-s-cz' }));
      return svg;
    }
    // ================================================================ 2.42 (sahip 01.01.2027: "C ana tasarım, A'dan güzel özellikler"): tek tasarım dili
    // Kutu: etiket, büyük sayı (birimi küçük), grafik, tek satır "neden". Hüküm: ekranın ilk cümlesi. Dikkat: ana sayfanın başında yana kayan kartlar.
    function sayiBol(m) { var x = /^(.*?)\s(mn|bin|ay|TL|gr|\$)$/.exec(String(m || '')); return x ? [x[1], x[2]] : [String(m || ''), '']; }
    function buyukSayi(m, sinif) { var p = sayiBol(m); return h('div', { class: 'kt-s num' + (sinif ? ' ' + sinif : '') }, p[0], p[1] ? h('span', { class: 'kt-b' }, p[1]) : null); }
    /** o: {et, buyuk (metin), neden (metin ya da düğüm), ek (grafik), git (ekran adı ya da işlev), kr (kademe no), cls, kilit} */
    function kutu(o) {
      var fn = typeof o.git === 'function' ? o.git : o.git ? anaAc(o.git) : null;
      return anaKart('kt' + (o.kr ? ' kr kr' + o.kr : '') + (o.cls ? ' ' + o.cls : ''), fn, [h('div', { class: 'kt-u' }, h('span', { class: 'kt-et' }, o.et), fn ? h('span', { class: 'an-ok', 'aria-hidden': 'true' }, '›') : null),
        o.kilit ? h('div', { class: 'kt-kilit' }, K.ic('kilit', 18), h('span', null, B.kurum() ? 'telefondan onayla açılır' : 'şifreyle açılır')) : o.buyuk != null ? buyukSayi(o.buyuk, o.sinif) : null, o.ek || null,
        o.neden ? h('div', { class: 'kt-n' }, o.neden) : null]);
    }
    /** Hüküm cümlesi: parçalar metin ya da {t, c: 'iyi'|'kotu'|'uy'} (simgeyle). */
    function hkParca(L) { return (Array.isArray(L) ? L : [L]).map(function (x) { return x && typeof x === 'object' && !x.nodeType ? h('b', { class: 'hk-' + x.c }, (x.c === 'iyi' ? '✓ ' : x.c === 'kotu' ? '▲ ' : x.c === 'uy' ? '! ' : '') + x.t) : x; }); }
    function hukum(cumle, alt) { return h('div', { class: 'hk' }, h('p', { class: 'hk-c' }, hkParca(cumle)), alt ? h('p', { class: 'hk-a' }, alt) : null); }
    function gunAd(v) { var d = seriTarih(v); return GUN[d.getUTCDay()].slice(0, 3) + ' ' + d.getUTCDate() + ' ' + AY[d.getUTCMonth()]; }
    /** Dikkat isteyenler: yalnız eşik aşılınca; her biri dokununca ilgili ekranı açar. */
    function dikkatler(H) {
      var R = H.R, L = [], km = R.km || {}, bugun = Math.floor(R.bugun || 0);
      var kd = M.kademe(H), mk = kd[3], mA = M.masrafAylar(H), ma = mA.aylar[H.a - 1] || { top: 0 }, gp = gunPay(H), gun = Math.round(gp * 31);
      var d0 = sayi(R.bugun) ? seriTarih(R.bugun) : new Date(), ayGun = new Date(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() + 1, 0)).getUTCDate(), kalG = Math.max(1, ayGun - d0.getUTCDate() + 1);
      var mu = mk.bt > 0 ? -mk.ger / mk.bt : null;
      if (mu != null && mu > 1) L.push({ kr: 4, ad: 'Masraf', git: 'nereye', t: ['Yıllık bütçe ', { t: '%' + Math.round((mu - 1) * 100) + ' aşıldı', c: 'kotu' }, '.'] });
      else if (mA.pay > 0 && d0.getUTCDate() >= 5 && gun) {
        var tah = ma.top / gp, kal = mA.pay - ma.top;
        if (tah > mA.pay * 1.02) L.push({ kr: 4, ad: 'Masraf', git: 'nereye', t: kal > 0 ? ['Ay ', { t: kisa(tah - mA.pay) + ' aşılacak', c: 'kotu' }, '; günde ' + kisa(kal / kalG) + ' ile bütçede kalırsın.'] : ['Bu ayın bütçe payı ', { t: kisa(-kal) + ' aşıldı', c: 'kotu' }, '.'] });
      }
      var pf = pfBekUygula(R.pf);
      if (pf && pf.durum === 'kaydır') {
        var uz = null; (pf.basamaklar || []).forEach(function (b) { if (b.masrafBasamak) return; var f = (b.oran || 0) - (pfHg(b) || 0); if (!uz || Math.abs(f) > Math.abs(uz.f)) uz = { b: b, f: f }; });
        if (uz) L.push({ kr: 6, ad: 'Portföy', git: portfoyAc, t: [uz.b.ad + ' hedefin ', { t: Math.round(Math.abs(uz.f) * 100) + ' puan ' + (uz.f < 0 ? 'altında' : 'üstünde'), c: 'kotu' }, '.'] });
      }
      if (sayi(km.pist) && (km.pistDurum === 'kırmızı' || km.pistDurum === 'sarı')) L.push({ kr: 6, ad: 'Kaç ay yeter', git: 'katman', t: ['Kısa vade ', { t: ayM(km.pist), c: km.pistDurum === 'kırmızı' ? 'kotu' : 'uy' }, ' yetiyor; hedef ' + km.kisa.ay + ' ay.'] });
      var KP = (M.tablo(R, 'plan') || []).filter(function (r) { return String(r['Tür']) === 'KART' && sayi(r.Vade) && r.Vade >= bugun && r.Vade - bugun <= 3 && Math.abs(bitis(r.Tutar)) >= 1; });
      if (KP.length) L.push({ kr: 6, ad: 'Kart', git: 'nakit', t: [{ t: KP.length + ' kart', c: 'uy' }, ' son ödemesi ' + gunAd(Math.min.apply(null, KP.map(function (r) { return r.Vade; }))) + ': ' + kisa(-topla(KP, function (r) { return bitis(r.Tutar); })) + '.'] });
      if (!B.kurum()) { var n = (S.sayilar || {}).soru || 0, k = (S.sayilar || {}).kontrol || 0; durum.anaIs = n + ':' + k; if (n || k) L.push({ kr: 0, ad: 'İşler', git: n ? 'soru' : 'oneri', t: n ? [{ t: n + ' soru', c: 'uy' }, ' onayını bekliyor.'] : [{ t: String(k), c: 'uy' }, ' kendiliğinden yapılan iş toplu onay bekliyor.'] }); }
      return L;
    }
    function dikkatKart(d) {
      var fn = typeof d.git === 'function' ? d.git : anaAc(d.git);
      return h('button', { class: 'dk' + (d.kr ? ' kr kr' + d.kr : ' dk-is'), onclick: fn }, h('span', { class: 'dk-et' }, d.ad), h('span', { class: 'dk-t' }, hkParca(d.t)));
    }
    function anaNet(H) {
      var R = H.R, net = M.ozet(R, 'Net varlık (nominal)'), S0 = (M.tablo(R, 'seyir') || []).filter(function (r) { return sayi(r.Tarih) && sayi(r['Net varlık']); }).sort(function (a, b) { return a.Tarih - b.Tarih; });
      var son = S0[S0.length - 1], eski = son ? S0.filter(function (r) { return r.Tarih <= son.Tarih - 330; }).pop() : null;
      var f = eski && eski['Net varlık'] ? son['Net varlık'] / eski['Net varlık'] - 1 : null;
      return kutu({ et: 'Net varlık', buyuk: mkK(net), git: 'mDurum', ek: anaSeyir(R), neden: f == null ? 'net varlık seyri' : [h('span', { class: f >= 0 ? 'hk-iyi' : 'hk-kotu' }, (f >= 0 ? '✓ ' : '▲ ') + yz(f, true)), ' son 12 ayda'] });
    }
    function anaPist(H) {
      var km = H.R.km || {}; if (!sayi(km.pist)) return null;
      return kutu({ et: 'Kaç ay yeter', buyuk: ayM(km.pist), git: 'katman', ek: pistOlcek(km), neden: 'kısa vadeli para ÷ aylık gider' });
    }
    function anaHesap(H) {
      var R = H.R, KP = (M.tablo(R, 'plan') || []).filter(function (r) { return String(r['Tür']) === 'KART' && sayi(r.Vade) && r.Vade >= Math.floor(R.bugun || 0); }).sort(function (a, b) { return a.Vade - b.Vade; });
      return [kutu({ et: 'Hesaplarda', buyuk: mkK(M.ozet(R, 'Hesaplardaki para (Hazır + Çabuk)')), git: 'nakit', neden: 'vadesiz hesap ve kısa fon' }),
        kutu({ et: 'Kart borcu', buyuk: mkK(Math.abs(bitis(M.ozet(R, 'Kart borcu')))), git: 'nakit', neden: KP.length ? 'son ödeme ' + gunAd(KP[0].Vade) : 'ödenmemiş ekstre ve dönem içi' })];
    }
    function anaPortfoy(H) {
      var pf = pfBekUygula(H.R.pf); if (!pf) return null;
      var B0 = pf.basamaklar || [], uz = null;
      B0.forEach(function (b) { if (b.masrafBasamak) return; var f = (b.oran || 0) - (pfHg(b) || 0); if (!uz || Math.abs(f) > Math.abs(uz.f)) uz = { b: b, f: f }; });
      var puan = uz ? Math.round(Math.abs(uz.f) * 100) : 0, hedefte = pf.durum !== 'kaydır', ma = pf.masraf && sayi(pf.masraf.ay) ? pf.masraf : null;
      var hl = halka(B0.map(function (b, i) { return { v: b.oran, renk: pfRenk(i) }; }), mkK(pf.toplam).replace(/ mn$/, ''), / mn$/.test(mkK(pf.toplam)) ? 'mn' : '', 'Portföy ' + mkK(pf.toplam) + ': ' + B0.map(function (b) { return b.ad + ' ' + pfYz(b.oran); }).join(', '));
      var lj = h('div', { class: 'kt-lj' }, B0.map(function (b, i) { var hg = pfHg(b); return h('div', null, pfNokta(i), h('span', null, b.ad), h('b', { class: 'num' }, pfYz(b.oran)), sayi(hg) && !b.masrafBasamak ? h('small', { class: 'num', title: 'hedef' }, '/' + pfYz(hg).replace('%', '')) : h('small', null, b.masrafBasamak && ma ? pfAy(ma.ay) + ' ay' : '')); }));
      return kutu({ et: 'Portföy · ' + mkK(pf.toplam), git: portfoyAc, cls: 'kt-pf', ek: h('div', { class: 'kt-hl' }, hl, lj),
        neden: [h('span', { class: hedefte ? 'hk-iyi' : 'hk-kotu' }, hedefte ? '✓ Hedefte' : '▲ Kaydırma gerekiyor'), ' · ' + (ma ? ma.basamak + ' ' + pfAy(ma.ay) + ' aylık gider · ' : '') + (!uz || puan < 1 ? (ma ? 'öteki basamaklar hedefinde' : 'bütün basamaklar hedefinde') : uz.b.ad + ' ' + pfYz(uz.b.oran) + ', hedef ' + pfYz(pfHg(uz.b)))] });
    }
    function anaMasraf(H) {
      var kd = M.kademe(H), mk = kd[3], mA = M.masrafAylar(H), ma = mA.aylar[H.a - 1] || { top: 0 }, u = mk.bt > 0 ? -mk.ger / mk.bt : null, gp = gunPay(H);
      var dil = u == null ? [] : [{ v: Math.min(1, u), renk: KR[4] }].concat(u > 1 ? [{ v: Math.min(1, u - 1), renk: '#F0C35A' }] : []);
      var hl = halka(dil, u == null ? mkK(-mk.ger).replace(/ mn$/, '') : '%' + Math.round(u * 100), u == null ? 'mn' : 'bütçe', 'Masraf yıl başından ' + kisa(-mk.ger) + (u != null ? ', bütçenin yüzde ' + Math.round(u * 100) + '’i' : ''));
      var tah = gp > 0 ? ma.top / gp : null, as = mA.pay > 0 && tah != null && tah > mA.pay * 1.02;
      var lj = h('div', { class: 'kt-lj kt-lj2' }, h('div', null, h('span', null, 'Yıl başından'), h('b', { class: 'num' }, kisa(-mk.ger))), mk.bt > 0 ? h('div', null, h('span', null, 'Yıllık bütçe'), h('b', { class: 'num' }, kisa(mk.bt))) : null,
        h('div', null, h('span', null, AYU[H.a - 1]), h('b', { class: 'num' }, kisa(ma.top))), mA.pay > 0 ? h('div', null, h('span', null, 'Aylık pay'), h('b', { class: 'num' }, kisa(mA.pay))) : null);
      return kutu({ et: 'Masraf · ' + H.yil, git: 'nereye', kr: 4, cls: 'kt-ms', ek: h('div', { class: 'kt-hl' }, hl, lj),
        neden: u != null && u > 1 ? h('span', { class: 'hk-kotu' }, '▲ yıllık bütçe %' + Math.round((u - 1) * 100) + ' aşıldı') : mA.pay > 0 && gp * 31 >= 5 && tah != null ? [h('span', { class: as ? 'hk-kotu' : 'hk-iyi' }, (as ? '▲ ' : '✓ ') + AYU[H.a - 1] + ' tahmini ' + kisa(tah)), ' · pay ' + kisa(mA.pay)] : 'bütçenin ne kadarı harcandı' });
    }
    function anaIsDoldur() {   // 2.42: sorular sonradan gelince dikkat şeridi yeniden çizilir (sayı değiştiyse)
      if (S.ekran !== 'ana' || S.altEkran || B.kurum()) return; var n = (S.sayilar || {}).soru || 0, k = (S.sayilar || {}).kontrol || 0, a = n + ':' + k;
      if (durum.anaIs !== a) { durum.anaIs = a; ciz('ana', true); }
    }
    var GUN = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
    function anaYaklasan(H) {
      var bugun = Math.floor(H.R.bugun || 0), T = (M.tablo(H.R, 'plan') || []).filter(function (r) { return sayi(r.Vade) && r.Vade >= bugun && sayi(r.Tutar) && Math.abs(r.Tutar) >= 1 && String(r['Tür']) !== 'KP'; })
        .sort(function (a, b) { return a.Vade - b.Vade || Math.abs(b.Tutar) - Math.abs(a.Tutar); });
      if (!T.length) return null;
      var on = T.filter(function (r) { return r.Vade - bugun <= 10; }), L = (on.length ? on : T).slice(0, 4), gid = topla(on, function (r) { return Math.min(0, r.Tutar); });
      var sat = L.map(function (r) {
        var tur = String(r['Tür'] || ''), gun = Math.round(r.Vade - bugun);
        var ad = tur === 'KART' ? 'Kart ekstresi · ' + r.Cari : tur === 'KARTD' ? 'Kart harcaması · ' + r.Cari : String(r['Açıklama'] || r.Cari || '').replace(/ planı$/, '');
        var k = h('div', { class: 'ys-k' + (KR[M.kno(r.Kademe)] ? ' kr kr' + M.kno(r.Kademe) : '') }, h('span', { class: 'ys-g' }, gun === 0 ? 'Bugün' : gun === 1 ? 'Yarın' : gunAd(r.Vade)), h('span', { class: 'ys-a' }, ad), h('b', { class: 'num' + (r.Tutar > 0 ? ' hk-iyi' : '') }, tl(r.Tutar)));
        return k;
      });
      return anaKart('an-liste an-10', anaAc('nakit'), [h('div', { class: 'kt-u' }, h('span', { class: 'kt-et' }, on.length ? 'Önümüzdeki 10 gün · ' + kisa(-gid) + ' çıkış' : 'Sıradaki ödemeler'), h('span', { class: 'an-ok', 'aria-hidden': 'true' }, '›')), h('div', { class: 'ys' }, sat),
        on.length > L.length ? h('div', { class: 'kt-n' }, (on.length - L.length) + ' ödeme daha · Nakit ve planlar') : null]);
    }
    /** Kademe kutuları (Ana sayfa şeridi ve Raporlar): numara, ad, bu yılın rakamı; Raporlar'da altında kademenin bütün ekranları. */
    function kademeKutu(H, g, kd, tam) {
      var kod = g[2], x = kod ? kd.filter(function (z) { return z.kod === kod; })[0] : null, kilit = !!x && kademeKilit(H, kod), ilk = g[1][0][0], son = S.grupSon && S.grupSon[g[0]];
      var deger = kod === 0 ? '' : kilit ? null : x ? (tam ? kisa(Math.abs(bitis(x.ger))) : tl(x.ger)) : '';   // 2.42: Raporlar kutusunda kısa, yönü alt satır söyler
      var alt = (kod === 3 || kod === 4 || kod === 5) && x && x.bt > 0 ? [h('span', { class: -x.ger > x.bt ? 'hk-kotu' : 'hk-iyi' }, (-x.ger > x.bt ? '▲ ' : '✓ ') + '%' + Math.round(-x.ger / x.bt * 100)), ' bütçe'] : kod === 6 && x ? (x.ger < 0 ? 'birikime giden' : 'birikimden gelen') : kod === 7 && x ? (x.ger < 0 ? 'mülke konan' : 'mülkten gelen') : kod ? H.yil + ' gerçekleşen' : g[0] === 'Diğer' ? 'Projeler, sorular, öneriler, işlemler' : '';
      var ust = h('div', { class: 'an-kd-u' }, h('span', { class: 'an-kd-no', 'aria-hidden': 'true' }, kod ? String(kod) : '·'), h('span', { class: 'an-kd-ad' }, g[0]),
        h('span', { class: 'an-kd-d num' }, kilit ? K.ic('kilit', 18) : deger));
      var ekr = tam ? h('div', { class: 'an-kd-e' }, g[1].filter(function (e) { return !(B.kurum() && IS_AD[e[0]]); }).map(function (e) { return h('button', { onclick: function () { K.git(e[0]); } }, KISA[e[0]] || IS_AD[e[0]] || e[1]); })) : null;
      var kk = anaKart('an-kd' + (kod ? ' kr kr' + kod : ' an-kd-diger') + (tam ? ' an-kd-tam' : ''), function () { if (kilit) B.ac(); else K.git(son || ilk); }, [ust, h('div', { class: 'an-kd-alt' }, kilit ? (B.kurum() ? 'telefondan onayla açılır' : 'şifreyle açılır') : alt), ekr]);
      kk.setAttribute('data-g', g[0]); return kk;
    }
    var IS_AD = { soru: 'Sorular', oneri: 'Öneriler', islem: 'İşlemler' };
    function ana(H) {
      var kd = M.kademe(H), G = liste().filter(function (g) { return g[2]; }), D = dikkatler(H);
      var serit = h('div', { class: 'an-serit' }, G.map(function (g) { return kademeKutu(H, g, kd, false); }));
      return h('div', { class: 'an an-42' }, hukum(D.length ? 'Bugün ' + D.length + ' şey dikkat istiyor' : [{ t: 'Bugün dikkat isteyen bir şey yok', c: 'iyi' }], D.length ? null : 'Bütçe, portföy, kartlar ve sorular yolunda.'),
        D.length ? h('div', { class: 'dk-serit' }, D.map(dikkatKart)) : null,
        h('div', { class: 'an-izgara' }, anaNet(H), anaPist(H), anaHesap(H), anaPortfoy(H), anaMasraf(H), anaYaklasan(H)),
        h('div', { class: 'an-bl' }, h('span', null, 'Kademeler · ' + H.yil), h('button', { class: 'an-bag', onclick: anaAc('raporlar') }, 'Bütün raporlar ›')), serit);
    }
    /** 2.42: tek kilit kutusu (maaşı ele veren her blok). */
    function kilitKutu(baslik, not) {
      return h('div', { class: 'kk-kutu' }, h('span', { class: 'kk-ic', 'aria-hidden': 'true' }, K.ic('kilit', 20)), h('span', { class: 'kk-m' }, h('b', null, baslik), h('small', null, not || kilitYazi())),
        h('button', { class: 'pn-btn', onclick: function () { B.ac(); } }, B.kurum() ? 'Onay iste' : 'Aç'));
    }
    function raporHukum(H, kd) {
      var as = [], ic = [];
      kd.forEach(function (x) { if (typeof x.kod !== 'number' || x.kod < 3 || x.kod > 5 || !(x.bt > 0)) return; var u = -x.ger / x.bt; (u > 1 ? as : ic).push({ ad: M.KADEME_AD[x.kod - 1] || x.ad, u: u }); });
      var c = [];
      if (ic.length) c.push(ic.map(function (z) { return z.ad; }).join(', ') + ' bütçede');
      as.forEach(function (z, i) { c.push((i || ic.length ? '; ' : '') + z.ad + ' bütçeyi '); c.push({ t: '%' + Math.round((z.u - 1) * 100) + ' aştı', c: 'kotu' }); });
      if (!c.length) c.push(H.yil + ' için bütçeli kademe yok');
      c.push('.');
      var ml = kd.filter(function (x) { return x.kod === 6; })[0];
      return hukum(c, ml && sayi(ml.ger) && Math.abs(ml.ger) >= 1 ? 'Birikime ' + kisa(Math.abs(ml.ger)) + (ml.ger < 0 ? ' gitti' : ' geri geldi') + ' (' + H.yil + ').' : null);
    }
    function raporlar(H) {
      var kd = M.kademe(H), L = liste(), gen = L[0];
      return h('div', { class: 'an an-rp' }, raporHukum(H, kd), h('button', { class: 'an-ara', onclick: araAc }, K.ic('ara', 20), h('span', null, 'Cari ya da alıcı ara')),
        H.acik ? kilitKutu('Gelirden hesaplara şelalesi', 'gelire oranlar maaşı ele verir; ' + (B.kurum() ? 'telefondan onayla açılır.' : 'şifreyle açılır.')) : null,
        h('div', { class: 'an-gen' }, gen[1].map(function (e) { return h('button', { onclick: function () { K.git(e[0]); } }, h('span', null, e[1])); })),
        h('div', { class: 'an-kdl' }, L.slice(1).map(function (g) { return kademeKutu(H, g, kd, true); })));
    }
    var EKRAN = { ana: ana, raporlar: raporlar, cd: cd, maliYil: maliYil, selale: selale, slyil: slyil, kdAy: kdAy, aylar: aylar, yillar: yillar, nakit: nakit, cari: cari, tasarruf: tasarruf, butce27: butce27, mDurum: mDurum, varlik: varlik, katman: katman, kisiler: kisiler, yatirim: yatirim, bes: bes, maliAy: maliAy, mulk: mulk, hak: hak, projeler: projeler,
      gelirAy: gelirAy, gelirYil: gelirYil, arinmaAy: arinmaAy, arinmaYil: arinmaYil, vecibeAy: vecibeAy, vecibeYil: vecibeYil, haseneAy: haseneAy, haseneYil: haseneYil };
    /** Gruplar; kurumda İşler sekmeleri yok. */
    function liste() { var k = B.kurum(); return GRUP.filter(function (g) { return !(arinmaGizli && g[2] === 2); }).map(function (g) { return [g[0], k ? g[1].filter(function (x) { return !ISLER[x[0]]; }) : g[1], g[2]]; }).filter(function (g) { return g[1].length; }); }
    return { var: var_, ekran: ekran, liste: liste, hizli: function () { return HIZLI; }, ana: function () { return ANA; }, anaIsDoldur: function () { anaIsDoldur(); }, hizliHazirla: function (ad) { if (ad === 'yatirim') { durum.pf = null; durum.pfT = null; durum.pfE = null; durum.pfSek = 'portfoy'; } }, ad: function (a) { return AD[a]; }, kisa: function (a) { return KISA[a] || AD[a]; }, grupAd: function (a) { return a === 'cd' ? (durum.cd ? durum.cd.ad : 'Cari') : GRUP_AD[a]; }, cariAc: function (a) { cariAc(a); },
      araDugme: araDugme, donus: donus, grupOf: grupOf, yenidenCiz: function () { if (var_(S.ekran) || S.ekran === 'cd') ciz(S.ekran, true); }, ayrinti: function (a) { return a === 'cd'; }, geri: function () { if (S.ekran === 'cd') cdGeri(); } };
  };
})(window);
