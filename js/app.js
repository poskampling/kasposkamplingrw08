/* app.js — router hash, kerangka (sidebar/bottom nav), boot. Kontrak router sesuai gas-scale-turbo2 §4.5. */
var Halaman = {};          // id → { judul, kerangka, muat(q), render(ctx) }
var HST = {};              // state filter per halaman (bertahan saat pindah menu, dibersihkan saat ganti pengguna)

var MENU = {
  beranda: { label: 'Beranda', ikon: 'home' }, setoran: { label: 'Setoran', ikon: 'dompet' }, pengeluaran: { label: 'Pengeluaran', ikon: 'struk' },
  jadwal: { label: 'Jadwal Jaga', ikon: 'kalender', pendek: 'Jadwal' }, rekap: { label: 'Rekap & Laporan', ikon: 'grafik', pendek: 'Rekap' },
  data: { label: 'Warga & Petugas', ikon: 'orang', pendek: 'Data' }, pengaturan: { label: 'Pengaturan', ikon: 'atur' }
};
var NAV_BAWAH = ['beranda', 'setoran', 'pengeluaran', 'jadwal', 'rekap'];
var RUTE_TAMU = ['', 'publik', 'masuk', 'lupa', 'darurat'];
var RUTE_EKSTRA = ['catat', 'ganti-sandi', 'publik'];

var Router = {
  seq: 0, ctx: null, mode: '', uidShell: '', idSekarang: '',
  daftar: function (id, def) { Halaman[id] = def; },
  parse: function () {
    var h = location.hash.replace(/^#\/?/, ''), p = h.split('?'), q = {};
    (p[1] || '').split('&').forEach(function (kv) { if (!kv) return; var a = kv.split('='); q[decodeURIComponent(a[0])] = decodeURIComponent(a[1] || ''); });
    return { id: p[0].replace(/\/$/, ''), q: q };
  },
  boleh: function (id) {
    if (!Sesi.me) return RUTE_TAMU.indexOf(id) > -1;
    var menu = (Sesi.boot && Sesi.boot.menu) || ['beranda'];
    return menu.indexOf(id) > -1 || RUTE_EKSTRA.indexOf(id) > -1;
  },
  tampilkan: function (opsi) {
    opsi = opsi || {};
    var r = this.parse(), id = r.id;
    if (!Sesi.me && RUTE_TAMU.indexOf(id) < 0) { this.simpanTujuan(); id = id ? 'masuk' : ''; }
    if (Sesi.me && (id === '' || id === 'masuk' || id === 'lupa' || id === 'darurat')) id = 'beranda';
    if (Sesi.me && !this.boleh(id)) id = 'beranda';
    if (!Sesi.me && id === '') id = 'publik';
    var def = Halaman[id]; if (!def) { id = Sesi.me ? 'beranda' : 'publik'; def = Halaman[id]; }
    var tujuan = '#/' + id + (location.hash.indexOf('?') > -1 && r.id === id ? location.hash.slice(location.hash.indexOf('?')) : '');
    if (location.hash !== tujuan && (r.id !== id)) { history.replaceState(null, '', tujuan); }
    var polos = RUTE_TAMU.indexOf(id) > -1 && id !== 'publik' || (id === 'publik' && !Sesi.me);
    this.pasangKerangka(polos ? 'polos' : 'app', id);
    this.idSekarang = id;
    document.title = (def.judul ? def.judul + ' · ' : '') + ((Sesi.boot && Sesi.boot.namaRw) || 'KAS RW 08');
    this.render(id, def, r.q, opsi);
  },
  render: function (id, def, q, opsi) {
    var self = this, seq = ++this.seq, isi = document.getElementById('isi'), el = document.createElement('div'), hasMuat = def.muat;
    el.className = 'hal'; el.addEventListener('input', function () { el.dataset.kotor = '1'; });
    var ctx = {
      id: id, q: q, el: el, def: def, nanti: function (fn) { setTimeout(function () { if (seq === self.seq) fn(); }, 0); },
      basi: function () { return seq !== self.seq; },
      on: function (ev, sel, fn) { el.addEventListener(ev, function (e) { var t = e.target.closest(sel); if (t && el.contains(t)) fn(t, e); }); },
      sama: function () { return HST[id] = HST[id] || {}; }
    };
    this.ctx = ctx;
    var timer = null;
    if (!opsi.diam) timer = setTimeout(function () { if (seq === self.seq) { isi.innerHTML = skeleton(def.kerangka); isi.classList.remove('muat-ulang'); } }, 90);
    else isi.classList.add('muat-ulang');
    var scroll = opsi.diam ? window.scrollY : 0;
    Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
      clearTimeout(timer); if (seq !== self.seq) return;
      isi.classList.remove('muat-ulang'); isi.replaceChildren(el);
      if (opsi.diam) { window.scrollTo(0, scroll); el.style.animation = 'none'; } else window.scrollTo(0, 0);
      Shell.tandaiAktif(id); if (def.sesudah) def.sesudah(ctx);
      var f = el.querySelector('[data-fokus]'); if (f && window.innerWidth > 720) f.focus({ preventScroll: true });
    }).catch(function (er) {
      clearTimeout(timer); if (seq !== self.seq) return; isi.classList.remove('muat-ulang');
      if (er && er.code === 'AUTH_REQUIRED') return;
      isi.innerHTML = '<div class="card">' + kosong('awas', 'Data belum bisa dimuat', (er && er.message) || 'Terjadi kesalahan.', '<button class="btn" id="btnCobaLagi">Coba lagi</button>') + '</div>';
      var b = document.getElementById('btnCobaLagi'); if (b) b.onclick = function () { Router.muatUlang(true); };
    });
  },
  /* setelah TULIS: isi lama meredup, bukan dikosongkan */
  muatUlang: function (keras) { var r = this.parse(), id = this.idSekarang, def = Halaman[id]; if (!def) return; if (keras) Data.hapusSemua(); this.render(id, def, r.q, { diam: !keras }); },
  /* data latar berubah → render ulang tanpa kedip, kecuali pengguna sedang mengetik / ada dialog */
  segarkanDiam: debounce(function () {
    var c = Router.ctx; if (!c || Modal.tumpuk.length || (c.el && c.el.dataset.kotor)) return;
    var a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && c.el.contains(a)) return;
    Router.render(c.id, c.def, c.q, { diam: true });
  }, 120),
  simpanTujuan: function () { try { if (/^#\/[a-z0-9-]+(\?[\w=&%.-]*)?$/.test(location.hash)) sessionStorage.setItem('tujuan', location.hash); } catch (e) { } },
  ambilTujuan: function () { try { var t = sessionStorage.getItem('tujuan'); sessionStorage.removeItem('tujuan'); return /^#\/[a-z0-9-]+(\?[\w=&%.-]*)?$/.test(t || '') ? t : ''; } catch (e) { return ''; } },
  pindah: function (id) { location.hash = '#/' + id; },

  /* ---------- Kerangka ---------- */
  pasangKerangka: function (mode, id) {
    var app = document.getElementById('app'), kunci = mode + '|' + (Sesi.me ? Sesi.uid : '') + '|' + (Sesi.boot ? Sesi.boot.menu.join() : '') + '|' + (Sesi.me && Sesi.me.nama);
    if (this.mode === kunci && document.getElementById('isi')) return;
    this.mode = kunci;
    if (mode === 'polos') { app.innerHTML = '<div id="isi"></div>'; return; }
    app.innerHTML = Shell.html(); Shell.pasangEvent();
  }
};

var Shell = {
  html: function () {
    var b = Sesi.boot || {}, menu = b.menu || ['beranda'], me = Sesi.me || {}, nama = b.namaRw || 'KAS RW 08', badge = b.badge || 0;
    var bd = function (m) { return m === (me.peran === 'Admin' ? 'setoran' : 'beranda') && badge ? '<span class="badge" data-badge>' + badge + '</span>' : ''; };
    var side = menu.map(function (m) { return '<a href="#/' + m + '" data-menu="' + m + '">' + ikon(MENU[m].ikon) + '<span>' + MENU[m].label + '</span>' + (m === 'setoran' && me.peran === 'Admin' && badge ? '<span class="badge" data-badge>' + badge + '</span>' : '') + '</a>'; }).join('');
    var bawah = menu.filter(function (m) { return NAV_BAWAH.indexOf(m) > -1; }).map(function (m) { return '<a href="#/' + m + '" data-menu="' + m + '"><span class="pil">' + ikon(MENU[m].ikon) + '</span><span>' + (MENU[m].pendek || MENU[m].label) + '</span>' + (m === 'setoran' && me.peran === 'Admin' && badge ? '<span class="badge" data-badge>' + badge + '</span>' : (m === 'beranda' && me.peran !== 'Admin' && badge ? '<span class="badge" data-badge>' + badge + '</span>' : '')) + '</a>'; }).join('');
    return '<div class="shell login">' +
      '<aside class="sidebar"><div class="brand"><span class="logo">' + ikon('pos') + '</span><div><div class="bnama">' + esc(nama) + '</div><small>Kas pos kamling</small></div></div><nav aria-label="Menu utama">' + side + '</nav>' +
      '<div class="pengguna"><div class="avatar" style="cursor:default">' + esc(inisial(me.nama)) + '</div><div class="grow"><div class="strong truncate">' + esc(me.nama) + '</div><div class="small muted">' + esc(me.peran) + '</div></div><button class="iconbtn" data-keluar aria-label="Keluar">' + ikon('keluar') + '</button></div></aside>' +
      '<div class="main lebar" id="mainWrap"><div class="topbar"><div class="sapa"><div class="small muted">' + tglHari(Sesi.boot ? Sesi.boot.hari : hariIniLokal()) + '</div><h1 id="judulHal">' + esc(nama) + '</h1></div>' +
      '<div class="row" style="position:relative"><a class="iconbtn" href="#/publik" aria-label="Lihat halaman warga" title="Halaman warga">' + ikon('mata') + '</a><div class="avatar" id="btnAvatar" role="button" tabindex="0" aria-label="Menu akun">' + esc(inisial(me.nama)) + '</div></div></div>' +
      '<div id="isi"></div></div><nav class="bottomnav" aria-label="Menu utama">' + bawah + '</nav></div>';
  },
  pasangEvent: function () {
    var av = document.getElementById('btnAvatar'), kel = document.querySelector('[data-keluar]');
    if (kel) kel.onclick = function () { Aplikasi.keluar(); };
    var buka = function (e) {
      e.stopPropagation(); var lama = document.getElementById('dropAkun'); if (lama) { lama.remove(); return; }
      var me = Sesi.me, menu = (Sesi.boot && Sesi.boot.menu) || [], d = document.createElement('div'); d.className = 'dropmenu'; d.id = 'dropAkun';
      var extra = menu.filter(function (m) { return NAV_BAWAH.indexOf(m) < 0; }).map(function (m) { return '<a href="#/' + m + '">' + ikon(MENU[m].ikon) + MENU[m].label + '</a>'; }).join('');
      d.innerHTML = '<div style="padding:8px 12px"><div class="strong">' + esc(me.nama) + '</div><div class="small muted">' + esc(me.email) + '</div></div><div class="sep"></div>' + extra +
        (me.darurat ? '' : '<a href="#/ganti-sandi">' + ikon('gembok') + 'Ganti kata sandi</a>') + '<a href="#/publik">' + ikon('mata') + 'Halaman warga</a><div class="sep"></div><button data-keluar2>' + ikon('keluar') + 'Keluar</button>';
      av.parentNode.appendChild(d);
      d.querySelector('[data-keluar2]').onclick = function () { Aplikasi.keluar(); };
      var tutup = function () { d.remove(); document.removeEventListener('click', tutup); }; setTimeout(function () { document.addEventListener('click', tutup); }, 0);
    };
    av.onclick = buka; av.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') buka(e); };
    // prefetch niat: kursor/jari mendekati menu → ambil data halaman itu sekarang
    var niat = {};
    ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
      document.getElementById('app').addEventListener(ev, function (e) {
        var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a) return;
        var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0], d = Halaman[id];
        if (!d || !d.muat || Date.now() - (niat[id] || 0) < 30000) return;
        niat[id] = Date.now(); Data.prefetch(d.muat({}), true);
      }, { passive: true });
    });
  },
  tandaiAktif: function (id) {
    document.querySelectorAll('[data-menu]').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('data-menu') === id); a.setAttribute('aria-current', a.getAttribute('data-menu') === id ? 'page' : 'false'); });
    var j = document.getElementById('judulHal'), d = Halaman[id];
    if (j && d) j.textContent = d.judul || (Sesi.boot && Sesi.boot.namaRw) || '';
  },
  perbaruiBadge: function () {
    var n = (Sesi.boot && Sesi.boot.badge) || 0;
    document.querySelectorAll('[data-badge]').forEach(function (b) { if (n) b.textContent = n; else b.remove(); });
  }
};

var Aplikasi = {
  /* Masuk: login + boot + data layar awal = 1 panggilan */
  masuk: function (aksi, payload) {
    Data.hapusSemua(); HST = {};
    var muat = (Halaman.beranda.muat || function () { return []; })({});
    return T(aksi, payload, { lengkap: true, sesudah: [['auth.boot', {}]].concat(muat) }).then(function (res) {
      Sesi.simpan(res.data.token, res.data.me);
      var boot = res.sesudah && res.sesudah[0];
      if (boot && boot.ok) { Sesi.terapkanBoot(boot.data); return boot.data; }
      return Sesi.muatBoot();
    }).then(function (b) { Router.mode = ''; Aplikasi.mulaiLatar(); var tj = Router.ambilTujuan(); location.hash = Sesi.me.wajibGanti ? '#/ganti-sandi' : (tj || '#/beranda'); Router.tampilkan(); return b; });
  },
  keluar: function () {
    Sesi.hapus(); HST = {}; Router.mode = ''; location.hash = '#/masuk'; Router.tampilkan();
  },
  mulaiLatar: function () {
    var b = Sesi.boot; if (!b) return;
    API.hangatkan('app');
    var daftar = (b.menu || []).slice(0, 6).reduce(function (a, m) { var d = Halaman[m]; return d && d.muat ? a.concat(d.muat({})) : a; }, []);
    Data.prefetch(daftar);
    this.pantauAdaptif();
  },
  pantauAdaptif: function () {
    if (this._pantau) return; this._pantau = true;
    var terakhirAktif = Date.now(); ['click', 'keydown', 'touchstart', 'scroll'].forEach(function (e) { window.addEventListener(e, function () { terakhirAktif = Date.now(); }, { passive: true }); });
    var tick = function () {
      var diam = Date.now() - terakhirAktif > 120000, tunda = diam ? 180000 : 60000;
      setTimeout(function () {
        if (Sesi.me && document.visibilityState === 'visible' && !Router.ctx.el.dataset.kotor) {
          API.panggil('auth.boot', {}, { diam: true }).then(function (bt) { var lama = Sesi.boot; Sesi.terapkanBoot(bt); if (lama && lama.badge !== bt.badge) { Shell.perbaruiBadge(); if (Router.idSekarang === 'beranda' || Router.idSekarang === 'setoran') { Data.c = {}; Router.segarkanDiam(); } } }).catch(function () { });
        }
        tick();
      }, tunda);
    };
    tick();
  },
  mulai: function () {
    if (!CFG.GAS_URL || /GANTI|XXXX/.test(CFG.GAS_URL)) {
      document.getElementById('app').innerHTML = '<div class="auth"><div class="kartu"><span class="logo">' + ikon('awas') + '</span><h1>Konfigurasi belum lengkap</h1><p class="muted" style="text-align:center">Alamat server belum diisi. Buka <code>js/config.js</code> lalu ganti <code>GAS_URL</code> dengan URL Web App Apps Script (berakhiran <code>/exec</code>). Lihat panduan instalasi langkah B2.</p></div></div>'; return;
    }
    window.addEventListener('hashchange', function () { Router.tampilkan(); });
    API.hangatkan('awal');
    var adaSesi = Sesi.muat();
    Data.pulihkanSesi();
    if (adaSesi) {
      var lama = Sesi.bootTersimpan();
      if (lama) {                                              // F5 tanpa menunggu: kerangka & halaman dari cache
        Sesi.boot = lama; Router.tampilkan(); this.mulaiLatar();
        API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (hashData(b) !== hashData(lama)) { Sesi.terapkanBoot(b); Router.mode = ''; Router.tampilkan({ diam: true }); } }).catch(function (er) { if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message); });
        return;
      }
      document.getElementById('app').innerHTML = '<div id="isi"><div class="main">' + skeleton() + '</div></div>';
      Sesi.muatBoot().then(function () { Router.tampilkan(); Aplikasi.mulaiLatar(); }).catch(function (er) { Router.simpanTujuan(); if (er.code !== 'AUTH_REQUIRED') { Sesi.hapus(); } location.hash = '#/masuk'; Router.tampilkan(); });
      return;
    }
    Router.tampilkan();
  }
};

if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !/localhost|127\.0\.0\.1/.test(location.hostname) || (window.APP_CONFIG && window.APP_CONFIG.SW)) {
  window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { }); });
}
window.addEventListener('DOMContentLoaded', function () { Aplikasi.mulai(); });
