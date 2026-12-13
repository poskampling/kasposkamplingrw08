/* halaman2.js — jadwal, rekap, data induk, pengaturan, ganti sandi */

/* ============ JADWAL JAGA ============ */
function rentangBulan(b) { var p = b.split('-'), akhir = new Date(Date.UTC(+p[0], +p[1], 0)).getUTCDate(); return { dari: b + '-01', sampai: b + '-' + (akhir < 10 ? '0' : '') + akhir, hari: akhir }; }
Router.daftar('jadwal', {
  judul: 'Jadwal Jaga', kerangka: 'tabel',
  muat: function () { var b = (HST.jadwal && HST.jadwal.bulan) || bulanIni(), r = rentangBulan(b); return [['jadwal.list', { dari: r.dari, sampai: r.sampai }]]; },
  render: function (ctx) {
    var admin = Sesi.me.peran === 'Admin', st = ctx.sama(), ref = (Sesi.boot && Sesi.boot.ref) || {}; st.bulan = st.bulan || bulanIni();
    var r = rentangBulan(st.bulan), hariIni = hariIniLokal(), saya = Sesi.me.id_petugas;
    return Q('jadwal.list', { dari: r.dari, sampai: r.sampai }).then(function (d) {
      if (ctx.basi()) return;
      var per = {}; d.rows.forEach(function (j) { (per[j.tanggal] = per[j.tanggal] || []).push(j); });
      var chip = function (j) { var kelas = j.status === 'Ditukar' ? ' tukar' : (j.status === 'Kosong' ? ' kosong' : ''), mine = saya && j.id_petugas === saya; return '<div class="kchip' + kelas + '" style="' + (mine ? 'outline:2px solid var(--mint)' : '') + '" title="' + esc((j.pos || '') + ' · ' + (j.nama || 'Kosong')) + '">' + (ref.pos && ref.pos.length > 1 ? esc((j.pos || '').replace(/^Pos\s*/i, '').slice(0, 10)) + ': ' : '') + esc(j.nama || 'Kosong') + '</div>'; };
      var awal = hariDari(r.dari), sel = ''; ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].forEach(function (h) { sel += '<div class="h">' + h + '</div>'; });
      var kosongAwal = (awal + 6) % 7; for (var i = 0; i < kosongAwal; i++) sel += '<div class="sel luar" aria-hidden="true"></div>';
      var list = '';
      for (var n = 1; n <= r.hari; n++) {
        var t = st.bulan + '-' + (n < 10 ? '0' : '') + n, js = per[t] || [], hi = t === hariIni;
        sel += '<div class="sel' + (admin ? ' admin' : '') + (hi ? ' hariini' : '') + '" ' + (admin ? 'data-tgl="' + t + '" tabindex="0" role="button" aria-label="Atur jadwal ' + tglPanjang(t) + '"' : '') + '><div class="tg">' + n + (hi ? '<em>hari ini</em>' : '') + '</div>' + js.map(chip).join('') + '</div>';
        list += '<div class="item' + (admin ? ' klik' : '') + '" ' + (admin ? 'data-tgl="' + t + '"' : '') + ' style="' + (hi ? 'background:var(--mint-tint);border-radius:12px;padding-left:8px;padding-right:8px' : '') + '"><div class="ic" style="flex-direction:column;line-height:1"><span class="small" style="font-size:10px">' + HR[hariDari(t)].slice(0, 3) + '</span><b>' + n + '</b></div><div class="grow">' + (js.length ? js.map(function (j) { return '<div class="strong">' + esc(j.nama || 'Kosong') + '</div><div class="s">' + esc(j.pos || '') + (j.status === 'Ditukar' ? ' · ditukar' : '') + '</div>'; }).join('') : '<div class="muted small">Belum ada jadwal</div>') + '</div>' + (admin ? ikon('pensil', 'sm') : '') + '</div>';
      }
      ctx.el.innerHTML = '<div class="stack16"><div class="row between wrap">' + navBulan(st.bulan, 'bln-', 'bln+') + (admin ? '<button class="btn sm" data-act="oto">' + ikon('ulang', 'sm') + ' Isi otomatis bulan ini</button>' : '') + '</div>' +
        '<div class="card"><div class="kal bulan" id="kalGrid">' + sel + '</div><div class="only-mobile">' + list + '</div><div class="legendrow"><span><i class="kchip" style="padding:0 8px">&nbsp;</i> Terjadwal</span><span><i class="kchip tukar" style="padding:0 8px">&nbsp;</i> Ditukar</span><span><i class="kchip kosong" style="padding:0 8px">&nbsp;</i> Kosong</span></div></div></div>';
      var sesudah = function () { return [['jadwal.list', { dari: r.dari, sampai: r.sampai }], ['dash.data', {}]]; };
      ctx.on('click', '[data-act=bln-],[data-act=bln+]', function (t) { st.bulan = geserBulan(st.bulan, t.dataset.act === 'bln+' ? 1 : -1); Router.muatUlang(); });
      if (!admin) return;
      ctx.on('click', '[data-tgl]', function (t) {
        var tgl = t.dataset.tgl, js = per[tgl] || [], poss = ref.pos || [];
        var baris = poss.map(function (p, i) { var j = js.filter(function (x) { return x.pos === p; })[0] || {}; return '<div class="field"><label>' + esc(p) + '</label><select class="input" data-pos="' + esc(p) + '"><option value="">— Kosong —</option>' + opsi(ref.petugas || [], j.id_petugas || '') + '</select><label class="row small" style="margin-top:4px"><input type="checkbox" data-tukar="' + esc(p) + '" ' + (j.status === 'Ditukar' ? 'checked' : '') + '> Ditukar dari jadwal awal</label></div>'; }).join('');
        var m = Modal.buka('<div class="judul"><h2>' + tglHari(tgl) + '</h2><button class="iconbtn" data-tutup aria-label="Tutup">' + ikon('x') + '</button></div><div class="form">' + baris + '</div><div class="aksi"><button class="btn out" data-tutup>Batal</button><button class="btn" id="simpanJ">Simpan</button></div>', { tanpaFokus: true });
        m.el.querySelector('#simpanJ').onclick = function (e) {
          var perubahan = [];
          poss.forEach(function (p) { var s = m.el.querySelector('[data-pos="' + p + '"]'), j = js.filter(function (x) { return x.pos === p; })[0] || {}, tk = m.el.querySelector('[data-tukar="' + p + '"]').checked; if ((j.id_petugas || '') !== s.value || (j.status === 'Ditukar') !== tk) perubahan.push({ tanggal: tgl, pos: p, id_petugas: s.value, ditukar: tk }); });
          if (!perubahan.length) return m.tutup();
          jalankanTulis(e.target, function () { return perubahan.reduce(function (pr, p, i) { return pr.then(function () { return T('jadwal.simpan', p, { sesudah: i === perubahan.length - 1 ? sesudah() : undefined }); }); }, Promise.resolve()); }).then(function () { m.tutup(); toast('Jadwal disimpan.'); Router.muatUlang(); }).catch(function (er) { toast(er.message, 'gagal'); });
        };
      });
      ctx.on('click', '[data-act=oto]', function () {
        var pt = ref.petugas || [], m = Modal.buka('<div class="judul"><h2>Isi jadwal otomatis</h2><button class="iconbtn" data-tutup aria-label="Tutup">' + ikon('x') + '</button></div><div class="form"><p class="muted small">Petugas dipilih bergiliran sesuai urutan di bawah. Hari yang sudah punya petugas tidak diubah. Tanggal yang sudah lewat dilewati.</p><div class="field"><label>Pos kamling</label><select class="input" id="otoPos">' + opsi(ref.pos || []) + '</select></div><div class="field"><label>Petugas yang bergiliran</label>' + pt.map(function (p) { return '<label class="row" style="min-height:44px"><input type="checkbox" value="' + esc(p.id) + '" checked> ' + esc(p.nama) + '</label>'; }).join('') + '</div></div><div class="aksi"><button class="btn out" data-tutup>Batal</button><button class="btn" id="otoGo">Isi jadwal ' + namaBulan(st.bulan) + '</button></div>', { tanpaFokus: true });
        m.el.querySelector('#otoGo').onclick = function (e) { var ids = [].slice.call(m.el.querySelectorAll('input[type=checkbox]:checked')).map(function (c) { return c.value; }); if (!ids.length) return toast('Pilih minimal satu petugas.', 'gagal'); jalankanTulis(e.target, function () { return T('jadwal.otomatis', { bulan: st.bulan, pos: m.el.querySelector('#otoPos').value, petugas: ids }, { sesudah: sesudah() }); }).then(function (x) { m.tutup(); toast(x.dibuat + ' hari jaga terisi.'); Router.muatUlang(); }).catch(function (er) { toast(er.message, 'gagal'); }); };
      });
    });
  }
});

/* ============ REKAP & LAPORAN ============ */
Router.daftar('rekap', {
  judul: 'Rekap & Laporan', kerangka: 'tabel',
  muat: function () { var s = HST.rekap || {}; return [['laporan.data', { bulan: s.bulan || bulanIni(), id_petugas: s.petugas || '', kategori: s.kategori || '' }]]; },
  render: function (ctx) {
    var st = ctx.sama(), ref = (Sesi.boot && Sesi.boot.ref) || {}; st.bulan = st.bulan || bulanIni(); st.petugas = st.petugas || ''; st.kategori = st.kategori || '';
    var m = this.muat()[0];
    return Q(m[0], m[1]).then(function (d) {
      if (ctx.basi()) return;
      var nama = (Sesi.boot && Sesi.boot.namaRw) || 'KAS RW 08';
      var minggu = [];
      d.mingguan.forEach(function (w, i) { minggu.push({ label: 'M' + (i + 1), nilai: w.disetor }); });
      var kat = d.kategori.map(function (k) { return { label: k.kategori, nilai: k.jumlah }; });
      var harian = d.harian.map(function (x) { return '<tr><td>' + tglPanjang(x.tanggal) + '</td><td class="right">' + rp(x.terkumpul) + '</td><td class="right green">' + rp(x.disetor) + '</td><td class="right">' + rp(x.pengeluaran) + '</td><td class="right strong">' + rp(x.saldo) + '</td></tr>'; }).join('');
      ctx.el.innerHTML = '<div class="stack16"><div class="cetak-only"><h1 style="font-size:20px">' + esc(nama) + ' — Laporan kas ' + namaBulan(d.bulan) + '</h1><p>Dicetak ' + tglHari(hariIniLokal()) + '. Hanya data yang sudah diverifikasi.</p></div>' +
        '<div class="row between wrap no-print">' + navBulan(st.bulan, 'bln-', 'bln+') + '<div class="row"><button class="btn sm out" data-act="xls">' + ikon('unduh', 'sm') + ' Excel</button><button class="btn sm out" data-act="pdf">' + ikon('cetak', 'sm') + ' PDF</button></div></div>' +
        '<div class="filters"><select class="input" data-f="petugas" aria-label="Petugas">' + opsi(ref.petugas || [], st.petugas, 'Semua petugas') + '</select><select class="input" data-f="kategori" aria-label="Kategori">' + opsi(ref.kategori || [], st.kategori, 'Semua kategori') + '</select></div>' +
        '<div class="hero"><div class="lbl">Saldo akhir ' + namaBulan(d.bulan) + '</div><div class="big">' + rp(d.saldoAkhir) + '</div><div class="sub">Saldo awal bulan: ' + rp(d.saldoAwal) + '</div></div>' +
        '<div class="stats"><div class="stat"><div class="k">Terkumpul</div><div class="v">' + rp(d.total.terkumpul) + '</div></div><div class="stat"><div class="k">Disetor</div><div class="v green">' + rp(d.total.disetor) + '</div></div><div class="stat"><div class="k">Pengeluaran</div><div class="v">' + rp(d.total.pengeluaran) + '</div></div><div class="stat"><div class="k">Selisih bulan ini</div><div class="v">' + rp(d.total.saldo) + '</div></div></div>' +
        '<div class="grid2"><div class="card"><div class="sechead"><h2>Setoran per minggu</h2></div>' + grafikBatang(minggu, { label: 'Setoran per minggu' }) + '</div><div class="card"><div class="sechead"><h2>Pengeluaran per kategori</h2></div>' + (kat.length ? grafikDonut(kat, rp(d.total.pengeluaran)) : kosong('struk', 'Belum ada pengeluaran', 'Tidak ada data pada bulan ini.')) + '</div></div>' +
        '<div class="card"><div class="sechead"><h2>Rincian harian</h2></div>' + (d.harian.length ? '<div class="tablewrap" style="box-shadow:none"><table class="tbl" id="tblRekap"><thead><tr><th>Tanggal</th><th class="right">Terkumpul</th><th class="right">Disetor</th><th class="right">Pengeluaran</th><th class="right">Selisih hari</th></tr></thead><tbody>' + harian + '</tbody><tfoot><tr><td>Total</td><td class="right">' + rp(d.total.terkumpul) + '</td><td class="right">' + rp(d.total.disetor) + '</td><td class="right">' + rp(d.total.pengeluaran) + '</td><td class="right">' + rp(d.total.saldo) + '</td></tr></tfoot></table></div>' : kosong('grafik', 'Belum ada data terverifikasi', 'Setoran dan pengeluaran yang sudah diverifikasi akan muncul di sini.')) + '</div></div>';
      ctx.on('click', '[data-act=bln-],[data-act=bln+]', function (t) { st.bulan = geserBulan(st.bulan, t.dataset.act === 'bln+' ? 1 : -1); Router.muatUlang(); });
      ctx.on('change', '[data-f]', function (t) { st[t.dataset.f] = t.value; Router.muatUlang(); });
      ctx.on('click', '[data-act=pdf]', function () { window.print(); });
      ctx.on('click', '[data-act=xls]', function () {
        var baris = d.harian.map(function (x) { return '<tr><td>' + x.tanggal + '</td><td>' + x.terkumpul + '</td><td>' + x.disetor + '</td><td>' + x.pengeluaran + '</td><td>' + x.saldo + '</td></tr>'; }).join('');
        var html = '<html><head><meta charset="utf-8"></head><body><h3>' + esc(nama) + ' - Laporan kas ' + namaBulan(d.bulan) + '</h3><table border="1"><tr><th>Tanggal</th><th>Terkumpul</th><th>Disetor</th><th>Pengeluaran</th><th>Selisih hari</th></tr>' + baris + '<tr><th>Total</th><th>' + d.total.terkumpul + '</th><th>' + d.total.disetor + '</th><th>' + d.total.pengeluaran + '</th><th>' + d.total.saldo + '</th></tr></table><p>Saldo awal: ' + d.saldoAwal + ' | Saldo akhir: ' + d.saldoAkhir + '</p></body></html>';
        unduhBerkas('laporan-kas-' + d.bulan + '.xls', html, 'application/vnd.ms-excel'); toast('Berkas Excel diunduh.');
      });
    });
  }
});

/* ============ DATA INDUK: warga, petugas, akun ============ */
function formInduk(judul, kolom, awal, simpanFn) {
  var f = kolom.map(function (k) {
    var nilai = awal[k.n] != null ? awal[k.n] : (k.def != null ? k.def : '');
    if (k.tipe === 'select') return '<div class="field"><label for="f_' + k.n + '">' + k.l + '</label><select class="input" id="f_' + k.n + '" name="' + k.n + '">' + k.opsi.map(function (o) { var v = typeof o === 'object' ? o.id : o, l = typeof o === 'object' ? o.nama : o; return '<option value="' + esc(v) + '"' + (String(v) === String(nilai) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select><div class="err"></div></div>';
    return '<div class="field"><label for="f_' + k.n + '">' + k.l + '</label><input class="input" id="f_' + k.n + '" name="' + k.n + '" type="' + (k.tipe || 'text') + '" value="' + (k.tipe === 'password' ? '' : esc(nilai)) + '" ' + (k.ph ? 'placeholder="' + esc(k.ph) + '"' : '') + ' autocomplete="off"' + (k.tipe === 'tel' ? ' inputmode="tel"' : '') + '>' + (k.hint ? '<div class="hint">' + esc(k.hint) + '</div>' : '') + '<div class="err"></div></div>';
  }).join('');
  var m = Modal.buka('<div class="judul"><h2>' + esc(judul) + '</h2><button class="iconbtn" data-tutup aria-label="Tutup">' + ikon('x') + '</button></div><form class="form" novalidate>' + f + '<div class="aksi"><button class="btn out" type="button" data-tutup>Batal</button><button class="btn" type="submit">Simpan</button></div></form>');
  m.el.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); jalankanTulis(e.target.querySelector('button[type=submit]'), function () { return simpanFn(formData(m.el)); }).then(function () { m.tutup(); toast('Tersimpan.'); Router.muatUlang(); }).catch(function (er) { tampilGalat(m.el, er); }); });
}
Router.daftar('data', {
  judul: 'Warga & Petugas', kerangka: 'tabel',
  muat: function (q) { var s0 = HST.data = HST.data || {}; if (q && q.tab && s0.qTab !== q.tab && ['petugas', 'warga', 'akun'].indexOf(q.tab) > -1) { s0.tab = q.tab; s0.qTab = q.tab; } var t = s0.tab || 'petugas'; return [[t + '.list', {}], ['petugas.list', {}]].filter(function (x, i, a) { return i === 0 || x[0] !== a[0][0]; }); },
  render: function (ctx) {
    var st = ctx.sama(); this.muat(ctx.q); st.tab = st.tab || 'petugas';
    return Promise.all(this.muat(ctx.q).map(function (x) { return Q(x[0], x[1]); })).then(function (h) {
      if (ctx.basi()) return;
      var rows = h[0].rows, petugas = (h[1] || h[0]).rows, tab = st.tab, sesudah = function () { return ulangSesudah('data').concat([['auth.boot', {}]]); };
      var lbl = { petugas: 'Petugas jaga', warga: 'Warga', akun: 'Akun login' }[tab], item;
      if (tab === 'petugas') item = rows.map(function (x) { return '<div class="item klik" data-id="' + esc(x.id) + '"><div class="avatar" style="cursor:inherit">' + esc(inisial(x.nama)) + '</div><div class="grow"><div class="t">' + esc(x.nama) + '</div><div class="s">' + esc(x.no_wa || 'tanpa WA') + (x.email ? ' · ' + esc(x.email) : '') + '</div></div>' + (x.aktif === 'YA' ? pill('Terverifikasi').replace('Terverifikasi', 'Aktif') : '<span class="pill draft">Nonaktif</span>') + '</div>'; }).join('');
      if (tab === 'warga') item = rows.map(function (x) { return '<div class="item klik" data-id="' + esc(x.id) + '"><div class="ic">' + ikon('home') + '</div><div class="grow"><div class="t">' + esc(x.nama) + '</div><div class="s">Rumah ' + esc(x.no_rumah) + (x.no_wa ? ' · ' + esc(x.no_wa) : '') + '</div></div>' + (x.aktif === 'YA' ? '' : '<span class="pill draft">Nonaktif</span>') + '</div>'; }).join('');
      var tunggu = tab === 'akun' ? rows.filter(function (x) { return x.aktif === 'MENUNGGU'; }) : [];
      if (tab === 'akun') rows = rows.filter(function (x) { return x.aktif !== 'MENUNGGU'; });
      var blokTunggu = tunggu.length ? '<div class="card" style="border:1.5px solid var(--mint)"><div class="sechead"><h2>Menunggu persetujuan (' + tunggu.length + ')</h2></div>' + tunggu.map(function (x) { return '<div class="item"><div class="avatar" style="cursor:inherit">' + esc(inisial(x.nama)) + '</div><div class="grow"><div class="t">' + esc(x.nama) + '</div><div class="s">' + esc(x.email) + ' · daftar ' + esc(tglPendek(String(x.dibuat || '').slice(0, 10))) + '</div></div><div class="row"><button class="btn sm" data-setujui="' + esc(x.id) + '">Setujui</button><button class="btn sm out" data-tolak="' + esc(x.id) + '" aria-label="Tolak ' + esc(x.nama) + '">Tolak</button></div></div>'; }).join('') + '</div>' : '';
      if (tab === 'akun') item = rows.map(function (x) { return '<div class="item klik" data-id="' + esc(x.id) + '"><div class="avatar" style="cursor:inherit">' + esc(inisial(x.nama)) + '</div><div class="grow"><div class="t">' + esc(x.nama) + ' <span class="pill ' + (x.peran === 'Admin' ? 'info' : 'c1') + '">' + esc(x.peran) + '</span></div><div class="s">' + esc(x.email) + ' · ' + esc(x.metode) + (x.nama_petugas ? ' · ' + esc(x.nama_petugas) : '') + '</div></div>' + (x.aktif === 'YA' ? '' : '<span class="pill draft">Nonaktif</span>') + '</div>'; }).join('');
      ctx.el.innerHTML = '<div class="stack16"><div class="tabs">' + [['petugas', 'Petugas'], ['warga', 'Warga'], ['akun', 'Akun login']].map(function (t) { return '<button class="' + (tab === t[0] ? 'aktif' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
        '<div class="row between"><div class="muted small">' + rows.length + ' ' + lbl.toLowerCase() + '</div><button class="btn sm" data-act="baru">' + ikon('plus', 'sm') + ' Tambah</button></div>' +
        blokTunggu + '<div class="card">' + (rows.length ? item : kosong('orang', 'Belum ada data', 'Tekan Tambah untuk menambahkan.')) + '</div>' +
        (tab === 'akun' ? '<div class="note">' + ikon('info') + '<span>Akun Petugas harus ditautkan ke data petugas. Calon petugas juga bisa mendaftar sendiri lewat tombol Google dan akan muncul di atas untuk Anda setujui. Untuk login Google yang ditambahkan manual, cukup isi email Google yang dipakai. Untuk login email, isi kata sandi awal; pengguna akan diminta menggantinya.</span></div>' : '') + '</div>';
      var cari = function (id) { return rows.filter(function (r) { return r.id === id; })[0] || {}; };
      var buka = function (x) {
        var e = !!x.id, simpan = function (d) { if (e) d.id = x.id; d.aktif = d.aktif === 'YA'; return T(tab + '.simpan', d, { sesudah: sesudah() }); };
        var akt = { n: 'aktif', l: 'Status', tipe: 'select', opsi: [{ id: 'YA', nama: 'Aktif' }, { id: 'TIDAK', nama: 'Nonaktif' }], def: 'YA' };
        var kol = tab === 'petugas' ? [{ n: 'nama', l: 'Nama lengkap' }, { n: 'no_wa', l: 'Nomor WhatsApp', tipe: 'tel', ph: '08123456789' }, { n: 'email', l: 'Email (opsional)', tipe: 'email' }, akt]
          : tab === 'warga' ? [{ n: 'nama', l: 'Nama kepala keluarga' }, { n: 'no_rumah', l: 'Nomor rumah', ph: 'Contoh: A-12' }, { n: 'no_wa', l: 'Nomor WhatsApp (opsional)', tipe: 'tel', ph: '08123456789' }, akt]
          : [{ n: 'nama', l: 'Nama' }, { n: 'email', l: 'Email', tipe: 'email' }, { n: 'metode', l: 'Cara masuk', tipe: 'select', opsi: ['Google', 'Email'], def: 'Google' }, { n: 'peran', l: 'Peran', tipe: 'select', opsi: ['Petugas', 'Admin'], def: 'Petugas' }, { n: 'id_petugas', l: 'Tautkan ke petugas (untuk peran Petugas)', tipe: 'select', opsi: [{ id: '', nama: '— Tidak ada —' }].concat(petugas.filter(function (p) { return p.aktif !== 'TIDAK'; })) }, { n: 'sandi', l: e ? 'Kata sandi baru (kosongkan bila tidak diubah)' : 'Kata sandi awal (login email)', tipe: 'password', hint: 'Minimal 8 karakter, berisi huruf dan angka.' }, akt];
        formInduk(e ? 'Ubah ' + lbl.toLowerCase() : 'Tambah ' + lbl.toLowerCase(), kol, x, simpan);
      };
      ctx.on('click', '[data-setujui]', function (t) {
        var x = tunggu.filter(function (r) { return r.id === t.dataset.setujui; })[0] || {};
        formInduk('Setujui ' + (x.nama || 'pendaftar'), [{ n: 'peran', l: 'Peran', tipe: 'select', opsi: ['Petugas', 'Admin'], def: 'Petugas' }, { n: 'id_petugas', l: 'Data petugas (untuk peran Petugas)', tipe: 'select', hint: 'Pilih petugas yang sudah ada, atau biarkan untuk membuat data petugas baru dari nama pendaftar.', opsi: [{ id: '', nama: '— Buat data petugas baru dari nama ini —' }].concat(petugas.filter(function (p) { return p.aktif !== 'TIDAK'; })) }], {}, function (d) { return T('akun.setujui', { id: x.id, peran: d.peran, id_petugas: d.id_petugas }, { sesudah: sesudah() }); });
      });
      ctx.on('click', '[data-tolak]', function (t) {
        var id = t.dataset.tolak, x = tunggu.filter(function (r) { return r.id === id; })[0] || {};
        Modal.konfirmasi('Tolak pendaftaran?', (x.nama || 'Pendaftar') + ' (' + (x.email || '') + ') tidak akan bisa masuk.', 'Tolak', true).then(function (y) { if (y) T('akun.tolak', { id: id }, { sesudah: sesudah() }).then(function () { toast('Pendaftaran ditolak.'); Router.muatUlang(); }).catch(function (er) { toast(er.message, 'gagal'); }); });
      });
      ctx.on('click', '[data-tab]', function (t) { st.tab = t.dataset.tab; Router.muatUlang(); });
      ctx.on('click', '[data-act=baru]', function () { buka({}); });
      ctx.on('click', '.item[data-id]', function (t) { buka(cari(t.dataset.id)); });
    });
  }
});

/* ============ PENGATURAN ============ */
var TOGGLES = [['NOTIF_EMAIL_AKTIF', 'Notifikasi email', 'Saklar utama untuk semua email'], ['NOTIF_WA_AKTIF', 'Notifikasi WhatsApp', 'Perlu token Fonnte di tab Keamanan'], ['NOTIF_SETORAN_MASUK', 'Setoran masuk', 'Beri tahu bendahara setiap ada setoran'], ['NOTIF_SETORAN_DIPROSES', 'Setoran diproses', 'Beri tahu petugas saat diverifikasi / dikoreksi'], ['NOTIF_PENGELUARAN_BARU', 'Pengeluaran baru', 'Beri tahu bendahara saat petugas mencatat pengeluaran'], ['NOTIF_RINGKASAN_HARIAN', 'Ringkasan harian', 'Satu email ringkasan sekitar pukul 22.00'], ['NOTIF_PENGINGAT_JAGA', 'Pengingat jaga', 'Ingatkan petugas yang jaga besok sekitar pukul 16.00'], ['NOTIF_AKUN_BARU', 'Pendaftar baru', 'Beri tahu bendahara saat ada pendaftar baru, dan beri tahu pendaftar saat disetujui']];
Router.daftar('pengaturan', {
  judul: 'Pengaturan', kerangka: 'form',
  muat: function () { var t = (HST.pengaturan && HST.pengaturan.tab) || 'umum'; return t === 'log' ? [['log.list', {}]] : [['set.get', {}]]; },
  render: function (ctx) {
    var st = ctx.sama(); st.tab = st.tab || 'umum'; var me = Sesi.me;
    return Promise.all(this.muat().map(function (x) { return Q(x[0], x[1]); })).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], tab = st.tab, isi = '', sesudah = function () { return ulangSesudah('pengaturan').concat([['auth.boot', {}]]); };
      var P = function (k) { return d.pengaturan && d.pengaturan[k] ? d.pengaturan[k].nilai : ''; };
      var urlIsi = function (v) { return /^https:\/\//.test(v || '') ? v : (location.origin + location.pathname).replace(/index\.html$/, ''); };
      var inp = function (k, l, tipe, hint) { return '<div class="field"><label for="s_' + k + '">' + l + '</label><input class="input" id="s_' + k + '" name="' + k + '" type="' + (tipe || 'text') + '" value="' + esc(k === 'APP_URL' ? urlIsi(P(k)) : P(k)) + '" autocomplete="off">' + (hint ? '<div class="hint">' + hint + '</div>' : '') + '<div class="err"></div></div>'; };
      var chipHtml = function (v) { return '<span class="chipx" data-v="' + esc(v) + '"><span>' + esc(v) + '</span><button type="button" data-hapus-item aria-label="Hapus ' + esc(v) + '">' + ikon('x', 'sm') + '</button></span>'; };
      var lst = function (k, l, hint) { var arr = String(P(k) || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); return '<div class="field" data-daftar="' + k + '"><label for="t_' + k + '">' + l + '</label><div class="chips" data-chips>' + arr.map(chipHtml).join('') + '</div><div class="row"><input class="input" id="t_' + k + '" data-tambah-in maxlength="40" placeholder="Ketik nama baru" autocomplete="off"><button class="btn out" type="button" data-tambah>' + ikon('plus', 'sm') + ' Tambah</button></div><input type="hidden" name="' + k + '" value="' + esc(arr.join(',')) + '"><div class="hint">' + hint + '</div><div class="err"></div></div>'; };
      if (tab === 'umum') isi = '<form class="form card" id="fSet" novalidate>' + inp('NAMA_RW', 'Nama RW / aplikasi') + inp('SALDO_AWAL', 'Saldo awal kas (Rp)', 'text', 'Saldo sebelum aplikasi dipakai. Hanya angka.') + lst('KATEGORI', 'Kategori pengeluaran', 'Muncul sebagai pilihan (dropdown) di formulir pengeluaran. Klik × untuk menghapus. Data lama tidak ikut terhapus.') + lst('POS_LIST', 'Daftar pos kamling', 'Muncul sebagai pilihan (dropdown) di jadwal jaga. Klik × untuk menghapus. Jadwal lama tidak ikut terhapus.') + inp('APP_URL', 'Alamat aplikasi', 'url', 'Dipakai sebagai tautan di email notifikasi. Terisi otomatis dengan alamat yang sedang Anda buka; tekan Simpan.') + '<div class="item" style="padding-left:0;padding-right:0"><div class="grow"><div class="t">Pendaftaran mandiri lewat Google</div><div class="s">Calon petugas bisa mendaftar sendiri. Akun baru baru aktif setelah Anda setujui.</div></div><label class="toggle"><input type="checkbox" name="PENDAFTARAN_MANDIRI" ' + (P('PENDAFTARAN_MANDIRI') !== 'TIDAK' ? 'checked' : '') + ' aria-label="Pendaftaran mandiri"><i></i></label></div><button class="btn" type="submit">Simpan pengaturan</button></form>';
      if (tab === 'notif') isi = '<form class="form card" id="fSet" novalidate>' + inp('EMAIL_BENDAHARA', 'Email bendahara', 'text', 'Penerima notifikasi setoran. Boleh lebih dari satu, pisahkan dengan koma. Kosong = semua admin aktif.') + inp('WA_BENDAHARA', 'WhatsApp bendahara', 'tel', 'Contoh 08123456789. Dipakai bila WhatsApp diaktifkan.') +
        '<div class="stack16" style="gap:0">' + TOGGLES.map(function (t) { return '<div class="item"><div class="grow"><div class="t">' + t[1] + '</div><div class="s">' + t[2] + '</div></div><label class="toggle"><input type="checkbox" name="' + t[0] + '" ' + (P(t[0]) === 'YA' ? 'checked' : '') + ' aria-label="' + t[1] + '"><i></i></label></div>'; }).join('') + '</div>' +
        '<div class="small muted">Sisa kuota email hari ini: <b>' + (d.kuotaEmail == null ? 'tidak diketahui' : d.kuotaEmail) + '</b> (akun Google gratis ±100 email/hari).</div><div class="row wrap"><button class="btn" type="submit">Simpan</button><button class="btn out" type="button" data-tes="EMAIL">Kirim email tes</button><button class="btn out" type="button" data-tes="WA">Kirim WA tes</button></div></form>';
      if (tab === 'keamanan') {
        var R = d.rahasia || {}, rahasia = function (k, l, hint, tipe) { var r = R[k] || {}; return '<div class="field"><label for="r_' + k + '">' + l + '</label><div class="row"><input class="input" id="r_' + k + '" data-r="' + k + '" type="' + (tipe || 'password') + '" autocomplete="off" placeholder="' + (r.ada ? esc(r.samar) + ' (tersimpan)' : 'Belum diisi') + '"><button class="btn" data-simpan-r="' + k + '">Simpan</button>' + (r.ada ? '<button class="btn dng" data-hapus-r="' + k + '" aria-label="Hapus ' + l + '">' + ikon('x', 'sm') + '</button>' : '') + '</div><div class="hint">' + hint + '</div></div>'; };
        isi = '<div class="card form"><h2>Login Google</h2>' + rahasia('GOOGLE_CLIENT_ID', 'Google Client ID', 'Berakhiran .apps.googleusercontent.com. Lihat panduan bagian C. Bukan rahasia, tetapi disimpan di server agar bisa diganti tanpa memasang ulang aplikasi.', 'text') + '</div><div class="card form"><h2>WhatsApp (Fonnte)</h2>' + rahasia('FONNTE_TOKEN', 'Token Fonnte', 'Rahasia: hanya tersimpan di server (Script Properties) dan tidak pernah ditampilkan lagi secara utuh.') + '</div>' +
          (me.darurat ? '<div class="card form"><h2>Sandi akses darurat</h2><div class="note warn">' + ikon('awas') + '<span>Anda masuk lewat akses darurat. Ganti sandi bawaan dengan yang baru dan catat di tempat aman.</span></div><div class="field"><label for="sandiDar">Sandi darurat baru</label><input class="input" id="sandiDar" type="password" autocomplete="new-password"><div class="hint">Minimal 12 karakter, berisi huruf dan angka.</div><div class="err"></div></div><button class="btn" data-ganti-dar>Ganti sandi darurat</button></div>' : '');
      }
      if (tab === 'impor') isi = '<div class="card form"><h2>Import dari aplikasi / spreadsheet lama</h2><p class="muted small">Spreadsheet lama hanya dibaca, tidak diubah. Aman dijalankan berulang: data yang sudah ada dilewati. Pakai akun Google yang sama dengan pemilik spreadsheet lama.</p><div class="field"><label for="imSumber">Alamat atau ID spreadsheet lama</label><input class="input" id="imSumber" placeholder="https://docs.google.com/spreadsheets/d/…"></div><div class="field"><label>Data yang dipindahkan</label><div class="row wrap">' + ['Warga', 'Petugas', 'Setoran', 'Pengeluaran'].map(function (t) { return '<label class="row" style="min-height:44px;margin-right:12px"><input type="checkbox" data-im="' + t + '" checked> ' + t + '</label>'; }).join('') + '</div></div><div class="row wrap"><button class="btn out" data-pindai>' + ikon('cari', 'sm') + ' Pindai dulu (tanpa menyimpan)</button><button class="btn" data-jalan disabled>Jalankan import</button></div><div id="hasilIm"></div></div>';
      if (tab === 'log') isi = '<div class="card">' + (d.rows.length ? d.rows.map(function (x) { return '<div class="item"><div class="grow"><div class="t">' + esc(x.aksi) + '</div><div class="s">' + esc(x.email) + (x.detail ? ' · ' + esc(x.detail) : '') + '</div></div><div class="small muted">' + esc(waktuPendek(x.waktu)) + '</div></div>'; }).join('') : kosong('file', 'Belum ada aktivitas', '')) + '</div>';
      ctx.el.innerHTML = '<div class="main sempit" style="max-width:720px;padding:0"><div class="stack16"><div class="tabs">' + [['umum', 'Umum'], ['notif', 'Notifikasi'], ['keamanan', 'Keamanan'], ['impor', 'Import'], ['log', 'Aktivitas']].map(function (t) { return '<button class="' + (tab === t[0] ? 'aktif' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' + isi + '</div></div>';
      ctx.on('click', '[data-tab]', function (t) { st.tab = t.dataset.tab; Router.muatUlang(); });
      var sinkronDaftar = function (box) { var vs = [].slice.call(box.querySelectorAll('[data-chips] .chipx')).map(function (c) { return c.dataset.v; }); box.querySelector('input[type=hidden]').value = vs.join(','); };
      var tambahItem = function (box) {
        var inpEl = box.querySelector('[data-tambah-in]'), v = inpEl.value.replace(/,/g, ' ').replace(/\s+/g, ' ').trim(), err = box.querySelector('.err');
        if (!v) { err.textContent = 'Ketik nama dulu.'; return; }
        var ada = [].slice.call(box.querySelectorAll('.chipx')).some(function (c) { return c.dataset.v.toLowerCase() === v.toLowerCase(); });
        if (ada) { err.textContent = '"' + v + '" sudah ada di daftar.'; return; }
        err.textContent = ''; box.querySelector('[data-chips]').insertAdjacentHTML('beforeend', chipHtml(v)); inpEl.value = ''; sinkronDaftar(box); inpEl.focus();
      };
      ctx.on('click', '[data-tambah]', function (t) { tambahItem(t.closest('[data-daftar]')); });
      ctx.on('click', '[data-hapus-item]', function (t) { var box = t.closest('[data-daftar]'); if (box.querySelectorAll('.chipx').length <= 1) { box.querySelector('.err').textContent = 'Minimal harus ada satu isi.'; return; } t.closest('.chipx').remove(); box.querySelector('.err').textContent = ''; sinkronDaftar(box); });
      ctx.el.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-tambah-in]')) { e.preventDefault(); tambahItem(e.target.closest('[data-daftar]')); } });
      var fs = ctx.el.querySelector('#fSet');
      if (fs) fs.addEventListener('submit', function (e) { e.preventDefault(); var f = formData(ctx.el), items = {}; Object.keys(f).forEach(function (k) { items[k] = typeof f[k] === 'boolean' ? (f[k] ? 'YA' : 'TIDAK') : f[k]; }); if (items.SALDO_AWAL != null) items.SALDO_AWAL = String(rpAngka(items.SALDO_AWAL)); jalankanTulis(e.target.querySelector('button[type=submit]'), function () { return T('set.simpan', { items: items }, { sesudah: sesudah() }); }).then(function () { toast('Pengaturan disimpan.'); ctx.el.dataset.kotor = ''; Router.muatUlang(); }).catch(function (er) { tampilGalat(ctx.el, er); }); });
      ctx.on('click', '[data-tes]', function (t) { jalankanTulis(t, function () { return T('notif.tes', { kanal: t.dataset.tes }); }).then(function (r) { toast('Tes dikirim ke ' + r.tujuan + '. Cek dalam ±1 menit.'); }).catch(function (er) { toast(er.message, 'gagal'); }); });
      ctx.on('click', '[data-simpan-r]', function (t) { var k = t.dataset.simpanR, v = ctx.el.querySelector('[data-r="' + k + '"]').value.trim(); if (!v) return toast('Isi nilainya dulu.', 'gagal'); jalankanTulis(t, function () { return T('rahasia.simpan', { kunci: k, nilai: v }, { sesudah: sesudah() }); }).then(function () { toast('Tersimpan.'); Router.muatUlang(); }).catch(function (er) { toast(er.message, 'gagal'); }); });
      ctx.on('click', '[data-hapus-r]', function (t) { var k = t.dataset.hapusR; Modal.konfirmasi('Hapus nilai ini?', 'Nilai yang tersimpan di server akan dihapus.', 'Hapus', true).then(function (y) { if (y) T('rahasia.simpan', { kunci: k, nilai: '__HAPUS__' }, { sesudah: sesudah() }).then(function () { toast('Dihapus.'); Router.muatUlang(); }).catch(function (er) { toast(er.message, 'gagal'); }); }); });
      ctx.on('click', '[data-ganti-dar]', function (t) { var v = ctx.el.querySelector('#sandiDar').value; jalankanTulis(t, function () { return T('auth.gantiDarurat', { baru: v }); }).then(function () { toast('Sandi darurat diganti. Silakan masuk lagi.'); Sesi.hapus(); location.hash = '#/masuk'; Router.mode = ''; Router.tampilkan(); }).catch(function (er) { ctx.el.querySelector('#sandiDar').parentNode.querySelector('.err').textContent = er.message; }); });
      var impor = function (aksi, btn) {
        var tab = [].slice.call(ctx.el.querySelectorAll('[data-im]:checked')).map(function (c) { return c.dataset.im; }), sumber = ctx.el.querySelector('#imSumber').value.trim();
        if (!sumber) return toast('Isi alamat spreadsheet lama.', 'gagal'); if (!tab.length) return toast('Pilih minimal satu data.', 'gagal');
        jalankanTulis(btn, function () { return T(aksi, { sumber: sumber, tab: tab }, aksi === 'import.jalankan' ? { sesudah: [['auth.boot', {}]] } : {}); }).then(function (r) {
          var h = '<div class="tablewrap" style="box-shadow:none;margin-top:12px"><table class="tbl" style="min-width:420px"><thead><tr><th>Data</th><th class="right">Di sumber</th><th class="right">Ditambah</th><th class="right">Diperbarui</th><th class="right">Dilewati</th></tr></thead><tbody>' + Object.keys(r.laporan).map(function (k) { var l = r.laporan[k]; return '<tr><td>' + k + '</td><td class="right">' + l.sumber + '</td><td class="right strong">' + l.tambah + '</td><td class="right">' + l.ubah + '</td><td class="right">' + l.lewati + '</td></tr>'; }).join('') + '</tbody></table></div>' + (r.peringatan.length ? '<div class="note warn" style="margin-top:12px">' + ikon('awas') + '<ul style="margin:0;padding-left:16px">' + r.peringatan.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul></div>' : '') + '<div class="note ' + (r.dryRun ? '' : 'ok') + '" style="margin-top:12px">' + ikon(r.dryRun ? 'info' : 'cek') + '<span>' + (r.dryRun ? 'Ini hasil pindai: belum ada data yang disimpan. Bila sudah sesuai, tekan "Jalankan import".' : 'Import selesai dari "' + esc(r.sumber.nama) + '".') + '</span></div>';
          ctx.el.querySelector('#hasilIm').innerHTML = h; ctx.el.querySelector('[data-jalan]').disabled = !r.dryRun; if (!r.dryRun) { toast('Import selesai.'); }
        }).catch(function (er) { toast(er.message, 'gagal'); });
      };
      ctx.on('click', '[data-pindai]', function (t) { impor('import.pindai', t); });
      ctx.on('click', '[data-jalan]', function (t) { Modal.konfirmasi('Jalankan import?', 'Data dari spreadsheet lama akan ditambahkan ke aplikasi ini. Data yang sudah ada tidak digandakan.', 'Jalankan').then(function (y) { if (y) impor('import.jalankan', t); }); });
    });
  }
});

/* ============ GANTI SANDI ============ */
Router.daftar('ganti-sandi', {
  judul: 'Ganti kata sandi', kerangka: 'form',
  render: function (ctx) {
    var wajib = Sesi.me.wajibGanti;
    ctx.el.innerHTML = '<div class="main sempit" style="padding:0"><div class="card"><form class="form" id="fGanti" novalidate><h2>Ganti kata sandi</h2>' + (wajib ? '<div class="note warn">' + ikon('awas') + '<span>Kata sandi Anda masih sementara. Buat kata sandi baru untuk melanjutkan.</span></div>' : '') + (Sesi.me.darurat ? '<div class="note bad">Akun darurat diganti lewat Pengaturan → Keamanan.</div>' : '') +
      '<div class="field"><label for="lama">Kata sandi saat ini</label><input class="input" id="lama" name="lama" type="password" autocomplete="current-password" data-fokus><div class="err"></div></div><div class="field"><label for="baru">Kata sandi baru</label><input class="input" id="baru" name="baru" type="password" autocomplete="new-password"><div class="hint">Minimal 8 karakter, berisi huruf dan angka.</div><div class="err"></div></div><button class="btn" type="submit">Simpan kata sandi</button></form></div></div>';
    ctx.el.querySelector('#fGanti').addEventListener('submit', function (e) { e.preventDefault(); var d = formData(ctx.el); jalankanTulis(e.target.querySelector('button[type=submit]'), function () { return T('auth.gantiSandi', d, { lengkap: true }); }).then(function (r) { Sesi.simpan(r.data.token, r.data.me); Router.mode = ''; toast('Kata sandi diganti.'); location.hash = '#/beranda'; }).catch(function (er) { tampilGalat(ctx.el, er); }); });
  }
});
