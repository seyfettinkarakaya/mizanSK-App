/* MizanSK mobil uygulama (PWA) · Cep 2.21 (bütün raporlar Pano'da: soldaki menüde Genel, Masraf, Varlık, Hak, Projeler; telefonda Raporlar düğmesi; e-tablo raporlarının yerine; iş bilgisayarında maaşlı görünüm telefondan onayla, 15 dk; sunucu 3.79, K-463) · 2.20 (Pano: raporların ilk iki ekranı Bugün ve Nereye Cep'te, pano.js; bilgisayarda yan menü; kurum kipi: yalnız okuyan anahtar, maaş kapalı, cihazda veri yok, her açılış şifre; sunucu 3.78, K-462) · 2.19 (proje: soru kartında, ayrıntıda ve nakit eklemede açık projeler çip olarak; ön seçili gelir, sahip değiştirir; açık proje yoksa görünmez) · 2.18 (hız 2: son veri cihazda şifreli tutulur, açılış ondan anında, yenisi arkada · 'Yenileniyor' işareti; Öneriler ve haftalık onay açılışta önden istenir; telefonun gördüğü süre sunucuya bildirilir; İşlemler'de mali özet yok) · 2.17 (hız: açılışta sorular ve durum aynı anda; ekranlar bellekteki veriyle anında açılır, yenisi arkada gelir; şifre izni isteğin içinde yenilenir, ayrı çağrı yok; sunucu meşgulse yazım sessizce yeniden denenir; tavsiye kararı arka planda) · 2.16 (haftalık onayda bilgi satırları ve Gördüm, sormadan yazım türleri salt bilgi, işlenmeyen onay şeridi, elden kayıt bildirimi; sunucu yeni alanları dönmezse 2.15 davranışı) · 2.15 (kavram adları: bildirim, tavsiye · Kabul, eşleşmeye Reddet, kendiliğinden yapılanlar · toplu onay; yalnız görünen metin, sunucu sözleşmesi aynı) · 2.14 (haftalık onay: sorusuz yazılanlar tek listede, hepsini onayla, onaya dek geri al; ay sonu teyidi kalktı) · 2.13: borç alma/verme parçasında isteğe bağlı amaç etiketi · 2.12: gelen/giden para seçimi, açılış devri kartı; 2.11: Face ID açılışta kendiliğinden; 2.10: tek kart kuyruğu (Tetkik soruları, Tespit onayları, Müşavir kartları, sistem uyarıları), Öneriler (toplu onay), İşlemler (durum ve Müşavir özeti).
 * Veri yalnız imzalı API'den gelir (82_Api.gs). Adres+anahtar cihaz anahtarıyla (IndexedDB, dışa aktarılamaz) şifreli durur; açılışta şifre sorulmaz.
 * Face ID (passkey + PRF) kuruluysa uygulama Face ID ile açılır ve maaş satırları açık gelir; yoksa maaş maskeli gelir, "İçeriği göster" şifre ister (60 sn).
 * Güvenlik: sayfaya yazılan her metin textContent/createTextNode ile basılır; innerHTML YALNIZ sabit simge dizgeleri için. */
(function () {
  'use strict';
  var MC = window.MizanCrypto, DEPO = 'mizansk.v2', DEPO_FID = 'mizansk.faceid', APP_SURUM = '2.39';
  var S = { cfg: null, pin: null, g: null, gTimer: null, ekran: 'soru', sekme: null, bas: {}, grup: (function () { try { return localStorage.getItem('mizansk.grup') === '1'; } catch (e) { return false; } })(), kisayollar: [], ref: null, onb: {}, gec: {}, dokundu: false, ayar: { gizliSure: 60, kilitDk: 3 }, sonEtkin: Date.now(), faceId: null, kilitli: false, sayilar: {} };
  var app = document.getElementById('app');

  // ---------------------------------------------------------------- yardımcılar
  function h(tag, a) {
    var e = document.createElement(tag), c = Array.prototype.slice.call(arguments, 2);
    if (a) Object.keys(a).forEach(function (k) {
      var v = a[k];
      if (k === 'class') e.className = v; else if (k === 'style') Object.assign(e.style, v); else if (k.indexOf('on') === 0) e[k] = v;
      else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v);
    });
    (function ekle(l) { l.forEach(function (x) { if (Array.isArray(x)) return ekle(x); if (x == null || x === false) return; e.appendChild(x.nodeType ? x : document.createTextNode(String(x))); }); })(c);
    return e;
  }
  var IC = {
    soru: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.7.4-1 .9-1 1.6"/><circle cx="12" cy="17" r=".9" fill="currentColor" stroke="none"/>',
    oneri: '<path d="M4 6h10M4 12h10M4 18h7"/><path d="M16 12l2.5 2.5L23 10"/>', islem: '<path d="M6 4l14 8-14 8z"/>',
    ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', kilit: '<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', nokta: '<circle cx="12" cy="12" r="4" fill="currentColor"/>',
    yuz: '<path d="M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3"/><circle cx="9" cy="10" r=".9" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r=".9" fill="currentColor" stroke="none"/><path d="M12 10v3h-1M9 15.5c.8 1 1.8 1.5 3 1.5s2.2-.5 3-1.5"/>',
    uyari: '<path d="M12 4l9 16H3z"/><path d="M12 10v4"/>', ara: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>', sag: '<path d="M9 6l6 6-6 6"/>', not: '<path d="M5 4h14v12l-4 4H5z"/><path d="M15 20v-4h4M8 9h8M8 13h5"/>', geri: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-4"/>',
    bugun: '<path d="M4 16a8 8 0 0 1 16 0"/><path d="M12 16l4.2-4.2"/><circle cx="12" cy="16" r="1.3" fill="currentColor" stroke="none"/><path d="M4 20h16"/>',   // 2.20: Pano › Bugün
    nereye: '<circle cx="12" cy="12" r="9"/><path d="M12 3v9l7.8 4.5"/>',
    portfoy: '<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M15 2.8A9 9 0 0 1 21.2 9H15z"/>',   // 2.39: hızlı erişim · Portföy                                                                                // 2.20: Pano › Nereye
    // 2.22: başlık (yenile, İşler); 2.25: alt çubukta Şelale ve Diğer (kademeler numarayla)
    selale: '<rect x="3.5" y="4" width="6" height="4" rx="1"/><rect x="9.5" y="10" width="5.5" height="4" rx="1"/><rect x="15" y="16" width="5.5" height="4" rx="1"/>',
    varlik: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1.3" fill="currentColor" stroke="none"/>',
    hak: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.1 4.1 0 0 1 12 7.4a4.1 4.1 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z"/>',
    tumu: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    yenile: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4.8h-4.8"/>',
    isler: '<path d="M4 13l2.6-7.2A2 2 0 0 1 8.5 4.5h7a2 2 0 0 1 1.9 1.3L20 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M4 13h4.5l1.2 2.2h4.6l1.2-2.2H20"/>'
  };
  function ic(n, z) { var s = h('span', { class: 'ic' }); s.innerHTML = '<svg width="' + (z || 22) + '" height="' + (z || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + IC[n] + '</svg>'; return s; }
  function para(n) { return Number(n).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  var AY = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  function tarihKisa(iso) { return iso ? Number(iso.slice(8, 10)) + ' ' + AY[Number(iso.slice(5, 7)) - 1] : ''; }
  function tutarMetni(k) {
    if (k.gizli) return '●●●,●● ₺';
    if (k.tutar !== '' && k.tutar != null) return para(k.adet > 1 && k.toplam !== '' && k.toplam != null ? k.toplam : k.tutar) + ' ₺';
    return k.dovizTutar !== '' && k.dovizTutar != null ? para(k.dovizTutar) + ' ' + (k.doviz || '') : '?';
  }
  var HATA = { imza: 'İmza geçersiz: adres/anahtar yanlış olabilir', saat: 'Telefon saati sunucudan çok farklı', tekrar: 'Tekrarlanan istek reddedildi', kurulmamis: 'Sunucuda API anahtarı yok (apiKurulum çalıştır)', istek: 'Geçersiz istek',
    eylem: 'Bilinmeyen eylem', gizli: 'Bu kayıt maskeli: önce şifreyle aç', pin: 'Şifre yanlış', kilit: 'Çok fazla yanlış deneme: bir süre kilitli', pin_yok: 'Sunucuda şifre yok', pin_var: 'Sunucuda şifre zaten var', pin_bicim: 'Şifre en az 8 rakam olmalı', mesgul: 'Sunucu meşgul, biraz sonra dene', kapali: 'Uygulama sunucuda kapatılmış (sabit>ayar API_KAPALI)',
    desteklenmiyor: 'Bu işlem yeni defter düzeninde yok', guncel: 'Bildirim güncellendi: yeniden bak', gecersiz: 'Bildirim geçersiz kaldı: koşul kalktı', neden: 'Ret nedeni seç', yetki: 'Bu anahtarla yalnız Pano açılır', pano_yok: 'Pano henüz hazır değil: sunucu bir sonraki turda yazar' };

  // Yeniden deneme YALNIZ okuma eylemlerinde: yazan eylem ikinci kez gönderilirse çift kayıt düşer.
  var OKUMA_ = { sorular: 1, durum: 1, ping: 1, paraPlanlar: 1, haftaOnay: 1, acilisBilgi: 1, pano: 1, kurumOnay: 1 }, YAZAN_ = { bol: 1, cevapla: 1, cevaplaToplu: 1, geriAl: 1, ekle: 1, onaylaToplu: 1, apiKapat: 1, karar: 1, paraSec: 1, haftaOnayla: 1, haftaGeriAl: 1, acilisYaz: 1, portfoyKaydet: 1, enstrumanYaz: 1 };
  var UZUN_ = { cevaplaToplu: 150000, onaylaToplu: 120000, bol: 60000, sorular: 60000, durum: 60000, paraPlanlar: 60000, paraSec: 90000, haftaOnay: 60000, haftaOnayla: 90000, pano: 90000 };
  var PIN_DISI_ = { gizliAc: 1, ping: 1, pinKur: 1 }, MESGUL_BEKLE_ = [3000, 6000, 10000, 15000];   // 2.17: şifre bu eylemlerde isteğe eklenmez; meşgulde bekleme sırası
  function bekle(ms) { return new Promise(function (coz) { setTimeout(coz, ms); }); }
  async function api(eylem, d) {
    var gecerli = S.cfg && S.cfg.okur ? (S.kurumG && S.kurumG.e > Date.now() ? S.kurumG : null) : (S.g && S.g.e > Date.now() ? S.g : null),   // 2.21: kurumda izin telefon onayından
       nonce = null, r, j = null, t0 = performance.now(), deneme_say = OKUMA_[eylem] ? 2 : 1, sure = UZUN_[eylem] || 45000, mesgul = 0;
    if (YAZAN_[eylem]) { S.gec = {}; S.yazimNo = (S.yazimNo || 0) + 1; }
    var pinIci = !!S.pin && !gecerli && !PIN_DISI_[eylem] && !(S.cfg && S.cfg.okur), govdeD = pinIci ? Object.assign({}, d || {}, { _pin: S.pin }) : Object.assign({}, d || {});   // 2.17: izin dolmuşsa şifre isteğin içinde (sunucu 3.50 aynı yanıtla izni yeniler)
    if (S.olcBekleyen) { govdeD._olc = S.olcBekleyen; S.olcBekleyen = null; }                  // 2.18: önceki isteğin telefondaki süresi (sunucu 3.51 kaydeder; yalnız süre)
    for (var deneme = 0; deneme < deneme_say; deneme++) {
      var govde = await MC.imzala(S.cfg.token, eylem, govdeD, gecerli), ac = new AbortController(), zt = setTimeout(function () { ac.abort(); }, sure);
      var gj = JSON.parse(govde); nonce = gj.n;                                               // 2.20: Pano yanıtının MAC'i isteğin nonce'una bağlı
      if (S.cfg.okur) { gj.k = 'o'; govde = MC.asciiJson(JSON.stringify(gj)); }               // 2.20: kurum kipi: yalnız okuyan anahtar (imzanın dışında; sunucu o anahtarla doğrular)
      try { r = await fetch(S.cfg.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: govde, redirect: 'follow', cache: 'no-store', referrerPolicy: 'no-referrer', signal: ac.signal }); j = await r.json(); clearTimeout(zt); }
      catch (e) { clearTimeout(zt); j = null; if (deneme === deneme_say - 1) throw new Error(e && e.name === 'AbortError' ? 'Sunucu yanıt vermedi (' + Math.round(sure / 1000) + ' sn)' : 'Bağlantı kurulamadı'); continue; }
      if (j && j.ok === false && j.e === 'mesgul' && mesgul < MESGUL_BEKLE_.length) { await bekle(MESGUL_BEKLE_[mesgul++]); deneme--; continue; }   // 2.17: sunucu kilidi alınamadı = hiçbir şey yazılmadı; yeni imzayla sessizce yeniden
      break;
    }
    S.son = { eylem: eylem, ms: Math.round(performance.now() - t0), sunucuMs: j && j.ms != null ? j.ms : null };
    S.olcBekleyen = { e: eylem, ms: S.son.ms, s: S.son.sunucuMs, k: APP_SURUM };
    if (j && j.g) gizliIzinAl(j.g, j.gSure);                                                    // 2.17: istek içi şifreyle gelen izin
    else if (j && pinIci && (j.gHata === 'pin' || j.gHata === 'kilit' || j.gHata === 'pin_yok')) S.pin = null;
    if (!j) throw new Error('Yanıt okunamadı (adres doğru mu?)');
    if (!j.ok) { var er = new Error(HATA[j.e] || j.m || j.e || 'Hata'); er.kod = j.e; er.j = j; throw er; }
    var don = j.d === undefined ? j : j.d;
    if (don && typeof don === 'object') { try { Object.defineProperty(don, '_izinli', { value: !!(gecerli || j.g), enumerable: false }); Object.defineProperty(don, '_n', { value: nonce, enumerable: false }); } catch (e) { /* donmuş nesne */ } }   // 2.18: cihaz kopyasının kipi
    return don;
  }
  async function apiOnb(eylem, d, omur) {
    var anah = eylem + '|' + ((S.g && S.g.e > Date.now()) || S.pin ? 'g' : '-') + '|' + JSON.stringify(d || {}), c = S.gec[anah];
    if (c && Date.now() - c.t < (omur || 60000)) return c.d;
    S.ucus = S.ucus || {};
    if (S.ucus[anah]) return S.ucus[anah];                                                    // 2.17: aynı istek yoldaysa ikinci kez gönderilmez (açılışta önden istenen durum)
    var p = api(eylem, d).then(function (r) { S.gec[anah] = { d: r, t: Date.now() }; if (eylem === 'durum') { S.durumSon = { d: r, t: Date.now() }; yerelYaz('durum', r); } return r; });
    S.ucus[anah] = p; p.then(function () { delete S.ucus[anah]; }, function () { delete S.ucus[anah]; });
    return p;
  }
  /** 2.17: ekran önbelleği bayatladı (veri bellekte kalır; ekran onu hemen gösterir, yenisini arkada ister). */
  function onbBayat() { Object.keys(S.onb).forEach(function (k) { if (S.onb[k]) S.onb[k].bayat = true; }); S.gec = {}; }
  /** 2.17: cevaplanan kart bellekteki listelerden düşer (arkadaki tazeleme gelene dek yeniden görünmesin). */
  function kartDus(anahtarlar) {
    var A = {}; [].concat(anahtarlar).forEach(function (a) { A[a] = true; });
    Object.keys(S.onb).forEach(function (k) { var o = S.onb[k]; if (o && o.r && Array.isArray(o.r.kartlar)) { o.r.kartlar = o.r.kartlar.filter(function (x) { return !A[x.anahtar]; }); yerelYaz(k, o.r); } });
  }
  /** 2.17: listeyi arkada tazeler; bu arada yazım olduysa (S.yazimNo) sonuç atılır, yeniden istenir. sonra(): veri değiştiyse ekranı yeniden çizer. */
  function arkaTazele(sekme, sonra) {
    S.tazeleniyor = S.tazeleniyor || {}; var anah = sekmeAnahtari(sekme); if (S.tazeleniyor[anah]) return;
    S.tazeleniyor[anah] = true; tazeIsaret(); var no = S.yazimNo || 0, once = listeImzasi(S.onb[anah]);
    soruListesiAl(sekme, false, true).then(function (r) {
      S.tazeleniyor[anah] = false; tazeIsaret();
      if ((S.yazimNo || 0) !== no) return arkaTazele(sekme, sonra);
      S.onb[anah] = { r: r, t: Date.now() }; soruRefAl(r); yerelYaz(anah, r);
      if (listeImzasi(S.onb[anah]) !== once && sonra) sonra();
    }, function () { S.tazeleniyor[anah] = false; tazeIsaret(); });
  }
  /** 2.18: arkada yenileme sürerken ekranın üstünde küçük "Yenileniyor…" işareti (veri gelince kalkar). */
  function tazeIsaret() {
    var t = S.tazeleniyor || {}, var_ = Object.keys(t).some(function (k) { return t[k]; }), el = document.getElementById('taze');
    if (var_ && !el) document.body.appendChild(h('div', { id: 'taze', class: 'taze', role: 'status' }, 'Yenileniyor…'));
    else if (!var_ && el) el.remove();
  }
  // ---------------------------------------------------------------- 2.18: cihazdaki şifreli kopya (son sorular, öneriler, durum, haftalık onay)
  // Cihaz anahtarıyla (IndexedDB, dışa aktarılamaz; adres ve anahtarın saklandığı anahtar) AES-GCM ile şifrelenir. Kip: gizli satırlar açık mı ('g' | '-');
  // kopya yalnız aynı kipte gösterilir (Face ID yokken şifreyle açılmış maaş satırı sonraki açılışta görünmez). "Anahtarı unut" siler.
  var YEREL_ADLAR_ = ['kuyruk', 'kontrol', 'durum', 'hafta'];
  function yerelKip() { return S.faceId ? 'g' : '-'; }
  function yerelYaz(ad, veri) {
    if (YEREL_ADLAR_.indexOf(ad) < 0 || !veri) return;
    if (typeof veri._izinli !== 'boolean') return; var kip = veri._izinli ? 'g' : '-'; if (kip !== yerelKip()) return;   // izin kipi tutmuyorsa yazılmaz (ör. Face ID yokken açılan maaş)
    Depo.ozelYaz('onb:' + ad, { kip: kip, t: Date.now(), d: veri }).catch(function () { /* kopya ikinci planda */ });
  }
  async function yerelYukle() {
    for (var i = 0; i < YEREL_ADLAR_.length; i++) {
      var ad = YEREL_ADLAR_[i], k = null; try { k = await Depo.ozelOku('onb:' + ad); } catch (e) { k = null; }
      if (!k || k.kip !== yerelKip() || !k.d) continue;
      if (ad === 'durum') S.durumSon = { d: k.d, t: 0 };
      else if (ad === 'hafta') S.haftaSon = { r: k.d, t: 0 };
      else if (!S.onb[ad]) S.onb[ad] = { r: k.d, t: k.t, bayat: true };
    }
    if (S.onb.kuyruk) soruRefAl(S.onb.kuyruk.r);
  }
  function listeImzasi(o) { return o && o.r ? (o.r.kartlar || []).map(function (k) { return k.anahtar + ':' + (k.surum || '') + ':' + (k.tutar == null ? '' : k.tutar); }).join('|') + '#' + (o.r.toplam || 0) : ''; }
  function hataMetni(e) { var m = e.message || String(e); if (e.kod === 'kilit' && e.j && e.j.bekleMs) m += ' (' + Math.ceil(e.j.bekleMs / 60000) + ' dk)'; if (e.kod === 'pin' && e.j && e.j.kalan != null) m += ' (' + e.j.kalan + ' hak kaldı)'; return m; }

  // ---------------------------------------------------------------- küçük bileşenler
  function toast(metin, eylemAd, eylem) {
    var onceki = document.getElementById('toast'); if (onceki) onceki.remove();
    var t = h('div', { class: 'toast', id: 'toast', role: 'status' }, h('span', null, metin));
    if (eylemAd) t.appendChild(h('button', { onclick: function () { t.remove(); eylem(); } }, eylemAd));
    document.body.appendChild(t); setTimeout(function () { if (t.parentNode) t.remove(); }, eylemAd ? 7000 : 3000);
  }
  function altSayfa(yap) {
    var ort = h('div', { class: 'ort' }), sy = h('div', { class: 'sayfa' }, h('div', { class: 'tut' }));
    function kapat() { ort.remove(); }
    ort.onclick = function (e) { if (e.target === ort) kapat(); };
    ort.appendChild(sy); document.body.appendChild(ort); yap(sy, kapat); return kapat;
  }
  function yukleniyor(m) { return h('div', { class: 'yuk' }, m || 'Yükleniyor…'); }
  function onayla(baslik, metin, dugme) {
    return new Promise(function (coz) {
      altSayfa(function (sy, kapat) {
        sy.append(h('div', { class: 'b18' }, baslik), h('div', { class: 'muted', style: { margin: '6px 0 14px' } }, metin),
          h('div', { class: 'satir-btn' }, h('button', { class: 'btn o', onclick: function () { kapat(); coz(false); } }, 'Vazgeç'), h('button', { class: 'btn' + (dugme && dugme.tehlike ? ' kirmizi' : ''), onclick: function () { kapat(); coz(true); } }, dugme && dugme.ad || 'Tamam')));
      });
    });
  }
  /** Rakam tuş takımı; en az 8 hane. Sonuç: şifre metni ya da null (vazgeç). Yalnız Face ID yokken maaş satırını açmak için. */
  function pinSor(baslik, alt) {
    return new Promise(function (coz) {
      var deger = '', nokta = h('div', { class: 'pin', 'aria-label': 'Şifre' }), tamam = h('button', { class: 'btn blok', disabled: true }, 'Göster'), bitti = false;
      function ciz() { nokta.replaceChildren.apply(nokta, deger.split('').map(function () { return h('i'); })); tamam.disabled = deger.length < 8; }
      altSayfa(function (sy, kapat) {
        function bitir(v) { if (bitti) return; bitti = true; document.removeEventListener('keydown', tus); kapat(); coz(v); }
        sy.parentNode.addEventListener('click', function (e) { if (e.target === sy.parentNode) bitir(null); });
        var kp = h('div', { class: 'kp' });
        ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'İptal', '0', '⌫'].forEach(function (k) {
          kp.appendChild(h('button', { type: 'button', onclick: function () { if (k === 'İptal') return bitir(null); if (k === '⌫') deger = deger.slice(0, -1); else if (deger.length < 16) deger += k; ciz(); } }, k));
        });
        tamam.onclick = function () { bitir(deger); };
        function tus(e) {                                                                        // 2.20: bilgisayarda klavyeyle (rakam, silme, Enter, Esc)
          if (bitti) return document.removeEventListener('keydown', tus);
          if (/^[0-9]$/.test(e.key)) { if (deger.length < 16) deger += e.key; ciz(); e.preventDefault(); }
          else if (e.key === 'Backspace') { deger = deger.slice(0, -1); ciz(); e.preventDefault(); }
          else if (e.key === 'Enter' && deger.length >= 8) { e.preventDefault(); bitir(deger); }
          else if (e.key === 'Escape') bitir(null);
        }
        document.addEventListener('keydown', tus);
        sy.append(h('div', { class: 'b18', style: { textAlign: 'center' } }, baslik), h('div', { class: 'muted sm', style: { textAlign: 'center', marginTop: '3px' } }, alt || ''), nokta, kp, tamam);
        ciz();
      });
    });
  }

  // ---------------------------------------------------------------- gizli (maaş) izni
  function gizliKapat() { S.g = null; if (S.gTimer) { clearTimeout(S.gTimer); S.gTimer = null; } if (S.cfg && document.getElementById('ek') && !S.pin) yenile(); }
  function gizliIzinAl(g, sure) {
    S.g = g; if (sure) S.ayar.gizliSure = sure;
    if (S.gTimer) clearTimeout(S.gTimer); S.gTimer = setTimeout(gizliKapat, Math.max(1000, g.e - Date.now()));
  }
  async function gizliAcPinle(pin) { var r = await api('gizliAc', { pin: pin }); gizliIzinAl(r.g, r.sure); }
  /** Face ID ile açıldıysa şifre bellektedir: izin süresi dolunca sessizce yenilenir (maaş hep açık). */
  /** Face ID yok: maaş satırını şifreyle 60 sn açar. */
  async function gizliAc() {
    if (S.g && S.g.e > Date.now()) return true;
    var pin = await pinSor('Şifre gir', 'Maaş açıklaması ve tutarı ' + S.ayar.gizliSure + ' sn görünür, sonra yeniden maskelenir');
    if (!pin) return false;
    try { await gizliAcPinle(pin); return true; } catch (e) { toast(hataMetni(e)); return false; }
  }

  // ---------------------------------------------------------------- Face ID (passkey + PRF): şifre cihazda PRF anahtarıyla şifreli durur
  var FID = {
    var: function () { return !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.get); },
    /** Cihazda kullanıcı doğrulamalı platform doğrulayıcı (Face ID / Touch ID) var mı? Sonuç S.fidVar'da tutulur. */
    async varMi() { if (S.fidVar != null) return S.fidVar; try { S.fidVar = this.var() && !!(await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (e) { S.fidVar = false; } return S.fidVar; },
    kayit: function () { try { return JSON.parse(localStorage.getItem(DEPO_FID) || 'null'); } catch (e) { return null; } },
    async kur(pin) {
      if (!this.var()) throw new Error('Bu cihazda passkey yok');
      var tuz = crypto.getRandomValues(new Uint8Array(32)), kimlik = crypto.getRandomValues(new Uint8Array(16));
      var cred = await navigator.credentials.create({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: 'MizanSK' }, user: { id: kimlik, name: 'mizan', displayName: 'MizanSK' },
        pubKeyCredParams: [{ alg: -7, type: 'public-key' }, { alg: -257, type: 'public-key' }], authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'required', userVerification: 'required' }, extensions: { prf: {} } } });
      var ext = cred.getClientExtensionResults ? cred.getClientExtensionResults() : {};
      if (!(ext.prf && ext.prf.enabled)) throw new Error('Face ID çalışıyor ama PRF uzantısı yok: maaş için şifre kullanılacak');
      var id = new Uint8Array(cred.rawId), anahtar = await this.anahtar(id, tuz);
      var iv = crypto.getRandomValues(new Uint8Array(12)), ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, anahtar, new TextEncoder().encode(pin));
      localStorage.setItem(DEPO_FID, JSON.stringify({ v: 1, id: MC.b64(id), tuz: MC.b64(tuz), iv: MC.b64(iv), ct: MC.b64(ct) }));
      return true;
    },
    async anahtar(id, tuz) {
      var a = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ id: id, type: 'public-key' }], userVerification: 'required', extensions: { prf: { eval: { first: tuz } } } } });
      var ext = a.getClientExtensionResults ? a.getClientExtensionResults() : {}, ham = ext.prf && ext.prf.results && ext.prf.results.first;
      if (!ham) throw new Error('PRF sonucu yok');
      return crypto.subtle.importKey('raw', ham, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
    },
    /** Kilit açma: Face ID → PRF → şifre → sunucuda gizli izin. */
    async ac() {
      var k = this.kayit(); if (!k) return false;
      var anahtar = await this.anahtar(MC.unb64(k.id), MC.unb64(k.tuz));
      var pin = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: MC.unb64(k.iv) }, anahtar, MC.unb64(k.ct)));
      S.pin = pin;                                                                               // 2.17: izin ilk isteğin içinde gelir (ayrı gizliAc çağrısı yok)
      return true;
    },
    sil: function () { localStorage.removeItem(DEPO_FID); S.pin = null; Depo.ozelSilBir('onb:pano-tam'); }   // 2.20: maaşlı Pano kopyası yalnız Face ID kipinde durur
  };

  // ---------------------------------------------------------------- cari seçimi (alt sayfa): arama, sık etiketler, 5 etiket, açıklama, kural
  function cariSec(baslangic) {
    return new Promise(function (coz) {
      var bitti = false;
      altSayfa(function (sy, kapat) {
        function bitir(v) { if (bitti) return; bitti = true; kapat(); coz(v); }
        sy.parentNode.addEventListener('click', function (e) { if (e.target === sy.parentNode) bitir(null); });
        var ara = h('input', { class: 'alan ara-alan', placeholder: 'Cari ara…', type: 'search', autocomplete: 'off' }), liste = h('div', { class: 'liste' });
        function ciz() {
          var q = ara.value.trim().toLocaleLowerCase('tr-TR');
          liste.replaceChildren.apply(liste, (S.ref.cariler || []).filter(function (c) { return !q || (c.cari + ' ' + c.sinif).toLocaleLowerCase('tr-TR').indexOf(q) >= 0; }).slice(0, 60).map(function (c) {
            return h('div', { class: 'li cs', role: 'button', tabindex: '0', onclick: function () { etiketAdimi(c.cari); } }, cariSimge(c.cari, 40), h('div', { class: 'g' }, h('b', null, c.cari)), h('span', { class: 'muted sm' }, c.sinif));
          }));
        }
        function etiketAdimi(cari) {
          var et = ['', '', '', '', ''], ol = (S.ref.cariOneri || {})[cari] || [], inp = [], kural = h('input', { type: 'checkbox' }), acikGiris = null;
          sy.replaceChildren(h('div', { class: 'tut' }), h('div', { class: 'b18' }, cari), h('div', { class: 'muted sm', style: { marginBottom: '8px' } }, 'Etiketler (isteğe bağlı)'));
          if (ol.length) { sy.appendChild(h('div', { class: 'etiket' }, 'Sık kullanılan etiketler')); sy.appendChild(h('div', null, ol.map(function (o) { return h('span', { class: 'chip', onclick: function () { inp.forEach(function (x, i) { x.value = o[i] || ''; }); } }, o.filter(String).join(' / ') || '(boş)'); }))); }
          for (var i = 0; i < 5; i++) { var x = h('input', { class: 'alan', type: 'text', placeholder: 'Etiket-' + (i + 1), value: et[i] || '', style: { minHeight: '44px', margin: '2px 0 6px' } }); inp.push(x); sy.appendChild(x); }
          if (baslangic && baslangic.aciklama != null) { sy.appendChild(h('div', { class: 'etiket', style: { margin: '8px 0 2px' } }, 'Açıklama (isteğe bağlı değiştir)')); acikGiris = h('input', { class: 'alan', type: 'text', maxlength: '120', value: baslangic.aciklama, style: { minHeight: '44px', margin: '2px 0 6px' } }); sy.appendChild(acikGiris); }
          sy.appendChild(h('label', { class: 'muted sm', style: { display: 'flex', gap: '10px', alignItems: 'center', margin: '4px 0 12px', minHeight: '44px' } }, kural, 'Bu satıcı hep böyle (kural)'));
          sy.appendChild(h('button', { class: 'btn blok', onclick: function () { bitir({ cari: cari, etiket: inp.map(function (x) { return x.value; }), kural: kural.checked, aciklama: acikGiris ? acikGiris.value : undefined }); } }, cari + ' olarak seç'));
          sy.scrollTop = 0;
        }
        ara.oninput = ciz; sy.append(ara, liste); ciz(); setTimeout(function () { ara.focus(); }, 50);
      });
    });
  }

  // ---------------------------------------------------------------- ekranlar
  var ek = null;
  function ekranHazir(tekerlek) { ek = document.getElementById('ek'); ek.className = 'ekran' + (tekerlek ? ' tk' : ''); ek.scrollTop = 0; return ek; }
  function hataGoster(e) { ek.replaceChildren(h('div', { class: 'bos' }, hataMetni(e), h('div', { style: { marginTop: '14px' } }, h('button', { class: 'btn o', onclick: yenile }, 'Yeniden dene')))); }
  function baslik(ad, sag) { return h('div', { class: 'ust' }, h('h1', null, ad), sag ? h('span', { class: 'muted sm' }, sag) : null); }

  /** Bir soru kartının seçenekleri: plan adayları, geçmişten tekrarlar, öneriler, (hesap sorusunda) hızlı kısayollar. Sıra = varsayılan seçim önceliği. */
  var KAYNAK_AD = { claude: 'Claude önerisi', gmail: 'sipariş e-postası', isim: 'isim benzerliği', kelime: 'açıklama kelimesi', iade: 'iade · orijinal alışveriş', 'geçmiş': 'geçmiş', gecmis: 'geçmiş' };
  function secenekleriKur(k, mod) {
    var out = [], et = function (a) { return (a || []).filter(String).join(' / '); };
    (k.planlar || []).forEach(function (p) {
      out.push({ grup: 'Plan adayı', guclu: true, cari: p.cari, etiket: p.etiket.slice(), metin: p.cari + (et(p.etiket) ? ' · ' + et(p.etiket) : ''), alt: 'plan ' + para(Math.abs(p.planTutar)) + ' ₺ · ' + tarihKisa(p.planTarih) + (p.fark ? ' · fark ' + (p.fark > 0 ? '+' : '') + para(p.fark) : ' · fark 0') });
    });
    (k.gecmis || []).forEach(function (g) { out.push({ grup: 'Geçmişten · aynı tutar, ayın aynı günleri', guclu: true, cari: g.cari, etiket: g.etiket.slice(), metin: g.cari + (et(g.etiket) ? ' · ' + et(g.etiket) : ''), alt: g.ay + ' / ' + g.pencere + ' ay' }); });
    (k.oneriler || []).slice(0, 3).forEach(function (o) { out.push({ grup: mod === 'kontrol' ? 'Mevcut atama / öneri' : o.kaynak === 'gmail' ? 'Siparişten (Gmail)' : 'Öneri', guclu: !!o.guclu, cari: o.cari, etiket: o.etiket.slice(), metin: o.cari + (et(o.etiket) ? ' · ' + et(o.etiket) : ''), alt: o.kaynak === 'mevcut' ? 'sistemin yazdığı' : (KAYNAK_AD[o.kaynak] || 'geçmiş') + (o.yuzde ? ' · %' + o.yuzde : '') + (o.guclu ? '' : ' · zayıf') }); });
    if (k.kaynak === 'hesap' && mod !== 'kontrol') S.kisayollar.forEach(function (c) { out.push({ grup: 'Hızlı', cari: c.cari, etiket: c.etiket.slice(), metin: c.ad, hizli: true }); });
    if (k.kendine) out = out.filter(function (x) { return x.hizli; }).concat(out.filter(function (x) { return !x.hizli; }));
    if (mod === 'kontrol') { var ilk = out.filter(function (x) { return x.grup.indexOf('Mevcut') === 0; }); out = ilk.concat(out.filter(function (x) { return ilk.indexOf(x) < 0; })); }
    return out;
  }
  /** Gmail sipariş bloğu: kesinse numara + ürünler; belirsizse adaylar (hangisi?). */
  function siparisBlogu(k) {
    var sp = k.siparis; if (!sp) return null;
    if (sp.yok) return h('div', { class: 'muted sm', style: { margin: '2px 0 6px' } }, 'Sipariş e-postası bulunamadı (satıcı tanındı, tutar eşleşmedi)');
    if (!sp.aday || !sp.aday.length) return null;
    var kutu = h('div', { class: 'siparis' });
    kutu.appendChild(h('div', { class: 'etiket' }, sp.kesin ? 'Gmail siparişi · ' + sp.aday[0].no : 'Olası siparişler · hangisi?'));
    sp.aday.forEach(function (a) {
      kutu.appendChild(h('div', { class: 'sm', style: { margin: '3px 0 0' } }, (sp.kesin ? '' : tarihKisa(a.tarih) + ' · ' + para(a.kart) + ' ₺ · ') + (a.urun.length ? a.urun.join(' · ') : '(ürün adı okunamadı)')));
      if (a.odeme && a.odeme.indexOf('+') > 0) kutu.appendChild(h('div', { class: 'muted sm', style: { margin: '2px 0 0' } }, 'Sipariş ' + para(a.tutar) + ' ₺ · ödeme: ' + a.odeme));
    });
    return kutu;
  }
  function kaynakCipi(k) { return h('span', { class: 'cip' }, h('i', { class: 'dot ' + (k.kaynak === 'hesap' ? 'tp' : 'kk') }), k.gizli ? (k.banka || 'hesap') : (k.banka || '') + (k.kaynak === 'hesap' ? ' hesap' : ' kart')); }

  /** 2.20 Sorular: gelen kutusu (liste, kaydırarak onay, toplu onay) + satıra dokununca soru ekranı (tek dokunuşla cevap). */
  var BANKA_RENK = { kuveyt: '#1FA971', qnb: '#9A6BE0', vakif: '#E9B10C' }, SINIF_RENK = [['aile', '#F49AC1'], ['ev', '#5EC8C0'], ['muhtelif', '#F5C451'], ['hasene', '#B79CFF'], ['arınma', '#B79CFF'], ['vecibe', '#B79CFF'], ['birikim', '#4ADE9A'], ['yatırım', '#7AA2FF'], ['akraba', '#FFB37A'], ['maaş', '#4ADE9A'], ['kredi', '#FF8E7A']];
  function tk_(x) { return String(x || '').toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/ğ/g, 'g'); }
  function bankaRengi(b) { return BANKA_RENK[tk_(b)] || '#7B8494'; }
  function bankaRozet(b) { return h('span', { class: 'brz', style: { background: bankaRengi(b) } }, String(b || '?').charAt(0).toLocaleUpperCase('tr-TR')); }
  function cariRengi(cari) { var c = (S.ref && S.ref.cariler || []).filter(function (x) { return x.cari === cari; })[0], sn = c ? String(c.sinif).toLocaleLowerCase('tr-TR') : ''; for (var i = 0; i < SINIF_RENK.length; i++) if (sn.indexOf(SINIF_RENK[i][0]) >= 0) return SINIF_RENK[i][1]; return cari === '_Nakil' ? '#7AA2FF' : '#A7B1C0'; }
  function cariSimge(cari, z) { var r = cariRengi(cari), t = String(cari || '?').replace(/^_/, '').split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toLocaleUpperCase('tr-TR'); return h('span', { class: 'csim', style: { width: z + 'px', height: z + 'px', color: r, background: r + '26' } }, t); }
  function ad_(k) { return k.gizli ? (k.maas ? 'Maaş · maskeli' : 'Gizli kayıt') : (k.alici || k.aciklama); }
  function etMetni(e) { return (e || []).filter(String).join(' / '); }
  /** Kartın en iyi önerisi (kısayollar hariç): {cari, etiket, alt} ya da null. */
  function enIyi(k) { if (k.gizli || k.maas || k.sistem) return null; var o = secenekleriKur(k, 'soru').filter(function (x) { return !x.hizli; })[0]; return o ? { cari: o.cari, etiket: o.etiket.slice(), alt: o.alt || o.grup, guclu: !!o.guclu } : null; }
  /** 2.23 gruplu görünüm: banka + cari başlığı; "Seç" grubu işaretler, "Onayla" grubu tek istekte gönderir. */
  function grupBaslik(banka, ad, alt, secToggle, onayla, onayMetni) {
    return h('div', { class: 'grp' }, banka ? bankaRozet(banka) : cariSimge(ad, 28), h('div', { class: 'g' }, h('div', { class: 'n' }, ad), h('div', { class: 's2' }, alt)),
      h('button', { class: 'btn o', onclick: secToggle }, 'Seç'), h('button', { class: 'btn', onclick: onayla }, onayMetni || 'Onayla'));
  }
  function grupla(liste, anahtar) { var gr = {}, sira = []; liste.forEach(function (x) { var k = anahtar(x); if (!gr[k]) { gr[k] = []; sira.push(k); } gr[k].push(x); }); sira.sort(function (a, b) { return gr[b].length - gr[a].length; }); return sira.map(function (k) { return { ad: k, liste: gr[k] }; }); }
  function grupCipi(yenile) { return h('button', { class: 'chip' + (S.grup ? ' s' : ''), onclick: function () { S.grup = !S.grup; try { localStorage.setItem('mizansk.grup', S.grup ? '1' : ''); } catch (e) { /* yok */ } yenile(); } }, S.grup ? 'Grup ✓' : 'Grup'); }
  function gun_(iso) { var g = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'], d = new Date(iso + 'T12:00:00'); return Number(iso.slice(8, 10)) + ' ' + ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'][Number(iso.slice(5, 7)) - 1] + ' ' + g[d.getDay()]; }

  /** Liste satırı: seçim halkası, banka rozeti, karşı taraf, önerilen cari, tutar. Sağa kaydır: önerilenle onayla; sola: atla. Dokun: soru ekranı. */
  function satirOge(it, i) {
    var k = it.k, o = it.oneri = it.oneri || enIyi(k);
    var hal = h('span', { class: 'hl' + (it.secili ? ' on' : '') + (o ? '' : ' yok'), onclick: function (e) { e.stopPropagation(); if (!o || it.done) return; it.secili = !it.secili; hal.classList.toggle('on', it.secili); topluCiz(); } }, it.secili ? ic('ok', 16) : null);
    var alt = it.done ? h('div', { class: 's2 tp' }, '✓ ' + (it.sonuc || 'kaydedildi')) : (o ? h('div', { class: 's2 mavi' }, '› ' + o.cari + (etMetni(o.etiket) ? ' · ' + etMetni(o.etiket) : '')) : h('div', { class: 's2' }, k.maas ? 'Maaş · BES sorusu' : k.provizyon ? 'Provizyon · cari seç' : 'Cari yok · sor'));
    var ic_ = h('div', { class: 'sri' }, hal, bankaRozet(k.banka), h('div', { class: 'g' }, h('div', { class: 'n' }, ad_(k)), alt),
      h('div', { class: 'a' }, h('div', { class: (k.toplam > 0 ? 'tp' : '') }, tutarMetni(k)), h('div', { class: 's2' }, (k.hesap || (k.kaynak === 'kart' ? 'kart' : '')) + (k.hesapSon4 ? ' ····' + k.hesapSon4 : ''))));
    var arka = h('div', { class: 'srb' }, h('span', { class: 'ok' }, '✓ Onayla'), h('span', { class: 'at' }, 'Atla ›'));
    var el = h('div', { class: 'sr' + (it.done ? ' bitti' : '') + (it.atla ? ' atla' : '') }, arka, ic_);
    var x0 = null, y0 = 0, dx = 0, yatay = false;
    ic_.addEventListener('pointerdown', function (e) { if (it.done) return; x0 = e.clientX; y0 = e.clientY; dx = 0; yatay = false; });
    ic_.addEventListener('pointermove', function (e) {
      if (x0 == null) return; var ddx = e.clientX - x0, ddy = e.clientY - y0;
      if (!yatay && Math.abs(ddx) > 12 && Math.abs(ddx) > Math.abs(ddy) * 1.5) { yatay = true; try { ic_.setPointerCapture(e.pointerId); } catch (x) { /* yok */ } }
      if (!yatay) return; dx = ddx; if (dx > 0 && !o) dx = Math.min(dx, 40); ic_.style.transform = 'translateX(' + dx + 'px)'; el.classList.toggle('sag', dx > 0);
    });
    function birak() {
      if (x0 == null) return; x0 = null; ic_.style.transform = '';
      if (!yatay) return; S.surukle = Date.now();
      if (dx > 90 && o) cevapGonder(it, o, {}); else if (dx < -90) { it.atla = true; el.classList.add('atla'); }
    }
    ic_.addEventListener('pointerup', birak); ic_.addEventListener('pointercancel', birak);
    ic_.addEventListener('click', function () { if (S.surukle && Date.now() - S.surukle < 300) return; if (!it.done) soruDetay(i); });
    it.el = el; return el;
  }
  function topluCiz() {
    var n = (S.liste || []).filter(function (x) { return x.secili && !x.done; }).length, b = document.getElementById('toplu-onay');
    if (b) { b.textContent = n ? '✓ ' + n + ' öneriyi onayla' : 'Seçili öneri yok'; b.disabled = !n; }
  }
  /** Soru ekranı: bağlam, büyük karşı taraf + tutar, "Bu ne içindi?", gerekçeli cevaplar (tek dokunuş), Başka cari, açıklama, Atla/Böl. */
  /** 2.19 (sunucu 3.65): açık projeler varsa Proje çipleri; seçim al/ver işlevleriyle (boş = proje yok). Açık proje yoksa null. */
  function projeCipleri(al, ver) {
    var L = (S.ref && S.ref.projeler) || []; if (!L.length) return null;
    var kut = h('div', { class: 'hizli-satir' });
    function ciz() { var v = al() || ''; kut.replaceChildren.apply(kut, L.concat(['']).map(function (p) { return h('button', { class: 'chip' + (v === p ? ' s' : ''), type: 'button', onclick: function () { ver(p); ciz(); } }, p || 'Proje yok'); })); }
    ciz(); return h('div', null, h('div', { class: 'etiket', style: { marginTop: '12px' } }, 'Proje'), kut);
  }
  function projeIlk(it) { if (it.proje === undefined) it.proje = it.k.proje || it.k.projeOneri || ''; }
  function soruDetay(i) {
    var it = S.liste[i]; if (!it) return listeCiz();
    S.detay = i; var k = it.k, kap = ekranHazir(false); kap.classList.add('detay');
    var kalan = S.liste.filter(function (x) { return !x.done && !x.atla; }).length;
    var ust = h('div', { class: 'du' }, h('button', { class: 'geri', onclick: function () { S.detay = null; listeCiz(); } }, '‹ Liste'), h('span', { class: 'muted sm' }, kalan + ' kaldı'),
      h('span', { class: 'du-ok' }, h('button', { class: 'ok', 'aria-label': 'Önceki', onclick: function () { sonraki(i, -1); } }, '‹'), h('button', { class: 'ok', 'aria-label': 'Sonraki', onclick: function () { sonraki(i, 1); } }, '›')));
    var yon = k.kaynak === 'kart' ? (k.toplam > 0 ? 'iade / gelir' : 'harcama') : (k.toplam > 0 ? 'geldi' : 'gönderildi');
    var bag = h('div', { class: 'bag' }, bankaRozet(k.banka), h('span', null, h('b', null, k.banka || ''), ' ' + (k.hesap || (k.kaynak === 'kart' ? 'kart' : '')) + (k.hesapSon4 ? ' ····' + k.hesapSon4 : '')), h('span', { class: 'sag' }, tarihKisa(k.tarih) + (k.adet > 1 ? ' · ' + k.adet + ' kalem' : '')));
    var parca = [ust, bag, k.kullanan ? h('span', { class: 'kullanan' }, 'Kullanan: ' + k.kullanan) : null,
      h('div', { class: 'dn disp' }, ad_(k)), h('div', { class: 'dt disp' + (k.toplam > 0 ? ' tp' : '') + (k.gizli ? ' maske' : '') }, k.gizli ? '●●●,●● ₺' : tutarMetni(k), h('span', { class: 'muted dy' }, ' ' + yon))];
    if (k.eski) parca.push(h('div', { class: 'eski' }, h('small', null, k.eski.kural === 'cevap' ? 'ÖNCEKİ CEVABIN' : 'ESKİ KAYIT · ' + (k.eski.kural === 'birebir' ? 'AYNI GÜN, AYNI TUTAR' : k.eski.kural)), h('b', null, k.eski.cari || '?'), k.eski.acik ? ' · ' + k.eski.acik : '', k.eski.not ? h('div', { class: 'sari sm' }, k.eski.not) : null));
    if (k.maas) {
      parca.push(k.gizli && !S.faceId ? h('button', { class: 'baglanti', onclick: async function () { if (await gizliAc()) { S.onb = {}; sorularEkrani(S.sekme, 'yeniden'); } } }, 'İçeriği göster · şifre ile ›') : null,
        h('div', { class: 'soru disp' }, 'Bu gelir ne?'),
        h('div', { class: 'cvp' }, cevapSatiri('Aylık maaş', 'BES ayrıştırılır (kesinti + işveren katkısı)', null, function () { maasCevap(it, 'bes'); }),
          cevapSatiri('Prim / diğer', 'BES yok, yalnız onay', null, function () { maasCevap(it, 'bes_yok'); }),
          cevapSatiri('Kesinti var', 'Fark seçeceğin cariye yazılır', null, async function () { var c = await cariSec(null); if (c && c.cari) maasCevap(it, 'kesinti', c.cari); })));
    } else {
      var sec = secenekleriKur(k, 'soru'), cev = sec.filter(function (x) { return !x.hizli; }).slice(0, 4), hz = sec.filter(function (x) { return x.hizli; });
      if (k.gizli && !S.faceId) parca.push(h('button', { class: 'baglanti', onclick: async function () { if (await gizliAc()) { S.onb = {}; sorularEkrani(S.sekme, 'yeniden'); } } }, 'İçeriği göster · şifre ile ›'));   // 2.10: gizli satır PIN izniyle cevaplanır
      parca.push(siparisBlogu(k), h('div', { class: 'soru disp' }, 'Bu ne içindi?'));
      parca.push(h('div', { class: 'cvp' }, cev.map(function (o, j) { return cevapSatiri(o.cari + (etMetni(o.etiket) ? ' · ' + etMetni(o.etiket) : ''), o.alt || o.grup, o.cari, function () { cevapGonder(it, { cari: o.cari, etiket: o.etiket.slice() }, {}); }, j === 0); }),
        h('button', { class: 'baska2', onclick: async function () { var c = await cariSec({ aciklama: it.acik != null ? it.acik : k.aciklama }); if (c && c.cari) cevapGonder(it, c, { kural: c.kural, aciklama: c.aciklama }); } }, ic('ara', 22), 'Başka bir cari…')));
      if (k.paraSecim) parca.push(h('div', { class: 'cvp' }, cevapSatiri('Seçeneklerle cevapla', 'alacak tahsili · borç alma/verme · başka kullanım · bölerek', null, function () { paraSecimEkrani(it); })));   // 2.12
      if (hz.length) parca.push(h('div', { class: 'hizli-satir' }, hz.map(function (o) { return h('span', { class: 'chip', onclick: function () { cevapGonder(it, { cari: o.cari, etiket: o.etiket.slice() }, {}); } }, o.metin); })));
      if (!k.gizli && (S.ref.projeler || []).length) { projeIlk(it); parca.push(projeCipleri(function () { return it.proje; }, function (v) { it.proje = v; })); }   // 2.19: ön seçili gelir, sahip değiştirir
      if (!k.gizli && k.adet === 1) parca.push(h('button', { class: 'acik-sat', onclick: function () { ayrintiSayfasi(it); } }, ic('not', 20), h('span', { class: 'muted' }, 'Açıklama: '), h('span', { class: 'g' }, it.acik != null ? it.acik : k.aciklama), h('b', { class: 'mavi' }, 'Düzenle')));
    }
    parca.push(h('div', { class: 'df' }, h('button', { class: 'btn o', onclick: function () { it.atla = true; sonraki(i, 1); } }, 'Atla'),
      k.bolunebilir ? h('button', { class: 'btn o', onclick: function () { bolEkrani(it); } }, 'Böl') : null,
      !k.maas && !k.gizli ? h('button', { class: 'btn', onclick: function () { ayrintiSayfasi(it); } }, 'Ayrıntılı') : null));
    kap.replaceChildren.apply(kap, parca.filter(Boolean));
    S.soruAnahtar = k.anahtar;
  }
  function cevapSatiri(baslik, alt, cari, f, ilk) { return h('button', { class: 'cv' + (ilk ? ' ilk' : ''), onclick: f }, cari ? cariSimge(cari, 44) : h('span', { class: 'csim', style: { width: '44px', height: '44px' } }, '₺'), h('span', { class: 'g' }, h('b', null, baslik), alt ? h('span', { class: 'muted sm' }, alt) : null), ic('sag', 20)); }
  function sonraki(i, d) {
    var n = S.liste.length;
    for (var j = i + d; j >= 0 && j < n; j += d) if (!S.liste[j].done && !S.liste[j].atla && S.liste[j].k.tip === 'soru') return soruDetay(j);
    S.detay = null; listeCiz();
  }
  /** Ayrıntı: seçili cari (değiştir), açıklama (öneriler), Etiket-1…5 (seviye önerileri), kural; Kaydet ve sonraki. */
  function ayrintiSayfasi(it) {
    var k = it.k, sec = it.sec || (enIyi(k) ? { cari: enIyi(k).cari, etiket: enIyi(k).etiket.slice() } : { cari: '', etiket: ['', '', '', '', ''] });
    altSayfa(function (sy, kapat) {
      var cariSat = h('div', { class: 'secili' }), acik = h('input', { class: 'alan', type: 'text', maxlength: '120', value: it.acik != null ? it.acik : k.aciklama, 'aria-label': 'Açıklama' }), et = [], etKutu = h('div', { class: 'etk' }), setler = h('div', { class: 'hizli-satir' });
      var kural = h('input', { type: 'checkbox' });
      function cariCiz() {
        cariSat.replaceChildren(sec.cari ? cariSimge(sec.cari, 44) : h('span', { class: 'csim', style: { width: '44px', height: '44px' } }, '?'), h('div', { class: 'g' }, h('b', null, sec.cari || 'Cari seçilmedi'), h('span', { class: 'muted sm' }, ad_(k) + ' · ' + tutarMetni(k))),
          h('button', { class: 'chip', onclick: async function () { var c = await cariSec(null); if (c && c.cari) { sec = { cari: c.cari, etiket: (c.etiket || []).slice() }; cariCiz(); etCiz(); } } }, 'Değiştir'));
      }
      function etCiz() {
        var havuz = (S.ref.etiketHavuzu || {})[sec.cari] || [];
        et = []; etKutu.replaceChildren();
        for (var i = 0; i < 5; i++) {
          var dl = 'dl-et-' + i, x = h('input', { class: 'alan et-alan', type: 'text', placeholder: (i + 1) + '. etiket', list: dl, value: (sec.etiket || [])[i] || '' });
          et.push(x); etKutu.append(h('label', { class: 'et-sat' }, h('small', null, String(i + 1)), x), h('datalist', { id: dl }, (havuz[i] || []).map(function (v) { return h('option', { value: v }); })));
          if (i >= 1 && !(sec.etiket || [])[i] && !(sec.etiket || [])[i - 1] && !(havuz[i] || []).length) break;     // gereken kadar seviye
        }
        var ol = (S.ref.cariOneri || {})[sec.cari] || [];
        setler.replaceChildren.apply(setler, ol.filter(function (o) { return etMetni(o); }).map(function (o) { return h('span', { class: 'chip', onclick: function () { sec.etiket = o.slice(); etCiz(); } }, etMetni(o)); }));
      }
      var bankaM = k.bankaAcik || k.aciklama, acikCip = h('div', { class: 'hizli-satir' }, (k.acikOneri || []).concat([bankaM]).filter(function (v, j, a) { return v && a.indexOf(v) === j; }).map(function (v) { return h('span', { class: 'chip', onclick: function () { acik.value = v; } }, v === bankaM ? 'Banka metni' : v); }));
      cariCiz(); etCiz(); if ((S.ref.projeler || []).length) projeIlk(it);
      sy.append(cariSat, h('div', { class: 'etiket', style: { marginTop: '14px' } }, 'Açıklama'), acik, acikCip,
        h('div', { class: 'etiket', style: { marginTop: '14px' } }, 'Etiket'), setler, etKutu, projeCipleri(function () { return it.proje; }, function (v) { it.proje = v; }),
        h('label', { class: 'muted sm', style: { display: 'flex', gap: '10px', alignItems: 'center', minHeight: '48px' } }, kural, 'Bu satıcı hep böyle (kural)'),
        k.bankaAcik && k.bankaAcik !== k.aciklama ? h('div', { class: 'muted sm', style: { marginBottom: '8px' } }, 'Banka metni: ' + k.bankaAcik) : null,
        h('div', { class: 'satir-btn' }, h('button', { class: 'btn o', onclick: kapat }, 'Vazgeç'), h('button', { class: 'btn', style: { flex: 1 }, onclick: function () {
          if (!sec.cari) return toast('Önce cari seç');
          it.acik = acik.value; kapat(); cevapGonder(it, { cari: sec.cari, etiket: et.map(function (x) { return x.value.trim(); }).concat(['', '', '', '', '']).slice(0, 5) }, { kural: kural.checked, aciklama: acik.value });
        } }, '✓ Kaydet ve sonraki')));
    });
  }

  // ---------------------------------------------------------------- cevap kuyruğu: kart hemen kapanır, yazım arkada; hata olursa kart geri açılır
  S.kuyruk = []; S.kuyrukIs = null;
  function kuyrukEkle(is) { S.kuyruk.push(is); if (!S.kuyrukIs) S.kuyrukIs = (async function () { while (S.kuyruk.length) { var j = S.kuyruk.shift(); try { await j(); } catch (e) { /* iş kendi hatasını yönetir */ } } S.kuyrukIs = null; })(); }
  function kuyrukBekle() { return S.kuyrukIs || Promise.resolve(); }
  /** Cevap gönder: satır hemen işaretlenir, sonraki soruya geçilir; yazım arkada (sırayla). Hata olursa satır geri açılır. */
  function cevapGonder(it, sec, ek) {
    var k = it.k, sab = k.acikSablon && k.acikSablon.cari === sec.cari ? k.acikSablon.aciklama : undefined;   // 2.07: düzenli ödemenin şablon açıklaması (sunucu önerir)
    var ac = ek && ek.aciklama != null ? String(ek.aciklama).trim() : (it.acik != null ? String(it.acik).trim() : sab), idx = S.liste.indexOf(it);
    it.done = true; it.secili = false; it.sonuc = sec.cari + (etMetni(sec.etiket) ? ' · ' + etMetni(sec.etiket) : '');
    S.sayilar.soru = Math.max(0, (S.sayilar.soru || 0) - 1); rozetleriCiz();
    if (S.detay != null) sonraki(idx, 1); else if (it.el) it.el.replaceWith(satirOge(it, idx));
    topluCiz();
    kuyrukEkle(async function () {
      try { await api('cevapla', { anahtar: k.anahtar, cari: sec.cari, etiket: sec.etiket, kural: !!(ek && ek.kural), mod: 'soru', aciklama: ac && ac !== k.aciklama ? ac : undefined, ip: k.ip, siparisNo: k.siparis && k.siparis.kesin ? k.siparis.no : undefined, proje: it.proje === undefined ? undefined : it.proje }); }
      catch (e) {
        if (/Soru bulunamad/.test(e.message)) { toast('Bu soru zaten cevaplanmış'); return; }
        it.done = false; it.sonuc = ''; if (it.el && S.detay == null) it.el.replaceWith(satirOge(it, idx));
        toast('Kaydedilemedi: ' + hataMetni(e)); return;
      }
      kartDus(k.anahtar); onbBayat();                                                          // 2.17: liste bellekte kalır (sunucu yeni listeyi hazırladı)
      toast(ad_(k).slice(0, 24) + ' → ' + sec.cari, 'Geri al', async function () { try { await kuyrukBekle(); await api('geriAl'); S.onb = {}; sorularEkrani(S.sekme, 'yeniden'); } catch (e) { toast(hataMetni(e)); } });
    });
  }
  /** Bölme: satır tutarı birden çok cariye ayrılır; parçaların toplamı tutara eşit olmadan kaydedilmez. Tutarlar mutlak girilir, işaret satırdan. */
  function tutarOku(v) { var s = String(v || '').trim().replace(/\s/g, ''); if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, ''); var n = Number(s); return isFinite(n) ? Math.round(Math.abs(n) * 100) / 100 : NaN; }
  function bolEkrani(kaynak, mod, sonra) {
    var it = kaynak && kaynak.k ? kaynak : null, k = it ? it.k : kaynak; mod = mod || 'soru';
    var toplam = Math.round(Math.abs(k.tutar) * 100), ilk = it && it.sec ? { cari: it.sec.cari, etiket: (it.sec.etiket || []).slice() } : { cari: '', etiket: [] };
    var parcalar = [{ cari: ilk.cari, etiket: ilk.etiket, tutar: '' }, { cari: '', etiket: [], tutar: '' }];
    if (!it) ilk = (k.oneriler && k.oneriler[0]) ? { cari: k.oneriler[0].cari, etiket: (k.oneriler[0].etiket || []).slice() } : ilk, parcalar[0].cari = ilk.cari, parcalar[0].etiket = ilk.etiket;
    altSayfa(function (sy, kapat) {
      var liste = h('div'), kalanEl = h('div', { class: 'b17', style: { margin: '10px 0' } }), kaydet = h('button', { class: 'btn blok' }, 'Böl ve kaydet');
      function hesap() { var t = 0, tamam = parcalar.length >= 2; parcalar.forEach(function (p) { var n = tutarOku(p.tutar); if (!(n > 0) || !p.cari) tamam = false; else t += Math.round(n * 100); }); return { kalan: toplam - t, tamam: tamam && t === toplam }; }
      function ciz() {
        liste.replaceChildren.apply(liste, parcalar.map(function (p, i) {
          var tu = h('input', { class: 'alan', type: 'text', inputmode: 'decimal', placeholder: 'Tutar', value: p.tutar, style: { maxWidth: '140px' }, oninput: function () { p.tutar = tu.value; durum(); } });
          return h('div', { class: 'satir', style: { gap: '8px', margin: '6px 0' } },
            h('button', { class: 'btn o', style: { flex: 1, textAlign: 'left' }, onclick: async function () { var r = await cariSec(p.cari ? { cari: p.cari, etiket: p.etiket } : null); if (r) { p.cari = r.cari; p.etiket = r.etiket || []; ciz(); } } }, p.cari ? p.cari + ((p.etiket || []).filter(String).length ? ' · ' + p.etiket.filter(String).join(' / ') : '') : 'Cari seç ›'),
            tu, parcalar.length > 2 ? h('button', { class: 'btn o', style: { flex: '0 0 48px' }, onclick: function () { parcalar.splice(i, 1); ciz(); } }, '×') : null);
        }));
        durum();
      }
      function durum() { var d = hesap(); kalanEl.textContent = d.kalan === 0 ? 'Toplam tutuyor' : 'Kalan: ' + para(d.kalan / 100) + ' ₺'; kaydet.disabled = !d.tamam; }
      kaydet.onclick = async function () {
        var d = hesap(); if (!d.tamam) return; kaydet.disabled = true; kaydet.textContent = 'Kaydediliyor…';
        try { var r = await api('bol', { anahtar: k.anahtar, mod: mod, parcalar: parcalar.map(function (p) { return { cari: p.cari, etiket: p.etiket, tutar: tutarOku(p.tutar) }; }) }); }
        catch (e) { kaydet.disabled = false; kaydet.textContent = 'Böl ve kaydet'; return toast(hataMetni(e)); }
        kapat(); kartDus(k.anahtar); onbBayat();
        toast(r.adet + ' parçaya bölündü', r.geriAl ? 'Geri al' : null, async function () { try { await api('geriAl'); S.onb = {}; if (it) sorularEkrani(S.sekme, 'yeniden'); else if (sonra) sonra(); } catch (e) { toast(hataMetni(e)); } });
        if (it) { it.done = true; it.sonuc = r.adet + ' parça'; S.sayilar.soru = Math.max(0, (S.sayilar.soru || 0) - 1); rozetleriCiz(); if (S.detay != null) sonraki(S.liste.indexOf(it), 1); else listeCiz(); }
        else if (sonra) sonra();
      };
      sy.append(h('div', { class: 'b18' }, 'Böl: ' + k.aciklama), h('div', { class: 'muted sm', style: { marginBottom: '8px' } }, tutarMetni(k) + ' · ' + tarihKisa(k.tarih)), liste,
        h('button', { class: 'baska', onclick: function () { if (parcalar.length < 10) { parcalar.push({ cari: '', etiket: [], tutar: '' }); ciz(); } } }, h('b', null, '+ Parça ekle')), kalanEl, kaydet);
      ciz();
    });
  }
  /** 2.12 (Cep): gelen/giden para seçimi. Kişi carili ya da kişi havalesi olan hesap sorusu: alacak tahsili / borç ödemesi (kişinin açık planı kapanır), borç alma,
   *  borç verme (vadeli plan açılır), başka kullanım (cari seç). Tek satır birden çok seçeneğe bölünür; toplam kuruşu kuruşuna tutmadan kaydedilmez (sunucu ham satırdan yeniden denetler). */
  var PARA_AD_ = { gelen: { kapama: 'Alacak tahsili', borcAl: 'Borç alma', baska: 'Başka kullanım' }, giden: { kapama: 'Borç ödemesi', borcVer: 'Borç verme', baska: 'Başka kullanım' } };
  function uyeSec(k) {
    return new Promise(function (coz) {
      altSayfa(function (sy, kapat) {
        sy.append(h('div', { class: 'b18' }, 'Hangi satır?'), h('div', { class: 'muted sm', style: { margin: '4px 0 8px' } }, 'Seçim tek satır içindir'),
          h('div', null, (k.uyeler || []).map(function (u) { return h('button', { class: 'btn o blok', style: { margin: '6px 0', textAlign: 'left' }, onclick: function () { kapat(); coz(u); } }, tarihKisa(u.tarih) + ' · ' + para(u.tutar) + ' ₺ · ' + String(u.aciklama || '').slice(0, 24)); })),
          h('button', { class: 'btn g blok', style: { marginTop: '8px' }, onclick: function () { kapat(); coz(null); } }, 'Vazgeç'));
      });
    });
  }
  async function paraSecimEkrani(it) {
    var k = it.k, uye = (k.uyeler && k.uyeler.length > 1) ? await uyeSec(k) : { bagli: String(k.anahtar).split('|')[2], tutar: k.tutar, tarih: k.tarih, aciklama: k.aciklama };
    if (!uye) return;
    var anahtar = 'tk|banka|' + uye.bagli, ip = (k.ip || []).filter(function (x) { return x[1] === uye.bagli; }), toplam = Math.round(Math.abs(uye.tutar) * 100), yon = uye.tutar > 0 ? 'gelen' : 'giden';
    var kisi = k.kisi || '', bilgi = null, parcalar = [];
    altSayfa(function (sy, kapat) {
      var govde = h('div'), kalanEl = h('div', { class: 'b17', style: { margin: '10px 0' } }), kaydet = h('button', { class: 'btn blok', id: 'para-kaydet' }, 'Kaydet');
      function hesap() {
        var t = 0, tamam = parcalar.length > 0;
        parcalar.forEach(function (p) { var n = tutarOku(p.tutar); if (!(n > 0)) tamam = false; else t += Math.round(n * 100);
          if (p.tur === 'baska' && !p.cari) tamam = false; if (p.tur === 'kapama' && !p.planlar.length) tamam = false; if ((p.tur === 'borcAl' || p.tur === 'borcVer') && !p.vade) tamam = false; if (p.tur !== 'baska' && !kisi) tamam = false; });
        return { kalan: toplam - t, tamam: tamam && t === toplam };
      }
      function durum() { var d = hesap(); kalanEl.textContent = d.kalan === 0 ? 'Toplam tutuyor' : 'Kalan: ' + para(d.kalan / 100) + ' ₺'; kaydet.disabled = !d.tamam; }
      function kalanTL() { return Math.max(0, hesap().kalan) / 100; }
      function ekle(tur) {
        var p = { tur: tur, tutar: '', planlar: [], vade: '', not: '', amac: '', cari: '', etiket: [] }, kal = kalanTL(); if (kal > 0 && tur !== 'kapama') p.tutar = String(kal).replace('.', ',');
        parcalar.push(p); ciz();
      }
      function planListesi(p) {
        var L = (bilgi && bilgi.planlar) || [];
        if (!L.length) return h('div', { class: 'muted sm', style: { margin: '4px 0' } }, kisi ? 'Bu kişinin bu yönde açık planı yok' : 'Önce kişiyi seç');
        return h('div', null, L.map(function (pl) {
          var kutu = h('input', { type: 'checkbox', checked: p.planlar.indexOf(pl.iz) >= 0, onchange: function () {
            if (kutu.checked) p.planlar.push(pl.iz); else p.planlar = p.planlar.filter(function (x) { return x !== pl.iz; });
            var sec = L.filter(function (x) { return p.planlar.indexOf(x.iz) >= 0 && x.tl != null; }).reduce(function (a, x) { return a + Math.round(x.tl * 100); }, 0), diger = 0;
            parcalar.forEach(function (q) { if (q !== p) diger += Math.round((tutarOku(q.tutar) || 0) * 100); });
            p.tutar = sec ? String(Math.min(sec, toplam - diger) / 100).replace('.', ',') : p.tutar; ciz(); } });
          return h('label', { class: 'plan-sec', style: { display: 'flex', gap: '10px', alignItems: 'center', minHeight: '48px' } }, kutu,
            h('span', null, (pl.tarih ? tarihKisa(pl.tarih) + ' · ' : '') + (pl.birim === 'TRY' ? para(pl.kalan) + ' ₺' : para(pl.kalan) + ' ' + pl.birim + (pl.tl != null ? ' ≈ ' + para(pl.tl) + ' ₺' : '')) + (pl.aciklama ? ' · ' + pl.aciklama : '')));
        }));
      }
      /** 2.13: borç alma/verme parçasının amacı (ör. bir proje adı). Boş bırakılabilir; öneriler kişinin geçmişinden (en sık önce), serbest yazı da olur. */
      function amacAlani(p) {
        var L = ((bilgi && bilgi.amaclar) || []).slice(0, 6), am = h('input', { class: 'alan', type: 'text', maxlength: '60', id: 'para-amac', placeholder: 'Amaç (isteğe bağlı), ör. bir proje adı', value: p.amac || '', 'aria-label': 'Amaç etiketi (isteğe bağlı)', oninput: function () { p.amac = am.value; isaretle(); } });
        var cipler = L.map(function (x) { return h('button', { class: 'chip' + (p.amac === x.ad ? ' s' : ''), type: 'button', 'data-amac': x.ad, onclick: function () { p.amac = p.amac === x.ad ? '' : x.ad; am.value = p.amac; isaretle(); } }, x.ad + (x.ust ? ' · ' + x.ust : '')); });
        function isaretle() { cipler.forEach(function (c) { c.classList.toggle('s', c.getAttribute('data-amac') === String(p.amac || '').trim()); }); }
        return h('div', null, h('label', { class: 'et' }, 'Amaç (isteğe bağlı)'), am, L.length ? h('div', { class: 'hizli-satir' }, cipler) : null);
      }
      function parcaOge(p, i) {
        var tu = h('input', { class: 'alan', type: 'text', inputmode: 'decimal', placeholder: 'Tutar', value: p.tutar, style: { maxWidth: '150px' }, oninput: function () { p.tutar = tu.value; durum(); } });
        var sil = h('button', { class: 'btn o', style: { flex: '0 0 48px' }, 'aria-label': 'Parçayı sil', onclick: function () { parcalar.splice(i, 1); ciz(); } }, '×');
        var kutu = h('div', { class: 'kart para-parca', style: { padding: '8px 12px', margin: '8px 0' } }, h('div', { class: 'satir', style: { gap: '8px' } }, h('b', { style: { flex: 1 } }, PARA_AD_[yon][p.tur]), tu, sil));
        if (p.tur === 'kapama') kutu.appendChild(planListesi(p));
        if (p.tur === 'borcAl' || p.tur === 'borcVer') {
          var vd = h('input', { class: 'alan', type: 'date', value: p.vade, min: uye.tarih, oninput: function () { p.vade = vd.value; durum(); } }), nt = h('input', { class: 'alan', type: 'text', maxlength: '60', placeholder: 'Not (isteğe bağlı)', value: p.not, oninput: function () { p.not = nt.value; } });
          kutu.append(h('label', { class: 'et' }, p.tur === 'borcAl' ? 'Geri ödeme tarihi' : 'Tahsil tarihi'), vd, nt);
          kutu.appendChild(amacAlani(p));   // 2.13: isteğe bağlı amaç etiketi (hareket ve plan aynı etiketle)
        }
        if (p.tur === 'baska') kutu.appendChild(h('button', { class: 'btn o blok', style: { textAlign: 'left', marginTop: '6px' }, onclick: async function () { var r = await cariSec(p.cari ? { cari: p.cari, etiket: p.etiket } : null); if (r) { p.cari = r.cari; p.etiket = r.etiket || []; ciz(); } } }, p.cari ? p.cari + (etMetni(p.etiket) ? ' · ' + etMetni(p.etiket) : '') : 'Cari seç ›'));
        return kutu;
      }
      function ciz() {
        var var_ = {}; parcalar.forEach(function (p) { var_[p.tur] = true; });
        var ekleBtn = Object.keys(PARA_AD_[yon]).filter(function (t) { return t === 'baska' || !var_[t]; }).map(function (t) { return h('button', { class: 'chip', onclick: function () { ekle(t); } }, '+ ' + PARA_AD_[yon][t]); });
        govde.replaceChildren(h('div', { class: 'satir', style: { gap: '8px', margin: '6px 0' } }, h('span', { class: 'muted' }, 'Kişi'),
          h('button', { class: 'btn o', style: { flex: 1, textAlign: 'left' }, onclick: kisiSec }, kisi || 'Kişi seç ›')),
          h('div', null, parcalar.map(parcaOge)), h('div', { class: 'hizli-satir' }, ekleBtn));
        durum();
      }
      async function planYukle() {
        if (!kisi) { bilgi = { planlar: [] }; return ciz(); }
        govde.replaceChildren(yukleniyor('Açık planlar…'));
        try { bilgi = await api('paraPlanlar', { anahtar: anahtar, kisi: kisi }); if (bilgi.kisiler) S.ref.kisiler = bilgi.kisiler; } catch (e) { bilgi = { planlar: [] }; toast(hataMetni(e)); }
        parcalar.forEach(function (p) { p.planlar = []; }); ciz();
      }
      function kisiSec() {
        var L = (S.ref && S.ref.kisiler) || [];
        altSayfa(function (sy2, kapat2) {
          sy2.append(h('div', { class: 'b18' }, 'Kişi seç'), L.length ? h('div', null, L.map(function (c) { return h('button', { class: 'btn o blok', style: { margin: '6px 0', textAlign: 'left' }, onclick: function () { kapat2(); kisi = c; planYukle(); } }, c); })) : h('div', { class: 'muted' }, 'Kişi carisi yok'),
            h('button', { class: 'btn g blok', style: { marginTop: '8px' }, onclick: kapat2 }, 'Vazgeç'));
        });
      }
      kaydet.onclick = async function () {
        if (!hesap().tamam) return; kaydet.disabled = true; kaydet.textContent = 'Kaydediliyor…';
        var istek = parcalar.map(function (p) { var x = { tur: p.tur, tutar: tutarOku(p.tutar) }; if (p.tur === 'kapama') x.planlar = p.planlar.slice(); if (p.vade) { x.vade = p.vade; x.not = p.not || undefined; if (String(p.amac || '').trim()) x.amac = String(p.amac).trim(); } if (p.tur === 'baska') { x.cari = p.cari; x.etiket = p.etiket; } return x; });
        try { var r = await api('paraSec', { anahtar: anahtar, ip: ip, kisi: kisi || undefined, parcalar: istek }); }
        catch (e) { kaydet.disabled = false; kaydet.textContent = 'Kaydet'; return toast(hataMetni(e)); }
        if (r.kuru) { kaydet.disabled = false; kaydet.textContent = 'Kaydet'; return toast('Yazılmadı: ' + (r.neden || 'kuru kip')); }
        kapat(); kartDus(anahtar); onbBayat();
        toast('Seçim kaydedildi · ' + r.adet + ' parça' + (r.plan ? ' · ' + r.plan + ' plan açıldı' : ''), r.geriAl ? 'Geri al' : null, async function () { try { await kuyrukBekle(); await api('geriAl'); S.onb = {}; sorularEkrani(S.sekme, 'yeniden'); } catch (e) { toast(hataMetni(e)); } });
        it.done = true; it.sonuc = 'para seçimi'; S.sayilar.soru = Math.max(0, (S.sayilar.soru || 0) - 1); rozetleriCiz(); if (S.detay != null) sonraki(S.liste.indexOf(it), 1); else listeCiz();
      };
      sy.append(h('div', { class: 'b18' }, yon === 'gelen' ? 'Gelen para ne için?' : 'Giden para ne için?'), h('div', { class: 'muted sm', style: { marginBottom: '8px' } }, para(Math.abs(uye.tutar)) + ' ₺ · ' + tarihKisa(uye.tarih) + ' · ' + String(uye.aciklama || '').slice(0, 30)),
        govde, kalanEl, kaydet);
      ciz(); planYukle();
    });
  }
  async function maasCevap(it, mod, cari) {
    try { await api('maasCevap', { anahtar: it.k.anahtar, mod: mod, cari: cari || undefined }); } catch (e) { return toast(hataMetni(e)); }
    toast(mod === 'bes' ? 'Maaş + BES satırları deftere yazıldı' : mod === 'kesinti' ? 'Maaş + BES + kesinti (' + cari + ') deftere yazıldı' : 'Onaylandı (BES yok)');
    it.done = true; it.sonuc = 'maaş'; S.onb = {}; sonraki(S.liste.indexOf(it), 1);
  }
  /** 40'lık blok gezinme: ‹ Önceki · 1–40 / 123 · Sonraki ›. Blok boşaldıysa başa döner. */
  function sayfaCipleri(r, sek, yenile) {
    var top = r.toplam || 0, bas = r.bas || 0, n = (r.kartlar || []).length; if (top <= ISTEMCI_LIMIT && !bas) return null;
    return h('div', { class: 'sayfa-cip' },
      h('button', { class: 'chip', disabled: !bas, onclick: function () { S.bas[sek] = Math.max(0, bas - ISTEMCI_LIMIT); yenile(); } }, '‹ Önceki'),
      h('span', { class: 'muted sm' }, (bas + 1) + '–' + (bas + n) + ' / ' + top),
      h('button', { class: 'chip', disabled: bas + n >= top, onclick: function () { S.bas[sek] = bas + ISTEMCI_LIMIT; yenile(); } }, 'Sonraki ›'));
  }

  // ---------------------------------------------------------------- Sorular ekranı (Kart | Hesap)
  var ISTEMCI_LIMIT = 40;                                                                  // 2.19: 40'lık bloklar; ‹ Önceki / Sonraki › ile gezilir
  var FILTRE_ = { cevapUyan: 1, cevapUymayan: 1, eskiKayit: 1 };
  function sekmeAnahtari(sekme) { return sekme === 'kontrol' || FILTRE_[sekme] ? sekme : 'kuyruk'; }
  /** sessiz (2.17, arkaTazele): sonuç önbelleğe ve ekrana çağıran karar verince yazılır. */
  async function soruListesiAl(sekme, taze, sessiz) {
    var mod = sekme === 'kontrol' || FILTRE_[sekme] ? 'kontrol' : 'soru', anah = sekmeAnahtari(sekme), r = await api('sorular', { mod: mod, filtre: FILTRE_[sekme] ? sekme : undefined, limit: ISTEMCI_LIMIT, bas: mod === 'soru' ? 0 : (S.bas[sekme] || 0), taze: taze ? true : undefined });
    if (sessiz) return r;
    S.onb[anah] = { r: r, t: Date.now() }; soruRefAl(r); yerelYaz(anah, r);
    return r;
  }
  function soruRefAl(r) { S.ref = { cariler: r.cariler, cariOneri: r.cariOneri, bankalar: r.bankalar, etiketHavuzu: r.etiketHavuzu || {}, kisiler: r.kisiler || [], projeler: r.projeler || [] }; S.kisayollar = r.kisayollar || []; S.bugunIso = r.bugun; S.sayilar = r.sayilar || S.sayilar; rozetleriCiz(); }
  /** 2.10 Sorular: tek kart kuyruğu (sunucu sıralar: kritik, Tetkik, Tespit, Müşavir); çipler yalnız süzer. */
  var SUZGEC_ = { hepsi: function () { return true; }, musavir: function (k) { return k.tip === 'musavir' || k.tip === 'uyari'; }, hesap: function (k) { return (k.tip === 'soru' && k.kaynak === 'hesap') || k.tip === 'onay'; }, kart: function (k) { return k.tip === 'soru' && k.kaynak === 'kart'; } };
  async function sorularEkrani(sekme, mod2) {
    if (SUZGEC_[sekme]) S.sekme = sekme; else if (!SUZGEC_[S.sekme]) S.sekme = 'hepsi';
    var sek = S.sekme, kap = ekranHazir(false), r, onb = S.onb.kuyruk;
    S.detay = null;
    if (onb && mod2 !== 'taze' && mod2 !== 'yeniden') { r = onb.r; if (onb.bayat || Date.now() - onb.t > 60000) arkaTazele('kuyruk', function () { if (S.ekran === 'soru' && !S.altEkran && S.sekme === sek && S.detay == null) sorularEkrani(sek); }); }   // 2.17: anında aç, yenisi arkada
    else { kap.replaceChildren(yukleniyor()); try { r = await soruListesiAl('kuyruk', mod2 === 'taze'); } catch (e) { if (S.ekran === 'soru') hataGoster(e); return; } }
    if (S.ekran !== 'soru' || S.sekme !== sek) return;
    S.liste = r.kartlar.filter(SUZGEC_[sek]).map(function (k) { var it = { k: k, done: false }; if (k.tip === 'soru') { it.oneri = enIyi(k); it.secili = !!it.oneri && it.oneri.guclu && !k.provizyon; } return it; });   // 2.23: yalnız güçlü öneri seçili gelir
    S.listeR = r; listeCiz(); onayDurumYokla();
  }
  /** 2.16 (3.27, K-373): işlenmeyen onay. durum yanıtının onayHata (metin; '' = sorun yok) ve onayBekleyenDk alanları; eski sunucu alanı dönmez: şerit çıkmaz. */
  function onayUyariAl(d) { var m = d && typeof d.onayHata === 'string' ? d.onayHata.trim() : ''; S.onayUy = m ? { m: m, dk: Number(d.onayBekleyenDk) || 0 } : null; return S.onayUy; }
  function sureMetni(dk) { if (!(dk > 0)) return ''; if (dk < 60) return dk + ' dakikadır'; if (dk < 1440) return Math.floor(dk / 60) + (dk % 60 ? ' saat ' + (dk % 60) + ' dakikadır' : ' saattir'); return Math.floor(dk / 1440) + ' gündür'; }
  function onaySeridi() {
    var u = S.onayUy; if (!u) return '';
    var sure = sureMetni(u.dk);
    return h('div', { class: 'serit', id: 'onay-serit', role: 'alert' }, h('div', { class: 'b17' }, '⚠ Onaylarınız işlenmedi: ' + u.m),
      h('div', { class: 'sm', style: { marginTop: '4px' } }, (sure ? 'Cevaplar ' + sure + ' deftere taşınmayı bekliyor. ' : '') + 'Verdiğiniz cevaplar kaybolmadı; sorun giderilince taşınır. Sürerse Claude ile sohbette bakın.'));
  }
  async function onayDurumYokla() {
    var once = JSON.stringify(S.onayUy || null), d;
    try { d = await apiOnb('durum', {}, 120000); } catch (e) { return; }                 // ana ekran durum hatasında susar (İşlemler ayrıca gösterir)
    onayUyariAl(d);
    if (JSON.stringify(S.onayUy || null) !== once && S.ekran === 'soru' && S.listeR) listeCiz();
  }
  function listeCiz() {
    var kap = ekranHazir(false), r = S.listeR, sek = S.sekme;
    if (!r) return sorularEkrani(sek);
    var say = function (f) { return r.kartlar.filter(SUZGEC_[f]).length; }, q = r.kuyruk || {};
    var ust = h('div', { class: 'ust' }, h('h1', { class: 'disp' }, 'Sorular'), h('button', { class: 'chip', style: { margin: 0 }, onclick: function () { sorularEkrani(sek, 'taze'); } }, 'Yenile'));
    var sg = h('div', { class: 'fl' }, [['hepsi', 'Tümü'], ['musavir', 'Müşavir'], ['hesap', 'Hesap'], ['kart', 'Kart']].map(function (x) { return h('button', { class: 'chip' + (sek === x[0] ? ' s' : ''), onclick: function () { sorularEkrani(x[0]); } }, x[1] + ' ' + say(x[0])); }), grupCipi(listeCiz));
    var kl = q.kalan ? (q.kalan.tetkik || 0) + (q.kalan.tespit || 0) + (q.kalan.musavir || 0) : 0;
    var bilgi = h('div', { class: 'muted sm', style: { margin: '-2px 0 8px' } }, 'Bugün ' + (q.gunluk || 0) + ' / ' + (q.tavan || 15) + ' bildirim' + (kl ? ' · sırada ' + kl : '') + (q.kip && q.kip.araVerme ? ' · ara verme kipi' : '') + (r.tablo ? ' · ' + r.tablo + ' satır yalnız tablodan' : ''));
    if (!S.liste.length) { kap.replaceChildren(ust, onaySeridi(), sg, bilgi, h('div', { class: 'bos' }, (q.gunluk || 0) >= (q.tavan || 15) ? 'Bugünlük bu kadar: yarın sıradaki bildirimler gelir' : 'Bu listede bildirim yok')); return; }
    var liste = h('div', { class: 'sl' }), son = '', diger = S.liste.filter(function (it) { return it.k.tip !== 'soru'; });
    diger.forEach(function (it) { liste.appendChild(kartOge(it)); });
    if (S.grup) {                                                                            // 2.23: banka + önerilen cari grupları (adede göre); grup başlığından seç / onayla
      S.liste.forEach(function (it, i) { it.i = i; });
      grupla(S.liste.filter(function (it) { return !it.done && it.k.tip === 'soru'; }), function (it) { return (it.k.banka || '') + '|' + (it.oneri ? it.oneri.cari : ''); }).forEach(function (g) {
        var ilk = g.liste[0], cari = ilk.oneri ? ilk.oneri.cari : '', top = g.liste.reduce(function (a, it) { return a + (Number(it.k.toplam) || 0); }, 0);
        liste.appendChild(grupBaslik(ilk.k.banka, cari || 'Önerisiz · cari seç', g.liste.length + ' bildirim · ' + para(top) + ' ₺' + (cari ? '' : ' · dokunup sor'),
          function () { var hep = g.liste.some(function (x) { return x.oneri && !x.secili; }); g.liste.forEach(function (x) { if (x.oneri) x.secili = hep; }); listeCiz(); },
          function (ev) { topluGonder(g.liste.filter(function (x) { return x.secili && x.oneri; }), ev.currentTarget); }));
        g.liste.forEach(function (it) { liste.appendChild(satirOge(it, it.i)); });
      });
    } else S.liste.forEach(function (it, i) { if (it.k.tip !== 'soru') return; if (it.k.tarih !== son) { son = it.k.tarih; liste.appendChild(h('div', { class: 'etiket gun' }, gun_(son))); } liste.appendChild(satirOge(it, i)); });
    var bar = h('div', { class: 'fab' }, h('button', { class: 'btn o', style: { flex: '0 0 auto' }, onclick: function () { var hep = S.liste.some(function (x) { return x.oneri && !x.done && !x.secili; }); S.liste.forEach(function (x) { if (x.oneri && !x.done) x.secili = hep; }); listeCiz(); } }, 'Seç'),
      h('button', { class: 'btn', id: 'toplu-onay', style: { flex: 1 }, onclick: topluOnay }, ''));
    kap.replaceChildren(ust, onaySeridi(), sg, bilgi, h('div', { class: 'muted sm ipucu2' }, 'Sağa kaydır: önerilenle onayla · sola: atla · dokun: sor · zayıf öneri seçili gelmez'), liste, bar);
    topluCiz();
  }
  /** 2.10: Müşavir tavsiyesi, eşleşme onayı ve sistem uyarısı: başlık, metin (sayılar sunucuda gösterim anında yerleşir), tek eylem. 2.15: tavsiyede Kabul · Reddet · Ertele; eşleşmede Onayla · Reddet (sunucuya giden karar aynı: onay | ret). */
  var TUR_AD_ = { 'uyarı': 'Uyarı', 'öneri': 'Tavsiye', 'plan': 'Plan', 'hatırlatma': 'Hatırlatma', 'soru': 'Soru' };
  var RET_NEDEN_ = ['yanlış veri', 'gereksiz', 'zamanı değil', 'ilkeme aykırı'];
  function kartOge(it) {
    var k = it.k, el = h('div', { class: 'mk ' + (k.onem || 'orta') + (it.done ? ' bitti' : '') }), dug = h('div', { class: 'dug' });
    if (k.tip === 'onay') {
      el.append(h('div', { class: 'ust2' }, h('span', { class: 'tur' }, 'Onay · ' + (k.surec || 'eşleşme')), h('span', { class: 'cip' }, tarihKisa(k.tarih))),
        h('div', { class: 'bas' }, k.gizli ? 'Gizli kayıt' : k.aciklama), h('div', { class: 'met num' }, tutarMetni(k) + (k.adet > 1 ? ' · ' + k.adet + ' eşleşme' : '')));
      (k.uyeler || []).slice(0, 5).forEach(function (u) { el.appendChild(h('div', { class: 'ds' }, h('span', { class: 'muted' }, tarihKisa(u.tarih) + ' · ' + String(u.aciklama || '').slice(0, 30)), h('b', { class: 'num' }, para(u.tutar) + ' ₺'))); });
      dug.append(h('button', { class: 'btn', onclick: function () { kararGonder(it, 'onay'); } }, 'Onayla'), h('button', { class: 'btn o', onclick: function () { kararGonder(it, 'ret'); } }, 'Reddet'));
    } else if (k.tip === 'musavir' && String(k.grup || '').indexOf('ELLE@') === 0 && elleCoz(k.metin)) {   // 2.16 (3.27): elden kayıt denetimi; Kabul = "doğru, elden" (sunucu kanıt kaydına teyit yazar, defter değişmez)
      var ec = elleCoz(k.metin);
      el.append(h('div', { class: 'ust2' }, h('span', { class: 'tur' }, 'Tavsiye · elden kayıt'), h('span', { class: 'cip' + (k.onem === 'kritik' ? ' sari' : '') }, k.onem === 'kritik' ? 'KRİTİK' : (k.onem === 'bilgi' ? 'bilgi' : 'orta'))),
        h('div', { class: 'bas' }, k.baslik || ''), h('div', { class: 'met' }, ec.giris),
        h('div', { class: 'elle-l' }, ec.satirlar.map(function (x) {
          return h('div', { class: 'satir elle-s' }, h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { style: { overflowWrap: 'anywhere' } }, x.aciklama || '—'),
            h('div', { class: 'muted sm' }, [x.tarih, x.cari, x.no].filter(Boolean).join(' · ') + (x.es ? ' · ' + x.es : ''))), h('b', { class: 'num' }, x.tutar ? x.tutar.replace(/\s*TL$/, '') + ' ₺' : '●●●'));
        })), ec.ek ? h('div', { class: 'muted sm', style: { marginTop: '6px' } }, ec.ek) : null);
      dug.append(h('button', { class: 'btn', style: { flex: '1 1 100%' }, onclick: function () { kararGonder(it, 'onay'); } }, 'Kabul: doğru, elden'), h('button', { class: 'btn o', onclick: function () { retSor(it); } }, 'Reddet'), h('button', { class: 'btn o', onclick: function () { erteleSor(it); } }, 'Ertele'));
    } else {
      el.append(h('div', { class: 'ust2' }, h('span', { class: 'tur' }, k.tip === 'uyari' ? 'Sistem uyarısı' : (TUR_AD_[k.tur] || 'Bildirim')), h('span', { class: 'cip' + (k.onem === 'kritik' ? ' sari' : '') }, k.onem === 'kritik' ? 'KRİTİK' : (k.onem === 'bilgi' ? 'bilgi' : 'orta'))),
        h('div', { class: 'bas' }, k.baslik || ''), h('div', { class: 'met' }, k.metin || ''), k.eylem && k.eylem.ad && k.eylem.kod !== 'bilgi' ? h('div', { class: 'eyl' }, '› ' + k.eylem.ad) : null);
      if (k.tip === 'uyari') dug.append(h('button', { class: 'btn', onclick: function () { kararGonder(it, 'onay'); } }, 'Gördüm'), h('button', { class: 'btn o', onclick: function () { kararGonder(it, 'ertele', null, 1); } }, 'Yarın'));
      else if (k.eylem && (k.eylem.kod === 'hafta_onay' || k.eylem.kod === 'ay_sonu_teyit')) dug.append(h('button', { class: 'btn', onclick: function () { haftaOnayEkrani(); } }, 'Listeyi aç'), h('button', { class: 'btn o', onclick: function () { erteleSor(it); } }, 'Ertele'));   // 2.14 (eski ay sonu kartı da aynı ekranı açar)
      else if (k.eylem && k.eylem.kod === 'acilis_gir') dug.append(h('button', { class: 'btn', onclick: function () { acilisSayfasi(it); } }, 'Gir'), h('button', { class: 'btn o', onclick: function () { retSor(it); } }, 'Reddet'), h('button', { class: 'btn o', onclick: function () { erteleSor(it); } }, 'Ertele'));
      else dug.append(h('button', { class: 'btn', onclick: function () { kararGonder(it, 'onay'); } }, 'Kabul'), h('button', { class: 'btn o', onclick: function () { retSor(it); } }, 'Reddet'), h('button', { class: 'btn o', onclick: function () { erteleSor(it); } }, 'Ertele'));
    }
    if (it.done) dug.replaceChildren(h('div', { class: 'tp b17' }, '✓ ' + (it.sonuc || 'kaydedildi')));
    el.appendChild(dug); it.el = el; return el;
  }
  /** 2.16: elden kayıt bildiriminin metni (54_Akis elleKartIstek_): "<giriş> EL no · tarih · cari · açıklama[ · tutar TL][ · ↔ eş] ; …[ ; +n kayıt daha …]".
   *  Tutar yalnız gizli olmayan cari için gelir; yoksa haftalık onaydaki gibi ●●●. Çözülemezse null (kart olağan tavsiye olarak çizilir). */
  var ELLE_NO_ = /^(EL\.\d{6}\.\d+[a-z]?|EL\?[0-9a-z]+) · /;
  function elleCoz(metin) {
    var m = String(metin || ''), i = m.search(/(EL\.\d{6}\.\d+[a-z]?|EL\?[0-9a-z]+) · /); if (i < 0) return null;
    var out = { giris: m.slice(0, i).trim(), satirlar: [], ek: '' };
    m.slice(i).split(' ; ').forEach(function (p) {
      p = p.trim(); if (!ELLE_NO_.test(p)) { out.ek += (out.ek ? ' ' : '') + p; return; }
      var a = p.split(' · '), x = { no: a[0], tarih: a[1] || '', cari: a[2] || '' }, r = a.slice(3);
      if (r.length && /^↔ /.test(r[r.length - 1])) x.es = r.pop();
      if (r.length > 1 && /^-?[\d.]+,\d{2} TL$/.test(r[r.length - 1])) x.tutar = r.pop();
      x.aciklama = r.join(' · '); out.satirlar.push(x);
    });
    return out.satirlar.length ? out : null;
  }
  function retSor(it) {
    altSayfa(function (sy, kapat) {
      sy.append(h('div', { class: 'b18' }, 'Neden reddediyorsun?'), h('div', { class: 'muted sm', style: { margin: '4px 0 6px' } }, it.k.baslik || ''),
        h('div', { class: 'ret' }, RET_NEDEN_.map(function (n) { return h('button', { class: 'btn o blok', onclick: function () { kapat(); kararGonder(it, 'ret', n); } }, n.charAt(0).toLocaleUpperCase('tr-TR') + n.slice(1)); })),
        h('button', { class: 'btn g blok', style: { marginTop: '8px' }, onclick: kapat }, 'Vazgeç'));
    });
  }
  function erteleSor(it) {
    altSayfa(function (sy, kapat) {
      sy.append(h('div', { class: 'b18' }, 'Ne zaman yeniden gelsin?'), h('div', { class: 'ret' }, [[1, 'Yarın'], [3, '3 gün sonra'], [7, 'Bir hafta sonra']].map(function (x) { return h('button', { class: 'btn o blok', onclick: function () { kapat(); kararGonder(it, 'ertele', null, x[0]); } }, x[1]); })),
        h('button', { class: 'btn g blok', style: { marginTop: '8px' }, onclick: kapat }, 'Vazgeç'));
    });
  }
  /** 2.17: karar ekranı beklemez: kart hemen işaretlenir, istek arka plan kuyruğuna girer; hata olursa kart geri açılır. */
  function kararGonder(it, karar, neden, gun) {
    var k = it.k;
    it.done = true; it.sonuc = karar === 'onay' ? (k.tip === 'uyari' ? 'görüldü' : (k.tip === 'musavir' ? 'kabul edildi' : 'onaylandı')) : karar === 'ret' ? (k.tip === 'onay' ? 'reddedildi' : 'reddedildi · ' + neden) : 'ertelendi';
    S.sayilar.soru = Math.max(0, (S.sayilar.soru || 0) - 1); rozetleriCiz();
    if (it.el) it.el.replaceWith(kartOge(it));
    kuyrukEkle(async function () {
      var kr; try { kr = await api('karar', { kimlik: k.anahtar, surum: k.surum, ozet: k.ozet, karar: karar, neden: neden || undefined, gun: gun || undefined }); }
      catch (e) {
        it.done = false; it.sonuc = ''; S.sayilar.soru = (S.sayilar.soru || 0) + 1; rozetleriCiz(); if (it.el) it.el.replaceWith(kartOge(it));
        toast('Kaydedilemedi: ' + hataMetni(e)); if (e.kod === 'guncel' || e.kod === 'gecersiz') { S.onb = {}; sorularEkrani(S.sekme, 'yeniden'); } return;
      }
      var el2 = kr && kr.elle;                                                                 // 2.16: elden kayıt kabulünün sonucu ({teyit: n} | {hata}); eski sunucu dönmez
      if (karar === 'onay' && el2) { if (el2.hata) toast('Kabul kaydedildi, kayıtlar işaretlenemedi: ' + el2.hata); else { it.sonuc = 'kabul edildi · ' + (el2.teyit || 0) + ' kayıt doğru, elden'; if (it.el) it.el.replaceWith(kartOge(it)); } }
      kartDus(k.anahtar); onbBayat();
    });
  }
  function topluOnay(ev) { return topluGonder(S.liste.filter(function (x) { return x.secili && !x.done && x.oneri; }), ev.currentTarget); }
  async function topluGonder(sec, b) {
    if (!sec.length) return;
    b.disabled = true; b.textContent = 'Onaylanıyor… ' + sec.length;
    await kuyrukBekle();
    try {
      var r = await api('cevaplaToplu', { liste: sec.map(function (x) { return { anahtar: x.k.anahtar, cari: x.oneri.cari, etiket: x.oneri.etiket, ip: x.k.ip, aciklama: x.k.acikSablon && x.k.acikSablon.cari === x.oneri.cari ? x.k.acikSablon.aciklama : undefined }; }) });
      var hata = {}; (r.hatalar || []).forEach(function (x) { hata[x.anahtar] = x.hata; });
      sec.forEach(function (x) { if (!hata[x.k.anahtar]) { x.done = true; x.secili = false; x.sonuc = x.oneri.cari; } });
      S.sayilar.soru = Math.max(0, (S.sayilar.soru || 0) - (r.tamam || 0)); rozetleriCiz(); kartDus(sec.filter(function (x) { return x.done; }).map(function (x) { return x.k.anahtar; })); onbBayat();
      toast(r.tamam + ' soru deftere yazıldı' + ((r.hatalar || []).length ? ' · ' + r.hatalar.length + ' atlandı' : ''));
    } catch (e) { toast(hataMetni(e)); }
    listeCiz();
  }

  // ---------------------------------------------------------------- Öneriler ekranı (sistemin yazdıkları; toplu onay)
  function yan(u) { return h('div', { class: 'yan', style: { borderTopColor: bankaRengi(u.banka) } }, h('div', { class: 'b' }, u.banka || ''), h('div', { class: 'h' }, u.hesap || ''), h('div', { class: 't ' + (u.tutar < 0 ? 'mp' : 'tp') }, para(u.tutar) + ' ₺'), h('div', { class: 'h' }, tarihKisa(u.tarih) + ' · ' + String(u.aciklama || '').slice(0, 22))); }
  /** 2.24: öneri kartının ayrıntısı: tam banka metni, deftere yazılacak açıklama, hesap, eski kayıt, grup satırları; Onayla · Değiştir · Böl. */
  function oneriAyrinti(k, degistir, onayla) {
    var o = (k.oneriler || [])[0] || { cari: k.cari || '', etiket: [] }, g = k.grup || '', bankaMetni = k.bankaAcik || String(k.aciklama || '').split(' — ')[0];   // 2.07: banka metni ayrı alandan
    altSayfa(function (sy, kapat) {
      var satir = function (et, de) { return de ? h('div', { class: 'ay-s' }, h('span', { class: 'muted sm' }, et), h('span', null, de)) : null; };
      sy.append(h('div', { class: 'b18' }, k.gizli ? 'Maaş · maskeli' : (k.alici || bankaMetni)),
        h('div', { class: 'ay-t ' + (k.toplam < 0 ? 'mp' : 'tp') }, tutarMetni(k)),
        satir('Tarih', k.tarih ? gun_(k.tarih) : ''),
        satir('Hesap', [k.banka, k.hesap, k.hesapSon4 ? '····' + k.hesapSon4 : ''].filter(String).join(' · ')),
        satir('Banka metni', k.gizli ? '' : bankaMetni),
        satir('Deftere yazılacak', k.gizli ? '' : k.aciklama),
        satir('Cari', (o.cari || k.cari || '') + (etMetni(o.etiket) ? ' · ' + etMetni(o.etiket) : '')),
        satir('Grup', g ? g + (k.adet > 1 ? ' · ' + k.adet + ' satır' : '') : ''));
      if (k.eski && !k.sistem) sy.appendChild(h('div', { class: 'ay-k' }, h('div', { class: 'etiket' }, 'Eski kayıt · ' + (k.eski.kural || '')),
        h('div', null, (k.eski.cari || '?') + (k.eski.tutar != null ? ' · ' + para(k.eski.tutar) + ' ₺' : '') + (k.eski.tarih ? ' · ' + tarihKisa(k.eski.tarih) : '')),
        k.eski.acik ? h('div', { class: 'muted sm' }, k.eski.acik) : null, k.eski.not ? h('div', { class: 'muted sm' }, k.eski.not) : null));
      if (k.uyeler && k.uyeler.length) { var l = h('div', { class: 'ay-k' }, h('div', { class: 'etiket' }, 'Satırlar · ' + k.uyeler.length)); k.uyeler.forEach(function (u) { l.appendChild(h('div', { class: 'ay-s' }, h('span', { class: 'sm' }, tarihKisa(u.tarih) + ' · ' + (u.banka || '') + ' ' + (u.hesap || '') + ' · ' + String(u.aciklama || '')), h('span', { class: u.tutar < 0 ? 'mp' : 'tp' }, para(u.tutar) + ' ₺'))); }); sy.appendChild(l); }
      if (g.indexOf('~N') === 0 && !(k.uyeler && k.uyeler.length >= 2)) sy.appendChild(h('div', { class: 'ay-k uy-k' }, 'Karşı bacak yok: öbür hesabın dökümünde bulunamadı. Onaylamadan önce paranın nereye gittiğini kontrol et.'));
      var dug = h('div', { class: 'satir-btn', style: { marginTop: '14px' } });
      if (!k.sistem) dug.appendChild(h('button', { class: 'btn o', onclick: function () { kapat(); degistir(k); } }, 'Değiştir'));
      dug.appendChild(h('button', { class: 'btn', onclick: function (ev) { kapat(); onayla(k, ev.currentTarget); } }, 'Onayla ✓'));
      sy.appendChild(dug);
      if (k.bolunebilir) sy.appendChild(h('button', { class: 'btn g blok', onclick: function () { kapat(); bolEkrani(k, 'kontrol', function () { oneriDus(S.oneriSekme || 'kontrol', [k.anahtar]); }); } }, 'Böl · birden çok cariye ayır'));
    });
  }
  /** 2.24: onaylanan kartlar listeden yerel düşer (sunucuya yeniden sorulmaz); liste azaldıysa arkada sunucu önbelleğinden tazelenir. */
  function oneriDus(sek, anahtarlar) {
    var o = S.onb[sek]; if (!o) return onerilerEkrani('yeniden');
    var kal = {}; (anahtarlar || []).forEach(function (a) { kal[a] = (kal[a] || 0) + 1; });
    var once = o.r.kartlar.length;
    o.r.kartlar = o.r.kartlar.filter(function (k) { if (kal[k.anahtar] > 0) { kal[k.anahtar]--; return false; } return true; });
    var n = once - o.r.kartlar.length; o.r.toplam = Math.max(0, (o.r.toplam || 0) - n);
    if (S.sayilar) { S.sayilar.kontrol = Math.max(0, (S.sayilar.kontrol || 0) - n); rozetleriCiz(); }
    Object.keys(S.onb).forEach(function (x) { if (x !== sek) delete S.onb[x]; });
    if (o.r.kartlar.length < 10 && o.r.toplam > o.r.kartlar.length) return onerilerEkrani('yeniden');
    if (S.ekran === 'oneri') onerilerEkrani();
  }
  function oneriSatiri(k, secili, degistir, onayla) {
    var o = (k.oneriler || [])[0] || { cari: '', etiket: [] }, kutu = h('input', { type: 'checkbox', checked: secili.has(k), onchange: function () { if (kutu.checked) secili.add(k); else secili.delete(k); toplamCiz(); } });
    var g = k.grup || '', nakilG = k.sistem && g.indexOf('~N') === 0, nakil = nakilG && k.uyeler && k.uyeler.length >= 2, kisi = k.sistem && g.indexOf('~P') === 0;   // 2.24: tek uçlu nakil gerçek tutarıyla
    var kaynak = k.sistem ? (k.surec ? k.surec.toLocaleLowerCase('tr-TR') : g.indexOf('~M') === 0 ? 'maaş + BES' : nakil ? 'nakil çifti' : kisi ? 'kişi çifti' : g.indexOf('~F') === 0 ? 'kur farkı çifti' : 'kart ödemesi') : (o.kaynak === 'mevcut' && k.kural ? 'kural' : k.eski ? 'eski kayıt · ' + k.eski.kural : 'otomatik');
    var ad = k.gizli ? 'Maaş · ' + (k.adet > 1 ? k.adet + ' satır' : 'maskeli') : (nakil ? 'Kendi hesaplarım arası nakil' : k.aciklama) + (k.adet > 1 && !nakil ? ' · ' + k.adet + ' satır' : '');
    var uyari = nakilG && !nakil ? h('span', { class: 'sm uy-k' }, 'Karşı bacak yok: öbür hesabın dökümünde bulunamadı') : null;
    var gov = h('span', { class: 'g' }, h('span', { class: 'satir' }, h('b', null, ad), h('span', { class: 'tu ' + (k.toplam < 0 ? 'mp' : 'tp') }, nakil ? '0,00 ₺' : tutarMetni(k))),
      h('span', { class: 'muted sm' }, tarihKisa(k.tarih) + (k.banka && !nakil ? ' · ' + k.banka : '') + (k.hesap && !nakil ? ' ' + k.hesap : '') + (k.sistem && g ? ' · ' + g : '') + ' · ' + kaynak), uyari);
    if (nakil && k.uyeler && k.uyeler.length >= 2) { var cik = k.uyeler.filter(function (u) { return u.tutar < 0; })[0] || k.uyeler[0], gir = k.uyeler.filter(function (u) { return u.tutar > 0; })[0] || k.uyeler[1]; gov.appendChild(h('div', { class: 'iki' }, yan(cik), h('div', { class: 'ok' }, '→'), yan(gir))); }
    else if (kisi && k.uyeler) k.uyeler.slice(0, 4).forEach(function (u) { gov.appendChild(h('span', { class: 'satir sm' }, h('span', null, tarihKisa(u.tarih) + ' · ' + String(u.aciklama || '').slice(0, 28)), h('span', { class: u.tutar < 0 ? 'mp' : 'tp' }, para(u.tutar) + ' ₺'))); });
    if (k.eski && !k.sistem) gov.appendChild(h('span', { class: 'muted sm' }, 'eski kayıt: ' + (k.eski.cari || '?') + (k.eski.tutar != null ? ' · ' + para(Math.abs(k.eski.tutar)) + ' ₺' : '') + (k.eski.tarih ? ' · ' + tarihKisa(k.eski.tarih) : '') + (k.eski.not ? ' · ' + k.eski.not : '')));
    gov.appendChild(h('span', { class: 'satir sm' }, h('span', { class: 'mavi' }, '→ ' + (k.sistem ? (k.gizli ? 'Maaş / BES' : o.cari || k.cari || 'sistem') : (o.cari || '') + ((o.etiket || []).filter(String).length ? ' · ' + o.etiket.filter(String).join(' / ') : ''))),
      k.sistem ? null : h('button', { class: 'baglanti', onclick: function (e) { e.preventDefault(); degistir(k); } }, 'değiştir')));
    gov.addEventListener('click', function (e) { if (e.target.closest('button')) return; oneriAyrinti(k, degistir, onayla); });
    return h('div', { class: 'oneri' }, h('label', { class: 'okut' }, kutu), gov);
    function toplamCiz() { var t = document.getElementById('oneri-toplam'); if (t) t.textContent = secili.size + ' öneri seçili'; var b = document.getElementById('oneri-onayla'); if (b) { b.textContent = 'Seçili ' + secili.size + '’i onayla ✓'; b.disabled = !secili.size; } }
  }
  async function onerilerEkrani(mod2) {
    var sek = S.oneriSekme || 'kontrol', kap = ekranHazir(false), r, onb = S.onb[sek];
    if (onb && mod2 !== 'taze' && mod2 !== 'yeniden') { r = onb.r; if (onb.bayat || Date.now() - onb.t > 60000) arkaTazele(sek, function () { if (S.ekran === 'oneri' && !S.altEkran && (S.oneriSekme || 'kontrol') === sek) onerilerEkrani(); }); }   // 2.17
    else { kap.replaceChildren(yukleniyor()); try { r = await soruListesiAl(sek, mod2 === 'taze'); } catch (e) { return hataGoster(e); } }
    if (S.ekran !== 'oneri') return;
    if (!r.kartlar.length && (r.bas || 0) > 0) { S.bas[sek] = 0; return onerilerEkrani('yeniden'); }
    var bilgi = h('div', { class: 'muted sm', style: { margin: '-4px 0 8px' } }, (r.toplam || r.kartlar.length) + ' öneri' + (r.kartlar.length ? ' · bu sayfa ' + para(r.kartlar.reduce(function (a, k) { return a + (Number(k.toplam) || 0); }, 0)) + ' ₺' : ''), sayfaCipleri(r, sek, function () { onerilerEkrani('taze'); }));
    var cs = r.cevapSay || {}, sekmeler = (cs.cevap || cs.eskiKayit || sek !== 'kontrol') ? h('div', { class: 'fl' }, [['kontrol', 'Tümü'], ['cevapUyan', 'Eski cevap · uyan ' + (cs.cevapUyan || 0)], ['cevapUymayan', 'Uymayan ' + (cs.cevapUymayan || 0)], ['eskiKayit', 'Eski kayıtlar ' + (cs.eskiKayit || 0)]].map(function (x) { return h('button', { class: 'chip' + (sek === x[0] ? ' s' : ''), onclick: function () { S.oneriSekme = x[0]; onerilerEkrani(); } }, x[1]); })) : null;
    if (sek === 'cevapUymayan') return uymayanCiz(kap, r, sekmeler, bilgi);
    if (sek === 'eskiKayit') return eskiKayitCiz(kap, r, sekmeler, bilgi);
    var secili = new Set(r.kartlar);                                                    // kart başına seçim: birebir aynı iki kart (aynı anahtar) ikisi de gider
    var sistem = r.kartlar.filter(function (k) { return k.sistem; }), diger = r.kartlar.filter(function (k) { return !k.sistem; });
    function degistir(k) {
      var secenekler = secenekleriKur(k, 'kontrol');
      altSayfa(function (sy, kapat) {
        sy.append(h('div', { class: 'b18' }, k.aciklama), h('div', { class: 'muted sm', style: { marginBottom: '10px' } }, tutarMetni(k) + ' · ' + tarihKisa(k.tarih)));
        if (k.bolunebilir) sy.appendChild(h('button', { class: 'btn o blok', style: { marginBottom: '8px' }, onclick: function () { kapat(); bolEkrani(k, 'kontrol', function () { oneriDus(sek, [k.anahtar]); }); } }, 'Böl · birden çok cariye ayır'));
        secenekler.forEach(function (o) { sy.appendChild(h('button', { class: 'aday blok', onclick: async function () { kapat(); try { await api('cevapla', { anahtar: k.anahtar, cari: o.cari, etiket: o.etiket, kural: false, mod: 'kontrol', ip: k.ip }); toast(k.aciklama.slice(0, 24) + ' → ' + o.cari); oneriDus(sek, [k.anahtar]); } catch (e) { toast(hataMetni(e)); } } }, h('span', { class: 'g' }, h('b', null, o.metin), h('span', { class: 'muted sm' }, o.grup + (o.alt ? ' · ' + o.alt : ''))))); });
        sy.appendChild(h('button', { class: 'btn o blok', style: { marginTop: '8px' }, onclick: async function () { kapat(); var c = await cariSec(null); if (!c) return; try { await api('cevapla', { anahtar: k.anahtar, cari: c.cari, etiket: c.etiket, kural: !!c.kural, mod: 'kontrol', ip: k.ip }); toast(k.aciklama.slice(0, 24) + ' → ' + c.cari); oneriDus(sek, [k.anahtar]); } catch (e) { toast(hataMetni(e)); } } }, 'Başka cari…'));
      });
    }
    var ust = h('div', { class: 'ust' }, h('h1', null, 'Öneriler'), h('button', { class: 'chip', style: { margin: 0 }, onclick: function () { onerilerEkrani('taze'); } }, 'Yenile'), grupCipi(function () { onerilerEkrani(); }));
    if (!r.kartlar.length) { kap.replaceChildren(ust, sekmeler || '', bilgi, h('div', { class: 'bos' }, 'Onay bekleyen öneri yok', h('div', { style: { marginTop: '14px' } }, h('button', { class: 'btn o', onclick: function () { onerilerEkrani('taze'); } }, 'Yenile')))); return; }
    var liste = h('div', { class: 'kart', style: { padding: '4px 14px' } });
    async function onaylaGonder(liste2, b) {                                                    // 40'arlık paketler SIRAYLA: bir paket bitmeden sonraki gitmez
      if (!liste2.length) return; b.disabled = true;
      var bitti = 0, satir = 0, atlanan = 0, son = null, hata = null;
      for (var i = 0; i < liste2.length; i += 40) {
        b.textContent = 'Onaylanıyor… ' + bitti + '/' + liste2.length;
        try { son = await api('onaylaToplu', { anahtarlar: liste2.slice(i, i + 40), mod: 'kontrol' }); satir += son.adet || 0; atlanan += son.atlanan || 0; bitti = Math.min(liste2.length, i + 40); }
        catch (e) { hata = e; break; }
      }
      if (hata) toast(bitti + ' öneri onaylandı (' + satir + ' satır), ' + (liste2.length - bitti) + ' kaldı · ' + hataMetni(hata) + ' · tekrar dene');
      else toast(satir + ' satır deftere taşındı' + (atlanan ? ' · ' + atlanan + ' atlandı' : '') + (son && son.geriAl ? ' · geri al yalnız son paketi alır' : ''), son && son.geriAl ? 'Son paketi geri al' : null, async function () { try { await api('geriAl'); S.onb = {}; onerilerEkrani('yeniden'); } catch (e) { toast(hataMetni(e)); } });
      if (bitti) oneriDus(sek, liste2.slice(0, bitti)); else onerilerEkrani('yeniden');
    }
    function onayla(k, b) { onaylaGonder([k.anahtar], b || h('button')); }
    if (S.grup) {                                                                                // 2.23: banka + cari grupları; sistem grupları türüne göre
      var kaynakAdi = function (k) { if (k.surec) return k.surec; var g = k.grup || ''; return g.indexOf('~M') === 0 ? 'Maaş + BES' : g.indexOf('~N') === 0 ? 'Nakil çifti' : g.indexOf('~P') === 0 ? 'Kişi çifti' : 'Kart ödemesi'; };
      grupla(r.kartlar, function (k) { var o = (k.oneriler || [])[0] || {}; return (k.sistem ? 'Sistem · ' + kaynakAdi(k) : (k.banka || '')) + '|' + (k.sistem ? '' : (o.cari || k.cari || '')); }).forEach(function (g) {
        var ilk = g.liste[0], o = (ilk.oneriler || [])[0] || {}, top = g.liste.reduce(function (a, k) { return a + (Number(k.toplam) || 0); }, 0), kutular = [];
        liste.appendChild(grupBaslik(ilk.sistem ? '' : ilk.banka, ilk.sistem ? kaynakAdi(ilk) : (o.cari || ilk.cari || 'cari yok'), g.liste.length + ' öneri · ' + para(top) + ' ₺' + (ilk.sistem ? ' · alan değişmez' : ''),
          function () { var hep = g.liste.some(function (k) { return !secili.has(k); }); g.liste.forEach(function (k, j) { if (hep) secili.add(k); else secili.delete(k); kutular[j].checked = hep; }); var t = document.getElementById('oneri-toplam'); if (t) t.textContent = secili.size + ' öneri seçili'; var bb = document.getElementById('oneri-onayla'); if (bb) { bb.textContent = 'Seçili ' + secili.size + '’i onayla ✓'; bb.disabled = !secili.size; } },
          function (ev) { onaylaGonder(g.liste.filter(function (k) { return secili.has(k); }).map(function (k) { return k.anahtar; }), ev.currentTarget); }));
        g.liste.forEach(function (k) { var el = oneriSatiri(k, secili, degistir, onayla); kutular.push(el.querySelector('input')); liste.appendChild(el); });
      });
    } else {
      if (sistem.length) { liste.appendChild(h('div', { class: 'etiket', style: { margin: '10px 0 2px' } }, 'Sistem grupları · alan değişmez')); sistem.forEach(function (k) { liste.appendChild(oneriSatiri(k, secili, degistir, onayla)); }); }
      if (diger.length) { liste.appendChild(h('div', { class: 'etiket', style: { margin: '10px 0 2px' } }, 'Otomatik sınıflama')); diger.forEach(function (k) { liste.appendChild(oneriSatiri(k, secili, degistir, onayla)); }); }
    }
    var alt = h('div', { class: 'yapisik' }, h('button', { class: 'btn o', style: { flex: '0 0 120px' }, onclick: function () { secili.clear(); kap.querySelectorAll('.oneri input').forEach(function (x) { x.checked = false; }); document.getElementById('oneri-toplam').textContent = '0 öneri seçili'; var b = document.getElementById('oneri-onayla'); b.disabled = true; b.textContent = 'Seçili 0’ı onayla ✓'; } }, 'Hepsini kaldır'),
      h('button', { class: 'btn', id: 'oneri-onayla', style: { flex: 1 }, onclick: function (ev) { onaylaGonder(Array.from(secili).map(function (k) { return k.anahtar; }), ev.currentTarget); } }, 'Seçili ' + secili.size + '’i onayla ✓'));
    kap.replaceChildren(ust, sekmeler || '', bilgi, h('div', { class: 'kart satir', style: { padding: '12px 16px' } }, h('span', { class: 'sm', id: 'oneri-toplam' }, secili.size + ' öneri seçili'), h('span', { class: 'muted sm' }, 'kaldırdığın kalır')), liste, alt);
  }

  /** 2.21 geçici: eşleşmeyen eski kayıtlar (eski sistemde yazılmış, dökümde karşılığı yok). Gruplu liste; seçilenler "Deftere al" ya da "Alma". */
  function eskiKayitCiz(kap, r, sekmeler, bilgi) {
    var ust = h('div', { class: 'ust' }, h('h1', null, 'Öneriler'), h('button', { class: 'chip', style: { margin: 0 }, onclick: function () { onerilerEkrani('taze'); } }, 'Yenile'));
    if (!r.kartlar.length) { kap.replaceChildren(ust, sekmeler || '', bilgi, h('div', { class: 'bos' }, 'Bekleyen eski kayıt yok')); return; }
    var secili = new Set(), liste = h('div'), gr = {}, sira = [];
    r.kartlar.forEach(function (k) { var g = (k.kategori || 'Diğer') + ' · ' + (k.cari || 'cari yok'); if (!gr[g]) { gr[g] = []; sira.push(g); } gr[g].push(k); });   // 2.23: kategori · cari
    function say() { var n = secili.size; document.getElementById('ek-al').textContent = 'Deftere al (' + n + ')'; document.getElementById('ek-alma').textContent = 'Sistemde Zaten Var (' + n + ')'; document.getElementById('ek-al').disabled = document.getElementById('ek-alma').disabled = !n; }
    sira.forEach(function (g) {
      var kutular = [];
      var top = gr[g].reduce(function (a, k) { return a + (Number(k.toplam) || 0); }, 0);
      var bas = grupBaslik('', g, gr[g].length + ' kayıt · ' + para(top) + ' ₺', function () { var hep = gr[g].some(function (k) { return !secili.has(k); }); gr[g].forEach(function (k, j) { if (hep) secili.add(k); else secili.delete(k); kutular[j].checked = hep; }); say(); },
        async function (ev) { var a = gr[g].filter(function (k) { return secili.has(k); }); if (!a.length) a = gr[g]; ev.currentTarget.disabled = true; try { var x = await api('onaylaToplu', { anahtarlar: a.map(function (k) { return k.anahtar; }), mod: 'kontrol' }); toast((x.adet || 0) + ' kayıt deftere alındı'); oneriDus('eskiKayit', a.map(function (k) { return k.anahtar; })); } catch (e) { toast(hataMetni(e)); ev.currentTarget.disabled = false; } }, 'Deftere al');
      var kart = h('div', { class: 'kart', style: { padding: '2px 14px' } }, gr[g].map(function (k, j) {
        var c = h('input', { type: 'checkbox', onchange: function () { if (c.checked) secili.add(k); else secili.delete(k); say(); } }); kutular.push(c);
        return h('label', { class: 'oneri' }, c, h('span', { class: 'g' }, h('span', { class: 'satir' }, h('b', null, k.aciklama), h('span', { class: 'tu ' + (k.toplam < 0 ? 'mp' : 'tp') }, tutarMetni(k))),
          h('span', { class: 'satir sm' }, h('span', { class: 'muted' }, tarihKisa(k.tarih) + ' · ' + (k.cari || 'cari yok')), h('button', { class: 'baglanti', onclick: async function (e) { e.preventDefault(); var cc = await cariSec(null); if (!cc) return; try { await api('cevapla', { anahtar: k.anahtar, cari: cc.cari, etiket: cc.etiket, kural: false, mod: 'kontrol', ip: k.ip }); toast('Deftere alındı → ' + cc.cari); oneriDus('eskiKayit', [k.anahtar]); } catch (x) { toast(hataMetni(x)); } } }, 'başka cariyle al'))));
      }));
      liste.append(bas, kart);
    });
    async function uygula(al) {
      var a = Array.from(secili).map(function (k) { return k.anahtar; }); if (!a.length) return;
      try { var x = al ? await api('onaylaToplu', { anahtarlar: a, mod: 'kontrol' }) : await api('eskiReddet', { anahtarlar: a }); toast((x.adet || 0) + (al ? ' kayıt deftere alındı' : ' kayıt "sistemde zaten var" diye kapatıldı')); oneriDus('eskiKayit', a); } catch (e) { toast(hataMetni(e)); }
    }
    var alt = h('div', { class: 'yapisik' }, h('button', { class: 'btn o', id: 'ek-alma', style: { flex: 1 }, disabled: true, onclick: function () { uygula(false); } }, 'Sistemde Zaten Var (0)'), h('button', { class: 'btn', id: 'ek-al', style: { flex: 1 }, disabled: true, onclick: function () { uygula(true); } }, 'Deftere al (0)'));
    kap.replaceChildren(ust, sekmeler || '', bilgi, h('div', { class: 'muted sm' }, 'Eski sistemde yazılmış, banka dökümünde karşılığı bulunamayan kayıtlar. "Deftere al" ekler; "Sistemde Zaten Var" kaydı kapatır (bankadan zaten yazılmış).'), liste, alt);
  }
  /** 2.20 geçici (2.21'de kalkar): eski cevap ↔ yeni motor önerisi farklı olanlar. Satır başına "Eskisi" / "Yenisi"; toplu "Hepsinde eski" / "Hepsinde yeni". */
  function uymayanCiz(kap, r, sekmeler, bilgi) {
    var ust = h('div', { class: 'ust' }, h('h1', null, 'Öneriler'), h('button', { class: 'chip', style: { margin: 0 }, onclick: function () { onerilerEkrani('taze'); } }, 'Yenile'));
    if (!r.kartlar.length) { kap.replaceChildren(ust, sekmeler || '', bilgi, h('div', { class: 'bos' }, 'Uymayan eski cevap yok')); return; }
    var sec = new Map(); r.kartlar.forEach(function (k) { sec.set(k, 'yeni'); });                 // 2.23: satır başına seçim (varsayılan yeni kural); tek "Uygula" iki grubu 40'lık paketlerle gönderir
    function sayCiz() { var e = 0, y = 0; sec.forEach(function (v) { if (v === 'yeni') y++; else e++; }); var b = document.getElementById('uy-uygula'); if (b) b.textContent = 'Uygula · eski ' + e + ' · yeni ' + y; }
    function isaretle() { kap.querySelectorAll('.uy').forEach(function (el) { var v = sec.get(el._k); el.querySelector('.uyb.e').classList.toggle('on', v === 'eski'); el.querySelector('.uyb.y').classList.toggle('on', v === 'yeni'); }); sayCiz(); }
    async function uygula(ev) {
      var b = ev.currentTarget, eski = [], yeni = [], biten = []; sec.forEach(function (v, k) { (v === 'yeni' ? yeni : eski).push(k); });
      b.disabled = true; var t = 0, hata = null;
      try {
        for (var i = 0; i < eski.length; i += 40) { b.textContent = 'Eski… ' + i + '/' + eski.length; var pk = eski.slice(i, i + 40), y = await api('onaylaToplu', { anahtarlar: pk.map(function (k) { return k.anahtar; }), mod: 'kontrol' }); t += y.adet || 0; biten = biten.concat(pk.map(function (k) { return k.anahtar; })); }
        for (var j = 0; j < yeni.length; j += 40) { b.textContent = 'Yeni… ' + j + '/' + yeni.length; var py = yeni.slice(j, j + 40), x = await api('cevaplaToplu', { liste: py.map(function (k) { return { anahtar: k.anahtar, cari: k.eski.yeni, etiket: k.eski.yeniEtiket || [], ip: k.ip, mod: 'kontrol' }; }) }); t += x.tamam || 0; var hk = {}; (x.hatalar || []).forEach(function (q) { hk[q.anahtar] = true; }); biten = biten.concat(py.filter(function (k) { return !hk[k.anahtar]; }).map(function (k) { return k.anahtar; })); }
      } catch (e) { hata = e; }
      toast(t + ' satır deftere · eski ' + eski.length + ' · yeni ' + yeni.length + (hata ? ' · ' + hataMetni(hata) + ' · Yenile ile kontrol et, tekrar basma' : ''));
      if (hata) { S.onb = {}; onerilerEkrani('yeniden'); } else oneriDus('cevapUymayan', biten);
    }
    var liste = h('div', { class: 'kart', style: { padding: '4px 14px' } }, r.kartlar.map(function (k) {
      var el = h('div', { class: 'uy' }, h('div', { class: 'satir' }, h('b', null, k.alici || k.aciklama), h('span', { class: 'tu ' + (k.toplam < 0 ? 'mp' : 'tp') }, tutarMetni(k))),
        h('div', { class: 'muted sm' }, tarihKisa(k.tarih) + ' · ' + (k.banka || '') + ' ' + (k.hesap || '')),
        h('div', { class: 'uy-s' }, h('button', { class: 'uyb e', onclick: function () { sec.set(k, 'eski'); isaretle(); } }, h('small', null, 'ESKİ CEVAP'), h('b', null, k.eski.cari + (etMetni(k.oneriler && k.oneriler[0] && k.oneriler[0].etiket) ? ' · ' + etMetni(k.oneriler[0].etiket) : ''))),
          h('button', { class: 'uyb y', onclick: function () { sec.set(k, 'yeni'); isaretle(); } }, h('small', null, 'YENİ KURAL'), h('b', null, k.eski.yeni + (etMetni(k.eski.yeniEtiket) ? ' · ' + etMetni(k.eski.yeniEtiket) : '')))));
      el._k = k; return el;
    }));
    var alt = h('div', { class: 'yapisik' }, h('button', { class: 'btn o', style: { flex: '0 0 auto' }, onclick: function () { r.kartlar.forEach(function (k) { sec.set(k, 'eski'); }); isaretle(); } }, 'Hepsi eski'), h('button', { class: 'btn o', style: { flex: '0 0 auto' }, onclick: function () { r.kartlar.forEach(function (k) { sec.set(k, 'yeni'); }); isaretle(); } }, 'Hepsi yeni'),
      h('button', { class: 'btn', id: 'uy-uygula', style: { flex: 1 }, onclick: uygula }, ''));
    kap.replaceChildren(ust, sekmeler || '', bilgi, h('div', { class: 'muted sm' }, 'Her satırda eski cevabı ya da yeni kuralı seç; "Uygula" seçimleri deftere yazar.'), liste, alt);
    isaretle();
  }
  /** 2.14 Haftalık onay: sorusuz yazılanların hepsi (kanıt kapısı, kâr payı, süreç otomatik) tek listede, cari başına; hepsini onayla ya da tek satırı geri al (onaya dek süre sınırı yok). */
  /** 2.18: son bilinen listeyle anında açılır; yenisi arkada gelir, değiştiyse ekran yeniden çizilir. */
  async function haftaOnayEkrani() {
    S.altEkran = 'hafta'; var kap = ekranHazir(false), son = S.haftaSon;
    if (son) { haftaCiz(kap, son.r); if (Date.now() - son.t > 30000) haftaTazele(son.r); return; }
    kap.replaceChildren(baslik('Haftalık onay', ''), yukleniyor());
    var r; try { r = await haftaAl(); } catch (e) { return hataGoster(e); }
    if (S.altEkran === 'hafta') haftaCiz(ekranHazir(false), r);
  }
  async function haftaAl() { var r = await api('haftaOnay', {}); S.haftaSon = { r: r, t: Date.now() }; yerelYaz('hafta', r); return r; }
  function haftaTazele(eski) {
    S.tazeleniyor = S.tazeleniyor || {}; if (S.tazeleniyor.hafta) return; S.tazeleniyor.hafta = true; tazeIsaret();
    haftaAl().then(function (r) { S.tazeleniyor.hafta = false; tazeIsaret(); if (S.altEkran === 'hafta' && JSON.stringify(r) !== JSON.stringify(eski)) haftaCiz(ekranHazir(false), r); }, function () { S.tazeleniyor.hafta = false; tazeIsaret(); });
  }
  function haftaCiz(kap, r) {
    var ust = h('div', { class: 'du' }, h('button', { class: 'geri', onclick: function () { yenile(); } }, '‹ Geri'), h('span', { class: 'muted sm' }, r.enEski ? 'en eskisi ' + tarihKisa(r.enEski) : ''));
    var bl = Array.isArray(r.bilgi) ? r.bilgi : [], bilgiSon = Number(r.bilgiSon) || 0, sormadan = Array.isArray(r.sormadan) ? r.sormadan : [];   // 2.16 (3.27): yeni alanlar; eski sunucu dönmez
    var sorEl = sormadanBolumu(sormadan);
    if (!r.adet && !bl.length) return kap.replaceChildren(ust, baslik('Haftalık onay', ''), h('div', { class: 'bos' }, 'Onay bekleyen satır yok'), sorEl);
    var nolar = [], gruplar = (r.gruplar || []).map(function (g) {
      return h('div', { class: 'kart ay-grup' }, h('div', { class: 'satir' }, h('span', { class: 'b17' }, g.cari), h('b', { class: 'num' }, para(g.toplam) + ' ₺')),
        g.satirlar.map(function (x) {
          nolar.push(x.no);
          var not = x.durum === 'yok' ? 'Tasdik’te yok: onayda silinmiş sayılır' : (x.durum === 'değişti' ? 'Tasdik’te değişmiş' + (x.cariSimdi ? ' (' + x.cariSimdi + ')' : '') + ': onayda düzeltme sayılır' : '');
          return h('div', { class: 'satir ay-satir', style: { alignItems: 'center', borderTop: '1px solid var(--line)', padding: '6px 0', marginTop: '6px' } },
            h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { style: { overflowWrap: 'anywhere' } }, x.aciklama || x.sinif), h('div', { class: 'muted sm' }, tarihKisa(x.tarih) + ' · ' + x.sinif + (not ? ' · ' + not : ''))),
            h('b', { class: 'num' }, x.tutar === '' ? (x.durum === 'yok' ? '—' : '●●●') : para(x.tutar) + ' ₺'),
            x.durum === 'tamam' ? h('button', { class: 'btn o', style: { flex: '0 0 auto' }, onclick: async function () {
              if (!await onayla('Geri alınsın mı?', 'Satır defterden çıkar ve soru olarak döner: ' + (x.aciklama || x.sinif), { ad: 'Geri al' })) return;
              try { await api('haftaGeriAl', { no: x.no }); toast('Geri alındı: soru olarak döndü'); } catch (e) { toast(hataMetni(e)); } S.onb = {}; S.haftaSon = null; haftaOnayEkrani(); } }, 'Geri al') : null);
        }));
    });
    var bilgiVar = bl.length > 0 && bilgiSon > 0;
    var bilgiEl = bl.length ? h('div', { id: 'hafta-bilgi' }, h('div', { class: 'etiket', style: { margin: '14px 0 6px' } }, 'Kendiliğinden yapılanlar (bilgi)'),
      h('div', { class: 'muted sm', style: { margin: '0 0 8px' } }, 'Sistemin kendiliğinden yaptığı işler; geri alması yok, düzeltme tablodan. Onayla “gördüm” sayılır.'),
      h('div', { class: 'kart ay-grup' }, bl.map(function (b, i) {
        var nl = Array.isArray(b.nolar) && b.nolar.length ? b.nolar.join(', ') : '';
        return h('div', { class: 'bilgi-s', style: i ? { borderTop: '1px solid var(--line)', paddingTop: '8px', marginTop: '8px' } : null },
          h('div', { class: 'muted sm' }, [zamanKisa(b.z, b.gun), b.konu].filter(Boolean).join(' · ')), h('div', { style: { whiteSpace: 'normal', overflowWrap: 'anywhere' } }, b.metin || ''), nl ? h('div', { class: 'muted sm', style: { overflowWrap: 'anywhere' } }, 'Satır No: ' + nl) : null);
      })), r.bilgiKalan ? h('div', { class: 'muted sm', style: { margin: '6px 0 0' } }, r.bilgiKalan + ' bilgi satırı daha: onaydan sonra gelir') : null) : '';
    var adOnay = nolar.length ? 'Hepsini onayla (' + nolar.length + ')' + (bilgiVar ? ' · ' + bl.length + ' bilgi' : '') : 'Gördüm (' + bl.length + ')';
    var onay = h('button', { class: 'btn', id: 'hafta-onay', style: { flex: 1 }, disabled: !nolar.length && !bilgiVar, onclick: async function () {
      var ac = nolar.length ? nolar.length + ' satır doğru kabul edilir; onaydan sonra Cep’ten geri alınmaz (düzeltme tablodan).' + (bilgiVar ? ' ' + bl.length + ' bilgi satırı görüldü sayılır.' : '') : bl.length + ' bilgi satırı görüldü sayılır ve listeden düşer.';
      if (!await onayla(nolar.length ? 'Hepsi onaylansın mı?' : 'Görüldü sayılsın mı?', ac, { ad: nolar.length ? 'Onayla' : 'Gördüm' })) return;
      var gd = { nolar: nolar }; if (bilgiVar) gd.bilgi = bilgiSon;                              // 2.16: bilgiSon yoksa alan gönderilmez (eski sunucu)
      onay.disabled = true; try { var x = await api('haftaOnayla', gd); toast((nolar.length ? (x.teyit || 0) + ' satır onaylandı' : 'Görüldü') + (x.duzeltme ? ' · ' + x.duzeltme + ' düzeltme' : '') + (x.geriAl ? ' · ' + x.geriAl + ' silinmiş' : '') + (x.bilgi ? ' · ' + x.bilgi + ' bilgi görüldü' : '')); } catch (e) { toast(hataMetni(e)); }
      onbBayat(); S.haftaSon = null; haftaOnayEkrani(); } }, adOnay);
    var ozet = r.adet ? r.adet + ' satır · toplam ' + para(r.toplam) + ' ₺' + (r.degisen ? ' · ' + r.degisen + ' satır Tasdik’te değişmiş' : '') + (r.kalan ? ' · ' + r.kalan + ' satır daha: onaydan sonra gelir' : '') : 'Onay bekleyen satır yok';
    kap.replaceChildren(ust, baslik('Haftalık onay', ''), h('div', { class: 'muted sm', style: { margin: '0 0 8px' } }, ozet + (bl.length ? ' · ' + bl.length + ' bilgi satırı' : '')),
      h('div', null, gruplar), bilgiEl, sorEl, h('div', { class: 'yapisik' }, onay));
  }
  /** 2.16: bilgi satırının zamanı (z: ms) "24 Kas 14:05"; yoksa gün (yyyy-MM-dd). */
  function zamanKisa(z, gun) {
    var t = Number(z); if (t > 0) { var d = new Date(t); if (!isNaN(d)) return d.getDate() + ' ' + AY[d.getMonth()] + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
    return gun ? tarihKisa(String(gun)) : '';
  }
  /** 2.16 (3.27, K-278 m.2): sormadan yazım türleri; salt bilgi (açma/kapama Cep’te yok, sistem>ayar tablodan; K-373). */
  function sormadanBolumu(L) {
    if (!L || !L.length) return '';
    return h('div', { id: 'hafta-sormadan' }, h('div', { class: 'etiket', style: { margin: '14px 0 6px' } }, 'Sormadan yazım türleri'),
      h('div', { class: 'kart' }, L.map(function (x, i) {
        return h('div', { class: 'satir', style: Object.assign({ alignItems: 'center', padding: '6px 0' }, i ? { borderTop: '1px solid var(--line)' } : {}) },
          h('div', { style: { flex: 1, minWidth: 0, overflowWrap: 'anywhere' } }, x.ad || x.tur || ''),
          h('b', { class: x.acik ? 'tp' : 'muted', style: { flex: '0 0 auto', textAlign: 'right' } }, x.acik ? 'açık' + (x.acilis ? ' · ' + tarihKisa(String(x.acilis)) + ' ' + String(x.acilis).slice(0, 4) : '') : 'kapalı'));
      }), h('div', { class: 'muted sm', style: { marginTop: '6px' } }, 'Yalnız bilgi: açma ve kapama sistem ayarlarından yapılır.')));
  }
  /** 2.12 Açılış devri kartı: eksi görünen fonun yıl başı adedi (fiyat sunucudan; yoksa sorulur). Devir satırı yazılır, geri alınabilir. */
  function sayiOku(v) { var s = String(v || '').trim().replace(/\s/g, ''); if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.'); var n = Number(s); return isFinite(n) ? n : NaN; }
  function acilisSayfasi(it) {
    var k = it.k;
    altSayfa(async function (sy, kapat) {
      sy.append(yukleniyor());
      var b; try { b = await api('acilisBilgi', { kimlik: k.kimlik }); } catch (e) { kapat(); return toast(hataMetni(e)); }
      var adet = h('input', { class: 'alan', id: 'acilis-adet', type: 'text', inputmode: 'decimal', placeholder: 'Adet' }), fiyat = b.fiyat == null ? h('input', { class: 'alan', id: 'acilis-fiyat', type: 'text', inputmode: 'decimal', placeholder: 'Birim fiyat (₺)' }) : null;
      var ozetEl = h('div', { class: 'b17', style: { margin: '10px 0' } }), kaydet = h('button', { class: 'btn blok', id: 'acilis-kaydet', disabled: true }, 'Devir satırını yaz');
      function durum() { var a = sayiOku(adet.value), f = b.fiyat != null ? b.fiyat : sayiOku(fiyat.value), ok = a > 0 && f > 0; kaydet.disabled = !ok; ozetEl.textContent = ok ? 'Değer: ' + para(a * f) + ' ₺' : ''; }
      adet.oninput = durum; if (fiyat) fiyat.oninput = durum;
      kaydet.onclick = async function () {
        kaydet.disabled = true; try { var r = await api('acilisYaz', { kimlik: k.kimlik, surum: k.surum, ozet: k.ozet, adet: sayiOku(adet.value), fiyat: fiyat ? sayiOku(fiyat.value) : undefined }); }
        catch (e) { kaydet.disabled = false; if (e.kod === 'guncel') { kapat(); S.onb = {}; sorularEkrani(S.sekme, 'yeniden'); } return toast(hataMetni(e)); }
        if (r.kuru) { kaydet.disabled = false; return toast('Yazılmadı: ' + (r.neden || 'kuru kip')); }
        kapat(); kartDus(k.anahtar); onbBayat(); it.done = true; it.sonuc = 'devir yazıldı'; if (it.el) it.el.replaceWith(kartOge(it));
        toast('Devir satırı yazıldı', r.geriAl ? 'Geri al' : null, async function () { try { await api('geriAl'); S.onb = {}; sorularEkrani(S.sekme, 'yeniden'); } catch (e) { toast(hataMetni(e)); } });
      };
      sy.replaceChildren(h('div', { class: 'tut' }), h('div', { class: 'b18' }, b.kod + ': ' + tarihKisa(b.tarih) + ' ' + b.tarih.slice(0, 4) + ' adedi'),
        h('div', { class: 'muted sm', style: { margin: '4px 0 8px' } }, 'Defterdeki adet şimdi ' + String(b.adetSimdi).replace('.', ',') + ' · cari ' + b.cari + (b.fiyat != null ? ' · fiyat ' + String(b.fiyat).replace('.', ',') + ' ₺ (' + tarihKisa(b.fiyatTarihi) + ')' : ' · fiyat bulunamadı: gir')),
        h('label', { class: 'et' }, 'Yıl başındaki adet'), adet, fiyat ? h('label', { class: 'et' }, 'Bir önceki günün birim fiyatı') : null, fiyat, ozetEl, kaydet,
        h('button', { class: 'btn g blok', style: { marginTop: '8px' }, onclick: kapat }, 'Vazgeç'));
    });
  }
  // ---------------------------------------------------------------- İşlemler ekranı (durum, Müşavir özeti, geri al, nakit ekle, acil fren)
  function opSatiri(ikon, ad, alt, sag, onclick, renk) {
    return h('button', { class: 'op', onclick: onclick }, h('span', { class: 'ik ' + (renk || 'mavi') }, ikon), h('span', { class: 'g' }, h('b', null, ad), h('span', { class: 'muted sm' }, alt)), h('span', { class: 'muted sm sag' }, sag || ''));
  }
  /** 2.17: İşlemler son bilinen durumla anında açılır; 30 sn'den eskiyse yenisi arkada istenir ve gelince ekran yeniden çizilir. */
  async function islemlerEkrani() {
    var kap = ekranHazir(false), son = S.durumSon;
    if (son) {
      islemCiz(kap, son.d);
      if (Date.now() - son.t > 30000) { S.tazeleniyor = S.tazeleniyor || {}; S.tazeleniyor.durum = true; tazeIsaret(); apiOnb('durum', {}, 30000).then(function (d) { S.tazeleniyor.durum = false; tazeIsaret(); if (S.ekran === 'islem' && !S.altEkran && d !== son.d) islemCiz(ekranHazir(false), d); }, function () { S.tazeleniyor.durum = false; tazeIsaret(); }); }
      return;
    }
    kap.replaceChildren(baslik('İşlemler', ''), yukleniyor());
    var d; try { d = await apiOnb('durum', {}, 30000); } catch (e) { return hataGoster(e); }
    if (S.ekran !== 'islem') return;
    return islemCiz(kap, d);
  }
  async function islemCiz(kap, d) {
    if (d.ayarlar) S.ayar = Object.assign(S.ayar, d.ayarlar);
    onayUyariAl(d);                                                                           // 2.16: işlenmeyen onay şeridi İşlemler'de de
    var son = d.son && d.son[0], okList = d.kontrolListesi || [], sorun = okList.filter(function (x) { return !x.ok; });
    var durum = h('div', { class: 'kart' }, h('div', { class: 'satir' }, h('span', { class: 'b17' }, h('i', { class: 'dot ' + (sorun.length ? 'sari' : 'tp'), style: { marginRight: '8px' } }), d.mod === 'CANLI' ? 'Sistem çalışıyor' : 'KURU mod: deftere yazmıyor'), h('span', { class: 'muted sm' }, 'sürüm ' + d.surum)),
      h('div', { class: 'ds' }, h('span', { class: 'muted' }, 'Son olay'), h('b', null, son ? son.z + ' · ' + son.olay + ' · ' + son.sonuc.slice(0, 40) : '—')),
      h('div', { class: 'ds' }, h('span', { class: 'muted' }, 'Bekleyen'), h('b', { class: 'sari' }, (S.sayilar.soru || 0) + ' bildirim · ' + (S.sayilar.kontrol || 0) + ' öneri')),
      h('div', { class: 'ds' }, h('span', { class: 'muted' }, 'Belgeler'), h('b', null, d.belge || '—')),
      sorun.length ? h('div', { class: 'ds' }, h('span', { class: 'muted' }, 'Kontrol'), h('b', { class: 'sari' }, sorun.map(function (x) { return x.ad; }).join(', '))) : h('div', { class: 'ds' }, h('span', { class: 'muted' }, 'Kontrol listesi'), h('b', { class: 'tp' }, okList.length + ' madde tamam')),
      h('div', { class: 'ds' }, h('span', { class: 'muted' }, 'Face ID'), h('b', null, S.faceId ? 'kurulu · maaş açık' : 'yok · maaş maskeli, şifreyle açılır')));
    var bl = d.bilgi || [], bilgi = bl.length ? h('div', { class: 'kart' }, h('div', { class: 'b17', style: { marginBottom: '6px' } }, 'Bilgi · son 7 gün'),   // 2.09: kendiliğinden yapılan işler (ör. kur farkı), günde konu başına bir satır
      bl.slice(0, 10).map(function (b) { return h('div', { style: { padding: '8px 0', borderTop: '1px solid var(--line)' } }, h('div', { class: 'muted sm' }, b.z + ' · ' + b.konu), h('div', { style: { whiteSpace: 'normal', overflowWrap: 'anywhere' } }, b.bilgi)); })) : '';
    var ops = [h('div', { class: 'etiket', style: { margin: '12px 0 6px' } }, 'Düzelt')];
    (d.geriAl || []).slice(0, 5).forEach(function (g, i) {
      ops.push(opSatiri('↶', (i ? 'Geri al · ' : 'Son işlemi geri al · ') + g.aciklama, g.adet + ' satır' + (g.cari ? ' → ' + g.cari : '') + (g.z ? ' · ' + g.z : ''), i ? 'sırada' : '', i ? function () { toast('Önce daha yeni işlemler geri alınır'); } : async function () { if (!await onayla('Geri al', g.adet + ' satır kuyruğa döner: ' + g.aciklama, { ad: 'Geri al' })) return; try { var r = await api('geriAl'); toast(r.adet + ' satır kuyruğa döndü'); } catch (e) { toast(hataMetni(e)); } S.onb = {}; S.gec = {}; islemlerEkrani(); }, 'tp'));
    });
    if (!(d.geriAl || []).length) ops.push(h('div', { class: 'muted sm', style: { padding: '4px 2px 8px' } }, 'Geri alınacak işlem yok'));
    ops.push(opSatiri('+', 'Nakit harcama ekle', 'elden işlem: tutar, cari, gün', '', ekleSayfasi, 'tp'));
    ops.push(opSatiri('✓', 'Haftalık onay', 'kendiliğinden yapılanları gözden geçir, toplu onayla', '', function () { haftaOnayEkrani(); }, 'mavi'));   // 2.14
    ops.push(opSatiri('⌂', 'Kurum bilgisayarı anahtarı', 'Pano yalnız okunur; maaş kapalı, bilgisayarda veri kalmaz', '', okurSayfasi, 'gri'));   // 2.20
    if (!S.faceId && await FID.varMi()) ops.push(opSatiri('◎', 'Face ID kur', 'uygulama Face ID ile açılır; maaş açık gelir', '', async function () { var pin = await pinSor('Şifreni gir', 'Face ID, maaş şifresini cihazda saklar'); if (!pin) return; try { await gizliAcPinle(pin); await FID.kur(pin); S.faceId = true; S.pin = pin; toast('Face ID kuruldu'); islemlerEkrani(); } catch (e) { toast(hataMetni(e)); } }, 'mavi'));
    if (S.faceId) ops.push(opSatiri('◎', 'Face ID’yi kaldır', 'maaş yeniden maskeli gelir', '', async function () { if (await onayla('Face ID kaldırılsın mı?', 'Uygulama Face ID istemez; maaş satırları şifreyle açılır.', { ad: 'Kaldır' })) { FID.sil(); S.faceId = false; S.g = null; islemlerEkrani(); } }, 'gri'));
    var acil = h('button', { class: 'btn kirmizi o blok', style: { marginTop: '12px' }, onclick: async function () { if (!await onayla('Acil fren', 'Sunucu tüm telefon isteklerini reddeder. Yeniden açmak için sabit>ayar API_KAPALI boşaltılır.', { ad: 'API’yi kapat', tehlike: true })) return; try { await api('apiKapat'); toast('API kapatıldı'); } catch (e) { toast(hataMetni(e)); } } }, 'Acil fren · API’yi kapat');
    // 2.18: mali özet (Müşavir olguları, tavsiye sayısı, harcama) gösterilmez (sahibin kararı); işlenmeyen onay şeridi ve sistem durumu kalır
    var musavir = d.onayBekliyor ? h('div', { class: 'kart' }, h('div', { class: 'ds', style: { borderTop: 0, marginTop: 0, paddingTop: 0 } }, h('span', { class: 'muted' }, 'Cevaplar'), h('b', { class: 'sari' }, 'deftere taşınmayı bekliyor'))) : null;
    kap.replaceChildren(baslik('İşlemler', new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })), h('div', null, [onaySeridi(), musavir, bilgi, durum, h('div', null, ops), acil]), h('div', { class: 'muted sm', style: { margin: '14px 2px 0' } }, 'Uygulama ' + APP_SURUM + (S.son ? ' · son istek ' + S.son.ms + ' ms' : '')));
  }
  /** Nakit/hesap gerçek işlem ekleme (alt sayfa). */
  function ekleSayfasi() {
    altSayfa(async function (sy, kapat) {
      if (!S.ref) { sy.appendChild(yukleniyor()); try { await soruListesiAl('kart', false); } catch (e) { sy.replaceChildren(h('div', { class: 'bos' }, hataMetni(e))); return; } sy.replaceChildren(h('div', { class: 'tut' })); }
      var bugun = S.bugunIso || new Date().toISOString().slice(0, 10), cari = null, proje = '';
      var tutar = h('input', { class: 'alan', type: 'text', inputmode: 'decimal', placeholder: '0,00', style: { fontSize: '30px', fontWeight: '700', minHeight: '64px' }, autocomplete: 'off' }), acik = h('input', { class: 'alan', type: 'text', placeholder: 'Açıklama', maxlength: '120' });
      var tarih = h('input', { class: 'alan', type: 'date', value: bugun });                         // 2.10: yalnız nakit (elden); banka ve kart işlemi belgeden gelir
      var yon = 'gider', yonSeg = h('div', { class: 'seg' }, h('button', { class: 'on', onclick: function () { yon = 'gider'; yonSeg.children[0].className = 'on'; yonSeg.children[1].className = ''; } }, 'Gider'), h('button', { onclick: function () { yon = 'gelir'; yonSeg.children[1].className = 'on'; yonSeg.children[0].className = ''; } }, 'Gelir'));
      var cariBtn = h('button', { class: 'btn o blok', onclick: async function () { var c = await cariSec(null); if (c) { cari = c; cariBtn.textContent = c.cari + (c.etiket.filter(String).length ? ' · ' + c.etiket.filter(String).join(' / ') : ''); } } }, 'Cari seç');
      async function kaydet(zorla) {
        if (!cari) return toast('Önce cari seç');
        try { var r = await api('ekle', { tarih: tarih.value, tutar: tutar.value, yon: yon, aciklama: acik.value, cari: cari.cari, etiket: cari.etiket, proje: proje || undefined, zorla: !!zorla });
          if (r.tekrar) { if (await onayla('Aynı satır var', 'Aynı tarih, tutar ve açıklama deftere yazılmış. Yine de eklensin mi?', { ad: 'Yine de ekle' })) return kaydet(true); return; }
          toast('Eklendi: ' + r.ozet); kapat(); onbBayat(); } catch (e) { toast(hataMetni(e)); }
      }
      sy.append(h('div', { class: 'b18' }, 'Nakit harcama ekle'), yonSeg, h('label', { class: 'et' }, 'Tutar (₺)'), tutar, h('label', { class: 'et' }, 'Açıklama'), acik, h('label', { class: 'et' }, 'Tarih'), tarih, h('div', { class: 'muted sm', style: { margin: '2px 0 10px' } }, 'Banka ve kart işlemleri belgeden gelir; burada yalnız elden ödeme.'), cariBtn, projeCipleri(function () { return proje; }, function (v) { proje = v; }), h('button', { class: 'btn blok', style: { marginTop: '10px' }, onclick: function () { kaydet(false); } }, 'Deftere yaz'));
    });
  }

  // ---------------------------------------------------------------- gezinti, kilit, kurulum
  // ---------------------------------------------------------------- 2.20: Pano (Bugün, Nereye; pano.js) ve kurum kipi
  var PANO = null, DEPO_KURUM = 'mizansk.kurum';
  function pano() {
    if (!PANO) PANO = window.MizanPano({ h: h, S: S, api: api, Depo: function () { return Depo; }, ekranHazir: ekranHazir, yukleniyor: yukleniyor, toast: toast, hataMetni: hataMetni,
      tazeIsaret: tazeIsaret, gizliAc: gizliAc, git: git, ic: ic, kilitle: function () { kurumKilit(); }, isDugme: isDugme });
    return PANO;
  }
  function kurumMu() { return !!(S.cfg && S.cfg.okur); }
  function panoEkrani(ad) { return !!ad && !!window.MizanPano && pano().raporVar(ad); }   // 2.21: Bugün, Nereye ve bütün rapor ekranları
  function genisMi() { return !!(window.matchMedia && window.matchMedia('(min-width:1100px)').matches); }

  // ---------------------------------------------------------------- 2.22: telefonda rapor odaklı düzen
  // Telefon (<1100 px) raporla açılır; grubun ekranları başlığın altında sekme (pano.js ustKur).
  // 2.25 (sahip 16.12): alt çubuk şelalenin kademeleri: Şelale · Gelir · Arınma · Vecibe · Masraf · Hasene · Mali · Mülk · Diğer; her biri kendi kademe renginde,
  // dokuz düğme sığmadığı için çubuk yana kayar. Sorular, Öneriler, İşlemler Diğer'in sekmesi ve başlıktaki İşler düğmesinde. Bilgisayarın yan menüsü aynı sıra ve renkte.
  var ACILIS = 'selale', IS_ADI = { soru: 'Sorular', oneri: 'Öneriler', islem: 'İşlemler' };
  function isSayi() { return (S.sayilar || {}).soru || 0; }
  function isDugme() {
    if (kurumMu()) return null; var n = isSayi();
    return h('button', { class: 'pn-btn pn-is', 'aria-label': 'İşler' + (n ? ', ' + n + ' soru bekliyor' : ''), onclick: isMenu }, ic('isler', 20), h('span', { class: 'pn-is-r', style: { display: n ? '' : 'none' } }, String(n || '')));
  }
  function isMenu() {
    var ort = h('div', { class: 'pn-ort pn-ort-alt' }), s = S.sayilar || {};
    function kapat() { ort.remove(); document.removeEventListener('keydown', esc); }
    function esc(e) { if (e.key === 'Escape') kapat(); }
    function oge(ad, alt, n) { return h('button', { class: 'pn-is-i', 'data-ad': ad, onclick: function () { kapat(); git(ad); } }, h('span', { class: 'ikk' }, ic(ad, 22)), h('span', { class: 'pn-is-m' }, h('b', null, IS_ADI[ad]), h('span', null, alt)), n ? h('span', { class: 'pn-is-r' }, String(n)) : null); }
    ort.addEventListener('click', function (e) { if (e.target === ort) kapat(); }); document.addEventListener('keydown', esc);
    var kutu = h('div', { class: 'pn-alt-sayfa', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'İşler' }, h('div', { class: 'pn-alt-tut' }),
      h('div', { class: 'pn-alt-bas' }, h('b', null, 'İşler'), h('button', { class: 'pn-btn', onclick: kapat }, 'Kapat')),
      oge('soru', 'Onay bekleyen hareketler', s.soru), oge('oneri', 'Toplu onay ve kendiliğinden yapılanlar', s.kontrol), oge('islem', 'Sistem durumu, kurum anahtarı, ayarlar', 0));
    ort.appendChild(kutu); document.body.appendChild(ort); kutu.querySelector('.pn-is-i').focus();
  }
  var EKRANLAR = { soru: function () { return sorularEkrani(); }, oneri: function () { return onerilerEkrani(); }, islem: islemlerEkrani };   // 2.10: Yapıştır kalktı (yeni defterde karşılığı yok)
  function kurumGecer(ad) { return panoEkrani(ad); }                                                  // kurumda yalnız raporlar
  function yenile() { S.altEkran = null; if (kurumMu() && !kurumGecer(S.ekran)) S.ekran = ACILIS; if (panoEkrani(S.ekran)) return pano().ekran(S.ekran); return (EKRANLAR[S.ekran] || EKRANLAR.soru)(); }   // 2.21: rapor ekranları pano.js'ten
  /** Yan menüde ekranın düğmesi, alt çubukta grubunun düğmesi yanar (İşler ekranlarında Diğer); yanan düğme yana kayan çubukta ortaya gelir. Rapor ekranında kabuk genişler. */
  function navIsaret() {
    var ad = S.ekran, g = pano().grupBul(ad), alt = g ? g[0] : null;
    document.querySelectorAll('.nav button.nav-k').forEach(function (b) { var on = b.dataset.k === ad; b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'page' : 'false'); });   // 2.39
    document.querySelectorAll('.nav button:not(.nav-k)').forEach(function (b) { var on = b.dataset.g ? b.dataset.g === alt : b.dataset.ad === ad; b.classList.toggle('on', on); if (b.dataset.g) b.setAttribute('aria-current', on ? 'page' : 'false'); });
    var on = document.querySelector('.nav button.nav-g.on'), nv = on && on.parentNode;
    if (on && nv.scrollWidth > nv.clientWidth + 2) { var r = on.getBoundingClientRect(), n = nv.getBoundingClientRect(); nv.scrollLeft += (r.left + r.width / 2) - (n.left + n.width / 2); }
    app.classList.toggle('pn-mod', panoEkrani(ad));
  }
  function git(ad) {
    if (kurumMu() && !kurumGecer(ad)) ad = ACILIS;
    var once = S.ekran; S.ekran = ad;
    var g = panoEkrani(ad) ? pano().grupBul(ad) : null; if (g && !pano().ayrinti(ad)) { S.grupSon = S.grupSon || {}; S.grupSon[g[0]] = ad; }   // grup düğmesi son açılan ekrana döner (2.30: cari ayrıntısına değil)
    if (PANO && panoEkrani(once) && !panoEkrani(ad)) PANO.birak();
    navIsaret(); return yenile();
  }
  // ---------------------------------------------------------------- 2.24: telefonda yana kaydırınca sonraki / önceki rapor
  // Sıra menünün sırası (grup bitince sonraki grubun ilki); ilk ve son ekranda durur. Yana kayan tablo, grafik ve yazı alanında başlayan dokunuş
  // bugünkü gibi o öğeye kalır; aşağı yukarı kaydırma etkilenmez. Bilgisayarda (≥1100 px) ve İşler ekranlarında yok.
  var KAYDIR_DISI = 'input, textarea, select, .pn-grafik, .pn-dokun';
  function grafikMi(t) { var g = t.closest('svg'); return !!g && g.getBoundingClientRect().width > 64; }   // simge değil, grafik
  function raporSirasi() { var s = []; pano().ekranlar().forEach(function (g) { g[1].forEach(function (x) { if (panoEkrani(x[0])) s.push(x[0]); }); }); return s; }   // İşler ekranları kaydırmayla açılmaz
  function yanaKayar(el, kok) {
    for (; el && el !== kok; el = el.parentElement) {
      if (el.scrollWidth > el.clientWidth + 2) { var o = getComputedStyle(el).overflowX; if (o === 'auto' || o === 'scroll') return true; }
    }
    return false;
  }
  (function kaydirmaKur() {
    var dar = window.matchMedia('(max-width: 1099px)'), az = window.matchMedia('(prefers-reduced-motion: reduce)'), b = null, son = 0;
    function geriKoy(p) { if (!p) return; p.style.transition = 'transform .18s ease, opacity .18s ease'; p.style.transform = ''; p.style.opacity = ''; }
    document.addEventListener('touchstart', function (e) {
      b = null;
      if (e.touches.length !== 1 || !dar.matches || S.kilitli || S.altEkran || !panoEkrani(S.ekran)) return;
      var kap = document.getElementById('ek'), t = e.target, x = e.touches[0].clientX;
      if (!kap || !kap.contains(t) || t.closest(KAYDIR_DISI) || grafikMi(t) || yanaKayar(t, kap)) return;
      if (x < 16 || x > window.innerWidth - 16) return;                                          // ekranın kenarı iOS'un
      b = { x: x, y: e.touches[0].clientY, t: Date.now(), yon: null, dx: 0, p: kap.firstElementChild };
    }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      if (!b || b.yon === 'y' || e.touches.length !== 1) return;
      var dx = e.touches[0].clientX - b.x, dy = e.touches[0].clientY - b.y;
      if (!b.yon) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        b.yon = Math.abs(dx) > Math.abs(dy) * 1.5 ? 'x' : 'y'; if (b.yon === 'y') return;
        b.L = raporSirasi(); b.i = b.L.indexOf(S.ekran);
      }
      b.dx = dx; if (!b.p || az.matches) return;
      var gider = b.i >= 0 ? (dx < 0 ? b.i < b.L.length - 1 : b.i > 0) : pano().ayrinti(S.ekran) && dx > 0;   // yoksa yaylanır; 2.30: ayrıntıda sağa kaydırma geri
      b.p.style.transition = 'none'; b.p.style.transform = 'translateX(' + (gider ? dx : dx / 4) + 'px)';
      b.p.style.opacity = gider ? String(Math.max(0.4, 1 - Math.abs(dx) / 500)) : '';
    }, { passive: true });
    function birak(iptal) {
      var k = b; b = null; if (!k || k.yon !== 'x') return;
      son = Date.now();                                                                           // parmağın altındaki düğme tıklanmış sayılmasın
      var dx = k.dx, hiz = Math.abs(dx) / Math.max(1, Date.now() - k.t), yon = dx < 0 ? 1 : -1, j = k.i + yon;
      var yeter = Math.abs(dx) > 80 || (Math.abs(dx) > 40 && hiz > 0.5);
      if (!iptal && k.i < 0 && dx > 0 && yeter && pano().ayrinti(S.ekran)) { geriKoy(k.p); return pano().geri(); }   // 2.30: cari ayrıntısından geldiği ekrana
      if (iptal || k.i < 0 || j < 0 || j >= k.L.length || !yeter) return geriKoy(k.p);
      var hedef = k.L[j];
      function ac() {
        git(hedef); if (az.matches) return;
        var y = document.getElementById('ek'), n = y && y.firstElementChild; if (!n) return;
        n.style.transition = 'none'; n.style.transform = 'translateX(' + (yon * 48) + 'px)'; n.style.opacity = '0'; n.getBoundingClientRect();
        n.style.transition = 'transform .2s ease-out, opacity .2s ease-out'; n.style.transform = ''; n.style.opacity = '';
      }
      if (!k.p || az.matches) return ac();
      k.p.style.transition = 'transform .14s ease-in, opacity .14s ease-in'; k.p.style.transform = 'translateX(' + (-yon * window.innerWidth * 0.5) + 'px)'; k.p.style.opacity = '0';
      setTimeout(ac, 140);
    }
    document.addEventListener('touchend', function () { birak(false); }, { passive: true });
    document.addEventListener('touchcancel', function () { birak(true); }, { passive: true });
    document.addEventListener('click', function (e) { if (Date.now() - son < 400 && e.target.closest && e.target.closest('#ek')) { e.stopPropagation(); e.preventDefault(); } }, true);
  })();
  function rozetleriCiz() {
    var s = S.sayilar || {}, n = isSayi();
    [['soru', s.soru], ['oneri', s.kontrol]].forEach(function (p) { var b = document.querySelector('.nav button[data-ad=' + p[0] + '] .rozet'); if (!b) return; b.textContent = p[1] || ''; b.style.display = p[1] ? '' : 'none'; });
    document.querySelectorAll('.pn-is .pn-is-r').forEach(function (r) { r.textContent = n || ''; r.style.display = n ? '' : 'none'; r.parentNode.setAttribute('aria-label', 'İşler' + (n ? ', ' + n + ' soru bekliyor' : '')); });
  }
  async function uygulamaKur() {
    var kurum = kurumMu();
    if (!S.ilkEkran) { S.ilkEkran = true; if (!panoEkrani(S.ekran)) S.ekran = ACILIS; }       // 2.22: telefonda da bilgisayarda da Şelale ile açılır
    if (kurum && !kurumGecer(S.ekran)) S.ekran = ACILIS;
    if (!kurum) {                                                                                // 2.20: kurum kipinde cihazda kopya yok, öteki ekranlar yok
      try { await yerelYukle(); } catch (e) { /* kopya yoksa ekranlar sunucudan */ }             // 2.18: son veriyle anında açılış
      try { await pano().kopyaYukle(); } catch (e) { /* Pano kopyası yoksa sunucudan */ }
      apiOnb('durum', {}, 120000).catch(function () { /* ekran kendi hatasını gösterir */ });   // 2.17: sorularla aynı anda (ikinci istek yoldakini bekler)
      setTimeout(ondenIste, 2500);                                                               // 2.18: Öneriler ve haftalık onay önden (sayfa geçişi beklemez)
    }
    function dugme(x) {                                                                          // bilgisayarın yan menüsü (telefonda gizli)
      return h('button', { 'data-ad': x[0], class: S.ekran === x[0] ? 'on' : '', onclick: function () { git(x[0]); } }, h('span', { class: 'ikk' }, h('span', { class: 'rozet', style: { display: 'none' } })), h('span', { class: 'nav-ad' }, x[1]));
    }
    function no(g) { return g[2] ? h('span', { class: 'nav-no', 'aria-hidden': 'true' }, String(g[2])) : null; }                 // kademe numarası, kendi renginde
    function altDugme(g) {                                                                       // 2.25: telefonun alt çubuğu, kademe kademe (bilgisayarda gizli)
      return h('button', { 'data-g': g[0], class: 'nav-g' + (g[2] ? ' kr kr' + g[2] : ''), onclick: function () { git((S.grupSon && S.grupSon[g[0]]) || g[1][0][0]); } },
        h('span', { class: 'ikk' }, no(g) || ic(g[0] === 'Şelale' ? 'selale' : 'tumu', 24)), h('span', { class: 'nav-ad' }, g[0]));
    }
    function hizliDugme(x) {                                                                     // 2.39 (sahip 30.12): Portföy ve Masraf, telefonda alt çubuğun solunda sabit, bilgisayarda yan menünün başında
      return h('button', { 'data-k': x[0], class: 'nav-k', 'aria-label': x[1] + ' (hızlı erişim)', onclick: function () { pano().hizliHazirla(x[0]); git(x[0]); } },
        h('span', { class: 'ikk' }, ic(x[2], 24)), h('span', { class: 'nav-ad' }, x[1]));
    }
    var HZ = pano().hizli(), hizli = HZ.length ? h('div', { class: 'nav-hz', role: 'group', 'aria-label': 'Hızlı erişim' }, h('div', { class: 'nav-grup nav-hz-bas' }, 'Hızlı erişim'), HZ.map(hizliDugme)) : null;
    var L = pano().ekranlar(), gruplar = L.map(function (g) { return [h('div', { class: 'nav-grup' + (g[2] ? ' kr kr' + g[2] : '') }, no(g), g[0])].concat(g[1].map(dugme)); });
    app.replaceChildren(h('div', { class: 'ekran', id: 'ek' }), h('nav', { class: 'nav' + (kurum ? ' nav-kurum' : ''), 'aria-label': 'Menü' }, hizli, L.map(altDugme), gruplar));
    navIsaret(); yenile();
    if (!kurum) kurumIstekBak();                                                                 // 2.21: iş bilgisayarı maaşlı görünüm istedi mi
  }
  // ---------------------------------------------------------------- 2.21 (K-463): iş bilgisayarının maaşlı görünüm isteği telefonda onaylanır
  // İş bilgisayarı ister, kod gösterir; telefonda aynı kod çıkar, Face ID (yoksa şifre) ile onaylanır. İzin 15 dk; "Şimdi kapat" hemen bitirir.
  var KI = { zam: null, son: null };
  function kurumIstekBak() {
    if (kurumMu() || !S.cfg || S.kilitli || document.hidden) return;
    if (KI.zam) { clearTimeout(KI.zam); KI.zam = null; }
    api('kurumOnay', { is: 'durum' }).then(kurumIstekCiz, function () { /* sunucu eskiyse ya da ağ yoksa sessiz */ }).then(function () {
      if (KI.zam) clearTimeout(KI.zam);
      KI.zam = setTimeout(kurumIstekBak, KI.son && KI.son.istek ? 8000 : 30000);
    });
  }
  async function kurumIzinAl(yeniden) {
    if (S.faceId) { try { await FID.ac(); return true; } catch (e) { toast('Face ID doğrulanmadı'); return false; } }
    if (!yeniden && S.g && S.g.e > Date.now()) return true;
    var pin = await pinSor('Şifreni gir', 'İş bilgisayarında maaşlı görünüm 15 dakika açılır'); if (!pin) return false;
    try { await gizliAcPinle(pin); return true; } catch (e) { toast(hataMetni(e)); return false; }
  }
  async function kurumIzinIs(is, id) {
    if (!await kurumIzinAl(is === 'onayla')) return;                                           // onayda her seferinde Face ID ya da şifre
    try { var d = await api('kurumOnay', { is: is, id: id }); kurumIstekCiz(d); toast(is === 'onayla' ? 'İş bilgisayarına 15 dakika izin verildi' : is === 'reddet' ? 'İstek reddedildi' : 'İş bilgisayarında maaş kapatıldı'); }
    catch (e) { toast(e.kod === 'istek_yok' ? 'İstek artık geçerli değil' : hataMetni(e)); kurumIstekBak(); }
  }
  function kurumIstekCiz(d) {
    KI.son = d || null; var el = document.getElementById('kurum-istek');
    if (!d || (!d.istek && !d.acik) || S.kilitli) { if (el) el.remove(); return; }
    var yeni = d.istek
      ? h('div', { id: 'kurum-istek', class: 'ki', role: 'alertdialog', 'aria-label': 'İş bilgisayarı maaşlı görünüm istiyor' },
        h('div', { class: 'ki-m' }, h('b', null, 'İş bilgisayarı maaşlı görünüm istiyor'), h('span', null, 'Ekranda ', h('b', { class: 'ki-kod' }, String(d.istek.kod)), ' yazıyorsa onayla. 15 dakika açık kalır; o bilgisayara hiçbir şey yazılmaz.')),
        h('div', { class: 'ki-b' }, h('button', { class: 'btn', onclick: function () { kurumIzinIs('onayla', d.istek.id); } }, S.faceId ? 'Face ID ile onayla' : 'Şifreyle onayla'), h('button', { class: 'btn g', onclick: function () { kurumIzinIs('reddet', d.istek.id); } }, 'Reddet')))
      : h('div', { id: 'kurum-istek', class: 'ki ki-acik', role: 'status' }, h('span', { class: 'ki-m' }, 'İş bilgisayarında maaş açık · ' + Math.max(1, Math.round(d.acik.kalan / 60)) + ' dk'), h('button', { class: 'btn g', onclick: function () { kurumIzinIs('kapat'); } }, 'Şimdi kapat'));
    if (el) el.replaceWith(yeni); else document.body.appendChild(yeni);
  }
  /** 2.20: kurum bilgisayarı için yalnız okuyan anahtar (yalnız Pano; maaşı ele veren rakam gelmez; cihazda kopya yok). Kurma ve silme şifre izni ister; anahtar bir kez gösterilir. */
  function okurSayfasi() {
    altSayfa(function (sy, kapat) {
      var govde = h('div', null, yukleniyor());
      sy.append(h('div', { class: 'b18' }, 'Kurum bilgisayarı anahtarı'), h('div', { class: 'muted sm', style: { margin: '4px 0 12px' } }, 'Kurum bilgisayarında yalnız Pano açılır ve okunur: maaşı ele veren rakamlar yalnız sen telefondan onaylarsan 15 dakikalığına gelir, bilgisayarda veri saklanmaz, her açılışta senin koyduğun şifre sorulur. Bu anahtar telefonun anahtarı değildir; silince kurumdaki erişim hemen biter.'), govde);
      async function izinAl() { return !!S.pin || await gizliAc(); }
      function kopya(metin, ad) { if (!navigator.clipboard) return toast('Kopyalanamadı: elle seç'); navigator.clipboard.writeText(metin).then(function () { toast(ad + ' kopyalandı'); }, function () { toast('Kopyalanamadı: elle seç'); }); }
      function goster(anahtar) {
        var alan = h('input', { class: 'alan', type: 'text', readonly: true, value: anahtar, autocomplete: 'off', style: { fontFamily: 'ui-monospace,SFMono-Regular,Menlo,monospace', fontSize: '15px' } });
        govde.replaceChildren(h('div', { class: 'muted sm', style: { margin: '0 0 6px' } }, 'Anahtar yalnız şimdi görünür. Kurum bilgisayarında Cep adresini aç, “Kurum bilgisayarı için kur”a bas; adresi ve bu anahtarı yapıştır, kendine bir şifre koy.'),
          alan, h('div', { class: 'satir-btn' }, h('button', { class: 'btn o', style: { flex: '1' }, onclick: function () { kopya(anahtar, 'Anahtar'); } }, 'Anahtarı kopyala'), h('button', { class: 'btn o', style: { flex: '1' }, onclick: function () { kopya(S.cfg.url, 'Adres'); } }, 'Adresi kopyala')),
          h('button', { class: 'btn blok', style: { marginTop: '10px' }, onclick: kapat }, 'Tamam'));
      }
      async function ciz() {
        var d; try { d = await api('okurAnahtar', { is: 'durum' }); } catch (e) { govde.replaceChildren(h('div', { class: 'hata' }, hataMetni(e)), h('button', { class: 'btn g blok', onclick: kapat }, 'Kapat')); return; }
        govde.replaceChildren(h('div', { class: 'ds', style: { borderTop: '0', marginTop: '0' } }, h('span', { class: 'muted' }, 'Durum'), h('b', { class: d.var ? 'tp' : 'muted' }, d.var ? 'anahtar kurulu' : 'anahtar yok')),
          h('button', { class: 'btn blok', style: { marginTop: '12px' }, onclick: async function () {
            if (d.var && !await onayla('Yeni anahtar üretilsin mi?', 'Kurumdaki eski anahtar hemen geçersiz olur; kurum bilgisayarında yeniden kurmak gerekir.', { ad: 'Yeni anahtar' })) return;
            if (!await izinAl()) return;
            try { var r = await api('okurAnahtar', { is: 'kur' }); goster(r.anahtar); } catch (e) { toast(hataMetni(e)); }
          } }, d.var ? 'Yeni anahtar üret' : 'Anahtar üret'),
          d.var ? h('button', { class: 'btn kirmizi o blok', style: { marginTop: '8px' }, onclick: async function () {
            if (!await onayla('Anahtar silinsin mi?', 'Kurum bilgisayarındaki Pano erişimi hemen biter.', { ad: 'Sil', tehlike: true })) return;
            if (!await izinAl()) return;
            try { await api('okurAnahtar', { is: 'sil' }); toast('Anahtar silindi'); ciz(); } catch (e) { toast(hataMetni(e)); }
          } }, 'Anahtarı sil') : null,
          h('button', { class: 'btn g blok', style: { marginTop: '8px' }, onclick: kapat }, 'Kapat'));
      }
      ciz();
    });
  }
  /** 2.20: kurum bilgisayarında kurulum: adres + yalnız okuyan anahtar, bu bilgisayar için şifreyle (PBKDF2 + AES-GCM) şifreli; cihaz anahtarı ve Face ID kullanılmaz. */
  function kurumKurulumEkrani(hataMsg) {
    var url = h('input', { class: 'alan', type: 'url', placeholder: 'https://script.google.com/macros/s/…/exec', autocomplete: 'off', autocapitalize: 'off' }), token = h('input', { class: 'alan', type: 'password', placeholder: 'Kurum anahtarı (Cep › İşlemler)', autocomplete: 'off' });
    var sf = h('input', { class: 'alan', type: 'password', placeholder: 'Şifre (en az 8 karakter)', autocomplete: 'new-password' }), sf2 = h('input', { class: 'alan', type: 'password', placeholder: 'Şifre tekrar', autocomplete: 'new-password' });
    var hata = h('div', { class: 'hata' }, hataMsg || ''), dugme = h('button', { class: 'btn blok' }, 'Kur');
    dugme.onclick = async function () {
      hata.textContent = '';
      var u = url.value.trim(), t = token.value.trim(), p = sf.value;
      if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(u)) { hata.textContent = 'Adres biçimi: https://script.google.com/macros/s/…/exec'; return; }
      if (!/^[0-9a-f]{64}$/.test(t)) { hata.textContent = 'Anahtar 64 haneli onaltılık olmalı'; return; }
      if (p.length < 8 || p !== sf2.value) { hata.textContent = 'Şifre en az 8 karakter ve iki giriş aynı olmalı'; return; }
      dugme.disabled = true; dugme.textContent = 'Bağlanıyor…';
      try {
        S.cfg = { url: u, token: t, okur: true };
        await api('ping');
        localStorage.setItem(DEPO_KURUM, JSON.stringify(await MC.sifrele(p, { url: u, token: t })));
        S.ekran = ACILIS; S.kilitli = false; S.sonEtkin = Date.now(); uygulamaKur();
      } catch (e) { S.cfg = null; hata.textContent = hataMetni(e); dugme.disabled = false; dugme.textContent = 'Kur'; }
    };
    app.replaceChildren(h('div', { class: 'giris' }, h('img', { class: 'logo', src: 'icon.svg', alt: '' }), h('h1', null, 'Kurum bilgisayarı'),
      h('div', { class: 'muted', style: { margin: '6px 0 18px' } }, 'Yalnız Pano açılır ve okunur; maaşı ele veren rakamlar yalnız telefondan onayla (15 dakika) gelir. Adres ve anahtar bu bilgisayarda yalnız senin şifrenle şifreli durur, rapor verisi saklanmaz; her açılışta şifre sorulur.'),
      h('label', { class: 'et' }, 'Adres'), url, h('label', { class: 'et' }, 'Kurum anahtarı'), token, h('label', { class: 'et' }, 'Bu bilgisayar için şifre'), sf, sf2, hata, dugme,
      h('button', { class: 'btn g blok', style: { marginTop: '8px' }, onclick: function () { kurulumEkrani(); } }, 'Geri')));
  }
  /** 2.20: kurum kipi kilidi: bellekteki adres, anahtar ve Pano verisi bırakılır; açmak için bu bilgisayarın şifresi. Yanlış şifrede artan bekleme. */
  function kurumKilit(hataMsg) {
    S.kilitli = true; S.cfg = null; S.kurumG = null; if (PANO) PANO.temizle();
    document.querySelectorAll('.pn-ort, .pn-ip, .ort').forEach(function (e) { e.remove(); }); document.body.classList.remove('pn-cek-acik');
    var sf = h('input', { class: 'alan', type: 'password', placeholder: 'Şifre', autocomplete: 'current-password' }), hata = h('div', { class: 'hata' }, hataMsg || ''), dugme = h('button', { class: 'btn blok' }, 'Aç');
    async function ac() {
      var kayit = null; try { kayit = JSON.parse(localStorage.getItem(DEPO_KURUM) || 'null'); } catch (e) { kayit = null; }
      if (!kayit) return location.reload();
      if (S.kurumBekle && Date.now() < S.kurumBekle) { hata.textContent = 'Biraz bekle: ' + Math.ceil((S.kurumBekle - Date.now()) / 1000) + ' sn'; return; }
      dugme.disabled = true; dugme.textContent = 'Açılıyor…';
      try {
        var c = await MC.coz(sf.value, kayit);
        S.kurumYanlis = 0; S.cfg = { url: c.url, token: c.token, okur: true }; S.kilitli = false; S.sonEtkin = Date.now(); if (!panoEkrani(S.ekran)) S.ekran = ACILIS; uygulamaKur();
      } catch (e) {
        S.kurumYanlis = (S.kurumYanlis || 0) + 1; S.kurumBekle = Date.now() + Math.min(60000, 2000 * S.kurumYanlis);
        sf.value = ''; hata.textContent = 'Şifre yanlış'; dugme.disabled = false; dugme.textContent = 'Aç';
      }
    }
    dugme.onclick = ac; sf.addEventListener('keydown', function (e) { if (e.key === 'Enter') ac(); });
    app.replaceChildren(h('div', { class: 'giris kilit' }, h('img', { class: 'logo', src: 'icon.svg', alt: '' }), h('h1', null, 'MizanSK Pano'),
      h('div', { class: 'muted', style: { textAlign: 'center', margin: '6px 0 14px' } }, 'Kurum kipi: yalnız okunur, maaş kapalı, veriler bu bilgisayarda saklanmaz.'), sf, hata, dugme,
      h('button', { class: 'btn g blok', style: { marginTop: '8px' }, onclick: async function () { if (await onayla('Bu bilgisayardaki kayıt silinsin mi?', 'Adres ve anahtar bu bilgisayardan silinir; yeniden kurmak için anahtar gerekir.', { ad: 'Sil', tehlike: true })) { localStorage.removeItem(DEPO_KURUM); location.reload(); } } }, 'Bu bilgisayardaki kaydı sil')));
    setTimeout(function () { sf.focus(); }, 50);
  }
  /** 2.18: açılıştan sonra öteki ekranların verisi arkada istenir (ilk ekranın isteğinden sonra). */
  function ondenIste() {
    if (!S.cfg || S.kilitli) return;
    var k = S.onb.kontrol; if (!k || k.bayat || Date.now() - k.t > 60000) arkaTazele('kontrol', function () { if (S.ekran === 'oneri' && !S.altEkran && (S.oneriSekme || 'kontrol') === 'kontrol') onerilerEkrani(); });
    var hs = S.haftaSon; if (!hs || Date.now() - hs.t > 60000) haftaTazele(hs ? hs.r : null);
  }
  /** 2.11: Face ID ile açar. oto: düğmeye basmadan (açılışta ya da geri dönüşte) denenir; iOS izin vermezse ya da kullanıcı vazgeçerse kilit ekranı düğmesiyle kalır, hata yazılmaz. */
  async function faceAc(oto) {
    if (S.fidSuruyor) return;
    S.fidSuruyor = true;
    try { await FID.ac(); S.kilitli = false; S.faceId = true; uygulamaKur(); }
    catch (e) { if (!oto) kilitEkrani('Açılamadı: ' + (e.message || e)); }
    finally { S.fidSuruyor = false; }
  }
  function kilitEkrani(hata) {
    S.kilitli = true; kurumIstekCiz(null);
    app.replaceChildren(h('div', { class: 'giris kilit' }, h('img', { class: 'logo', src: 'icon.svg', alt: '' }), h('h1', null, 'MizanSK'), ic('yuz', 64),
      h('div', { class: 'muted', style: { textAlign: 'center', margin: '10px 0 18px' } }, 'Face ID ile açılır. Şifre ekranı yok; Face ID tanımazsa iOS kendi cihaz kodunu ister.'),
      hata ? h('div', { class: 'hata' }, hata) : null,
      h('button', { class: 'btn blok', onclick: function () { faceAc(false); } }, 'Face ID ile aç'),
      h('button', { class: 'btn g blok', style: { marginTop: '8px' }, onclick: async function () { if (await onayla('Face ID kaldırılsın mı?', 'Uygulama şifresiz açılır; maaş satırları maskeli gelir, şifreyle açılır.', { ad: 'Kaldır' })) { FID.sil(); S.faceId = false; S.kilitli = false; uygulamaKur(); } } }, 'Face ID’yi kaldır')));
  }
  function kurulumEkrani(hataMsg) {
    var url = h('input', { class: 'alan', type: 'url', placeholder: 'https://script.google.com/macros/s/…/exec', autocomplete: 'off', autocapitalize: 'off' }), token = h('input', { class: 'alan', type: 'password', placeholder: 'Anahtar (apiKurulum çıktısı)', autocomplete: 'off' });
    var pin = h('input', { class: 'alan', type: 'password', inputmode: 'numeric', placeholder: 'Maaş şifresi (en az 8 rakam)', autocomplete: 'off' }), pin2 = h('input', { class: 'alan', type: 'password', inputmode: 'numeric', placeholder: 'Şifre tekrar', autocomplete: 'off' }), hata = h('div', { class: 'hata' }, hataMsg || ''), dugme = h('button', { class: 'btn blok' }, 'Kur');
    dugme.onclick = async function () {
      hata.textContent = '';
      var u = url.value.trim(), t = token.value.trim(), p = pin.value.trim();
      if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(u)) { hata.textContent = 'Adres biçimi: https://script.google.com/macros/s/…/exec'; return; }
      if (!/^[0-9a-f]{64}$/.test(t)) { hata.textContent = 'Anahtar 64 haneli onaltılık olmalı'; return; }
      if (!/^\d{8,16}$/.test(p) || p !== pin2.value.trim()) { hata.textContent = 'Şifre en az 8 rakam ve iki giriş aynı olmalı'; return; }
      dugme.disabled = true; dugme.textContent = 'Bağlanıyor…';
      try {
        S.cfg = { url: u, token: t };
        await api('ping');
        try { await api('pinKur', { pin: p }); } catch (e) { if (e.kod !== 'pin_var') throw e; }
        await Depo.yaz(S.cfg);
        S.ekran = 'soru';
        if (await FID.varMi()) {
          if (await onayla('Face ID kurulsun mu?', 'Uygulama Face ID ile açılır; maaş satırları açık görünür. Şifre cihazda Face ID anahtarıyla saklanır.', { ad: 'Face ID kur' })) {
            try { await gizliAcPinle(p); await FID.kur(p); S.faceId = true; S.pin = p; toast('Face ID kuruldu'); } catch (e) { toast('Face ID kurulamadı: ' + (e.message || e)); }
          }
        }
        uygulamaKur();
      } catch (e) { S.cfg = null; hata.textContent = hataMetni(e); dugme.disabled = false; dugme.textContent = 'Kur'; }
    };
    app.replaceChildren(h('div', { class: 'giris' }, h('img', { class: 'logo', src: 'icon.svg', alt: '' }), h('h1', null, 'MizanSK'), h('div', { class: 'muted', style: { margin: '6px 0 18px' } }, 'Web uygulaması adresi ve anahtar Apps Script’ten (apiKurulum). Şifre yalnız maaş satırını açmak için; Face ID varsa şifre sorulmaz.'),
      h('label', { class: 'et' }, 'Adres'), url, h('label', { class: 'et' }, 'Anahtar'), token, h('label', { class: 'et' }, 'Maaş şifresi'), pin, pin2, hata, dugme,
      h('button', { class: 'btn g blok', style: { marginTop: '8px' }, onclick: function () { kurumKurulumEkrani(); } }, 'Kurum bilgisayarı için kur (yalnız Pano)')));   // 2.20
  }

  // ---------------------------------------------------------------- cihaz deposu: adres+anahtar, cihaza bağlı AES anahtarıyla (IndexedDB, dışa aktarılamaz) şifreli
  var Depo = {
    db: function () {
      return new Promise(function (coz, red) { var r = indexedDB.open('mizansk', 1); r.onupgradeneeded = function () { r.result.createObjectStore('k'); }; r.onsuccess = function () { coz(r.result); }; r.onerror = function () { red(r.error); }; });
    },
    async anahtar(olustur) {
      var db = await this.db(), tx = db.transaction('k', olustur ? 'readwrite' : 'readonly'), st = tx.objectStore('k');
      var k = await new Promise(function (coz, red) { var g = st.get('cihaz'); g.onsuccess = function () { coz(g.result || null); }; g.onerror = function () { red(g.error); }; });
      if (!k && olustur) { k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); await new Promise(function (coz, red) { var p = st.put(k, 'cihaz'); p.onsuccess = coz; p.onerror = function () { red(p.error); }; }); }
      return k;
    },
    async yaz(cfg) {
      var k = await this.anahtar(true), iv = crypto.getRandomValues(new Uint8Array(12)), ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, new TextEncoder().encode(JSON.stringify(cfg)));
      localStorage.setItem(DEPO, JSON.stringify({ v: 2, iv: MC.b64(iv), ct: MC.b64(ct) }));
    },
    async oku() {
      var ham = localStorage.getItem(DEPO); if (!ham) return null;
      var k = await this.anahtar(false); if (!k) return null;
      var j = JSON.parse(ham); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: MC.unb64(j.iv) }, k, MC.unb64(j.ct))));
    },
    sil: function () { localStorage.removeItem(DEPO); localStorage.removeItem(DEPO_FID); this.ozelSil().catch(function () { /* yok */ }); },
    /** 2.18: cihaz anahtarıyla şifreli kayıt (IndexedDB 'k' deposu, 'onb:*' anahtarları). */
    async ozelYaz(ad, nesne) {
      var k = await this.anahtar(false); if (!k) return;
      var iv = crypto.getRandomValues(new Uint8Array(12)), ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, new TextEncoder().encode(JSON.stringify(nesne))), db = await this.db();
      await new Promise(function (coz, red) { var tx = db.transaction('k', 'readwrite'), p = tx.objectStore('k').put({ iv: iv, ct: ct }, ad); p.onsuccess = function () { coz(); }; p.onerror = function () { red(p.error); }; });
    },
    async ozelOku(ad) {
      var k = await this.anahtar(false); if (!k) return null;
      var db = await this.db(), x = await new Promise(function (coz, red) { var g = db.transaction('k', 'readonly').objectStore('k').get(ad); g.onsuccess = function () { coz(g.result || null); }; g.onerror = function () { red(g.error); }; });
      if (!x || !x.ct) return null;
      return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: x.iv }, k, x.ct)));
    },
    async ozelSil() {
      var db = await this.db();
      await Promise.all(YEREL_ADLAR_.concat(['pano-acik', 'pano-tam']).map(function (a) { return new Promise(function (coz) { var d = db.transaction('k', 'readwrite').objectStore('k').delete('onb:' + a); d.onsuccess = coz; d.onerror = coz; }); }));   // 2.20: Pano kopyaları da
    },
    ozelSilBir: function (ad) { return this.db().then(function (db) { return new Promise(function (coz) { var d = db.transaction('k', 'readwrite').objectStore('k').delete(ad); d.onsuccess = coz; d.onerror = coz; }); }).catch(function () { /* yok */ }); }
  };

  // ---------------------------------------------------------------- boşta kilit: Face ID varsa yeniden Face ID; yoksa maaş izni düşer
  function etkin() { S.sonEtkin = Date.now(); }
  ['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(function (ev) { document.addEventListener(ev, etkin, { passive: true }); });
  setInterval(function () {
    if (!S.cfg || S.kilitli) return;
    var dk = kurumMu() ? 10 : S.ayar.kilitDk;                                                    // 2.20: kurum kipinde 10 dk boşta kalınca kilit (bellek bırakılır)
    if (Date.now() - S.sonEtkin > dk * 60000) { if (kurumMu()) kurumKilit(); else if (S.faceId) kilitEkrani(); else { S.g = null; } S.sonEtkin = Date.now(); }
  }, 15000);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { S.gizlendi = Date.now(); return; }
    if (S.cfg && !S.kilitli && S.gizlendi && Date.now() - S.gizlendi > 300000) { if (kurumMu()) kurumKilit(); else if (S.faceId) { kilitEkrani(); faceAc(true); } else { S.g = null; } }   // 2.20: kurum kipi de kilitlenir   // 2.11: 30 sn yerine 5 dk; dönüşte Face ID kendiliğinden denenir
    S.gizlendi = 0;
    if (S.cfg && !S.kilitli && !kurumMu()) kurumIstekBak();                                      // 2.21: telefon açılınca iş bilgisayarının isteği
  });

  // ---------------------------------------------------------------- 2.22: yeni kabuk arkada inip devreye girince "Yeni sürüm hazır · Yenile"
  // (sw.js yeni sürümü kurup hemen devreye alır; açık sayfa eski dosyalarla sürer, bir yenileme yeni kabuğu açar). Uygulama öne gelince en çok yarım saatte bir yeni sürüm sorulur.
  function surumIzle(reg) {
    var vardi = !!navigator.serviceWorker.controller, son = Date.now();
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (vardi) surumHazir(); vardi = true; });   // ilk kurulumda uyarı yok
    document.addEventListener('visibilitychange', function () { if (!document.hidden && Date.now() - son > 1800000) { son = Date.now(); reg.update().catch(function () { /* çevrimdışı */ }); } });
  }
  function surumHazir() {
    if (document.getElementById('surum')) return;
    document.body.appendChild(h('div', { id: 'surum', class: 'surum', role: 'status' }, h('span', null, 'Yeni sürüm hazır'), h('button', { class: 'btn o', onclick: function () { location.reload(); } }, 'Yenile')));
  }

  // ---------------------------------------------------------------- başlangıç
  (async function basla() {
    if ('serviceWorker' in navigator) { try { surumIzle(await navigator.serviceWorker.register('sw.js')); } catch (e) { /* çevrimdışı kabuk olmadan da çalışır */ } }
    var kurumKayit = null; try { kurumKayit = localStorage.getItem(DEPO_KURUM); } catch (e) { kurumKayit = null; }
    if (kurumKayit) return kurumKilit();                                                         // 2.20: kurum bilgisayarı: her açılışta şifre
    var cfg = null; try { cfg = await Depo.oku(); } catch (e) { cfg = null; }
    if (!cfg) return kurulumEkrani(localStorage.getItem('mizansk.v1') ? 'Eski sürüm kaydı bulundu: adres ve anahtarı yeniden gir (şifre ekranı kalktı).' : '');
    S.cfg = cfg;
    if (FID.kayit()) { S.faceId = true; kilitEkrani(); return faceAc(true); }   // 2.11: açılışta düğmeye basmadan Face ID istenir
    uygulamaKur();
  })();
})();
