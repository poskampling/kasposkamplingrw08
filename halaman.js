/* halaman.js — halaman publik, masuk, beranda, setoran, catat, pengeluaran */
function bulanIni() { return hariIniLokal().slice(0, 7); }
function navBulan(b, aksiPrev, aksiNext) { return '<div class="row"><button class="iconbtn" data-act="' + aksiPrev + '" aria-label="Bulan sebelumnya">' + ikon('kiri') + '</button><div class="strong" style="min-width:120px;text-align:center">' + namaBulan(b) + '</div><button class="iconbtn" data-act="' + aksiNext + '" aria-label="Bulan berikutnya">' + ikon('kanan') + '</button></div>'; }
function jalankanTulis(btn, fn) { if (btn && btn.classList.contains('sedang')) return Promise.resolve(); sibuk(btn, true); return Promise.resolve().then(fn).then(function (r) { sibuk(btn, false); return r; }, function (e) { sibuk(btn, false); throw e; }); }
function muatDefault(id) { var d = Halaman[id]; return d && d.muat ? d.muat({}) : []; }
function ulangSesudah(id, q) { var d = Halaman[id]; return d && d.muat ? d.muat(q || {}) : []; }

/* ============ PUBLIK (tanpa login) ============ */
Router.daftar('publik', {
  judul: 'Kas Warga', kerangka: 'beranda',
  muat: function (q) { var s = HST.publik || {}; return [['publik.ringkasan', { bulan: s.bulan || bulanIni() }]]; },
  render: function (ctx) {
    var st = ctx.sama(); st.bulan = st.bulan || bulanIni();
    return Q('publik.ringkasan', { bulan: st.bulan }).then(function (d) {
      if (ctx.basi()) return;
      var maks = d.pengeluaran || [], mingg = (d.mingguan || []).map(function (m, i) { return { label: 'M' + (i + 1), nilai: m.jumlah }; });
      var totalMingg = mingg.reduce(function (s, m) { return s + (m.nilai || 0); }, 0), upd = d.diperbarui ? 'Diperbarui ' + esc(waktuPendek(d.diperbarui)) : 'Belum ada data yang diverifikasi';
      ctx.el.innerHTML = '<div class="pub"><div class="main sempit" style="padding-bottom:32px"><div class="pubhead"><div class="brand"><span class="logo">' + ikon('pos') + '</span><span class="bnama">' + esc(d.namaRw) + '</span></div>' +
        (Sesi.me ? '<a class="btn sm out" href="#/beranda">' + ikon('kiri', 'sm') + ' Kembali</a>' : '<a class="btn sm out" href="#/masuk">' + ikon('gembok', 'sm') + ' Petugas</a>') + '</div>' +
        '<div class="stack16"><div class="pubhero"><div class="lbl">Saldo kas RW saat ini</div><div class="big">' + rp(d.saldo) + '</div>' +
        '<div class="chipinfo">' + ikon('cek', 'sm') + ' Hanya data terverifikasi bendahara</div><div class="upd">' + upd + '</div></div>' +
        '<div class="card ringkas"><div class="sechead"><h2>Ringkasan bulanan</h2></div>' + navBulan(st.bulan, 'bln-', 'bln+') +
        '<div class="duakol"><div class="kol"><span class="kic masuk">' + ikon('tren') + '</span><div class="k">Kas masuk</div><div class="v green">' + rp(d.masukBulan) + '</div></div><div class="kol"><span class="kic">' + ikon('struk') + '</span><div class="k">Kas keluar</div><div class="v">' + rp(d.keluarBulan) + '</div></div></div></div>' +
        '<div class="card"><div class="sechead"><h2>Kas masuk per minggu</h2></div>' + (totalMingg > 0 ? grafikBatang(mingg, { label: 'Kas masuk per minggu' }) : kosong('tren', 'Belum ada kas masuk', 'Setoran yang sudah diverifikasi pada ' + namaBulan(st.bulan) + ' akan tampil di sini.')) + '</div>' +
        '<div class="card"><div class="sechead"><h2>Penggunaan kas</h2></div>' + (maks.length ? maks.map(function (x) { return '<div class="item' + (x.adaBukti ? ' klik' : '') + '" ' + (x.adaBukti ? 'data-bukti="' + esc(x.id) + '"' : '') + '><div class="ic">' + ikon('struk') + '</div><div class="grow"><div class="t">' + esc(x.keterangan) + '</div><div class="s">' + tglPendek(x.tanggal) + ' · ' + esc(x.kategori) + (x.adaBukti ? ' · lihat bukti' : '') + '</div></div><div class="strong">' + rp(x.jumlah) + '</div></div>'; }).join('') : kosong('struk', 'Belum ada pengeluaran', 'Pengeluaran yang sudah diverifikasi pada ' + namaBulan(st.bulan) + ' akan tampil di sini.')) + '</div>' +
        '<p class="small muted" style="text-align:center">Halaman ini terbuka untuk seluruh warga RW. Nama petugas dan nomor telepon tidak ditampilkan.</p></div></div></div>';
      ctx.on('click', '[data-act]', function (t) { st.bulan = geserBulan(st.bulan, t.dataset.act === 'bln+' ? 1 : -1); Router.muatUlang(); });
      ctx.on('click', '[data-bukti]', function (t) { lihatFoto('publik.bukti', { id: t.dataset.bukti }, 'Bukti pengeluaran'); });
    });
  }
});

/* ============ MASUK ============ */
function mulaiGoogle(cid, slot, aksiMasuk) {
  if (!cid) { slot.innerHTML = '<button class="btn btn-g blok" type="button" disabled>' + IKON_GOOGLE + ' Masuk dengan Google</button><p class="small muted" style="text-align:center;margin-top:6px">Belum aktif. Admin perlu mengisi Client ID di Pengaturan.</p>'; return; }
  var pasang = function () {
    try {
      google.accounts.id.initialize({ client_id: cid, callback: function (r) { aksiMasuk(r.credential); }, auto_select: false });
      google.accounts.id.renderButton(slot, { theme: 'outline', size: 'large', width: Math.min(340, slot.clientWidth || 340), text: 'signin_with', locale: 'id', shape: 'pill' });
    } catch (e) { slot.textContent = 'Tombol Google gagal dimuat.'; }
  };
  if (window.google && google.accounts) return pasang();
  var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = pasang; s.onerror = function () { slot.innerHTML = '<p class="small muted">Tidak bisa memuat Google. Gunakan email dan kata sandi.</p>'; }; document.head.appendChild(s);
}
Router.daftar('masuk', {
  judul: 'Masuk', kerangka: 'form', muat: function () { return [['auth.config', {}]]; },
  render: function (ctx) {
    var kerjakan = function (aksi, payload, tombol) { return jalankanTulis(tombol, function () { return Aplikasi.masuk(aksi, payload); }).catch(function (e) {
      if (e && e.code === 'PENDING') { var k = ctx.el.querySelector('.kartu'); k.innerHTML = '<span class="logo">' + ikon('cek') + '</span><div><h1>Menunggu persetujuan</h1><p class="muted" style="text-align:center">' + esc(e.message) + '</p></div><a class="btn blok" href="#/masuk" data-ulang>Kembali</a><a class="btn out blok" href="#/publik">' + ikon('mata') + ' Lihat kas sebagai warga</a>'; var u = k.querySelector('[data-ulang]'); u.addEventListener('click', function (ev) { ev.preventDefault(); Router.muatUlang(); }); return; }
      tampilGalat(ctx.el, e);
    }); };
    var cfg = Data.lihat('auth.config', {});
    ctx.el.innerHTML = '<div class="auth"><div class="kartu"><span class="logo">' + ikon('pos') + '</span><div><h1>' + esc((cfg && cfg.namaRw) || 'KAS RW 08') + '</h1><p class="muted" style="text-align:center">Masuk untuk mencatat setoran dan mengelola kas.</p></div>' +
      '<div class="google-slot" id="gSlot"></div>' + '<p class="small muted" id="infoDaftar" style="text-align:center;margin-top:-6px" hidden>Belum punya akun? Masuk dengan Google, lalu tunggu persetujuan admin.</p>' + '<div class="pisah">atau</div>' +
      '<form class="form" id="fMasuk" novalidate><div class="field"><label for="email">Email</label><div class="input-ikon">' + ikon('surat') + '<input class="input" id="email" name="email" type="email" autocomplete="username" inputmode="email" placeholder="nama@email.com" data-fokus></div><div class="err"></div></div>' +
      '<div class="field"><label for="sandi">Kata sandi</label><div class="input-ikon">' + ikon('gembok') + '<input class="input" id="sandi" name="sandi" type="password" autocomplete="current-password" placeholder="Kata sandi"></div><div class="err"></div></div>' +
      '<button class="btn blok" type="submit">Masuk</button><a class="small" style="text-align:center" href="#/lupa">Lupa kata sandi?</a></form>' +
      '<a class="btn out blok" href="#/publik">' + ikon('mata') + ' Lihat kas sebagai warga</a></div></div>';
    ctx.el.querySelector('#fMasuk').addEventListener('submit', function (e) { e.preventDefault(); var d = formData(ctx.el); if (!d.email || !d.sandi) { return tampilGalat(ctx.el, { message: 'Isi email dan kata sandi.', fields: { email: d.email ? '' : 'Wajib diisi', sandi: d.sandi ? '' : 'Wajib diisi' } }); } kerjakan('auth.login', { email: d.email, sandi: d.sandi }, e.target.querySelector('button[type=submit]')); });
    ctx.nanti(function () { Q('auth.config', {}).then(function (c) { var info = document.getElementById('infoDaftar'); if (info && c.pendaftaran && c.googleClientId) info.hidden = false; var slot = document.getElementById('gSlot'); if (slot) mulaiGoogle(c.googleClientId, slot, function (tok) { kerjakan('auth.google', { idToken: tok }, null); }); }).catch(function () { }); });
  }
});
Router.daftar('lupa', {
  judul: 'Lupa kata sandi', kerangka: 'form',
  render: function (ctx) {
    ctx.el.innerHTML = '<div class="auth"><div class="kartu"><span class="logo">' + ikon('kunci') + '</span><h1>Lupa kata sandi</h1><p class="muted" style="text-align:center">Masukkan email akun Anda. Kata sandi sementara akan dikirim ke email tersebut.</p>' +
      '<form class="form" id="fLupa" novalidate><div class="field"><label for="email">Email</label><input class="input" id="email" name="email" type="email" inputmode="email" autocomplete="username" data-fokus><div class="err"></div></div><button class="btn blok" type="submit">Kirim kata sandi sementara</button></form>' +
      '<a class="btn ghost blok" href="#/masuk">' + ikon('kiri', 'sm') + ' Kembali masuk</a></div></div>';
    ctx.el.querySelector('#fLupa').addEventListener('submit', function (e) { e.preventDefault(); var b = e.target.querySelector('button[type=submit]'); jalankanTulis(b, function () { return T('auth.lupa', formData(ctx.el)); }).then(function (r) { ctx.el.querySelector('.kartu').innerHTML = '<span class="logo">' + ikon('surat') + '</span><h1>Cek email Anda</h1><p class="muted" style="text-align:center">' + esc(r.pesan) + '</p><a class="btn blok" href="#/masuk">Kembali ke halaman masuk</a>'; }).catch(function (er) { tampilGalat(ctx.el, er); }); });
  }
});
Router.daftar('darurat', {
  judul: 'Akses darurat', kerangka: 'form',
  render: function (ctx) {
    ctx.el.innerHTML = '<div class="auth"><div class="kartu"><span class="logo">' + ikon('perisai') + '</span><h1>Akses darurat</h1><p class="muted" style="text-align:center">Khusus pemilik aplikasi, dipakai saat login Google belum diatur atau sandi terlupa.</p>' +
      '<form class="form" id="fDar" novalidate><div class="field"><label for="username">Nama pengguna</label><input class="input" id="username" name="username" autocomplete="username" autocapitalize="off" data-fokus><div class="err"></div></div><div class="field"><label for="sandi">Kata sandi darurat</label><input class="input" id="sandi" name="sandi" type="password" autocomplete="current-password"><div class="err"></div></div><button class="btn blok" type="submit">Masuk</button></form></div></div>';
    ctx.el.querySelector('#fDar').addEventListener('submit', function (e) { e.preventDefault(); var d = formData(ctx.el); jalankanTulis(e.target.querySelector('button[type=submit]'), function () { return Aplikasi.masuk('auth.darurat', { username: d.username, sandi: d.sandi }); }).catch(function (er) { tampilGalat(ctx.el, er); }); });
  }
});

/* ============ BERANDA ============ */
Router.daftar('beranda', {
  judul: 'Beranda', kerangka: 'beranda', muat: function () { return [['dash.data', {}]]; },
  render: function (ctx) {
    return Q('dash.data', {}).then(function (d) {
      if (ctx.basi()) return;
      var me = Sesi.me, admin = me.peran === 'Admin', ref = (Sesi.boot && Sesi.boot.ref) || {}, h = '';
      var jadwalTeks = (d.jadwal || []).map(function (j) { return (j.pos ? j.pos + ': ' : '') + (j.nama || j.nama_petugas || '—'); }).join(' · ') || 'Belum ada jadwal hari ini';
      if (admin) {
        h += '<div class="hero"><div class="lbl">Saldo kas terverifikasi</div><div class="big">' + rp(d.saldo) + '</div><div class="row wrap" style="margin-top:10px"><span class="chip">' + ikon('kalender', 'sm') + ' Jaga hari ini: ' + esc(jadwalTeks) + '</span></div></div>';
        if (d.akunMenunggu > 0) h += '<a class="note" href="#/data" data-akun style="text-decoration:none;color:inherit">' + ikon('info') + '<span><b>' + d.akunMenunggu + ' pendaftar baru</b> menunggu persetujuan. Ketuk untuk meninjau.</span></a>';
        h += '<div class="row wrap"><a class="btn" href="#/catat">' + ikon('plus', 'sm') + ' Catat setoran</a><button class="btn out" data-act="ringkasan">' + ikon('wa', 'sm') + ' Salin ringkasan untuk grup WA</button></div>';
        h += '<div class="stats"><div class="stat"><div class="ic">' + ikon('dompet') + '</div><div class="k">Terkumpul hari ini</div><div class="v">' + rp(d.hariIni.terkumpul) + '</div></div><div class="stat"><div class="ic">' + ikon('cek') + '</div><div class="k">Disetor hari ini</div><div class="v">' + rp(d.hariIni.disetor) + '</div></div>' +
          '<a class="stat" href="#/setoran" style="text-decoration:none;color:inherit"><div class="ic">' + ikon('lonceng') + '</div><div class="k">Setoran menunggu</div><div class="v">' + d.menunggu + '</div></a><a class="stat" href="#/pengeluaran" style="text-decoration:none;color:inherit"><div class="ic">' + ikon('struk') + '</div><div class="k">Pengeluaran menunggu</div><div class="v">' + (d.pengeluaranMenunggu || 0) + '</div></a></div>';
      } else {
        h += '<div class="hero"><div class="lbl">Halo,</div><div class="nama">' + esc(me.nama) + '</div><div class="row wrap" style="margin-top:12px"><span class="chip">' + ikon('kalender', 'sm') + ' ' + (d.sayaJaga ? 'Anda jaga hari ini' + (d.jadwalSaya && d.jadwalSaya.pos ? ' · ' + esc(d.jadwalSaya.pos) : '') : 'Anda tidak jaga hari ini') + '</span></div></div>';
        if (d.sayaJaga && !d.sudahSetor) h += '<a class="btn blok" href="#/catat" style="min-height:52px">' + ikon('plus') + ' Catat setoran hari ini</a>';
        else if (d.sudahSetor) h += '<div class="note ok">' + ikon('cek') + '<span>Setoran hari ini sudah tercatat. Terima kasih!</span></div>';
        else h += '<div class="note">' + ikon('info') + '<span>Hari ini bukan jadwal jaga Anda. Cek tab Jadwal untuk giliran berikutnya.</span></div>';
        (d.koreksi || []).forEach(function (k) { h += '<div class="note bad">' + ikon('awas') + '<div class="grow"><b>Setoran ' + tglPendek(k.tanggal) + ' perlu dikoreksi</b><div>' + esc(k.catatan_koreksi || 'Hubungi bendahara.') + '</div><a class="btn sm" style="margin-top:8px" href="#/catat?id=' + esc(k.id) + '">Perbaiki sekarang</a></div></div>'; });
        h += '<div class="stats"><div class="stat"><div class="ic">' + ikon('dompet') + '</div><div class="k">Terkumpul hari ini</div><div class="v">' + rp(d.hariIni.terkumpul) + '</div></div><div class="stat"><div class="ic">' + ikon('cek') + '</div><div class="k">Disetor hari ini</div><div class="v">' + rp(d.hariIni.disetor) + '</div></div></div>';
      }
      var tujuh = (d.tujuhHari || []).map(function (x, i, a) { return { label: HR[hariDari(x.tanggal)].slice(0, 3), nilai: x.jumlah, sorot: i === a.length - 1 }; });
      h += '<div class="card"><div class="sechead"><h2>Setoran 7 hari terakhir</h2></div>' + grafikBatang(tujuh, { label: 'Setoran 7 hari terakhir' }) + '</div>';
      h += '<div class="card"><div class="sechead"><h2>Setoran terbaru</h2><a href="#/setoran">Lihat semua</a></div>' + ((d.terbaru || []).length ? d.terbaru.map(function (x) { return '<div class="item klik" data-id="' + esc(x.id) + '"><div class="ic">' + ikon('dompet') + '</div><div class="grow"><div class="t">' + (admin ? esc(x.nama_petugas) : tglHari(x.tanggal)) + '</div><div class="s">' + (admin ? tglPendek(x.tanggal) + ' · ' : '') + esc(x.pos || '') + '</div></div><div style="text-align:right"><div class="strong">' + rp(x.disetor) + '</div>' + pill(x.status) + '</div></div>'; }).join('') : kosong('dompet', 'Belum ada setoran', 'Setoran yang dicatat akan tampil di sini.')) + '</div>';
      ctx.el.innerHTML = '<div class="stack16">' + h + '</div>';
      ctx.on('click', '.item[data-id]', function () { Router.pindah('setoran'); });
      ctx.on('click', '[data-akun]', function () { HST.data = HST.data || {}; HST.data.tab = 'akun'; });
      ctx.on('click', '[data-act=ringkasan]', function (t) { jalankanTulis(t, function () { return Q('ringkasan.harian', { tanggal: d.hari }, { ttl: 0, paksa: true }); }).then(function (r) { return salin(r.teks).then(function (ok) { toast(ok ? 'Ringkasan tersalin. Tempel di grup WhatsApp.' : 'Gagal menyalin.', ok ? '' : 'gagal'); }); }).catch(function (e) { toast(e.message, 'gagal'); }); });
    });
  }
});

/* ============ CATAT SETORAN ============ */
Router.daftar('catat', {
  judul: 'Catat Setoran', kerangka: 'form',
  muat: function (q) { var m = [['dash.data', {}]]; if (q && q.id) m.push(['setoran.list', { status: 'Koreksi' }]); return m; },
  render: function (ctx) {
    var me = Sesi.me, admin = me.peran === 'Admin', ref = (Sesi.boot && Sesi.boot.ref) || {};
    return Promise.all(this.muat(ctx.q).map(function (x) { return Q(x[0], x[1]); })).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], lama = null; if (ctx.q.id && h[1]) lama = (h[1].rows || []).filter(function (r) { return r.id === ctx.q.id; })[0] || null;
      var boleh = admin || lama || (d.sayaJaga && !d.sudahSetor);
      if (!boleh) { ctx.el.innerHTML = '<div class="main sempit"><div class="card">' + kosong(d.sudahSetor ? 'cek' : 'kalender', d.sudahSetor ? 'Setoran hari ini sudah tercatat' : 'Hari ini bukan jadwal jaga Anda', d.sudahSetor ? 'Satu petugas hanya mencatat satu setoran per hari.' : 'Setoran hanya bisa dicatat pada hari jaga Anda.', '<a class="btn" href="#/beranda">Kembali ke beranda</a>') + '</div></div>'; return; }
      var foto = {}, tgl = lama ? lama.tanggal : d.hari;
      ctx.el.innerHTML = '<div class="main sempit" style="padding-top:0"><div class="stack16"><div class="row"><a class="iconbtn" href="#/' + (lama ? 'beranda' : 'beranda') + '" aria-label="Kembali">' + ikon('kiri') + '</a><div><h2 style="font-size:20px">' + (lama ? 'Perbaiki setoran' : 'Catat setoran') + '</h2><div class="small muted">' + tglHari(tgl) + '</div></div></div>' +
        (lama && lama.catatan_koreksi ? '<div class="note bad">' + ikon('awas') + '<span><b>Catatan bendahara:</b> ' + esc(lama.catatan_koreksi) + '</span></div>' : '') +
        '<form class="form card" id="fSetor" novalidate>' +
        (admin && !lama ? '<div class="grid2"><div class="field"><label for="tanggal">Tanggal</label><input class="input" type="date" id="tanggal" name="tanggal" value="' + tgl + '" max="' + d.hari + '"><div class="err"></div></div><div class="field"><label for="id_petugas">Petugas yang menyetor</label><select class="input" id="id_petugas" name="id_petugas"><option value="">Pilih petugas…</option>' + opsi(ref.petugas || [], (d.jadwalSaya && d.jadwalSaya.id_petugas) || (d.jadwal && d.jadwal[0] && d.jadwal[0].id_petugas) || '') + '</select><div class="err"></div></div></div>' : '') +
        '<div class="field"><label for="total">Total uang terkumpul</label><input class="input rp" id="total" name="total" inputmode="numeric" autocomplete="off" placeholder="0" value="' + (lama ? rpInput(lama.total) : '') + '" data-fokus><div class="hint">Jumlah seluruh uang yang Anda ambil dari warga.</div><div class="err"></div></div>' +
        '<div class="field"><label for="disetor">Jumlah disetor ke bendahara</label><input class="input rp" id="disetor" name="disetor" inputmode="numeric" autocomplete="off" placeholder="0" value="' + (lama ? rpInput(lama.disetor) : '') + '"><div class="err"></div></div>' +
        '<div class="selisih" id="selisih"><span>Selisih</span><b id="selisihNilai">Rp 0</b></div>' +
        '<div class="field"><label>Foto bukti hitungan (opsional)</label><div class="dropzone">' + ikon('kamera', 'lg') + '<div class="strong">Ambil atau pilih foto</div><div class="small">JPG atau PNG, otomatis dikecilkan</div><input type="file" accept="image/jpeg,image/png" capture="environment" aria-label="Pilih foto bukti"></div></div>' +
        '<div class="field"><label for="catatan">Catatan (opsional)</label><textarea class="input" id="catatan" name="catatan" maxlength="300" placeholder="Contoh: ada warga yang titip besok">' + (lama ? esc(lama.catatan) : '') + '</textarea></div>' +
        '<button class="btn blok" type="submit" style="min-height:52px">' + ikon('cek') + ' Kirim setoran</button></form></div></div>';
      var hit = function () { var t = rpAngka(ctx.el.querySelector('#total').value), s = rpAngka(ctx.el.querySelector('#disetor').value), bx = ctx.el.querySelector('#selisih'); ctx.el.querySelector('#selisihNilai').textContent = rp(s - t); bx.classList.toggle('beda', s !== t); };
      ['total', 'disetor'].forEach(function (n) { var e = ctx.el.querySelector('#' + n); e.addEventListener('input', function () { e.value = rpInput(e.value); hit(); }); }); hit();
      pasangDropzone(ctx.el, foto);
      ctx.el.querySelector('#fSetor').addEventListener('submit', function (e) {
        e.preventDefault(); var f = formData(ctx.el), total = rpAngka(f.total), disetor = rpAngka(f.disetor);
        if (disetor > total) return tampilGalat(ctx.el, { message: 'Jumlah disetor tidak boleh lebih besar dari total terkumpul.', fields: { disetor: 'Melebihi total terkumpul' } });
        var p = { total: total, disetor: disetor, catatan: f.catatan }; if (lama) p.id = lama.id; if (admin && !lama) { p.tanggal = f.tanggal; p.id_petugas = f.id_petugas; } if (foto.foto) p.foto = foto.foto;
        jalankanTulis(e.target.querySelector('button[type=submit]'), function () { return T('setoran.simpan', p, { sesudah: muatDefault('beranda') }); })
          .then(function () { toast('Setoran terkirim. Bendahara diberi tahu.'); ctx.el.dataset.kotor = ''; location.hash = '#/beranda'; }).catch(function (er) { tampilGalat(ctx.el, er); });
      });
    });
  }
});

/* ============ SETORAN (daftar + verifikasi) ============ */
function bukaDetailSetoran(x, admin, ref, st) {
  var m = Modal.buka('<div class="judul"><h2>Detail setoran</h2><button class="iconbtn" data-tutup aria-label="Tutup">' + ikon('x') + '</button></div>' +
    '<div class="stack16"><div class="row between"><div><div class="strong">' + esc(x.nama_petugas) + '</div><div class="small muted">' + tglHari(x.tanggal) + (x.pos ? ' · ' + esc(x.pos) : '') + '</div></div>' + pill(x.status) + '</div>' +
    '<div class="stats" style="grid-template-columns:1fr 1fr"><div class="stat"><div class="k">Total terkumpul</div><div class="v">' + rp(x.total) + '</div></div><div class="stat"><div class="k">Disetor</div><div class="v">' + rp(x.disetor) + '</div></div></div>' +
    '<div class="selisih' + (Number(x.selisih) !== 0 ? ' beda' : '') + '"><span>Selisih</span><b>' + rp(x.selisih) + '</b></div>' +
    (x.catatan ? '<div class="note">' + ikon('info') + '<span>' + esc(x.catatan) + '</span></div>' : '') + (x.catatan_koreksi ? '<div class="note bad">' + ikon('awas') + '<span>' + esc(x.catatan_koreksi) + '</span></div>' : '') +
    '<div class="small muted">Dicatat ' + esc(waktuPendek(x.waktu_input)) + (x.diverifikasi_oleh ? ' · diproses oleh ' + esc(x.diverifikasi_oleh) : '') + '</div>' +
    (x.adaFoto ? '<button class="btn out" data-foto>' + ikon('gambar', 'sm') + ' Lihat foto bukti</button><div id="fotoSlot"></div>' : '') +
    (admin ? '<div id="aksiAdmin" class="stack16"><div class="aksi" style="margin-top:0">' + (x.status !== 'Terverifikasi' ? '<button class="btn" data-v>' + ikon('cek', 'sm') + ' Verifikasi</button>' : '') + (x.status !== 'Koreksi' ? '<button class="btn dng" data-k>Minta koreksi</button>' : '') + '</div><button class="btn ghost" data-u>' + ikon('pensil', 'sm') + ' Ubah angka langsung</button></div>' : '') + '</div>', { samping: true, tanpaFokus: true });
  var el = m.el;
  var selesai = function (pesan) { m.tutup(); toast(pesan); };
  var sesudah = function () { return ulangSesudah('setoran', {}).concat([['auth.boot', {}]]); };
  var fb = el.querySelector('[data-foto]'); if (fb) fb.onclick = function () { fb.remove(); var s = el.querySelector('#fotoSlot'); s.innerHTML = '<div class="sk" style="height:200px"></div>'; API.panggil('berkas.ambil', { id: x.id }).then(function (r) { s.innerHTML = '<img alt="Foto bukti" style="width:100%;border-radius:12px" src="data:' + r.mime + ';base64,' + r.b64 + '">'; }).catch(function (e) { s.innerHTML = '<div class="note bad">' + esc(e.message) + '</div>'; }); };
  var v = el.querySelector('[data-v]'); if (v) v.onclick = function () { st.verifikasi(x, v, function () { selesai('Setoran diverifikasi.'); }); };
  var k = el.querySelector('[data-k]'); if (k) k.onclick = function () {
    var a = el.querySelector('#aksiAdmin'); a.innerHTML = '<div class="field"><label for="cat">Alasan koreksi</label><textarea class="input" id="cat" maxlength="300" placeholder="Contoh: jumlah tidak sesuai uang yang diterima"></textarea><div class="err"></div></div><div class="aksi" style="margin-top:0"><button class="btn out" data-tutup>Batal</button><button class="btn dng" id="kirimK">Kirim permintaan</button></div>';
    a.querySelector('#kirimK').onclick = function (e) { var cat = a.querySelector('#cat').value.trim(); if (!cat) { a.querySelector('.err').textContent = 'Tulis alasan koreksi.'; return; } jalankanTulis(e.target, function () { return T('setoran.koreksi', { id: x.id, catatan: cat }, { sesudah: sesudah() }); }).then(function () { selesai('Permintaan koreksi dikirim ke petugas.'); Router.muatUlang(); }).catch(function (er) { toast(er.message, 'gagal'); }); };
  };
  var u = el.querySelector('[data-u]'); if (u) u.onclick = function () {
    var a = el.querySelector('#aksiAdmin'); a.innerHTML = '<div class="field"><label>Total terkumpul</label><input class="input rp" name="total" inputmode="numeric" value="' + rpInput(x.total) + '"><div class="err"></div></div><div class="field"><label>Jumlah disetor</label><input class="input rp" name="disetor" inputmode="numeric" value="' + rpInput(x.disetor) + '"><div class="err"></div></div><div class="aksi" style="margin-top:0"><button class="btn out" data-tutup>Batal</button><button class="btn" id="simpanU">Simpan</button></div>';
    a.querySelectorAll('input').forEach(function (i) { i.addEventListener('input', function () { i.value = rpInput(i.value); }); });
    a.querySelector('#simpanU').onclick = function (e) { var t = rpAngka(a.querySelector('[name=total]').value), s = rpAngka(a.querySelector('[name=disetor]').value); jalankanTulis(e.target, function () { return T('setoran.ubah', { id: x.id, total: t, disetor: s }, { sesudah: sesudah() }); }).then(function () { selesai('Angka setoran diperbarui.'); Router.muatUlang(); }).catch(function (er) { tampilGalat(a, er); }); };
  };
}
Router.daftar('setoran', {
  judul: 'Setoran', kerangka: 'tabel',
  muat: function () { var s = HST.setoran || {}; return [['setoran.list', { status: s.status || 'Semua', id_petugas: s.petugas || '', dari: s.dari || '', sampai: s.sampai || '', hal: s.hal || 1 }]]; },
  render: function (ctx) {
    var me = Sesi.me, admin = me.peran === 'Admin', st = ctx.sama(), ref = (Sesi.boot && Sesi.boot.ref) || {};
    if (!st.status) { st.status = 'Semua'; st.hal = 1; st.petugas = ''; st.dari = ''; st.sampai = ''; }
    var m = this.muat(ctx.q)[0];
    return Q(m[0], m[1]).then(function (d) {
      if (ctx.basi()) return;
      var statuses = ['Semua', 'Menunggu', 'Terverifikasi', 'Koreksi'];
      var baris = d.rows.map(function (x) { return '<tr class="klik" data-id="' + esc(x.id) + '"><td>' + tglPanjang(x.tanggal) + '</td><td>' + (admin ? '<span class="strong">' + esc(x.nama_petugas) + '</span><div class="small muted">' + esc(x.pos || '') + '</div>' : esc(x.pos || '—')) + '</td><td class="right">' + rp(x.total) + '</td><td class="right strong">' + rp(x.disetor) + '</td><td class="right ' + (Number(x.selisih) < 0 ? 'red' : '') + '">' + rp(x.selisih) + '</td><td>' + pill(x.status) + '</td></tr>'; }).join('');
      var kartu = d.rows.map(function (x) { return '<div class="card klik" data-id="' + esc(x.id) + '" style="margin-bottom:10px"><div class="row between"><div><div class="strong">' + (admin ? esc(x.nama_petugas) : tglHari(x.tanggal)) + '</div><div class="small muted">' + (admin ? tglPendek(x.tanggal) + ' · ' : '') + esc(x.pos || '') + '</div></div>' + pill(x.status) + '</div><div class="row between" style="margin-top:10px"><span class="muted small">Disetor</span><span class="strong">' + rp(x.disetor) + '</span></div>' + (Number(x.selisih) !== 0 ? '<div class="row between"><span class="muted small">Selisih</span><span class="red small">' + rp(x.selisih) + '</span></div>' : '') + '</div>'; }).join('');
      ctx.el.innerHTML = '<div class="stack16"><div class="row between wrap"><div class="seg" role="tablist">' + statuses.map(function (s) { return '<button role="tab" class="' + (st.status === s ? 'aktif' : '') + '" data-st="' + s + '">' + (s === 'Koreksi' ? 'Perlu koreksi' : s) + '</button>'; }).join('') + '</div>' + (admin ? '<a class="btn sm" href="#/catat">' + ikon('plus', 'sm') + ' Catat setoran</a>' : '') + '</div>' +
        (admin ? '<div class="filters"><select class="input" data-f="petugas" aria-label="Petugas">' + opsi(ref.petugas || [], st.petugas, 'Semua petugas') + '</select><input class="input" type="date" data-f="dari" value="' + st.dari + '" aria-label="Dari tanggal"><input class="input" type="date" data-f="sampai" value="' + st.sampai + '" aria-label="Sampai tanggal"></div>' : '') +
        '<div class="stats" style="grid-template-columns:repeat(2,1fr)"><div class="stat"><div class="k">Total terkumpul</div><div class="v">' + rp(d.jumlahTerkumpul) + '</div></div><div class="stat"><div class="k">Total disetor</div><div class="v green">' + rp(d.jumlahDisetor) + '</div></div></div>' +
        (d.rows.length ? '<div class="only-desktop"><div class="tablewrap"><table class="tbl"><thead><tr><th>Tanggal</th><th>' + (admin ? 'Petugas' : 'Pos') + '</th><th class="right">Terkumpul</th><th class="right">Disetor</th><th class="right">Selisih</th><th>Status</th></tr></thead><tbody>' + baris + '</tbody></table></div></div><div class="only-mobile">' + kartu + '</div>' + pager(d.total, d.hal, d.per, 'hal') : '<div class="card">' + kosong('dompet', 'Belum ada setoran', 'Tidak ada data untuk filter ini.') + '</div>') + '</div>';
      var cari = function (id) { return d.rows.filter(function (r) { return r.id === id; })[0]; };
      var tindakan = {
        verifikasi: function (x, btn, selesai) {
          // optimistik: layar langsung berubah; bila server menolak, dikembalikan
          Data.ubahLokal('setoran.list', ctx.def.muat()[0][1], function (dd) { dd.rows.forEach(function (r) { if (r.id === x.id) r.status = 'Terverifikasi'; }); });
          selesai(); Router.muatUlang();
          T('setoran.verifikasi', { id: x.id }, { sesudah: ulangSesudah('setoran', {}).concat([['auth.boot', {}]]) }).then(function () { Router.segarkanDiam(); }).catch(function (er) { Data.batalkanOpt(); toast(er.message, 'gagal'); Router.muatUlang(); });
        }
      };
      ctx.on('click', '[data-st]', function (t) { st.status = t.dataset.st; st.hal = 1; Router.muatUlang(); });
      ctx.on('change', '[data-f]', function (t) { st[t.dataset.f] = t.value; st.hal = 1; Router.muatUlang(); });
      ctx.on('click', '[data-act=hal]', function (t) { st.hal = +t.dataset.hal; Router.muatUlang(); });
      ctx.on('click', '[data-id]', function (t) { var x = cari(t.dataset.id); if (x) bukaDetailSetoran(x, admin, ref, tindakan); });
    });
  }
});

/* ============ PENGELUARAN ============ */
function bukaFormPengeluaran(admin, ref, sesudah) {
  var foto = {}, kat = ref.kategori || [];
  var m = Modal.buka('<div class="judul"><h2>Catat pengeluaran</h2><button class="iconbtn" data-tutup aria-label="Tutup">' + ikon('x') + '</button></div><form class="form" id="fPgl" novalidate>' +
    '<div class="field"><label for="jumlah">Jumlah</label><input class="input rp" id="jumlah" name="jumlah" inputmode="numeric" placeholder="0" autocomplete="off"><div class="err"></div></div>' +
    '<div class="field"><label for="kategori">Kategori</label><select class="input" id="kategori" name="kategori">' + opsi(kat) + '</select><div class="err"></div></div>' +
    '<div class="field"><label for="keterangan">Keterangan</label><input class="input" id="keterangan" name="keterangan" maxlength="200" placeholder="Contoh: Beli lampu pos kamling"><div class="err"></div></div>' +
    '<div class="field"><label for="tanggal">Tanggal</label><input class="input" type="date" id="tanggal" name="tanggal" value="' + hariIniLokal() + '" max="' + hariIniLokal() + '"><div class="err"></div></div>' +
    '<div class="field"><label>Foto nota (opsional)</label><div class="dropzone">' + ikon('kamera', 'lg') + '<div class="strong">Ambil atau pilih foto</div><input type="file" accept="image/jpeg,image/png" capture="environment" aria-label="Pilih foto nota"></div></div>' +
    (admin ? '' : '<div class="note">' + ikon('info') + '<span>Pengeluaran menunggu verifikasi bendahara sebelum tampil di halaman warga.</span></div>') +
    '<div class="aksi"><button class="btn out" type="button" data-tutup>Batal</button><button class="btn" type="submit">Simpan</button></div></form>');
  var j = m.el.querySelector('#jumlah'); j.addEventListener('input', function () { j.value = rpInput(j.value); });
  pasangDropzone(m.el, foto);
  m.el.querySelector('#fPgl').addEventListener('submit', function (e) {
    e.preventDefault(); var f = formData(m.el), p = { jumlah: rpAngka(f.jumlah), kategori: f.kategori, keterangan: f.keterangan, tanggal: f.tanggal }; if (foto.foto) p.foto = foto.foto;
    jalankanTulis(e.target.querySelector('button[type=submit]'), function () { return T('pengeluaran.simpan', p, { sesudah: sesudah() }); }).then(function (r) { m.tutup(); toast(r.status === 'Terverifikasi' ? 'Pengeluaran tercatat.' : 'Pengeluaran dikirim, menunggu verifikasi.'); Router.muatUlang(); }).catch(function (er) { tampilGalat(m.el, er); });
  });
}
Router.daftar('pengeluaran', {
  judul: 'Pengeluaran', kerangka: 'tabel',
  muat: function () { var s = HST.pengeluaran || {}; return [['pengeluaran.list', { bulan: s.bulan || bulanIni(), kategori: s.kategori || 'Semua', status: s.status || 'Semua' }]]; },
  render: function (ctx) {
    var admin = Sesi.me.peran === 'Admin', st = ctx.sama(), ref = (Sesi.boot && Sesi.boot.ref) || {}; st.bulan = st.bulan || bulanIni(); st.kategori = st.kategori || 'Semua'; st.status = st.status || 'Semua';
    var m = this.muat()[0];
    return Q(m[0], m[1]).then(function (d) {
      if (ctx.basi()) return;
      var sesudah = function () { return ulangSesudah('pengeluaran', {}).concat([['auth.boot', {}]]); };
      var baris = d.rows.map(function (x) { return '<div class="item"><div class="ic">' + ikon('struk') + '</div><div class="grow" data-detail="' + esc(x.id) + '" style="cursor:pointer"><div class="t">' + esc(x.keterangan) + '</div><div class="s">' + tglPendek(x.tanggal) + ' · ' + pillKat(x.kategori, ref.kategori) + (x.adaBukti ? ' · ' + ikon('gambar', 'sm') : '') + '</div>' + (x.catatan && x.status === 'Ditolak' ? '<div class="small red">Ditolak: ' + esc(x.catatan) + '</div>' : '') + '</div><div style="text-align:right"><div class="strong">' + rp(x.jumlah) + '</div>' + pill(x.status) + (admin && x.status === 'Menunggu' ? '<div class="row" style="margin-top:6px;justify-content:flex-end"><button class="btn sm" data-ok="' + esc(x.id) + '">' + ikon('cek', 'sm') + '</button><button class="btn sm dng" data-no="' + esc(x.id) + '">' + ikon('x', 'sm') + '</button></div>' : '') + '</div></div>'; }).join('');
      ctx.el.innerHTML = '<div class="stack16"><div class="row between wrap">' + navBulan(st.bulan, 'bln-', 'bln+') + '<button class="btn sm" data-act="baru">' + ikon('plus', 'sm') + ' Catat pengeluaran</button></div>' +
        '<div class="filters"><select class="input" data-f="kategori" aria-label="Kategori">' + opsi(ref.kategori || [], st.kategori, 'Semua kategori').replace('value=""', 'value="Semua"') + '</select><select class="input" data-f="status" aria-label="Status">' + ['Semua', 'Menunggu', 'Terverifikasi', 'Ditolak'].map(function (s) { return '<option' + (s === st.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>' +
        '<div class="hero" style="padding:16px"><div class="lbl">Total pengeluaran ' + namaBulan(st.bulan) + '</div><div class="big" style="font-size:26px;line-height:32px">' + rp(d.total) + '</div></div>' +
        '<div class="card">' + (d.rows.length ? baris : kosong('struk', 'Belum ada pengeluaran', 'Tekan "Catat pengeluaran" untuk menambahkan.')) + '</div></div>';
      var cari = function (id) { return d.rows.filter(function (r) { return r.id === id; })[0]; };
      var proses = function (id, status, catatan, btn) { Data.ubahLokal('pengeluaran.list', ctx.def.muat()[0][1], function (dd) { dd.rows.forEach(function (r) { if (r.id === id) r.status = status; }); }); Router.muatUlang(); return T('pengeluaran.verifikasi', { id: id, status: status, catatan: catatan }, { sesudah: sesudah() }).then(function () { toast(status === 'Ditolak' ? 'Pengeluaran ditolak.' : 'Pengeluaran diverifikasi.'); Router.muatUlang(); }).catch(function (er) { Data.batalkanOpt(); toast(er.message, 'gagal'); Router.muatUlang(); }); };
      ctx.on('click', '[data-act]', function (t) { var a = t.dataset.act; if (a === 'baru') bukaFormPengeluaran(admin, ref, sesudah); else { st.bulan = geserBulan(st.bulan, a === 'bln+' ? 1 : -1); Router.muatUlang(); } });
      ctx.on('change', '[data-f]', function (t) { st[t.dataset.f] = t.value; Router.muatUlang(); });
      ctx.on('click', '[data-ok]', function (t) { proses(t.dataset.ok, 'Terverifikasi', '', t); });
      ctx.on('click', '[data-no]', function (t) { var id = t.dataset.no; var mm = Modal.buka('<div class="judul"><h2>Tolak pengeluaran</h2></div><div class="field"><label for="alasan">Alasan penolakan</label><textarea class="input" id="alasan" maxlength="300"></textarea><div class="err"></div></div><div class="aksi"><button class="btn out" data-tutup>Batal</button><button class="btn dng" id="tolak">Tolak</button></div>'); mm.el.querySelector('#tolak').onclick = function () { var a = mm.el.querySelector('#alasan').value.trim(); if (!a) { mm.el.querySelector('.err').textContent = 'Tulis alasan.'; return; } mm.tutup(); proses(id, 'Ditolak', a); }; });
      ctx.on('click', '[data-detail]', function (t) { var x = cari(t.dataset.detail); if (!x) return; var mm = Modal.buka('<div class="judul"><h2>Detail pengeluaran</h2><button class="iconbtn" data-tutup aria-label="Tutup">' + ikon('x') + '</button></div><div class="stack16"><div class="row between"><div class="strong">' + esc(x.keterangan) + '</div>' + pill(x.status) + '</div><div class="stats" style="grid-template-columns:1fr 1fr"><div class="stat"><div class="k">Jumlah</div><div class="v">' + rp(x.jumlah) + '</div></div><div class="stat"><div class="k">Kategori</div><div class="v" style="font-size:15px">' + esc(x.kategori) + '</div></div></div><div class="small muted">' + tglHari(x.tanggal) + ' · dicatat oleh ' + esc(x.penanggung_jawab) + '</div>' + (x.adaBukti ? '<button class="btn out" data-foto>' + ikon('gambar', 'sm') + ' Lihat foto nota</button>' : '') + '</div>', { tanpaFokus: true }); var fb = mm.el.querySelector('[data-foto]'); if (fb) fb.onclick = function () { mm.tutup(); lihatFoto('berkas.ambil', { id: x.id }, 'Foto nota'); }; });
    });
  }
});
