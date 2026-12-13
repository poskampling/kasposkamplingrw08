/* ui.js — pembantu tampilan: format, escape, toast, modal, grafik SVG, kompres foto. Tanpa pustaka luar. */
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function rp(n) { n = Math.round(Number(n) || 0); var s = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (n < 0 ? '-Rp ' : 'Rp ') + s; }
function rpAngka(s) { return Number(String(s || '').replace(/[^\d]/g, '')) || 0; }
function rpInput(s) { var n = rpAngka(s); return n ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : ''; }
var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'], BLN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'], HR = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
function tglPecah(t) { var p = String(t || '').slice(0, 10).split('-'); return { y: +p[0], m: +p[1], d: +p[2] }; }
function hariDari(t) { var p = tglPecah(t); return new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay(); }
function tglPendek(t) { var p = tglPecah(t); return p.d ? p.d + ' ' + BLN[p.m - 1] : ''; }
function tglPanjang(t) { var p = tglPecah(t); return p.d ? p.d + ' ' + BLN[p.m - 1] + ' ' + p.y : ''; }
function tglHari(t) { var p = tglPecah(t); return p.d ? HR[hariDari(t)] + ', ' + p.d + ' ' + BLN[p.m - 1] + ' ' + p.y : ''; }
function namaBulan(b) { var p = String(b).split('-'); return BLN_PANJANG[+p[1] - 1] + ' ' + p[0]; }
function hariIniLokal() { var d = new Date(Date.now() + 7 * 3600e3); return d.toISOString().slice(0, 10); }   // WIB
function geserBulan(b, n) { var p = String(b).split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 1 + n, 1)); return d.toISOString().slice(0, 7); }
function tambahHari(t, n) { var p = tglPecah(t), d = new Date(Date.UTC(p.y, p.m - 1, p.d + n)); return d.toISOString().slice(0, 10); }
function waktuPendek(w) { var s = String(w || ''); if (s.length < 16) return s; var hari = s.slice(0, 10), sk = hariIniLokal(); var jam = s.slice(11, 16) + ' WIB'; return hari === sk ? 'Hari ini, ' + jam : hari === tambahHari(sk, -1) ? 'Kemarin, ' + jam : tglPendek(hari) + ', ' + jam; }
function inisial(n) { var p = String(n || '?').replace(/\([^)]*\)/g, '').replace(/[^A-Za-z\u00C0-\u024F\s]/g, '').trim().split(/\s+/); return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); }
function selisihTeks(n) { return Number(n) === 0 ? 'Rp 0' : rp(n); }

var STATUS_KELAS = { Terverifikasi: 'ok', Menunggu: 'wait', Koreksi: 'bad', Ditolak: 'bad', Mengirim: 'info', Terjadwal: 'ok', Ditukar: 'wait', Kosong: 'draft' };
var STATUS_LABEL = { Terverifikasi: 'Terverifikasi', Menunggu: 'Menunggu', Koreksi: 'Perlu koreksi', Ditolak: 'Ditolak', Mengirim: 'Mengirim…' };
function pill(st) { return '<span class="pill ' + (STATUS_KELAS[st] || 'draft') + '">' + esc(STATUS_LABEL[st] || st) + '</span>'; }
function pillKat(k, daftar) { var i = Math.max(0, (daftar || []).indexOf(k)); return '<span class="pill c' + (i % 5) + '">' + esc(k) + '</span>'; }
function kosong(ikonNama, judul, teks, tombol) { return '<div class="empty"><div class="eic">' + ikon(ikonNama, 'lg') + '</div><h3>' + esc(judul) + '</h3><p>' + esc(teks || '') + '</p>' + (tombol || '') + '</div>'; }
function skeleton(jenis) {
  var b = function (h, w) { return '<div class="sk" style="height:' + h + 'px;' + (w ? 'width:' + w + ';' : '') + '"></div>'; };
  if (jenis === 'tabel') return '<div class="stack16">' + b(40, '60%') + b(44) + b(260) + '</div>';
  if (jenis === 'form') return '<div class="stack16">' + b(36, '50%') + b(56) + b(56) + b(110) + '</div>';
  return '<div class="stack16">' + b(48, '70%') + b(150) + '<div class="stats">' + b(88) + b(88) + b(88) + b(88) + '</div>' + b(180) + '</div>';
}

/* ---------- Toast ---------- */
var _tt;
function toast(pesan, jenis) {
  var t = document.getElementById('toastEl'); if (t) t.remove();
  t = document.createElement('div'); t.id = 'toastEl'; t.className = 'toast ' + (jenis || ''); t.setAttribute('role', 'status'); t.textContent = pesan; document.body.appendChild(t);
  clearTimeout(_tt); _tt = setTimeout(function () { t.remove(); }, jenis === 'gagal' ? 4500 : 2600);
}

/* ---------- Modal / sheet ---------- */
var Modal = {
  tumpuk: [],
  buka: function (html, o) {
    o = o || {};
    var ov = document.createElement('div'); ov.className = 'overlay' + (o.samping ? ' samping' : '');
    ov.innerHTML = '<div class="sheet' + (o.lebar ? ' lebar' : '') + '" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(ov); var sh = ov.firstChild;
    var tutup = function (hasil) { if (ov._tutup) return; ov._tutup = true; ov.style.opacity = 0; ov.style.transition = 'opacity .16s'; setTimeout(function () { ov.remove(); }, 160); Modal.tumpuk = Modal.tumpuk.filter(function (x) { return x !== ov; }); document.removeEventListener('keydown', esc); if (o.saatTutup) o.saatTutup(hasil); };
    var esc = function (e) { if (e.key === 'Escape' && Modal.tumpuk[Modal.tumpuk.length - 1] === ov) tutup(); };
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) tutup(); });
    document.addEventListener('keydown', esc); Modal.tumpuk.push(ov);
    sh.addEventListener('click', function (e) { var b = e.target.closest('[data-tutup]'); if (b) tutup(); });
    var f = sh.querySelector('input:not([type=hidden]):not([type=file]), textarea, select'); if (f && !o.tanpaFokus && window.innerWidth > 720) f.focus();
    return { el: sh, tutup: tutup };
  },
  konfirmasi: function (judul, teks, label, bahaya) {
    return new Promise(function (ok) {
      var m = Modal.buka('<div class="judul"><h2>' + esc(judul) + '</h2></div><p class="muted">' + esc(teks) + '</p><div class="aksi"><button class="btn out" data-tutup>Batal</button><button class="btn' + (bahaya ? ' dng' : '') + '" id="mYa">' + esc(label || 'Ya') + '</button></div>', { saatTutup: function (h) { ok(h === true); }, tanpaFokus: true });
      m.el.querySelector('#mYa').onclick = function () { m.tutup(true); };
    });
  }
};

/* ---------- Tombol sibuk & galat form ---------- */
function sibuk(btn, ya) { if (!btn) return; btn.classList.toggle('sedang', !!ya); if (ya) btn.setAttribute('aria-busy', 'true'); else btn.removeAttribute('aria-busy'); }
function tampilGalat(root, er) {
  root.querySelectorAll('.err').forEach(function (e) { e.textContent = ''; }); root.querySelectorAll('.salah').forEach(function (e) { e.classList.remove('salah'); });
  var ada = false;
  if (er && er.fields) Object.keys(er.fields).forEach(function (k) { var inp = root.querySelector('[name="' + k + '"]'); if (inp) { inp.classList.add('salah'); var e = inp.parentNode.querySelector('.err'); if (e) e.textContent = er.fields[k]; ada = true; } });
  toast(er && er.message ? er.message : 'Terjadi kesalahan.', 'gagal');
  var p = root.querySelector('.salah'); if (p) p.focus();
}
function formData(root) { var o = {}; root.querySelectorAll('[name]').forEach(function (e) { if (e.type === 'checkbox') o[e.name] = e.checked; else if (e.type === 'file') return; else o[e.name] = e.value; }); return o; }
function salin(teks) {
  return (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(teks) : Promise.reject()).then(function () { return true; }, function () {
    var ta = document.createElement('textarea'); ta.value = teks; ta.style.position = 'fixed'; ta.style.opacity = 0; document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { } ta.remove(); return ok;
  });
}

/* ---------- Foto: kecilkan di HP sebelum diunggah (maks. 1280px, JPEG 0,8) ---------- */
function kompresFoto(file, maksPx) {
  maksPx = maksPx || 1280;
  return new Promise(function (ok, gagal) {
    if (!/^image\/(jpeg|png)$/.test(file.type)) return gagal(new Error('Foto harus berformat JPG atau PNG.'));
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      var s = Math.min(1, maksPx / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      var data = c.toDataURL('image/jpeg', 0.8), b64 = data.split(',')[1];
      if (b64.length > 2700000) return gagal(new Error('Foto terlalu besar (maks. 2 MB).'));
      ok({ mime: 'image/jpeg', b64: b64, url: data });
    };
    img.onerror = function () { URL.revokeObjectURL(url); gagal(new Error('Foto tidak bisa dibaca.')); };
    img.src = url;
  });
}
function pasangDropzone(root, simpanKe) {
  var dz = root.querySelector('.dropzone'), inp = dz && dz.querySelector('input[type=file]'); if (!inp) return;
  var asli = dz.innerHTML;
  inp.addEventListener('change', function () {
    var f = inp.files && inp.files[0]; if (!f) return;
    kompresFoto(f).then(function (r) { simpanKe.foto = { mime: r.mime, b64: r.b64 }; dz.innerHTML = '<img alt="Pratinjau foto" src="' + r.url + '"><button type="button" class="btn sm putih" data-hapus-foto style="position:relative;z-index:2">' + ikon('x', 'sm') + ' Hapus foto</button>'; dz.style.cursor = 'default'; var h = dz.querySelector('[data-hapus-foto]'); h.onclick = function (e) { e.preventDefault(); delete simpanKe.foto; dz.innerHTML = asli; dz.style.cursor = ''; pasangDropzone(root, simpanKe); }; })
      .catch(function (e) { inp.value = ''; toast(e.message, 'gagal'); });
  });
}
function lihatFoto(aksi, payload, judul) {
  var m = Modal.buka('<div class="judul"><h2>' + esc(judul || 'Foto') + '</h2><button class="iconbtn" data-tutup aria-label="Tutup">' + ikon('x') + '</button></div><div id="fotoIsi" class="sk" style="height:220px"></div>', { tanpaFokus: true });
  API.panggil(aksi, payload).then(function (r) { var el = m.el.querySelector('#fotoIsi'); if (!el) return; el.className = ''; el.style.height = ''; el.innerHTML = '<img alt="' + esc(judul || 'Foto') + '" style="width:100%;border-radius:12px" src="data:' + r.mime + ';base64,' + r.b64 + '">'; })
    .catch(function (e) { var el = m.el.querySelector('#fotoIsi'); if (el) { el.className = 'note bad'; el.style.height = ''; el.textContent = e.message; } });
}

/* ---------- Grafik SVG ---------- */
function grafikBatang(data, o) {
  o = o || {}; var W = 320, H = o.tinggi || 170, pl = 8, pr = 8, pt = 22, pb = 26, n = data.length, maks = Math.max.apply(null, data.map(function (d) { return d.nilai; }).concat([1]));
  var lebar = (W - pl - pr) / Math.max(1, n), bw = Math.min(40, lebar * 0.6), s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Grafik batang') + '">';
  [0.5, 1].forEach(function (f) { var y = pt + (H - pt - pb) * (1 - f); s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '" stroke="#DDEEE7" stroke-width="1"/>'; });
  data.forEach(function (d, i) {
    var h = Math.max(d.nilai > 0 ? 3 : 0, (H - pt - pb) * d.nilai / maks), x = pl + lebar * i + (lebar - bw) / 2, y = H - pb - h;
    s += '<rect class="bar" x="' + x + '" y="' + y + '" width="' + bw + '" height="' + h + '" rx="6" ' + (d.sorot ? 'style="fill:#0E5A47"' : '') + '><title>' + esc(d.label + ': ' + rp(d.nilai)) + '</title></rect>';
    if (d.nilai > 0 && n <= 7) s += '<text class="val" x="' + (x + bw / 2) + '" y="' + (y - 5) + '" text-anchor="middle">' + (d.nilai >= 1e6 ? (d.nilai / 1e6).toFixed(1).replace('.0', '') + ' jt' : Math.round(d.nilai / 1000) + ' rb') + '</text>';
    s += '<text x="' + (x + bw / 2) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(d.label) + '</text>';
  });
  return s + '</svg>';
}
var WARNA_DONUT = ['#2BB68A', '#7C5CE0', '#F08A3C', '#2E9BD6', '#9AB3AA', '#E5484D'];
function grafikDonut(data, totalTeks) {
  var tot = data.reduce(function (a, d) { return a + d.nilai; }, 0), R = 56, C = 2 * Math.PI * R, off = 0, s = '<svg class="chart" style="width:160px" viewBox="0 0 160 160" role="img" aria-label="Pengeluaran per kategori"><circle cx="80" cy="80" r="' + R + '" fill="none" stroke="#EEF2F1" stroke-width="22"/>';
  if (tot > 0) data.forEach(function (d, i) { var l = C * d.nilai / tot; s += '<circle cx="80" cy="80" r="' + R + '" fill="none" stroke="' + WARNA_DONUT[i % 6] + '" stroke-width="22" stroke-dasharray="' + l + ' ' + (C - l) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 80 80)"><title>' + esc(d.label + ': ' + rp(d.nilai)) + '</title></circle>'; off += l; });
  s += '<text x="80" y="76" text-anchor="middle" style="font-size:10px">Total</text><text x="80" y="94" text-anchor="middle" class="val" style="font-size:12px">' + esc(totalTeks || '') + '</text></svg>';
  var lg = '<div class="legend">' + data.map(function (d, i) { return '<div><i style="background:' + WARNA_DONUT[i % 6] + '"></i>' + esc(d.label) + ' (' + (tot ? Math.round(d.nilai / tot * 100) : 0) + '%)</div>'; }).join('') + '</div>';
  return '<div class="donutwrap">' + s + lg + '</div>';
}
function pager(total, hal, per, aksi) {
  var n = Math.ceil(total / per); if (n <= 1) return '<div class="pager"><span class="muted small">' + total + ' data</span></div>';
  var nums = '', mulai = Math.max(1, Math.min(hal - 2, n - 4)), akhir = Math.min(n, mulai + 4);
  for (var i = mulai; i <= akhir; i++) nums += '<button class="' + (i === hal ? 'aktif' : '') + '" data-act="' + aksi + '" data-hal="' + i + '">' + i + '</button>';
  return '<div class="pager"><span class="muted small">Menampilkan ' + ((hal - 1) * per + 1) + '–' + Math.min(total, hal * per) + ' dari ' + total + '</span><div class="num"><button data-act="' + aksi + '" data-hal="' + (hal - 1) + '" ' + (hal <= 1 ? 'disabled' : '') + ' aria-label="Sebelumnya">' + ikon('kiri', 'sm') + '</button>' + nums + '<button data-act="' + aksi + '" data-hal="' + (hal + 1) + '" ' + (hal >= n ? 'disabled' : '') + ' aria-label="Berikutnya">' + ikon('kanan', 'sm') + '</button></div></div>';
}
function opsi(daftar, terpilih, semua) { return (semua ? '<option value="">' + esc(semua) + '</option>' : '') + daftar.map(function (x) { var v = typeof x === 'object' ? x.id : x, l = typeof x === 'object' ? x.nama : x; return '<option value="' + esc(v) + '"' + (String(v) === String(terpilih) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join(''); }
function unduhBerkas(nama, isi, mime) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([isi], { type: mime })); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
