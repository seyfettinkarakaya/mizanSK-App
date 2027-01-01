/* MizanSK Pano · Cep 2.21 (sunucu 3.79, K-462, K-463): Bugün ve Nereye burada; öteki rapor ekranları rapor-ekran.js'te (bu dosyanın parçalarıyla).
 * Rakamlar sunucudaki görüntüden gelir; görüntü e-tablonun yardımcı tablolarıyla AYNI hesaptır (92_Pano.gs). Burada hesap yok: yalnız çizim, sıralama, oran gösterimi.
 * Yanıt uçtan uca şifreli: AES-256-CTR + HMAC-SHA256; anahtarlar isteği imzalayan anahtardan türer, MAC isteğin nonce'una ve sürüme bağlıdır (başka yanıt yerine konamaz).
 * Maaş: PIN izni yoksa sunucu `acik` görüntüyü yollar (maaşı ele veren alanlar hiç yok); kilitli alan "şifreyle açılır" der, sahte rakam çizilmez.
 * Güvenlik: metin yalnız textContent / metin düğümü; SVG öğeleri createElementNS ile; innerHTML yok. Biçim style.css + pano.css (CSP: satır içi stil yok). */
(function (kok) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg', enc = new TextEncoder(), SEMA = 1;
  var AY = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'], GUN = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  var HUK = { '✓': 'tp', '◆': 'sari', '▲': 'bad', '○': 'gri' }, HUK_SIRA = { '▲': 0, '◆': 1, '✓': 2, '○': 3 }, EI_HUK = { 1: '▲', 2: '◆', 3: '✓', 4: '○' };
  // 2.23: renkler Sheet raporlarının Klasik paletinden (kademe renkleri), koyu zemin için aynı rengin açık tonu (kontrast ≥3:1). Masraf sınıfları gül kurusunun üç tonu.
  var KR = { 1: '#558DFE', 2: '#43C6D1', 3: '#398E56', 4: '#D47A84', 5: '#90B529', 6: '#A86CD8', 7: '#DBA928' };
  var SINIF_RENK = ['#E28690', '#B35C66', '#FEBEC3'];                       // Aile, Ev, Muhtelif
  var NAKDE = ['Hazır', 'Çabuk', 'Vadeli', 'Yavaş', 'Durağan'];

  // ---------------------------------------------------------------- sayı, tarih, metin
  function sayi(v) { return typeof v === 'number' && isFinite(v); }
  function eksi(t) { t = String(t); if (/^-0([.,]0+)?$/.test(t)) t = t.slice(1); return t.replace(/^-/, '−'); }   // 2.42: sayı dili, "−0" yok
  // 2.31 (sahip 23.12: "Reel, Usd ve altın birimi her yerde olmalı"): gösterim ölçüsü. sec: sahibin seçtiği (cihazda hatırlanır); o: ekranın çizildiği;
  // carp: rapor ekranlarında 1 (veri rapor.js'te çevrilir), Bugün ve Nereye'de bugünün kuru (hazır görüntü TL'dir).
  var OL = { sec: 'tl', o: 'tl', carp: 1 }, OLCU_AD = { tl: 'TL', reel: 'Reel', usd: 'Dolar', altin: 'Altın' };
  try { var olS = localStorage.getItem('mizansk.olcu'); if (OLCU_AD[olS]) OL.sec = olS; } catch (e) { /* depo kapalı */ }
  function olcV(v) { return OL.carp === 1 ? v : v * OL.carp; }
  function grMetin(v) { var a = Math.abs(v); return eksi(v.toLocaleString('tr-TR', { maximumFractionDigits: a >= 100 ? 0 : a >= 10 ? 1 : 2 })); }
  function tl(v) {
    if (!sayi(v)) return '—'; v = olcV(v);
    if (OL.o === 'usd') return (Math.round(v) < 0 ? '−' : '') + '$' + Math.abs(Math.round(v)).toLocaleString('tr-TR');
    if (OL.o === 'altin') return grMetin(v) + ' gr';
    return eksi(Math.round(v).toLocaleString('tr-TR'));
  }
  function tlIsaret(v) { return sayi(v) ? (v > 0 ? '+' : '') + tl(v) : '—'; }
  function kisa(v) {
    if (!sayi(v)) return '—'; v = olcV(v);
    var a = Math.abs(v);
    if (OL.o === 'altin') return a < 1e5 ? grMetin(v) + ' gr' : a >= 1e6 ? eksi((v / 1e6).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })) + ' mn gr' : eksi(Math.round(v / 1e3).toLocaleString('tr-TR')) + ' bin gr';
    var on = OL.o === 'usd' ? function (t) { t = eksi(t); return t.charAt(0) === '−' ? '−$' + t.slice(1) : '$' + t; } : eksi;
    if (a >= 1e6) return on((v / 1e6).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })) + ' mn';
    if (a >= 1e3 && !(OL.o === 'usd' && a < 1e4)) return on(Math.round(v / 1e3).toLocaleString('tr-TR')) + ' bin';   // 2.31: dolarda 10 bine dek tam
    return on(Math.round(v).toLocaleString('tr-TR'));
  }
  /** Bin TL'lik değer (Bugün ve Nereye'nin sütun etiketleri): seçili ölçüde bin TL, bin dolar ya da gram. */
  function binS(v) { if (!sayi(v)) return ''; v = olcV(v); return OL.o === 'altin' ? grMetin(v * 1000) : eksi(v.toLocaleString('tr-TR', { maximumFractionDigits: Math.abs(v) < 10 && OL.o !== 'tl' ? 1 : 0 })); }
  /** Bin TL'lik grafik değeri, seçili ölçünün gösterim biriminde (bin TL, bin dolar ya da gram). */
  function binD(v) { if (!sayi(v)) return 0; v = olcV(v); return OL.o === 'altin' ? v * 1000 : v; }
  /** Kısa birim eki: bin (TL, Reel), bin $ (dolar), gr (altın). */
  function binK() { return OL.o === 'usd' ? 'bin $' : OL.o === 'altin' ? 'gr' : 'bin'; }
  /** Tutar ve birimi: TL ve Reel'de ' ₺' eklenir; dolar ve altın kendi işaretini taşır. */
  function tlB(v) { return tl(v) + (OL.o === 'usd' || OL.o === 'altin' ? '' : ' ₺'); }
  function binAd() { return OL.o === 'usd' ? 'bin dolar' : OL.o === 'altin' ? 'gram altın' : OL.o === 'reel' ? 'bin TL (2025 fiyatıyla)' : 'bin TL'; }
  /** Sunucunun hazır metnindeki TL tutarları ("≈92 bin", "bütçe 385 bin", "1,25 mn") seçili ölçüye. */
  function metinOlcu(t) {
    t = String(t == null ? '' : t);
    if (OL.carp === 1 || OL.o === 'tl') return t;
    // "92 bin", "4,62 mn" ve binlik noktalı tutar ("1.291.806"); tarih (29.01), yüzde, yıl, sayaç ve zaten çevrilmiş ($…, … gr) dokunulmaz
    return t.replace(/(\d{1,3}(?:\.\d{3})*(?:,\d+)?)(\s*(bin|mn)\b)?/g, function (m, x, u, b, i, s0) {
      var once = i > 0 ? s0.charAt(i - 1) : '', sonra = s0.slice(i + m.length);
      if (/[$\d.,]/.test(once) || /^[.,]?\d/.test(sonra) || /^\s*gr\b/.test(sonra)) return m;
      if (!b && (x.indexOf('.') < 0 || /^\s*(satır|kalem|adet|gün)/.test(sonra))) return m;
      var v = Number(x.replace(/\./g, '').replace(',', '.')) * (b === 'mn' ? 1e6 : b ? 1e3 : 1);
      return isFinite(v) ? kisa(v) : m;
    });
  }
  function yuzde(v) { return sayi(v) ? '%' + Math.round(v * 100) : ''; }
  function miktar(v) { return sayi(v) ? eksi(v.toLocaleString('tr-TR', { maximumFractionDigits: 2 })) : ''; }
  function seriTarih(s) { return new Date(Math.round((s - 25569) * 86400000)); }         // UTC alanları e-tablonun duvar saati
  function gunAy(s) { if (!sayi(s) || s < 30000) return ''; var d = seriTarih(s); return d.getUTCDate() + ' ' + AY[d.getUTCMonth()]; }
  function gunAyGun(s) { if (!sayi(s) || s < 30000) return ''; var d = seriTarih(s); return d.getUTCDate() + ' ' + AY[d.getUTCMonth()] + ' ' + GUN[d.getUTCDay()]; }
  function tarihTam(s) { if (!sayi(s) || s < 30000) return ''; var d = seriTarih(s), p = function (x) { return ('0' + x).slice(-2); }; return p(d.getUTCDate()) + '.' + p(d.getUTCMonth() + 1) + '.' + d.getUTCFullYear(); }
  function bugunSeri() { var d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000 + 25569; }
  function gunSonra(s) { if (!sayi(s)) return ''; var k = Math.floor(s) - bugunSeri(); return k === 0 ? 'bugün' : k === 1 ? 'yarın' : k > 0 ? k + ' gün' : -k + ' gün geçti'; }
  function yas(z) {
    var m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(z || ''); if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]), dk = Math.max(0, Math.round((Date.now() - d.getTime()) / 60000));
    var metin = dk < 2 ? 'az önce' : dk < 60 ? dk + ' dk önce' : dk < 1440 ? Math.floor(dk / 60) + ' saat önce' : Math.floor(dk / 1440) + ' gün önce';
    return { saat: (new Date().toDateString() === d.toDateString() ? '' : +m[3] + ' ' + AY[+m[2] - 1] + ' ') + m[4] + ':' + m[5], metin: metin, eski: dk > 1440 };
  }
  function hukum(metin) { var s = metinOlcu(metin), c = s.charAt(0); return HUK[c] ? [c, s.slice(1).trim()] : ['', s.trim()]; }   // 2.31: sunucu metnindeki tutarlar seçili ölçüde
  function hv(L, i, j) { var r = L && L[i]; if (!r) return ''; var v = r[j || 0]; return v == null ? '' : v; }
  function deger(v) { return v === '' || v == null ? '' : sayi(v) ? tl(v) : String(v); }
  function kademeAd(k) { return String(k || '').replace(/^\d+\s*/, ''); }
  function temizMetin(t) { t = String(t || '').trim(); return /Infinity|NaN/.test(t) ? '' : metinOlcu(t); }

  // ---------------------------------------------------------------- şifreli zarf (sunucu: panoSifrele_)
  function hx(u) { var s = ''; for (var i = 0; i < u.length; i++) s += ('0' + u[i].toString(16)).slice(-2); return s; }
  function u8(t) { var s = atob(t), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  async function imza(k, m) {
    var a = await crypto.subtle.importKey('raw', typeof k === 'string' ? enc.encode(k) : k, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return new Uint8Array(await crypto.subtle.sign('HMAC', a, enc.encode(m)));
  }
  function esit(a, b) { if (a.length !== b.length) return false; var f = 0; for (var i = 0; i < a.length; i++) f |= a.charCodeAt(i) ^ b.charCodeAt(i); return f === 0; }
  async function zarfAc(token, nonce, d) {
    var mk = hx(await imza(token, 'pano|mac'));
    if (!nonce || !esit(hx(await imza(mk, 'pano|' + nonce + '|' + d.v + '|' + d.iv + '|' + d.c)), String(d.m || ''))) throw new Error('Pano yanıtı doğrulanamadı');
    var ak = await crypto.subtle.importKey('raw', await imza(token, 'pano|aes'), { name: 'AES-CTR' }, false, ['decrypt']);
    var gz = await crypto.subtle.decrypt({ name: 'AES-CTR', counter: u8(d.iv), length: 64 }, ak, u8(d.c));
    return JSON.parse(await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
  }

  // ---------------------------------------------------------------- SVG
  function sv(tag, a) {
    var e = document.createElementNS(NS, tag);
    if (a) Object.keys(a).forEach(function (k) { var v = a[k]; if (v != null && v !== false) e.setAttribute(k, v); });
    Array.prototype.slice.call(arguments, 2).forEach(function (c) { if (c != null && c !== false) e.appendChild(c.nodeType ? c : document.createTextNode(String(c))); });
    return e;
  }
  function yuvarla(v) { return Math.round(v * 10) / 10; }
  function doldur(el) { el.replaceChildren.apply(el, Array.prototype.slice.call(arguments, 1).filter(function (x) { return x != null && x !== false; })); return el; }   // replaceChildren null'u "null" yazısı yapar

  kok.MizanPano = function (K) {
    var h = K.h, S = K.S, P = { tam: null, acik: null, satir: null }, ip = null, ro = [], mod = { cari: 'ay', yil: 'cari' }, surer = false, nakitApi = null;

    function kurum() { return !!(S.cfg && S.cfg.okur); }
    function izin() { return kurum() ? !!(S.kurumG && S.kurumG.e > Date.now()) : (!!S.pin || !!(S.g && S.g.e > Date.now())); }   // 2.21: kurumda izin yalnız telefon onayıyla (bellekte)
    function gecerli() { if (!izin()) P.tam = null; return (izin() && P.tam) || P.acik || null; }

    // ---------------------------------------------------------------- veri: sunucu, cihaz kopyası
    async function getir(satir) {
      var m = satir ? P.satir : (izin() ? P.tam : P.acik), q = satir ? { p: 'satir' } : {};
      if (m) q.v = m.vk;
      var d = await K.api('pano', q);
      if (d && d.yok) { var e = new Error('Pano henüz hazır değil: sunucu ilk görüntüyü bir sonraki turda yazar.'); e.kod = 'pano_yok'; throw e; }
      if (d && d.ayni && m) { m.z = d.z; m.t = Date.now(); return m; }
      var T = await zarfAc(S.cfg.token, d._n, d);
      if (!T || T.s !== SEMA) throw new Error('Pano biçimi bu uygulamadan yeni: sayfayı yenile');
      var k = { vk: d.v, z: d.z, k: d.k, T: T, t: Date.now() };
      P[d.k] = k; kopyaYaz(k);
      return k;
    }
    function kopyaYaz(k) {
      if (kurum() || k.k === 'satir' || ((k.k === 'tam' || k.k === 'r' || k.k === 'y') && !S.faceId)) return;             // kurumda cihazda hiç kopya yok; maaşlı görüntü yalnız Face ID kipinde
      K.Depo().ozelYaz('onb:pano-' + k.k, k).catch(function () { /* kopya ikinci planda */ });
    }
    async function kopyaYukle() {
      if (kurum()) return;
      var adlar = S.faceId ? ['tam', 'acik'] : ['acik'];
      for (var i = 0; i < adlar.length; i++) {
        try { var k = await K.Depo().ozelOku('onb:pano-' + adlar[i]); if (k && k.T && k.T.s === SEMA && !P[adlar[i]]) { k.t = 0; P[adlar[i]] = k; } } catch (e) { /* yok */ }
      }
    }
    // 2.21: rapor takımı (r | ra) ve önceki yıllar (y | ya); cihaz kopyası izin kipine göre ayrı anahtarda
    function rKip(p) { return izin() ? p : (p === 'r' ? 'ra' : 'ya'); }
    function rGecerli(p) { var m = P[p]; return m && m.k === rKip(p) ? m : null; }
    async function getirP(p) {
      var m = rGecerli(p), q = { p: p };
      if (!m && !kurum() && !P['_k' + p]) { P['_k' + p] = 1; try { var c = await K.Depo().ozelOku('onb:pano-' + rKip(p)); if (c && c.T && c.T.s === SEMA && c.k === rKip(p)) { c.t = 0; P[p] = m = c; } } catch (e) { /* kopya yok */ } }
      if (m) q.v = m.vk;
      var d = await K.api('pano', q);
      if (d && d.yok) { var e = new Error('Pano henüz hazır değil: sunucu ilk görüntüyü bir sonraki turda yazar.'); e.kod = 'pano_yok'; throw e; }
      if (d && d.ayni && m) { m.z = d.z; m.t = Date.now(); return m; }
      var T = await zarfAc(S.cfg.token, d._n, d);
      if (!T || T.s !== SEMA) throw new Error('Pano biçimi bu uygulamadan yeni: sayfayı yenile');
      var k = { vk: d.v, z: d.z, k: d.k, T: T, t: Date.now() };
      P[p] = k;
      if (!kurum() && (d.k === 'ra' || d.k === 'ya' || S.faceId)) K.Depo().ozelYaz('onb:pano-' + d.k, k).catch(function () { /* kopya ikinci planda */ });
      return k;
    }

    // ---------------------------------------------------------------- ekran
    function ekran(ad) {
      if (raporEkrani(ad)) { temizle(); return RE.ekran(ad); }
      var kap = K.ekranHazir(false); kap.classList.add('pn-ekran');
      var g = gecerli();
      if (g) { ciz(ad, g); if (RE && RE.donus) RE.donus(ad, kap); if (!g.t || Date.now() - g.t > 60000 || (izin() && g.k !== 'tam')) tazele(); return; }
      temizle(); kap.replaceChildren(h('div', { class: 'pn' }, ust(ad, null), K.yukleniyor('Pano yükleniyor…'))); tazele(true);
    }
    function panoEkrani() { return S.ekran === 'bugun' || S.ekran === 'nereye'; }
    function raporEkrani(ad) { return RE && RE.var(ad || S.ekran); }
    function tazele(ilk) {
      if (surer) return; surer = true; S.tazeleniyor = S.tazeleniyor || {}; S.tazeleniyor.pano = true; K.tazeIsaret();
      function bitti() { surer = false; S.tazeleniyor.pano = false; K.tazeIsaret(); }
      getir(false).then(function () { bitti(); if (panoEkrani() && !S.altEkran) ciz(S.ekran, gecerli(), true); },
        function (e) { bitti(); if (!panoEkrani()) return; if (ilk || !gecerli()) hataCiz(e); else K.toast(K.hataMetni(e)); });
    }
    function hataCiz(e) {
      var kap = document.getElementById('ek'); if (!kap) return;
      kap.replaceChildren(h('div', { class: 'pn' }, ust(S.ekran, null), h('div', { class: 'bos' }, K.hataMetni(e), h('div', { class: 'pn-ara' }, h('button', { class: 'btn o', onclick: function () { ekran(S.ekran); } }, 'Yeniden dene')))));
    }
    function temizle() { ro.forEach(function (r) { r.disconnect(); }); ro = []; ipGizle(); nakitApi = null; }
    function ciz(ad, g, koru) {
      var kap = document.getElementById('ek'); if (!kap || !g) return;
      var y = koru ? kap.scrollTop : 0; temizle();
      var kt = OL.sec !== 'tl' && kok.MizanRapor ? kok.MizanRapor.olcuKat(bkGetir(), OL.sec) : null;   // 2.31: hazır görüntü TL; gösterimde bugünün kuruyla
      olcuKur(kt ? OL.sec : 'tl', kt || 1);
      if (OL.sec !== 'tl' && !kt && !rGecerli('r')) getirP('r').then(function () { if (S.ekran === ad && gecerli()) ciz(ad, gecerli(), true); }, function () { /* kur yok: TL kalır */ });
      var gov = ad === 'nereye' ? nereye(g.T) : bugun(g.T, g.k === 'acik');
      if (OL.o !== 'tl') gov = [h('div', { class: 'pn-not pn-olcu-not' }, { usd: 'Tutarlar dolarla, bugünün kuruyla.', altin: 'Tutarlar gram altınla, bugünün fiyatıyla.', reel: 'Tutarlar 2025 fiyatlarıyla, bugünün TÜFE’siyle.' }[OL.o] + ' Yüzde ve oranlar değişmez. Yıl toplamı, her işlemi kendi gününün kuruyla çeviren Yıllar ekranından biraz farklı olabilir.'), gov];
      kap.replaceChildren(h('div', { class: 'pn' + (g.k === 'acik' ? ' pn-acik' : '') }, ust(ad, g), gov));
      sonra(kap); if (koru) kap.scrollTop = y;
    }
    async function ac() {
      if (kurum()) return telefonOnay();
      if (await K.gizliAc()) { P.tam = null; yeniden(); }
    }
    function yeniden() { if (raporEkrani()) RE.ekran(S.ekran); else if (panoEkrani()) tazele(); }
    // 2.21 (K-463): kurum bilgisayarı maaşlı görünümü telefondan ister; izin 15 dk yalnız bellekte (S.kurumG), sayfa kapanınca ya da kilitte biter
    var onayDurum = null;
    function telefonOnay() {
      if (onayDurum) return;
      var kod = h('div', { class: 'pn-onay-kod num' }, '····'), dur = h('div', { class: 'pn-alt' }, 'İstek gönderiliyor…'), iptal = false, kalan = 0, zam = null;
      var kutu = h('div', { class: 'pn-ort pn-ort-orta' }, h('section', { class: 'pn-onay', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Telefondan onay' },
        h('h2', null, 'Telefondan onay'), h('p', null, 'Telefonunda Mizan’ı aç. Çıkan istekte bu kodu gör ve Face ID ya da şifreyle onayla. İzin 15 dakika sürer; bu bilgisayara hiçbir şey yazılmaz.'),
        kod, dur, h('div', { class: 'pn-ara' }, h('button', { class: 'pn-btn', onclick: kapat }, 'Vazgeç'))));
      function kapat() { iptal = true; if (zam) clearTimeout(zam); kutu.remove(); onayDurum = null; }
      onayDurum = kutu; document.body.appendChild(kutu);
      K.api('onayIste', { is: 'iste' }).then(function (r) {
        if (iptal) return; kod.textContent = r.kod; kalan = r.sure || 300; var bas = Date.now(), id = r.id;
        (function yokla() {
          if (iptal) return; var k = Math.max(0, Math.round(kalan - (Date.now() - bas) / 1000));
          dur.textContent = 'Telefondan onay bekleniyor · ' + Math.floor(k / 60) + ':' + ('0' + k % 60).slice(-2);
          if (k <= 0) { dur.textContent = 'Süre doldu; yeniden iste.'; return; }
          K.api('onayIste', { is: 'durum', id: id }).then(function (d) {
            if (iptal) return;
            if (d.durum === 'onayli' && d.g) { S.kurumG = d.g; kapat(); izinZamanla(); K.toast('Maaşlı görünüm 15 dakika açık'); yeniden(); return; }
            if (d.durum === 'red') { dur.textContent = 'Telefondan reddedildi.'; return; }
            if (d.durum === 'süre' || d.durum === 'yok') { dur.textContent = 'Süre doldu; yeniden iste.'; return; }
            zam = setTimeout(yokla, 3000);
          }, function () { if (!iptal) zam = setTimeout(yokla, 5000); });
        })();
      }, function (e) { if (!iptal) dur.textContent = K.hataMetni(e); });
    }
    var izinZam = null;
    function izinZamanla() {
      if (izinZam) clearTimeout(izinZam);
      var g = S.kurumG; if (!g) return;
      izinZam = setTimeout(function () { S.kurumG = null; P.tam = null; P.r = null; P.y = null; K.toast('Maaşlı görünümün süresi doldu'); yeniden(); }, Math.max(1000, g.e - Date.now()));
    }
    function kurumKapat() { S.kurumG = null; if (izinZam) clearTimeout(izinZam); P.tam = null; P.r = null; P.y = null; yeniden(); }

    function kilitDugme(kapali) {
      if (kurum() && izin()) { var dk = Math.max(1, Math.round((S.kurumG.e - Date.now()) / 60000)); return h('span', { class: 'pn-cip' }, 'Maaş açık · ' + dk + ' dk', h('button', { class: 'pn-baglanti', onclick: kurumKapat }, 'Kapat')); }
      if (!kapali) return null;
      var m = kurum() ? 'Maaşı aç · telefondan onay' : 'Şifreyle aç';
      return h('button', { class: 'pn-btn pn-kilit-d', 'aria-label': m, onclick: ac }, K.ic('kilit', 18), h('span', { class: 'pn-dt' }, m));   // 2.22: telefonda yalnız simge
    }
    function ust(ad, g) {
      return ustKur({ ad: ad, baslik: (RE && RE.ad(ad)) || (ad === 'nereye' ? 'Masraf · Bu ay' : 'Şelale · Bugün'), y: g ? yas(g.z) : null, kapali: g && g.k === 'acik', yazdir: !!g, yenile: function () { tazele(); },
        ek: ad === 'nereye' && g ? [h('button', { class: 'pn-btn pn-csv', onclick: csvHareket }, 'CSV indir')] : null });
    }
    // ---------------------------------------------------------------- 2.22: başlık ve grubun sekmeleri (bütün rapor ekranlarında ortak)
    // Bilgisayarda: ad, son güncelleme, eylemler (kilit, CSV, Yazdır, Yenile). Telefonda (<1100 px) tek satır: kısa ad · saat (dokununca yenile) · kilit simgesi · İşler;
    // altında grubun ekranları yapışık sekme şeridi. Hangisinin görüneceğini pano.css seçer (aynı DOM; pencere daralınca da doğru).
    function grupBul(ad) { var o = RE && RE.grupOf ? RE.grupOf(ad) : undefined; if (o !== undefined) return o; var L = RE ? RE.liste() : [], g = null; L.forEach(function (x) { if (!g && x[1].some(function (y) { return y[0] === ad; })) g = x; }); return g; }
    function kisaAd(ad) { return (RE && RE.kisa(ad)) || ''; }
    function ustKur(o) {
      var y = o.y, sag = h('div', { class: 'pn-eylem' });
      sag.appendChild(h('button', { class: 'pn-btn pn-saat' + (y && y.eski ? ' sari' : ''), 'aria-label': y ? 'Son güncelleme ' + y.saat + ', ' + y.metin + '. Yenile' : 'Yenile', onclick: o.yenile },
        y ? h('span', null, (y.eski ? '◆ ' : '') + y.saat) : null, K.ic('yenile', 18)));
      sag.appendChild(olcuDugme());   // 2.31: TL / Reel / Dolar / Altın, her ekranda
      if (RE && RE.araDugme) sag.appendChild(RE.araDugme());   // 2.30: her rapor ekranında cari arama
      var kd = kilitDugme(o.kapali); if (kd) sag.appendChild(kd);
      (o.ek || []).forEach(function (b) { if (b) sag.appendChild(b); });
      if (o.yazdir) sag.appendChild(h('button', { class: 'pn-btn pn-yazdir', onclick: function () { window.print(); } }, 'Yazdır'));
      sag.appendChild(h('button', { class: 'pn-btn pn-yenile', onclick: o.yenile }, 'Yenile'));
      if (kurum()) sag.appendChild(h('button', { class: 'pn-btn', onclick: function () { K.kilitle(); } }, 'Kilitle'));
      var isd = K.isDugme ? K.isDugme() : null; if (isd) sag.appendChild(isd);
      var bas = h('header', { class: 'pn-ust' + (o.geri ? ' pn-ust-geri' : '') }, o.geri ? h('button', { class: 'pn-btn pn-geri', 'aria-label': 'Geri', onclick: o.geri }, '‹') : null,   // 2.30: ayrıntı ekranında geri
        h('div', { class: 'pn-bas' + (o.yol ? ' pn-bas-yol' : '') }, o.yol ? h('span', { class: 'pn-yol' }, o.yol) : null,
          h('h1', null, o.yol ? h('span', null, o.baslik) : [h('span', { class: 'pn-ad-u' }, o.baslik), h('span', { class: 'pn-ad-k' }, (RE && RE.grupAd(o.ad)) || kisaAd(o.ad) || o.baslik)]),   // 2.25: telefonda başlık kademe adı, ekranlar altta sekme
          !o.yol ? h('span', { class: 'pn-gun num' + (y && y.eski ? ' sari' : '') }, gunMetni() + (y ? ' · ' + (y.eski ? '◆ ' : '') + y.saat : '')) : null,   // 2.42: telefonda başlığın altında gün ve saat
          y && !o.yol ? h('span', { class: 'pn-yas' + (y.eski ? ' sari' : '') }, (y.eski ? '◆ ' : '') + 'son güncelleme ' + y.saat + ' · ' + y.metin) : null, o.yasEk || null), sag);
      if (o.sekme === false) return [bas];
      var g = grupBul(o.ad), kr = g && g[2] ? ' kr kr' + g[2] : '';
      if (o.sekme && o.sekme.length > 1) return [bas, sekmeNav(o.sekme, 'pn-sekme pn-sekme-ic' + kr, o.sekmeAd || 'sekmeler')];   // 2.25: ekranın kendi sekmeleri (ör. mülk mülk)
      return [bas, g && g[1].length > 1 ? sekmeNav(g[1].map(function (x) { return { ad: kisaAd(x[0]) || x[1], on: x[0] === o.ad, veri: x[0], fn: function () { if (x[0] !== S.ekran) K.git(x[0]); } }; }), 'pn-sekme' + kr, g[0] + ' raporları') : null];
    }
    /** 2.42: tek sekme dili. Hap kabı; en çok dört düğme: dörtten fazlaysa ilk üçü ve "Daha" (gerisi alttan açılan listede; seçili olan oradaysa Daha onun adını taşır). */
    function gunMetni() { var d = new Date(); return d.getDate() + ' ' + ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'][d.getMonth()]; }
    var SEKME_AZAMI = 4;
    function sekmeNav(L, sinif, etiket) {
      var dug = function (x) { return h('button', { 'data-ad': x.veri || null, class: x.on ? 'on' : '', 'aria-current': x.on ? 'page' : null, onclick: x.fn }, x.ad); };
      if (L.length <= SEKME_AZAMI) return h('nav', { class: sinif, 'aria-label': etiket }, L.map(dug));
      var kalan = L.slice(SEKME_AZAMI - 1), sec = kalan.filter(function (x) { return x.on; })[0];   // bilgisayarda hepsi görünür, Daha yok (pano.css)
      var daha = h('button', { class: 'pn-sk-daha' + (sec ? ' on' : ''), 'aria-haspopup': 'dialog', 'aria-current': sec ? 'page' : null, onclick: function () {
        cekmece(etiket.replace(/ raporları$/, ''), function (gov, kapat) {
          gov.appendChild(h('div', { class: 'pn-olcu-l pn-sk-l' }, L.map(function (x) { return h('button', { 'data-ad': x.veri || null, class: 'pn-olcu-s' + (x.on ? ' on' : ''), 'aria-current': x.on ? 'page' : null, onclick: function () { kapat(); x.fn(); } }, h('b', null, x.ad)); })));
        });
      } }, sec ? sec.ad : 'Daha', h('span', { class: 'pn-sk-ok', 'aria-hidden': 'true' }, ' ▾'));
      return h('nav', { class: sinif + ' pn-sekme-4', 'aria-label': etiket }, L.map(function (x, i) { var b = dug(x); if (i >= SEKME_AZAMI - 1) b.classList.add('sk-f'); return b; }).concat([daha]));
    }
    // ---------------------------------------------------------------- 2.31: ölçü (TL, Reel, Dolar, Altın)
    function olcuKur(o, carp) { OL.o = OLCU_AD[o] ? o : 'tl'; OL.carp = sayi(carp) && carp > 0 ? carp : 1; }
    function bkGetir() { var r = rGecerli('r'); return r && r.T ? r.T.bk || null : null; }
    function olcuYaz(o) {
      if (!OLCU_AD[o]) return; OL.sec = o; try { localStorage.setItem('mizansk.olcu', o); } catch (e) { /* depo kapalı: bu oturumda geçerli */ }
      if (raporEkrani()) { if (RE.yenidenCiz) RE.yenidenCiz(); } else if (panoEkrani()) { var g = gecerli(); if (g) ciz(S.ekran, g, true); }
      document.querySelectorAll('.pn-olcu').forEach(function (b) { b.textContent = OLCU_AD[OL.o]; b.classList.toggle('on', OL.o !== 'tl'); b.setAttribute('aria-label', 'Ölçü ' + OLCU_AD[OL.o] + '. Değiştir'); });   // başlık yeniden kurulmadan da güncel
    }
    function olcuDugme() {
      return h('button', { class: 'pn-btn pn-olcu' + (OL.o !== 'tl' ? ' on' : ''), 'aria-label': 'Ölçü ' + OLCU_AD[OL.o] + '. Değiştir', onclick: olcuAc }, OLCU_AD[OL.o]);
    }
    function sayiYaz(v, d) { return sayi(v) ? v.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—'; }
    function kurMetni(bk) {
      var tk = Object.keys(bk.tf || {}).sort(), son = tk[tk.length - 1], p = [];
      if (sayi(bk.USD)) p.push('1 dolar ' + sayiYaz(bk.USD, 2) + ' TL');
      if (sayi(bk.GAU)) p.push('1 gram altın ' + sayiYaz(Math.round(bk.GAU), 0) + ' TL');
      if (son) p.push('TÜFE ' + AY[Number(son.slice(4)) - 1] + ' ' + son.slice(0, 4) + ' ' + sayiYaz(bk.tf[son], 1) + ' (2025 = 100)');
      return 'Bugünün kuru: ' + p.join(' · ') + '.';
    }
    function olcuAc() {
      var bk = bkGetir(), M = kok.MizanRapor;
      var L = [['tl', 'TL', 'Her tutar kendi günündeki TL’siyle; yıllar arasında enflasyon da içindedir.'],
        ['reel', 'Reel (2025 TL)', 'TL, 2025 fiyatlarına çevrilmiş (TÜFE). Yılları enflasyondan arınmış karşılaştırır.'],
        ['usd', 'Dolar', 'Her işlem kendi gününün dolar kuruyla; bakiye, değer ve plan bugünün kuruyla.'],
        ['altin', 'Altın (gram)', 'Her işlem kendi gününün gram altın fiyatıyla; bakiye, değer ve plan bugünün fiyatıyla.']];
      cekmece('Ölçü', function (gov, kapat) {
        gov.appendChild(h('div', { class: 'pn-olcu-l', role: 'radiogroup', 'aria-label': 'Ölçü' }, L.map(function (x) {
          var yok = x[0] !== 'tl' && !(M && M.olcuKat(bk, x[0]));
          return h('button', { class: 'pn-olcu-s' + (OL.sec === x[0] ? ' on' : ''), role: 'radio', 'aria-checked': OL.sec === x[0] ? 'true' : 'false', disabled: yok, onclick: function () { kapat(); olcuYaz(x[0]); } },
            h('b', null, x[1]), h('span', null, yok ? 'Kur bilgisi henüz gelmedi; rapor yüklenince seçilebilir.' : x[2]));
        })));
        gov.appendChild(h('div', { class: 'pn-not' }, (bk ? kurMetni(bk) + ' ' : '') + 'Seçim bu cihazda hatırlanır ve bütün rapor ekranlarında geçerlidir. Döviz miktarı, adet, oran ve ay sayısı değişmez.'));
      });
    }
    /** Çizimden sonra: etkin sekme ortaya; yana taşan tablonun sağ kenarı solar (sonuna gelince kalkar). */
    function sonra(kap) {
      var n = kap.querySelector('.pn-sekme'), on = n && n.querySelector('.on');
      if (on && n.scrollWidth > n.clientWidth) n.scrollLeft = on.offsetLeft - (n.clientWidth - on.offsetWidth) / 2;
      kaydirIpucu(kap);
    }
    function kaydirIpucu(kap) {
      Array.prototype.forEach.call(kap.querySelectorAll('.rp-kap, .pn-sekme'), function (k) {
        var son = function () { k.classList.toggle('kt-son', k.scrollLeft + k.clientWidth >= k.scrollWidth - 2); };
        k.classList.toggle('kt-tasar', k.scrollWidth > k.clientWidth + 2); son();
        if (!k.dataset.ip) { k.dataset.ip = '1'; k.addEventListener('scroll', son, { passive: true }); }
      });
    }
    kok.addEventListener('resize', function () { var kap = document.getElementById('ek'); if (kap && (panoEkrani() || raporEkrani())) kaydirIpucu(kap); });

    // ---------------------------------------------------------------- ortak parçalar
    function panel(sinif, baslik, sag, govde) {
      return h('section', { class: 'pn-panel pn-' + sinif }, h('div', { class: 'pn-p-bas' }, h('h2', null, baslik), sag == null ? null : (sag.nodeType ? sag : h('span', { class: 'pn-p-sag' }, sag))), govde);
    }
    function rozet(sem, metin) { return h('div', { class: 'pn-rozet ' + (HUK[sem] || 'gri') }, sem ? h('b', null, sem) : null, h('span', null, metin)); }
    function kilitNot(metin) {
      return h('div', { class: 'pn-kilitli' }, K.ic('kilit', 20), h('button', { class: 'pn-baglanti', onclick: ac }, kurum() ? 'telefondan onayla açılır' : metin || 'şifreyle açılır'));   // 2.21: kurumda telefon onayı
    }
    function kpi(o) {
      // 2.25: git ekran adı (raporu açar) ya da işlev (aynı ekranda ayrıntıya iner)
      var fn = typeof o.git === 'function' ? o.git : o.git ? function () { K.git(o.git); } : null;
      var et = fn ? h('button', { class: 'pn-et pn-et-git', 'aria-label': o.et + ': ' + (typeof o.git === 'string' ? (RE ? RE.ad(o.git) || '' : '') + ' raporunu aç' : 'ayrıntıyı aç'), onclick: fn }, o.et) : h('div', { class: 'pn-et' }, o.et);
      var k = h('section', { class: 'pn-kpi' + (o.ek ? ' pn-kpi-ek' : '') + (fn ? ' pn-kpi-git' : '') }, et,
        o.kilit ? kilitNot() : h('div', { class: 'pn-buyuk num' + (o.kirmizi ? ' kirmizi' : '') }, o.buyuk),
        o.alt1 ? h('div', { class: 'pn-alt1' }, o.alt1) : null, o.rozet && o.rozet[1] ? rozet(o.rozet[0], o.rozet[1]) : null, o.cubuk || null, o.ek || null,
        o.alt ? h('div', { class: 'pn-alt' }, o.alt) : null);
      if (fn) k.addEventListener('click', function (e) { if (!e.target.closest('button, a')) fn(); });   // 2.22: kutunun boş yerine dokunmak da raporu açar
      return k;
    }
    /** 2.25: aynı ekranda ayrıntıya iner. hedef: panel başlığının (h2) başı ya da '.' ile başlayan seçici; bulunan öğe kısaca vurgulanır. */
    function bolum(hedef) {
      return function () {
        var kap = document.getElementById('ek'); if (!kap) return;
        var el = null;
        if (hedef.charAt(0) === '.') el = kap.querySelector(hedef);
        else Array.prototype.some.call(kap.querySelectorAll('.pn-panel'), function (p) { var t = p.querySelector('h2'); if (t && t.textContent.trim().indexOf(hedef) === 0) { el = p; return true; } return false; });
        if (!el) return;
        var az = kok.matchMedia && kok.matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({ behavior: az ? 'auto' : 'smooth', block: 'start' });
        el.classList.remove('pn-vurgu'); void el.offsetWidth; el.classList.add('pn-vurgu');
        setTimeout(function () { el.classList.remove('pn-vurgu'); }, 1600);
      };
    }
    /** 2.25: satırı dokunulur yapar (klavyede Enter); içindeki düğme kendi işini yapar. */
    function tik(el, fn) {
      el.classList.add('pn-tik'); if (!el.hasAttribute('role')) el.setAttribute('role', 'button'); if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
      el.addEventListener('click', function (e) { var b = e.target.closest('button, a, input'); if (b && b !== el && el.contains(b)) return; fn(); });
      el.addEventListener('keydown', function (e) { if (e.target === el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); fn(); } });
      return el;
    }
    /** 2.25: başka raporu açar ve oradaki bölüme iner. */
    function gitBolum(ekran, hedef) { return function () { K.git(ekran); setTimeout(bolum(hedef), 80); }; }
    /** Bütçe çubuğu: ölçek bütçenin %0–125'i (bütçe çentiği %80'de); harcanan dolu, plan açık, kalan boş çerçeve, aşım kırmızı, olağan seyir ince çizgi. */
    function cubuk(o) {
      if (!(sayi(o.b) && o.b > 0)) return null;
      var h0 = sayi(o.h) ? o.h : 0, p0 = sayi(o.p) ? o.p : 0; if (p0 < 0) { h0 += p0; p0 = 0; }   // beklenen iade (eksi plan) harcanandan düşülür: yüzde satırla aynı
      var hh = Math.max(0, h0), pp = Math.max(0, p0), olc = function (v) { return Math.max(0, Math.min(1.25, v / o.b)) / 1.25 * 100; };
      var bx = olc(o.b), hx1 = olc(hh), px = olc(hh + pp), oran = (hh + pp) / o.b, c = h('div', { class: 'pn-cubuk' + (o.ince ? ' ince' : '') });
      var parca = function (sinif, sol, gen) { if (gen <= 0) return; var e = h('i', { class: sinif }); e.style.left = sol + '%'; e.style.width = gen + '%'; c.appendChild(e); };
      parca('pn-c-cerceve', 0, bx); parca('pn-c-h', 0, Math.min(hx1, bx)); parca('pn-c-p', Math.min(hx1, bx), Math.min(px, bx) - Math.min(hx1, bx)); parca('pn-c-a', bx, px - bx);
      var cn = h('i', { class: 'pn-c-c' }); cn.style.left = 'calc(' + bx + '% - 1px)'; c.appendChild(cn);
      if (sayi(o.o) && o.o > 0) { var ol = h('i', { class: 'pn-c-o' }); ol.style.left = 'calc(' + olc(o.o * o.b) + '% - 1px)'; c.appendChild(ol); }
      c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'harcanan ' + tl(hh) + ', plan ' + tl(pp) + ', bütçe ' + tl(o.b) + ' (' + yuzde(oran) + ')');
      return oran > 1.25 ? h('div', { class: 'pn-cubuk-sar' }, c, h('span', { class: 'pn-tas' }, '▶ ' + yuzde(oran))) : c;
    }
    function grafik(kutu, fn) {
      var son = 0, r = new ResizeObserver(function (e) { var w = Math.floor(e[0].contentRect.width); if (w > 40 && Math.abs(w - son) > 2) { son = w; fn(w); } });
      r.observe(kutu); ro.push(r);
    }
    // değer kutusu (üzerine gelince / odakta)
    function ipGoster(x, y, satirlar) {
      if (!ip) { ip = h('div', { class: 'pn-ip', role: 'tooltip' }); document.body.appendChild(ip); }
      ip.replaceChildren.apply(ip, satirlar.filter(Boolean).map(function (s, i) { return h('div', { class: i ? '' : 'b' }, s); }));
      ip.hidden = false;
      var r = ip.getBoundingClientRect(), l = Math.min(window.innerWidth - r.width - 8, Math.max(8, x + 14)), t = y - r.height - 12;
      if (t < 8) t = y + 18;
      ip.style.left = l + 'px'; ip.style.top = t + 'px';
    }
    function ipGizle() { if (ip) ip.hidden = true; }
    function odakIp(el, satirlar) {
      el.addEventListener('pointerenter', function (e) { ipGoster(e.clientX, e.clientY, satirlar()); });
      el.addEventListener('pointermove', function (e) { ipGoster(e.clientX, e.clientY, satirlar()); });
      el.addEventListener('pointerleave', ipGizle); el.addEventListener('blur', ipGizle);
      el.addEventListener('focus', function () { var r = el.getBoundingClientRect(); ipGoster(r.left + r.width / 2, r.top, satirlar()); });
    }
    /** Sütun grafiği: veri [{ad, deg: [yığın], top, ip: [satır]}]; cizgi: bütçe payı; etiket(i): sütunun üstündeki değer ya da null. */
    function kolonlar(kutu, o) {
      grafik(kutu, function (w) {
        var H = o.H || 180, pt = 26, pb = 28, n = o.veri.length || 1, slot = w / n, bw = Math.max(6, Math.min(40, slot * 0.62));
        var ust = Math.max.apply(null, o.veri.map(function (v) { return v.top || 0; }).concat([o.cizgi || 0, 1e-9])) * 1.08;
        var dip = Math.max.apply(null, o.veri.map(function (v) { return sayi(v.asagi) && v.asagi > 0 ? v.asagi : 0; }).concat([0])) * 1.08;   // 2.33: iki yönlü (sıfırın altına inen çubuk)
        var sy = function (v) { return pt + (ust - v) / (ust + dip) * (H - pt - pb); }, svg = sv('svg', { class: 'pn-svg', width: w, height: H, viewBox: '0 0 ' + w + ' ' + H, 'aria-hidden': 'true' });
        svg.appendChild(sv('line', { class: 'pn-eksen', x1: 0, x2: w, y1: sy(0), y2: sy(0) }));
        var ets = [], lw = Math.max.apply(null, o.veri.map(function (v) { return String(v.ad).length; }).concat([1])) * 8.5 + 6, eAdim = Math.max(1, Math.ceil(lw / slot));   // dar ekranda ay adları üst üste binmesin: sondan başlayarak seyrelt
        o.veri.forEach(function (v, i) {
          var x = i * slot + (slot - bw) / 2, alt = 0;
          (v.deg || []).forEach(function (d, j) {
            if (!(sayi(d) && d > 0)) return;
            var y1 = sy(alt + d), y0 = sy(alt); alt += d;
            var hh = Math.max(0, yuvarla(y0 - y1 - (j ? 2 : 0))), rk = (o.renk || [])[j] || '#7AA2FF';
            if (v.ileri) svg.appendChild(sv('rect', { class: 'pn-ileri', x: yuvarla(x + 1), y: yuvarla(y1 + 1), width: Math.max(0, yuvarla(bw - 2)), height: Math.max(0, hh - 1), rx: 3, stroke: rk }));   // 2.30: öngörü / yazılı plan kesik çerçeve
            else svg.appendChild(sv('rect', { x: yuvarla(x), y: yuvarla(y1), width: yuvarla(bw), height: hh, rx: 3, fill: rk, 'fill-opacity': v.sec ? 1 : v.soluk ? 0.5 : o.secVar ? 0.42 : 1 }));
          });
          if (sayi(v.asagi) && v.asagi > 0) {
            var ya = sy(0), yb = sy(-v.asagi), hA = Math.max(0, yuvarla(yb - ya - 1)), rA = (o.renk || [])[1] || '#8792A2';
            if (v.ileri) svg.appendChild(sv('rect', { class: 'pn-ileri', x: yuvarla(x + 1), y: yuvarla(ya + 2), width: Math.max(0, yuvarla(bw - 2)), height: Math.max(0, hA - 1), rx: 3, stroke: rA }));
            else svg.appendChild(sv('rect', { x: yuvarla(x), y: yuvarla(ya + 1), width: yuvarla(bw), height: hA, rx: 3, fill: rA, 'fill-opacity': v.sec ? 1 : v.soluk ? 0.5 : o.secVar ? 0.42 : 1 }));
          }
          var et = o.etiket ? o.etiket(i) : null;
          var ey = sy(alt) - 7, cy = sayi(o.cizgi) && o.cizgi > 0 ? sy(o.cizgi) : null;
          if (cy != null && cy > ey - 15 && cy < ey + 5) ey = cy - 5;                          // etiket çizginin üstüne çıkar (çizgi rakamın içinden geçmesin)
          if (et) ets.push(sv('text', { class: 'pn-t', x: yuvarla(x + bw / 2), y: yuvarla(ey), 'text-anchor': 'middle' }, et));
          if ((n - 1 - i) % eAdim === 0 || v.sec) svg.appendChild(sv('text', { class: 'pn-t pn-t2' + (v.sec ? ' on' : ''), x: yuvarla(x + bw / 2), y: H - 7, 'text-anchor': 'middle' }, v.ad));
        });
        if (sayi(o.cizgi) && o.cizgi > 0) svg.appendChild(sv('line', { class: 'pn-butce', x1: 0, x2: w, y1: yuvarla(sy(o.cizgi)), y2: yuvarla(sy(o.cizgi)) }));   // adı lejantta (sütun etiketiyle çakışmasın)
        ets.forEach(function (t) { svg.appendChild(t); });   // değer etiketleri çizginin üstünde (zemin renkli kenarla okunur)
        var dokun = h('div', { class: 'pn-dokun' });
        o.veri.forEach(function (v, i) {
          var b = h('button', { class: 'pn-dk-alan', 'aria-label': (v.ip || [v.ad]).join(', '), 'aria-pressed': o.secVar ? String(!!v.sec) : null }); b.style.left = (i * slot) + 'px'; b.style.width = slot + 'px';
          odakIp(b, function () { return v.ip || [v.ad]; }); if (o.tikla) b.onclick = function () { o.tikla(i); };
          dokun.appendChild(b);
        });
        kutu.replaceChildren(svg, dokun);
      });
    }
    /** İnce çizgi (mini): uç değerleri etiketli, eksen yok. */
    function mini(kutu, noktalar, o) {
      o = o || {};
      grafik(kutu, function (w) {
        var H = o.H || 56, L = noktalar.filter(function (p) { return sayi(p[0]) && sayi(p[1]); }); if (L.length < 2) { kutu.replaceChildren(); return; }
        var x0 = L[0][0], x1 = L[L.length - 1][0], lo = Math.min.apply(null, L.map(function (p) { return p[1]; })), hi = Math.max.apply(null, L.map(function (p) { return p[1]; }));
        if (hi === lo) { hi += 1; lo -= 1; }
        var px = 4, sx = function (x) { return px + (x - x0) / (x1 - x0 || 1) * (w - 2 * px); }, sy = function (v) { return 6 + (1 - (v - lo) / (hi - lo)) * (H - 12); };
        var d = L.map(function (p, i) { return (i ? 'L' : 'M') + yuvarla(sx(p[0])) + ' ' + yuvarla(sy(p[1])); }).join(' ');
        var son = L[L.length - 1], svg = sv('svg', { class: 'pn-svg', width: w, height: H, viewBox: '0 0 ' + w + ' ' + H, 'aria-hidden': 'true' },
          sv('path', { d: d, class: 'pn-cizgi' }), sv('circle', { cx: yuvarla(sx(son[0])), cy: yuvarla(sy(son[1])), r: 3.5, class: 'pn-nokta' }));
        kutu.replaceChildren(svg);
      });
    }

    // ---------------------------------------------------------------- Bugün
    function bugun(T, A) {
      var b = T.b || {};
      var c = function (i) { return hv(b.cc, i); }, cr = (b.cr || [])[0] || [];
      return h('div', null, c(3) > 0 ? hkKur(c(14), c(6), cr[1] ? cr[1] + ' ' + (cr[2] || '') : '') : null, h('div', { class: 'pn-serit pn-serit-b' }, kpiButce(b), kpiDip(b, A), kpiNakit(b, A), kpiNv(T, b, A)), dikkat(b),
        h('div', { class: 'pn-iki' }, h('div', { class: 'pn-yigin' }, panelYaklasan(b, A), panelKartlar(b)), h('div', { class: 'pn-yigin' }, panelNakit(b, A), panelHesaplar(T))));
    }
    function kpiButce(b) {
      var c = function (i) { return hv(b.cc, i); }, cr = (b.cr || [])[0] || [];
      if (!(c(3) > 0)) return kpi({ et: 'Bu ay bütçe', buyuk: '—', alt1: 'bu ay için bütçe yazılmamış', git: 'nereye' });
      return kpi({ git: 'nereye', et: 'Bu ay bütçeden kalan · ' + c(14), buyuk: tl(c(6)), kirmizi: c(6) < 0, rozet: hukum(hv(b.cp, 1)), cubuk: cubuk({ h: c(4), p: c(5), b: c(3), o: c(7) }),
        alt: cr[1] ? h('span', null, h('b', { class: 'pn-sem ' + (HUK[cr[0]] || 'gri') }, cr[0]), ' ' + metinOlcu(cr[1] + ' ' + (cr[2] || ''))) : null });
    }
    function kpiDip(b, A) {
      var bk = (b.bk || [])[0] || [], dip = hv(b.y, 0), gunM = hukum(hv(b.bv, 3))[1];
      return kpi({ git: gitBolum('nakit', 'Nakit seyri'), et: 'Nakit dibi', buyuk: tl(dip), kirmizi: dip < 0, kilit: A && dip === '', alt1: gunM, rozet: [bk[0], bk[1]], alt: temizMetin(hv(b.bx, 4)) });
    }
    function kpiNakit(b, A) {
      var r = hukum(hv(b.bv, 1)), bos = hv(b.b, 4) === '';
      if (A || bos) return kpi({ git: 'nakit', et: 'Hesaplardaki para', buyuk: tl(hv(b.b, 1)), alt1: 'kart borcu ' + tl(hv(b.b, 3)), rozet: r, alt: A ? h('span', null, 'Serbest nakit ', h('button', { class: 'pn-baglanti', onclick: ac }, kurum() ? 'telefondan onayla açılır' : 'şifreyle açılır')) : null });
      return kpi({ git: 'nakit', et: 'Serbest nakit', buyuk: tl(hv(b.b, 4)), kirmizi: hv(b.b, 4) < 0, alt1: 'hesaplarda ' + tl(hv(b.b, 1)) + ' · kart borcu ' + tl(hv(b.b, 3)), rozet: r });
    }
    function kpiNv(T, b, A) {
      var sr = (T.sr || []).slice(-14), kutu = null;
      if (!A && sr.length > 2) { kutu = h('div', { class: 'pn-mini', role: 'img', 'aria-label': 'Net varlık seyri: ' + gunAy(sr[0][0]) + ' ' + kisa(sr[0][1]) + ', ' + gunAy(sr[sr.length - 1][0]) + ' ' + kisa(sr[sr.length - 1][1]) }); mini(kutu, sr); }
      return kpi({ git: gitBolum('varlik', 'Net varlık seyri'), et: 'Net varlık', buyuk: tl(hv(b.b, 5)), alt1: A ? '' : temizMetin(hv(b.cp, 2)), alt: A ? h('span', null, 'Aylık değişim ve seyir ', h('button', { class: 'pn-baglanti', onclick: ac }, kurum() ? 'telefondan onayla açılır' : 'şifreyle açılır')) : null, ek: kutu ? h('div', null, kutu, h('div', { class: 'pn-uclar' }, h('span', null, gunAy(sr[0][0]) + ' ' + kisa(sr[0][1])), h('span', null, kisa(sr[sr.length - 1][1])))) : null });
    }
    function dikkat(b) {
      var L = (b.bk || []).concat((b.cr || []).slice(1)).filter(function (r) { return r && r[1]; }), sorun = L.filter(function (r) { return r[0] !== '✓'; }), iyi = L.filter(function (r) { return r[0] === '✓'; });
      var satir = function (r) {
        var git = /Onay bekleyen/.test(r[1]) && !kurum() ? function () { K.git('soru'); } : null;
        var dg = sayi(r[2]) && /Onay bekleyen|satır|kalem|adet/.test(r[1]) ? String(r[2]) : sayi(r[2]) ? deger(r[2]) : metinOlcu(r[2]);   // 2.31: sayaç sayı kalır, tutar seçili ölçüde
        return h(git ? 'button' : 'div', { class: 'pn-dk ' + (HUK[r[0]] || 'gri'), onclick: git }, h('b', { class: 'pn-sem' }, r[0]), h('span', null, metinOlcu(r[1])), h('span', { class: 'pn-dk-d num' }, dg));
      };
      var kutu = h('section', { class: 'pn-band', 'aria-label': 'Dikkat' }), gor = 3, tum = false, iyiAcik = false;
      function ciz2() {
        kutu.replaceChildren();
        if (!sorun.length) kutu.appendChild(h('div', { class: 'pn-dk tp' }, h('b', { class: 'pn-sem' }, '✓'), h('span', null, 'Dikkat isteyen bir şey yok'), h('span')));
        sorun.slice(0, tum ? sorun.length : gor).forEach(function (r) { kutu.appendChild(satir(r)); });
        var alt = h('div', { class: 'pn-band-alt' });
        if (sorun.length > gor) alt.appendChild(h('button', { class: 'pn-cip-btn', onclick: function () { tum = !tum; ciz2(); } }, tum ? 'Daha az' : '+' + (sorun.length - gor) + ' daha'));
        if (iyi.length) alt.appendChild(h('button', { class: 'pn-cip-btn tp', 'aria-expanded': String(iyiAcik), onclick: function () { iyiAcik = !iyiAcik; ciz2(); } }, '✓ ' + iyi.length + ' denetim yolunda'));
        if (alt.childNodes.length) kutu.appendChild(alt);
        if (iyiAcik) iyi.forEach(function (r) { kutu.appendChild(satir(r)); });
      }
      ciz2(); return kutu;
    }
    function panelYaklasan(b, A) {
      var L = (b.an || []).filter(function (r) { return sayi(r[0]) && r[1] !== ''; }), bk2 = (b.bk || [])[2] || [], n = 8, tum = false, govde = h('div', { class: 'pn-tablo' });
      function ciz2() {
        govde.replaceChildren(h('div', { class: 'pn-ys pn-ys-bas' }, h('span', null, 'Gün'), h('span', null, 'Ödeme'), h('span', { class: 'sag' }, 'Tutar'), h('span', { class: 'sag pn-ys-k' }, 'Gün sonu')));
        if (bk2[0] === '▲') govde.appendChild(h('div', { class: 'pn-ys pn-gec' }, h('span', { class: 'bad' }, '▲'), h('span', null, metinOlcu(bk2[1])), h('span', { class: 'sag num' }, bk2[2] === '' ? kilitMetin() : sayi(bk2[2]) ? deger(bk2[2]) : metinOlcu(bk2[2])), h('span', { class: 'pn-ys-k' })));
        L.slice(0, tum ? L.length : n).forEach(function (r) {
          var s = h('div', { class: 'pn-ys', tabindex: '0' }, h('span', { class: 'pn-ys-g' }, gunAy(r[0]), h('small', null, gunSonra(r[0]))),
            h('span', { class: 'pn-ys-a' }, String(r[1]) + (r[4] > 1 ? ' ×' + r[4] : ''), h('small', null, kademeAd(r[2]))),
            h('span', { class: 'sag num' }, r[3] === '' ? kilitMetin() : tlIsaret(r[3])), h('span', { class: 'sag num muted pn-ys-k' }, r[5] === '' ? '' : kisa(r[5])));
          var on = function () { if (nakitApi) nakitApi(r[0]); }, son = function () { if (nakitApi) nakitApi(null); };
          s.addEventListener('pointerenter', on); s.addEventListener('focus', on); s.addEventListener('pointerleave', son); s.addEventListener('blur', son);
          govde.appendChild(tik(s, gitBolum('nakit', 'Açık planlar')));   // 2.25: dokununca açık planlar
        });
        if (!L.length) govde.appendChild(h('div', { class: 'pn-bos' }, '90 gün içinde yazılı ödeme yok'));
        if (L.length > n) govde.appendChild(h('button', { class: 'pn-daha', onclick: function () { tum = !tum; ciz2(); } }, tum ? 'Daha az' : 'Tümü (' + L.length + ')'));
      }
      ciz2();
      return panel('yak', 'Yaklaşan ödemeler', '90 gün · ' + L.length + ' kalem', govde);
    }
    function kilitMetin() { return h('span', { class: 'pn-kilit-m', title: kurum() ? 'telefondan onayla açılır' : 'şifreyle açılır' }, K.ic('kilit', 16)); }
    function panelNakit(b, A) {
      var U = (b.u || []).filter(function (r) { return sayi(r[0]) && sayi(r[1]); });
      if (A || U.length < 2) {
        return panel('nak pn-nak-kilit', 'Nakit seyri', null, h('div', { class: 'pn-kilit' }, K.ic('kilit', 22),
          h('span', null, U.length < 2 && !A ? 'Nakit seyri verisi yok.' : kurum() ? 'Nakit seyri maaş günlerini gösterir; telefondan onayla açılır.' : 'Nakit seyri maaş günlerini gösterir; şifreyle açılır.'),
          A ? h('button', { class: 'pn-btn', onclick: ac }, kurum() ? 'Telefondan onay iste' : 'Şifreyle aç') : null));
      }
      var kutu = h('div', { class: 'pn-grafik pn-nakit', role: 'img', 'aria-label': 'Nakit seyri 90 gün: bugün ' + kisa(U[0][1] * 1e6) + ', dip ' + kisa(hv(b.y, 0)) + ' ' + gunAy(hv(b.y, 1)) });
      grafik(kutu, function (w) { nakitCiz(kutu, w, U, b); });
      return panel('nak', 'Nakit seyri', 'dip ' + kisa(hv(b.y, 0)) + ' · ' + gunAy(hv(b.y, 1)), [kutu, h('div', { class: 'pn-lejant' }, h('span', null, h('i', { class: 'pn-lj-cizgi' }), 'hesaplar (yazılı plan ve kartla)'), h('span', null, h('i', { class: 'pn-lj-kesik' }), 'ihtiyat akçesi'))]);
    }
    function nakitCiz(kutu, w, U, b) {
      var H = 240, pl = 6, pr = 6, pt = 30, pb = 28, x0 = U[0][0], x1 = U[U.length - 1][0];
      var V = U.map(function (r) { return r[1] * 1e6; }), I = U.map(function (r) { return sayi(r[2]) ? r[2] * 1e6 : null; }), tum = V.concat(I.filter(sayi));
      var lo = Math.min.apply(null, tum), hi = Math.max.apply(null, tum), pad = (hi - lo) * 0.12 || Math.abs(hi) * 0.1 || 1; lo -= pad; hi += pad;
      var sx = function (s) { return pl + (s - x0) / (x1 - x0 || 1) * (w - pl - pr); }, sy = function (v) { return pt + (hi - v) / (hi - lo) * (H - pt - pb); };
      var svg = sv('svg', { class: 'pn-svg', width: w, height: H, viewBox: '0 0 ' + w + ' ' + H, 'aria-hidden': 'true' }), adim = '', i;
      for (i = 0; i < U.length; i++) {
        var x = yuvarla(sx(U[i][0])), y = yuvarla(sy(V[i])), xs = i + 1 < U.length ? yuvarla(sx(U[i + 1][0])) : x;
        adim += (i ? 'V' + y : 'M' + x + ' ' + y) + ' H' + xs;
        if (I[i] != null && V[i] < I[i]) svg.appendChild(sv('rect', { class: 'pn-alti', x: x, y: yuvarla(sy(I[i])), width: Math.max(0, xs - x), height: Math.max(0, yuvarla(sy(Math.max(V[i], 0)) - sy(I[i]))) }));
        if (V[i] < 0) svg.appendChild(sv('rect', { class: 'pn-eksi', x: x, y: yuvarla(sy(0)), width: Math.max(0, xs - x), height: Math.max(0, yuvarla(sy(V[i]) - sy(0))) }));
      }
      svg.insertBefore(sv('path', { class: 'pn-alan', d: adim + ' V' + (H - pb) + ' H' + yuvarla(sx(x0)) + ' Z' }), svg.firstChild);
      if (lo < 0 && hi > 0) svg.appendChild(sv('line', { class: 'pn-eksen', x1: 0, x2: w, y1: yuvarla(sy(0)), y2: yuvarla(sy(0)) }));
      var ihY = I.map(function (v, j) { return v == null ? null : (j ? 'L' : 'M') + yuvarla(sx(U[j][0])) + ' ' + yuvarla(sy(v)); }).filter(Boolean).join(' ');
      if (ihY) svg.appendChild(sv('path', { class: 'pn-ihtiyat', d: ihY }));
      svg.appendChild(sv('path', { class: 'pn-cizgi', d: adim }));
      // ay başları
      U.forEach(function (r) { var d = seriTarih(r[0]); if (d.getUTCDate() === 1) { var xx = yuvarla(sx(r[0])); svg.appendChild(sv('line', { class: 'pn-ayc', x1: xx, x2: xx, y1: pt - 4, y2: H - pb })); svg.appendChild(sv('text', { class: 'pn-t pn-t2', x: xx + 4, y: H - 8 }, AY[d.getUTCMonth()])); } });
      // bugün, son gün, dip
      svg.appendChild(sv('text', { class: 'pn-t', x: 2, y: 18 }, 'bugün ' + kisa(V[0])));
      svg.appendChild(sv('text', { class: 'pn-t', x: w - 2, y: 18, 'text-anchor': 'end' }, gunAy(x1) + ' ' + kisa(V[V.length - 1])));
      var di = 0; V.forEach(function (v, j) { if (v < V[di]) di = j; });
      var dx = yuvarla(sx(U[di][0])), dy = yuvarla(sy(V[di])), sol = dx > w * 0.7;
      svg.appendChild(sv('circle', { class: 'pn-nokta pn-dip', cx: dx, cy: dy, r: 5 }));
      svg.appendChild(sv('text', { class: 'pn-t pn-t-b', x: sol ? dx - 8 : dx + 8, y: dy > H - pb - 20 ? dy - 10 : dy + 22, 'text-anchor': sol ? 'end' : 'start' }, 'dip ' + kisa(V[di]) + ' · ' + gunAy(U[di][0])));
      if (I[0] != null) svg.appendChild(sv('text', { class: 'pn-t pn-t2', x: w - 2, y: yuvarla(sy(I[I.length - 1]) - 6), 'text-anchor': 'end' }, 'ihtiyat ' + kisa(I[I.length - 1])));
      var imlec = sv('g', { class: 'pn-imlec', visibility: 'hidden' }, sv('line', { y1: pt - 6, y2: H - pb }), sv('circle', { r: 5 }));
      svg.appendChild(imlec);
      var an = b.an || [];
      function goster(j, ex, ey) {
        if (j == null || j < 0) { imlec.setAttribute('visibility', 'hidden'); ipGizle(); return; }
        var xx = yuvarla(sx(U[j][0])), yy = yuvarla(sy(V[j]));
        imlec.setAttribute('visibility', 'visible'); imlec.firstChild.setAttribute('x1', xx); imlec.firstChild.setAttribute('x2', xx); imlec.lastChild.setAttribute('cx', xx); imlec.lastChild.setAttribute('cy', yy);
        if (ex == null) return;
        var gun = an.filter(function (r) { return Math.floor(r[0]) === Math.floor(U[j][0]); }).slice(0, 3).map(function (r) { return r[1] + ' ' + (r[3] === '' ? '(kilitli)' : tlIsaret(r[3])); });
        ipGoster(ex, ey, [gunAyGun(U[j][0]), tlB(V[j]), I[j] != null ? 'ihtiyat ' + tl(I[j]) : ''].concat(gun));
      }
      var en = function (cx) { var r = kutu.getBoundingClientRect(), s = x0 + (cx - r.left - pl) / (w - pl - pr) * (x1 - x0), j = 0; U.forEach(function (u, k) { if (Math.abs(u[0] - s) < Math.abs(U[j][0] - s)) j = k; }); return j; };
      var alan = h('div', { class: 'pn-dokun', tabindex: '0', 'aria-label': 'Nakit seyri: oklarla gün gün gez' }), odak = 0;
      alan.addEventListener('pointermove', function (e) { goster(en(e.clientX), e.clientX, e.clientY); });
      alan.addEventListener('pointerdown', function (e) { goster(en(e.clientX), e.clientX, e.clientY); });
      alan.addEventListener('pointerleave', function () { goster(null); });
      alan.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; e.preventDefault(); odak = Math.max(0, Math.min(U.length - 1, odak + (e.key === 'ArrowRight' ? 1 : -1)));
        var r = kutu.getBoundingClientRect(); goster(odak, r.left + sx(U[odak][0]), r.top + sy(V[odak]));
      });
      alan.addEventListener('blur', function () { goster(null); });
      nakitApi = function (s) { if (s == null) return goster(null); var j = -1; U.forEach(function (u, k) { if (Math.floor(u[0]) === Math.floor(s)) j = k; }); goster(j); };
      kutu.replaceChildren(svg, alan);
    }
    function panelKartlar(b) {
      var L = (b.bb || []).filter(function (r) { return r[0] !== '' && sayi(r[1]); }), bi = hv(b.bi, 0), bg = (b.bg || []).filter(function (r) { return r[0] !== '' && sayi(r[1]); }).slice(0, 6);
      var govde = h('div', null, bi > 0 ? rozet('◆', 'Ödenmemiş ekstre ' + tl(bi)) : rozet('✓', 'Ekstreler ödendi'),
        h('div', { class: 'pn-tablo' }, L.map(function (r) {
          var lim = sayi(r[2]) && r[2] > 0 ? r[1] / r[2] : null, cb = null;
          if (lim != null) { cb = h('div', { class: 'pn-lim' }); var dol = h('i'); dol.style.width = Math.min(100, lim * 100) + '%'; cb.appendChild(dol); }
          return tik(h('div', { class: 'pn-ks' }, h('span', { class: 'pn-ks-a' }, String(r[0]), h('small', { class: r[3] > 0 && Math.floor(r[3]) < bugunSeri() ? 'sari' : null }, r[3] > 0 ? (Math.floor(r[3]) < bugunSeri() ? '◆ ' : '') + 'son ödeme ' + gunAy(r[3]) + ' · ' + gunSonra(r[3]) : 'ödeme günü yok')),
            h('span', { class: 'pn-ks-l' }, cb, lim != null ? h('small', null, yuzde(lim) + ' limit') : null), h('span', { class: 'sag num' }, tl(r[1]))), gitBolum('nakit', 'Kartlar'));
        }), L.length ? null : h('div', { class: 'pn-bos' }, 'Borçlu kart yok')));
      if (bg.length) {
        var kutu = h('div', { class: 'pn-grafik', role: 'img', 'aria-label': 'Ödeme ayına göre kart yükü: ' + bg.map(function (r) { return r[0] + ' ' + kisa(r[1] * 1000); }).join(', ') });
        kolonlar(kutu, { H: 150, veri: bg.map(function (r) { return { ad: r[0], deg: [binD(r[1])], top: binD(r[1]), ip: [r[0] + ' ödemesi', kisa(r[1] * 1000)] }; }), renk: ['#7AA2FF'], etiket: function (i) { return binS(bg[i][1]); } });
        govde.appendChild(h('div', { class: 'pn-ara-bas' }, 'Ödeme ayına göre yük (' + binAd() + ', taksitler dahil)')); govde.appendChild(kutu);
      }
      return panel('kar', 'Kartlar', 'toplam ' + tl(hv(b.b, 3)), govde);
    }
    function panelHesaplar(T) {
      var hs = T.hs || {}, L = hs.s || [], bugunS = bugunSeri(), govde = h('div', { class: 'pn-tablo' });
      NAKDE.forEach(function (g) {
        var G = L.filter(function (r) { return r[7] === g; }); if (!G.length) return;
        govde.appendChild(h('div', { class: 'pn-ara-bas' }, g));
        G.forEach(function (r) {
          var gun = sayi(r[5]) && r[5] > 0 ? Math.round(bugunS - r[5]) : null, eski = gun != null && gun > 7, doviz = r[3] && r[3] !== 'TRY' && r[3] !== 'TL';
          var birim = r[3] === 'GAU' ? 'gr altın' : r[3] === 'XAG' ? 'gr gümüş' : r[3];
          govde.appendChild(tik(h('div', { class: 'pn-hs' }, h('span', { class: 'pn-hs-a' }, String(r[0]), h('small', null, [r[1], doviz ? miktar(r[4]) + ' ' + birim : ''].filter(Boolean).join(' · '))),
            h('span', { class: 'pn-hs-y ' + (eski ? 'sari' : 'muted') }, gun == null ? '' : (eski ? '◆ ' : '') + (gun <= 0 ? 'bugün' : gun + ' gün önce')), h('span', { class: 'sag num' }, tl(r[6]))), gitBolum('varlik', 'Varlıklar')));
        });
      });
      if (sayi(hs.fon) && Math.round(hs.fon) !== 0) govde.appendChild(h('div', { class: 'pn-hs' }, h('span', { class: 'pn-hs-a' }, 'Fonlar', h('small', null, 'katılım fonları')), h('span'), h('span', { class: 'sag num' }, tl(hs.fon))));
      govde.appendChild(h('div', { class: 'pn-hs pn-top' }, h('span', null, 'Toplam'), h('span'), h('span', { class: 'sag num' }, tl(hs.top))));
      return panel('hes', 'Hesaplar', 'hazır ve çabuk', govde);
    }

    // ---------------------------------------------------------------- Nereye
    function nereye(T) {
      var n = T.n || {};
      var d = function (i) { return d_(n, i); };
      return h('div', { class: 'krc kr4' }, d(3) > 0 ? hkKur(d(15), d(6), temizMetin(hv(n.fe, 2))) : null, h('div', { class: 'pn-serit' }, kpiAy(n), kpiYil(n), kpiAsan(n), kpiSinif(n)),   // 2.23: Masraf kademesinin rengi
        h('div', { class: 'pn-iki pn-iki-n' }, h('div', { class: 'pn-yigin' }, panelCari(n), panelAylar(n)), h('div', { class: 'pn-yigin' }, panelHiz(n), panelYilCari(n))));
    }
    function d_(n, i) { return hv(n.dt, i); }
    /** 2.42: Bugün ve Masraf › Bu ay hüküm cümlesiyle açılır (rakam görüntünün kendisinden; yeni hesap yok). */
    function hkKur(ay, kalan, alt) {
      var c = kalan < 0 ? [ay + ' bütçesi ', h('b', { class: 'hk-kotu' }, '▲ ' + kisa(-kalan) + ' aşıldı'), '.'] : [ay + ' bütçesinden ', h('b', { class: 'hk-iyi' }, '✓ ' + kisa(kalan) + ' kaldı'), '.'];
      return h('div', { class: 'hk' }, h('p', { class: 'hk-c' }, c), alt ? h('p', { class: 'hk-a' }, metinOlcu(String(alt)).replace(/^./, function (x) { return x.toLocaleUpperCase('tr-TR'); })) : null);
    }
    function kpiAy(n) {
      var d = function (i) { return d_(n, i); };
      if (!(d(3) > 0)) return kpi({ et: 'Bu ay · ' + d(15), buyuk: '—', alt1: 'bu ay için bütçe yazılmamış', git: bolum('Cari cari') });
      return kpi({ git: bolum('Cari cari'), et: 'Bu ay bütçeden kalan · ' + d(15), buyuk: tl(d(6)), kirmizi: d(6) < 0, rozet: [d(10), metinOlcu(hv(n.fe, 1))], cubuk: cubuk({ h: d(4), p: d(5), b: d(3), o: d(7) }),
        alt: (function (a) { return a + (d(13) > 0 && !/cari aştı/.test(a) ? ' · ' + d(13) + ' cari aştı' : ''); })(temizMetin(hv(n.fe, 2))) });   // metin sayıyı zaten taşıyorsa yinelenmez
    }
    function kpiYil(n) {
      var d = function (i) { return d_(n, i); }, ck = (n.ck || [])[0] || [], r = hukum(ck[2]);
      return kpi({ git: bolum('Bu yıl'), et: 'Yıl başından · ' + (d(1) === 12 ? 'bütün yıl' : 'Oca–' + AY[(d(1) || 1) - 1]), buyuk: tl(d(11)), rozet: [r[0], [r[1], metinOlcu(ck[1])].filter(Boolean).join(' · ')],
        cubuk: cubuk({ h: d(11), p: d(5), b: d(12) }), alt: temizMetin(hv(n.co, 0)) + ' Yıl sonu tahmini ' + kisa(hv(n.b, 2)) + ' · yıllık bütçe ' + kisa(hv(n.b, 1)) + '.' });
    }
    function kpiAsan(n) {
      var a = d_(n, 13), y = d_(n, 14), fg = (n.fg || []).filter(function (r) { return r[0] !== '' && sayi(r[2]); });
      var liste = fg.length ? h('div', { class: 'pn-kliste' }, h('div', { class: 'pn-alt' }, 'Yıl başından en çok aşan'), fg.map(function (r) {
        return h('button', { class: 'pn-ksat', onclick: function () { cariAc(r[0]); } }, h('span', null, String(r[0])), h('span', { class: 'num' }, '+' + kisa(r[2])));
      })) : h('div', { class: 'pn-alt' }, 'Yıl başından bütçesini aşan cari yok');
      return kpi({ git: bolum('Cari cari'), et: 'Bu ay bütçesini aşan', buyuk: a > 0 ? a + ' cari' : 'yok', kirmizi: a > 0, rozet: a > 0 ? ['▲', d_(n, 17) ? 'en çok ' + d_(n, 17) : 'aşım var'] : (y > 0 ? ['◆', y + ' cari sınıra yakın'] : ['✓', 'hepsi bütçe içinde']), ek: liste });
    }
    function kpiSinif(n) {
      var ex = (n.ex || []).filter(function (r) { return r[1] !== ''; });
      return kpi({ git: bolum('Aylar'), et: 'Sınıflar · bu ay', buyuk: null, ek: h('div', { class: 'pn-sinif' }, ex.map(function (r, i) {
        return h('div', { class: 'pn-sn' }, h('div', { class: 'satir' }, h('span', null, h('i', { class: 'pn-kare s' + i }), String(r[1])), h('span', { class: 'num muted' }, kisa((r[3] || 0) + (r[4] || 0)) + ' / ' + kisa(r[2]))),
          cubuk({ h: r[3], p: r[4], b: r[2], ince: true }) || h('div', { class: 'pn-alt' }, 'bütçe yok'));
      })) });
    }
    function cariSatirlari(n, kip) {
      var L = (n.dz || []).filter(function (r) { return r[0] !== '' && r[0] != null; });
      return L.map(function (r) {
        var ay = kip === 'ay', hh = ay ? r[3] : r[7], pp = r[4], bb = ay ? r[2] : r[8], s;
        if (ay) s = EI_HUK[r[9]] || (r[0] === 'Toplam' ? (bb > 0 ? (hh + pp > bb ? '▲' : '✓') : '○') : '○');
        else s = !(bb > 0) ? '○' : ((hh || 0) + (pp || 0) > bb ? '▲' : '✓');
        return { ad: r[0], sinif: r[1], h: hh, p: pp, b: bb, o: ay ? r[5] : null, s: s, oran: bb > 0 ? ((hh || 0) + (pp || 0)) / bb : 0, top: r[0] === 'Toplam' };
      });
    }
    function panelCari(n) {
      var govde = h('div'), seg = h('div', { class: 'seg pn-kseg' });
      function ciz2() {
        seg.replaceChildren.apply(seg, [['ay', 'Bu ay'], ['yil', 'Yıl başından']].map(function (x) { return h('button', { class: mod.cari === x[0] ? 'on' : '', onclick: function () { mod.cari = x[0]; ciz2(); } }, x[1]); }));
        var L = cariSatirlari(n, mod.cari), top = L.filter(function (r) { return r.top; })[0], C = L.filter(function (r) { return !r.top; });
        C.sort(function (a, b) { return HUK_SIRA[a.s] - HUK_SIRA[b.s] || b.oran - a.oran || (b.h || 0) - (a.h || 0); });
        // 2.25 (sahip 16.12): başlığa dokununca sıralar (ad, bütçe kullanımı, kalan, harcanan, bütçe); üçüncü dokunuş hükme göre ilk sıraya döner
        var ks = mod.csir, kv = { ad: null, oran: function (r) { return r.b > 0 ? r.oran : null; }, kalan: function (r) { return sayi(r.b) && r.b > 0 ? r.b - (r.h || 0) - (r.p || 0) : null; }, har: function (r) { return (r.h || 0) + (r.p || 0); }, bt: function (r) { return r.b > 0 ? r.b : null; } };
        if (ks) C.sort(function (a, b) {
          if (ks.k === 'ad') return String(a.ad).localeCompare(String(b.ad), 'tr') * ks.y;
          var x = kv[ks.k](a), z = kv[ks.k](b); if ((x == null) !== (z == null)) return x == null ? 1 : -1; return x == null ? 0 : (x - z) * ks.y;
        });
        var bas = function (k, ad, sinif) {
          var on = ks && ks.k === k, y0 = k === 'ad' || k === 'kalan' ? 1 : -1;
          return h('button', { class: 'pn-sir' + (on ? ' on' : '') + (sinif ? ' ' + sinif : ''), 'aria-sort': on ? (ks.y > 0 ? 'ascending' : 'descending') : null, onclick: function () { mod.csir = !on ? { k: k, y: y0 } : ks.y === y0 ? { k: k, y: -y0 } : null; ciz2(); } },
            ad, h('span', { class: 'rp-ok', 'aria-hidden': 'true' }, on ? (ks.y > 0 ? '▲' : '▼') : '↕'));
        };
        var sat = function (r) {
          var kalan = sayi(r.b) && r.b > 0 ? r.b - (r.h || 0) - (r.p || 0) : null;
          var el = h(r.top ? 'div' : 'button', { class: 'pn-cs' + (r.top ? ' pn-top' : ''), onclick: r.top ? null : function () { cariAc(r.ad); } },
            h('span', { class: 'pn-cs-a' }, String(r.ad), r.top ? null : h('small', null, sinifAd(n, r.sinif))),
            h('span', { class: 'pn-cs-r pn-rozet ' + (HUK[r.s] || 'gri') }, h('b', null, r.s), h('span', { class: 'num' }, r.b > 0 ? yuzde(r.oran) : 'bütçe yok')),
            h('span', { class: 'pn-cs-c' }, cubuk({ h: r.h, p: r.p, b: r.b, o: r.o })),
            h('span', { class: 'sag num' + (kalan < 0 ? ' kirmizi' : '') }, kalan == null ? '' : tl(kalan)),
            h('span', { class: 'sag num muted pn-cs-g' }, tl((r.h || 0) + (r.p || 0))), h('span', { class: 'sag num muted pn-cs-g' }, r.b > 0 ? tl(r.b) : ''));
          return el;
        };
        doldur(govde, h('div', { class: 'pn-cs pn-cs-bas' }, bas('ad', 'Cari'), h('span', null, 'Hüküm'), bas('oran', 'Bütçe kullanımı'), bas('kalan', 'Kalan', 'sag'), bas('har', 'Harcanan', 'sag pn-cs-g'), bas('bt', 'Bütçe', 'sag pn-cs-g')),
          top ? sat(top) : null, h('div', { class: 'pn-tablo' }, C.map(sat)));
      }
      ciz2();
      return panel('cari', 'Cari cari', seg, [govde, h('div', { class: 'pn-not' }, 'Harcanan, yüzde ve kalan bu ayın yazılı planını içerir, beklenen iade düşülür. Çubukta harcanan dolu, plan açık renk; dik çizgi bütçe, ince çizgi bu güne kadarki olağan seyir. Cariye tıklayınca ay ay harcama ve hareketler açılır.')]);
    }
    function sinifAd(n, no) { var m = (n.m || [])[(no || 0) - 1]; return m ? String(m[1]) : ''; }
    function panelHiz(n) {
      var de = (n.de || []).filter(function (r) { return r[0] !== '' && sayi(r[1]); }), ay = d_(n, 1) || 12, o = n.o || [];
      var hiz = de.filter(function (r) { return r[1] > 0; }).slice(0, 5), yav = de.filter(function (r) { return r[1] < 0; }).sort(function (a, b) { return a[1] - b[1]; }).slice(0, 5);
      var sat = function (r) {
        var or = o.filter(function (x) { return x[0] === r[0]; })[0], kutu = h('span', { class: 'pn-spark' });
        if (or) mini(kutu, or.slice(2, 2 + ay).map(function (v, i) { return [i, sayi(v) ? v : 0]; }), { H: 32 });
        return h('button', { class: 'pn-hz', onclick: function () { cariAc(r[0]); } }, h('span', { class: 'pn-hz-a' }, String(r[0])), kutu, h('span', { class: 'sag num ' + (r[1] > 0 ? 'sari' : 'tp') }, (r[1] > 0 ? '+' : '−') + binS(Math.abs(r[1])) + ' ' + binK() + '/ay'));
      };
      var govde = de.length ? h('div', null, h('div', { class: 'pn-ara-bas' }, 'Hızlanan'), hiz.length ? hiz.map(sat) : h('div', { class: 'pn-bos' }, 'yok'),
        h('div', { class: 'pn-ara-bas' }, 'Yavaşlayan'), yav.length ? yav.map(sat) : h('div', { class: 'pn-bos' }, 'yok'))
        : h('div', { class: 'pn-bos' }, 'Dört ay dolmadan karşılaştırma yok');
      return panel('hiz', 'Hızlanan, yavaşlayan', 'son 3 ay, önceki aylara göre', [govde]);
    }
    function panelAylar(n) {
      var E = (n.e || []).filter(function (r) { return sayi(r[0]); }), ay = d_(n, 1) || 12, M = (n.m || []).map(function (r) { return String(r[1]); }), pay = hv(n.e, 0, 5);
      var mx = 0; E.forEach(function (r, i) { if ((r[4] || 0) > (E[mx][4] || 0)) mx = i; });
      var veri = E.map(function (r) {
        var deg0 = [r[1], r[2], r[3]].map(function (v) { return sayi(v) ? v : 0; }), deg = deg0.map(binD), cur = r[0] === ay;
        var adA = String(r[6] || AY[r[0] - 1]).replace(/\*+$/, '');
        return { ad: adA + (cur ? '*' : ''), deg: deg, top: sayi(r[4]) ? binD(r[4]) : 0, soluk: cur, ip: [adA + (cur ? ' (sürüyor)' : ''), 'toplam ' + kisa((r[4] || 0) * 1000)].concat(M.map(function (m, j) { return m + ' ' + kisa(deg0[j] * 1000); })).concat(sayi(r[5]) ? ['bütçe payı ' + kisa(r[5] * 1000)] : []) };
      });
      var kutu = h('div', { class: 'pn-grafik', role: 'img', 'aria-label': 'Aylık masraf, sınıflara göre: ' + veri.map(function (v) { return v.ad + ' ' + Math.round(v.top) + ' ' + binK(); }).join(', ') });
      kolonlar(kutu, { H: 230, veri: veri, renk: SINIF_RENK, cizgi: sayi(pay) ? binD(pay) : null,
        etiket: function (i) { return i === mx || E[i][0] === ay ? Math.round(veri[i].top).toLocaleString('tr-TR') : null; } });
      var lj = h('div', { class: 'pn-lejant' }, M.map(function (m, j) { return h('span', null, h('i', { class: 'pn-kare s' + j }), m); }), sayi(pay) ? h('span', null, h('i', { class: 'pn-lj-kesik' }), 'aylık bütçe payı ' + binS(pay)) : null);
      return panel('aylar', 'Aylar', binAd() + ' · * sürüyor', [kutu, lj, hv(n.da, 0, 3) ? h('div', { class: 'pn-not' }, metinOlcu(hv(n.da, 0, 3))) : null]);
    }
    function panelYilCari(n) {
      var govde = h('div'), seg = h('div', { class: 'seg pn-kseg' }), tum = false;
      function ciz2() {
        seg.replaceChildren.apply(seg, [['cari', 'Cariler'], ['etiket', 'Etiketler']].map(function (x) { return h('button', { class: mod.yil === x[0] ? 'on' : '', onclick: function () { mod.yil = x[0]; tum = false; ciz2(); } }, x[1]); }));
        var L, sat;
        if (mod.yil === 'cari') {
          L = (n.o || []).filter(function (r) { return r[0] !== '' && sayi(r[14]); }).sort(function (a, b) { return (b[14] || 0) - (a[14] || 0); });
          sat = function (r) {
            return h('button', { class: 'pn-yc', onclick: function () { cariAc(r[0]); } }, h('span', { class: 'pn-yc-a' }, String(r[0]), h('small', null, sinifAd(n, r[1]) + (sayi(r[17]) && r[16] > 0 ? ' · tahmin ' + yuzde(r[17]) : ''))),
              h('span', { class: 'pn-yc-c' }, cubuk({ h: r[14], p: Math.max(0, (r[15] || 0) - (r[14] || 0)), b: r[16] }) || h('small', { class: 'muted' }, 'bütçe yok')), h('span', { class: 'sag num' }, kisa(r[14])));
          };
        } else {
          L = (n.bx || []).filter(function (r) { return r[0] !== '' && sayi(r[2]); });
          sat = function (r) { return h('button', { class: 'pn-yc', onclick: function () { cariAc(r[1], r[0]); } }, h('span', { class: 'pn-yc-a' }, String(r[0]), h('small', null, String(r[1]))), h('span'), h('span', { class: 'sag num' }, kisa(r[2]))); };
        }
        doldur(govde, h('div', { class: 'pn-tablo' }, L.slice(0, tum ? L.length : 10).map(sat)), L.length ? null : h('div', { class: 'pn-bos' }, mod.yil === 'cari' ? 'Bu yıl masraf yok' : 'Etiketli harcama yok'),
          L.length > 10 ? h('button', { class: 'pn-daha', onclick: function () { tum = !tum; ciz2(); } }, tum ? 'Daha az' : 'Tümü (' + L.length + ')') : null,
          mod.yil === 'cari' ? h('button', { class: 'pn-daha', onclick: csvCari }, 'Cari tablosunu indir (CSV)') : null);
      }
      ciz2();
      return panel('yil', 'Bu yıl', seg, [govde]);
    }

    // ---------------------------------------------------------------- cari çekmecesi, hareketler, CSV
    async function satirAl() { if (P.satir && Date.now() - P.satir.t < 300000) return P.satir; return getir(true); }
    function satirNesne(S0, r) { var o = {}; S0.k.forEach(function (k, i) { o[k] = r[i]; }); return o; }
    function cekmece(baslik, yap) {
      var ort = h('div', { class: 'pn-ort' }), kutu = h('aside', { class: 'pn-cek', role: 'dialog', 'aria-modal': 'true', 'aria-label': baslik, tabindex: '-1' }), gov = h('div', { class: 'pn-cek-gov' });
      function kapat() { ort.remove(); document.removeEventListener('keydown', esc); document.body.classList.remove('pn-cek-acik'); ipGizle(); }
      function esc(e) { if (e.key === 'Escape') kapat(); }
      ort.addEventListener('click', function (e) { if (e.target === ort) kapat(); });
      document.addEventListener('keydown', esc);
      kutu.append(h('div', { class: 'pn-cek-bas' }, h('h2', null, baslik), h('div', { class: 'pn-eylem' }, h('button', { class: 'pn-btn', onclick: function () { window.print(); } }, 'Yazdır'), h('button', { class: 'pn-btn', onclick: kapat }, 'Kapat'))), gov);
      ort.appendChild(kutu); document.body.appendChild(ort); document.body.classList.add('pn-cek-acik'); kutu.focus();
      yap(gov, kapat);
    }
    function cariAc(ad, etiket) {
      if (RE && RE.cariAc && !etiket) return RE.cariAc(ad);   // 2.30: cari ayrıntısı ekranı (etiket kırılımı çekmecede kalır)
      var g = gecerli(); if (!g) return;
      var n = g.T.n || {}, o = (n.o || []).filter(function (r) { return r[0] === ad; })[0], dz = (n.dz || []).filter(function (r) { return r[0] === ad; })[0], ay = d_(n, 1) || 12;
      cekmece(etiket ? etiket + ' · ' + ad : ad, function (gov) {
        if (o) {
          gov.appendChild(h('div', { class: 'pn-cek-serit' },
            h('div', null, h('div', { class: 'pn-et' }, 'Yıl başından'), h('div', { class: 'pn-orta num' }, tl(o[14])), h('div', { class: 'pn-alt' }, o[16] > 0 ? 'bütçe ' + tl(o[16]) + ' · tahmin ' + yuzde(o[17]) : 'bütçe yok')),
            h('div', null, h('div', { class: 'pn-et' }, 'Yıl sonu tahmini'), h('div', { class: 'pn-orta num' }, tl(o[15]))),
            dz ? h('div', null, h('div', { class: 'pn-et' }, 'Bu ay'), h('div', { class: 'pn-orta num' }, tl((dz[3] || 0) + (dz[4] || 0))), h('div', { class: 'pn-alt' }, dz[2] > 0 ? 'bütçe ' + tl(dz[2]) : 'bütçe yok')) : null));
          var veri = o.slice(2, 14).map(function (v, i) { return { ad: AY[i] + (i + 1 === ay ? '*' : ''), deg: [sayi(v) ? Math.max(0, binD(v / 1000)) : 0], top: sayi(v) ? Math.max(0, binD(v / 1000)) : 0, soluk: i + 1 === ay, ip: [AY[i] + (i + 1 === ay ? ' (sürüyor)' : ''), tlB(v)] }; }).slice(0, ay);
          var kutu = h('div', { class: 'pn-grafik', role: 'img', 'aria-label': ad + ' ay ay: ' + veri.map(function (v) { return v.ad + ' ' + Math.round(v.top) + ' ' + binK(); }).join(', ') });
          kolonlar(kutu, { H: 190, veri: veri, renk: [KR[4]], cizgi: o[16] > 0 ? binD(o[16] / 12000) : null, etiket: function (i) { var b = veri[i].top; return b > 0 ? (b < 10 ? b.toLocaleString('tr-TR', { maximumFractionDigits: 1 }) : Math.round(b).toLocaleString('tr-TR')) : null; } });   // seçili ölçünün gösterim biriminde
          gov.appendChild(h('section', { class: 'pn-panel' }, h('div', { class: 'pn-p-bas' }, h('h2', null, 'Ay ay'), h('span', { class: 'pn-p-sag' }, binAd() + ' · * sürüyor')), kutu,
            o[16] > 0 ? h('div', { class: 'pn-lejant' }, h('span', null, h('i', { class: 'pn-lj-kesik' }), 'aylık bütçe payı ' + kisa(o[16] / 12))) : null));
        }
        var hk = h('section', { class: 'pn-panel' }, h('div', { class: 'pn-p-bas' }, h('h2', null, 'Bu yılın hareketleri')), K.yukleniyor('Hareketler yükleniyor…'));
        gov.appendChild(hk);
        satirAl().then(function (S0) {
          var L = S0.T.r.map(function (r) { return satirNesne(S0.T, r); }).filter(function (x) { return x.Cari === ad && (!etiket || x['Etiket-1'] === etiket); })
            .sort(function (a, b) { return (b.Tarih || 0) - (a.Tarih || 0); });
          doldur(hk, h('div', { class: 'pn-p-bas' }, h('h2', null, 'Bu yılın hareketleri'), h('button', { class: 'pn-btn', onclick: function () { csvSatir((etiket ? etiket + ' ' : '') + ad + ' hareketleri', L); } }, 'CSV indir')),
            L.length ? h('div', { class: 'pn-tablo' }, L.map(function (x) {
              var et = [x['Etiket-1'], x['Etiket-2'], x.Proje].filter(function (v) { return v !== '' && v != null; }).join(' · ');
              return h('div', { class: 'pn-hr' + (x.Durum === 'plan' ? ' plan' : '') }, h('span', { class: 'pn-hr-g' }, gunAy(x.Tarih), h('small', null, x.Durum === 'plan' ? 'plan' : String(x.Banka || ''))),
                h('span', { class: 'pn-hr-a' }, String(x['Açıklama'] || ''), et ? h('small', null, et) : null), h('span', { class: 'sag num' }, tlIsaret(x.Tutar)));
            })) : h('div', { class: 'pn-bos' }, 'Bu yıl hareket yok'));
        }, function (e) { hk.replaceChildren(h('div', { class: 'pn-bos' }, K.hataMetni(e))); });
      });
    }
    function csvHucre(v, tarih) {
      if (tarih && sayi(v)) return tarihTam(v);
      var s = v == null ? '' : sayi(v) ? String(v).replace('.', ',') : String(v);
      if (/^[=+@\t\r]/.test(s) || (/^-/.test(s) && !sayi(v))) s = "'" + s;                      // e-tablo formül enjeksiyonu
      return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }
    function csvIndir(ad, bas, satirlar, tarihSutun) {
      var metin = '﻿' + [bas.map(function (x) { return csvHucre(x); }).join(';')].concat(satirlar.map(function (r) { return r.map(function (v, i) { return csvHucre(v, tarihSutun && tarihSutun.indexOf(i) >= 0); }).join(';'); })).join('\r\n');
      var a = h('a', { href: URL.createObjectURL(new Blob([metin], { type: 'text/csv;charset=utf-8' })), download: ad.replace(/[\\/:*?"<>|]+/g, ' ').trim() + '.csv' });
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    }
    function csvSatir(ad, L) {
      var S0 = P.satir; if (!S0) return;
      var k = S0.T.k; csvIndir(ad, k, L.map(function (x) { return k.map(function (c) { return x[c]; }); }), [k.indexOf('Tarih')]);
    }
    function csvHareket() {
      K.toast('Hareketler hazırlanıyor…');
      satirAl().then(function (S0) { var k = S0.T.k; csvIndir('Masraf hareketleri ' + (d_((gecerli() || { T: {} }).T.n || {}, 0) || ''), k, S0.T.r, [k.indexOf('Tarih')]); }, function (e) { K.toast(K.hataMetni(e)); });
    }
    function csvCari() {
      var g = gecerli(); if (!g) return; var n = g.T.n || {};
      csvIndir('Masraf cari tablosu ' + (d_(n, 0) || ''), ['Cari', 'Sınıf'].concat(AY).concat(['Gerçekleşen', 'Yıl sonu tahmini', 'Bütçe', 'Tahmin oranı']),
        (n.o || []).filter(function (r) { return r[0] !== ''; }).map(function (r) { return [r[0], sinifAd(n, r[1])].concat(r.slice(2, 18)); }));
    }

    // 2.21: rapor ekranları (rapor-ekran.js) bu parçalarla çizer
    var kit = { h: h, sv: sv, P: P, AY: AY, HUK: HUK, NAKDE: NAKDE, SINIF_RENK: SINIF_RENK, KR: KR, sayi: sayi, tl: tl, tlIsaret: tlIsaret, kisa: kisa, binAd: binAd, olcu: function () { return OL.o; }, olcuSec: function () { return OL.sec; }, olcuKur: olcuKur, olcuYaz: olcuYaz, olcuAd: function (o) { return OLCU_AD[o || OL.o]; }, grMetin: grMetin, yuzde: yuzde, miktar: miktar, gunAy: gunAy, tarihTam: tarihTam,
      gunSonra: gunSonra, yas: yas, temizMetin: temizMetin, kademeAd: kademeAd, yuvarla: yuvarla, doldur: doldur, panel: panel, rozet: rozet, kilitNot: kilitNot, kpi: kpi, cubuk: cubuk, grafik: grafik, bolum: bolum, gitBolum: gitBolum, tik: tik,
      ipGoster: ipGoster, ipGizle: ipGizle, odakIp: odakIp, kolonlar: kolonlar, mini: mini, cekmece: cekmece, csvIndir: csvIndir, nakitCiz: function (kutu, w, U, b) { nakitCiz(kutu, w, U, b); },
      kurum: kurum, izin: izin, ac: ac, getirP: getirP, rGecerli: rGecerli, gecerli: gecerli, getir: getir, kilitDugme: kilitDugme, ustKur: ustKur, sonra: sonra, ro: function (r) { ro.push(r); }, temizle: temizle };
    var RE = kok.MizanRaporEkran ? kok.MizanRaporEkran(K, kit) : null;
    return { ekran: ekran, kopyaYukle: kopyaYukle, birak: temizle, temizle: function () { P.tam = P.acik = P.satir = P.r = P.y = null; S.kurumG = null; temizle(); }, zarfAc: zarfAc,
      raporVar: function (ad) { return ad === 'bugun' || ad === 'nereye' || raporEkrani(ad); }, ekranlar: function () { return RE ? RE.liste() : []; }, hizli: function () { return RE && RE.hizli ? RE.hizli() : []; }, ana: function () { return RE && RE.ana ? RE.ana() : []; }, anaIsDoldur: function () { if (RE && RE.anaIsDoldur) RE.anaIsDoldur(); }, hizliHazirla: function (ad) { if (RE && RE.hizliHazirla) RE.hizliHazirla(ad); }, kisaAd: kisaAd, grupBul: grupBul,
      ayrinti: function (ad) { return !!(RE && RE.ayrinti && RE.ayrinti(ad)); }, geri: function () { if (RE && RE.geri) RE.geri(); } };
  };
})(window);
