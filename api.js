/* api.js — klien API + lapisan data (pola gas-scale-turbo2 §4)
   - POST text/plain (tanpa preflight CORS), batas waktu 45 dtk, ulang otomatis untuk BACA & SERVER_BUSY
   - Data: cache SWR 30 dtk, dedupe in-flight, epoch tulis, penggabung batch per tik, prefetch, simpan sesi
   - Sesi: token di localStorage (berumur pendek, bisa dicabut). Rahasia aplikasi TIDAK ada di browser. */
var CFG = window.APP_CONFIG || {};
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);

var BACA = {};
['auth.config', 'auth.boot', 'publik.ringkasan', 'publik.bukti', 'berkas.ambil', 'ref.data', 'dash.data', 'setoran.list', 'ringkasan.harian', 'pengeluaran.list', 'jadwal.list', 'laporan.data', 'warga.list', 'petugas.list', 'akun.list', 'set.get', 'log.list'].forEach(function (a) { BACA[a] = 1; });

/* ---------- Bilah progres tipis (hanya untuk panggilan yang terlihat pengguna) ---------- */
var Muat = {
  n: 0, t: null,
  mulai: function () { this.n++; var b = document.getElementById('barMuat'); if (!b) return; clearTimeout(this.t); b.classList.add('aktif'); b.style.width = '30%'; var s = this; this.t = setTimeout(function () { if (s.n > 0) b.style.width = '70%'; }, 400); },
  selesai: function () { this.n = Math.max(0, this.n - 1); if (this.n) return; var b = document.getElementById('barMuat'); if (!b) return; b.style.width = '100%'; setTimeout(function () { if (!Muat.n) { b.classList.remove('aktif'); b.style.width = '0'; } }, 250); }
};

var API = {
  token: '', putus: false, lastMs: 0,
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this, req = { action: action, token: this.token, payload: payload || {} };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.ms != null) self.lastMs = res.ms;
      if (res.nq > 0) kurasNotif();
      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && !/^auth\./.test(action)) Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) {
      if (!o.diam) Muat.selesai();
      throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
    });
  },
  _kirim: function (req, o, coba) {
    var self = this, ctrl = window.AbortController ? new AbortController() : null;
    var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
    var bolehUlang = BACA[req.action] || req.action === 'batch';
    return fetch(CFG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons server bukan JSON. Periksa URL /exec dan pengaturan akses "Siapa saja".'); } })
      .then(function (res) {
        self.putus = false; setOffline(false);
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        self.putus = true; setOffline(true);                        // TULIS tidak pernah diulang saat jaringan putus
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa internet Anda.');
      });
  },
  hangatkan: function (lingkup) {
    try { var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return; sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
  }
};
function setOffline(v) { var e = document.getElementById('offline'); if (e) e.hidden = !v; }
var kurasNotif = debounce(function () { API.panggil('notif.kuras', {}, { diam: true }).catch(function () { }); }, 600);

/* ---------- Sesi ---------- */
var Sesi = {
  uid: 'publik', me: null, boot: null,
  muat: function () {
    try { var t = localStorage.getItem('kas_token'), m = JSON.parse(localStorage.getItem('kas_me') || 'null'); if (t && m) { API.token = t; this.me = m; this.uid = m.id; } } catch (e) { }
    return !!this.me;
  },
  simpan: function (token, me) { API.token = token; this.me = me; this.uid = me.id; try { localStorage.setItem('kas_token', token); localStorage.setItem('kas_me', JSON.stringify(me)); } catch (e) { } },
  simpanToken: function (t) { try { localStorage.setItem('kas_token', t); } catch (e) { } },
  hapus: function () {
    var uid = this.uid; API.token = ''; this.me = null; this.boot = null; this.uid = 'publik';
    try { localStorage.removeItem('kas_token'); localStorage.removeItem('kas_me'); sessionStorage.removeItem('boot_' + uid); sessionStorage.removeItem('swr_' + uid); } catch (e) { }
    Data.hapusSemua();
  },
  berakhir: function (pesan) { if (!this.me) return; this.hapus(); toast(pesan || 'Sesi berakhir. Silakan masuk lagi.', 'warn'); location.hash = '#/masuk'; Router.tampilkan(); },
  bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid) || 'null'); } catch (e) { return null; } },
  terapkanBoot: function (b) { this.boot = b; if (b.me) { this.me = b.me; try { localStorage.setItem('kas_me', JSON.stringify(b.me)); } catch (e) { } } try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); } catch (e) { } },
  muatBoot: function () { return API.panggil('auth.boot', {}, { diam: true }).then(function (b) { Sesi.terapkanBoot(b); return b; }); },
  admin: function () { return !!(this.me && this.me.peran === 'Admin'); }
};

/* ---------- Lapisan data ---------- */
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  gudang: function () { return Sesi.uid === 'publik' ? localStorage : sessionStorage; },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) {
      if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
      return Promise.resolve(e.d);
    }
    return this._jaringan(a, p, k, false);
  },
  lihat: function (a, p) { var e = this.c[this.kunci(a, p)]; return e ? e.d : null; },       // baca cache tanpa jaringan
  _jaringan: function (a, p, k, latar) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    var pr = this._antre(a, p, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h };
      self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) }).then(function (hasil) {
          paket.forEach(function (j, i) {
            var r = hasil[i] || {};
            if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
            if (r.ok) j.ok(r.data);
            else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
          });
        }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  setelahTulis: function (minta, hasil) {
    this.epoch++; var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; delete c[k].opt; });   // wajib ambil baru; yang dibutuhkan layar berikutnya sudah datang lewat _sesudah
    (hasil || []).forEach(function (r, i) {
      var q = minta && minta[i]; if (!(r && r.ok && q)) return;
      self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) };
      if (q[0] === 'auth.boot' && Sesi.me) { Sesi.terapkanBoot(r.data); if (window.Shell) Shell.perbaruiBadge(); }   // badge & menu ikut segar tanpa panggilan tambahan
    });
    this.simpanSesi();
  },
  /* Optimistic UI: ubah salinan cache seketika; setelahTulis menimpanya dengan data asli dari server */
  ubahLokal: function (a, p, fn) {
    var k = this.kunci(a, p), e = this.c[k]; if (!e) return false;
    var salinan = JSON.parse(JSON.stringify(e.d)); fn(salinan); e.d = salinan; e.opt = true; e.t = Date.now(); delete e.tulis; delete e.basi; return true;
  },
  batalkanOpt: function () { var c = this.c; Object.keys(c).forEach(function (k) { if (c[k].opt) delete c[k]; }); },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; },
  prefetch: function (daftar, segera) {
    var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  simpanSesi: debounce(function () {
    try { var o = {}; Object.keys(Data.c).filter(function (k) { return !Data.c[k].opt; }).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); Data.gudang().setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { }
  }, 1200),
  pulihkanSesi: function () { try { var o = JSON.parse(this.gudang().getItem('swr_' + Sesi.uid) || '{}'); var self = this; Object.keys(o).forEach(function (k) { o[k].basi = true; self.c[k] = o[k]; }); } catch (e) { } }
};
function Q(a, p, o) { return Data.ambil(a, p, o); }
function T(a, p, o) { return API.panggil(a, p, o); }
