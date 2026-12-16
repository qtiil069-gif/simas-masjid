// Menu Ramadhan: jadwal & petugas, takjil, infaq, i'tikaf, dan laporan.
// Satu tabel ramadhan_records; tab memfilter record_type. RLS sama seperti modul zakat/qurban.
extraTables.push('ramadhan_records');
deletable.push('ramadhan_records');
menus.splice(3, 0, ['ramadhan', 'Ramadhan']);
paintNav = () => {
  const glyphs = ['▦', '▣', '▤', '☾', '♡', '♧', '◇', '♙', '▥'];
  $('#nav').innerHTML = menus.map(([id, name], i) =>
    `<button data-page="${id}"><span class="nav-glyph">${glyphs[i]}</span>${name}</button>`).join('');
};
paintNav();

const ramadhanTypes = {
  ramadhan_jadwal: 'jadwal',
  ramadhan_takjil: 'takjil',
  ramadhan_infaq: 'infaq',
  ramadhan_itikaf: 'itikaf'
};
Object.assign(tableNames, {
  ramadhan_records: 'Ramadhan (semua catatan)',
  ramadhan_jadwal: 'Jadwal & Petugas',
  ramadhan_takjil: 'Takjil & Buka Bersama',
  ramadhan_infaq: 'Infaq Ramadhan',
  ramadhan_itikaf: "I'tikaf & Sahur",
  ramadhan_laporan: 'Laporan Ramadhan'
});
moduleTabs.ramadhan = [...Object.keys(ramadhanTypes), 'ramadhan_laporan'];
ensureModules();

const ramadhanRows = (type, y = season) =>
  (db.ramadhan_records || []).filter(r => r.year === Number(y) && (!type || r.record_type === type))
    .sort((a, b) => String(a.occurred_on).localeCompare(String(b.occurred_on)));
function ramadhanTotals(y = season) {
  const infaq = ramadhanRows('infaq', y), takjil = ramadhanRows('takjil', y);
  const sum = (rows, k) => rows.reduce((n, r) => n + Number(r[k] || 0), 0);
  return {
    infaqIn: sum(infaq.filter(r => r.kind === 'income'), 'amount'),
    infaqOut: sum(infaq.filter(r => r.kind === 'expense'), 'amount'),
    porsi: sum(takjil, 'quantity'),
    anggaranTakjil: sum(takjil, 'amount'),
    jadwal: ramadhanRows('jadwal', y).length,
    peserta: sum(ramadhanRows('itikaf', y), 'quantity')
  };
}
function ramadhanSummary(y = season) {
  const v = ramadhanTotals(y);
  return [['Rekap Ramadhan ' + yearLabel(y), 'Jumlah'],
    ['Jadwal & petugas tercatat', v.jadwal],
    ['Takjil / buka bersama (porsi)', v.porsi],
    ['Anggaran takjil (Rp)', v.anggaranTakjil],
    ['Infaq Ramadhan diterima (Rp)', v.infaqIn],
    ['Infaq Ramadhan dikeluarkan (Rp)', v.infaqOut],
    ['Saldo infaq Ramadhan (Rp)', v.infaqIn - v.infaqOut],
    ["Peserta i'tikaf & sahur (orang)", v.peserta]];
}

const ramadhanReportRows = reportRows;
reportRows = (t, rows) => {
  if (t === 'ramadhan_laporan') return ramadhanSummary();
  if (t !== 'ramadhan_records' && !ramadhanTypes[t]) return ramadhanReportRows(t, rows);
  const type = ramadhanTypes[t];
  rows = rows || ramadhanRows(type);
  if (type === 'jadwal') return [['Tanggal', 'Kegiatan', 'Petugas', 'Tema / Judul', 'Catatan'],
    ...rows.map(r => [r.occurred_on, r.category, r.person_name, r.title, r.notes])];
  if (type === 'takjil') return [['Tanggal', 'Donatur', 'Menu', 'Jumlah porsi', 'Anggaran (Rp)', 'Catatan'],
    ...rows.map(r => [r.occurred_on, r.person_name, r.title, Number(r.quantity), Number(r.amount), r.notes])];
  if (type === 'infaq') return [['Tanggal', 'Jenis', 'Sumber / Keperluan', 'Nominal (Rp)', 'Catatan'],
    ...rows.map(r => [r.occurred_on, r.kind === 'income' ? 'Pemasukan' : 'Pengeluaran', r.title, Number(r.amount), r.notes])];
  if (type === 'itikaf') return [['Tanggal', 'Nama peserta / Kelompok', 'Kegiatan', 'Jumlah orang', 'Konsumsi (Rp)', 'Catatan'],
    ...rows.map(r => [r.occurred_on, r.person_name, r.category, Number(r.quantity), Number(r.amount), r.notes])];
  const typeLabels = { jadwal: 'Jadwal & Petugas', takjil: 'Takjil & Buka Bersama', infaq: 'Infaq Ramadhan', itikaf: "I'tikaf & Sahur" };
  return [['Tanggal', 'Bagian', 'Kegiatan / Jenis', 'Nama / Donatur / Petugas', 'Judul / Menu / Keperluan', 'Jumlah', 'Nominal (Rp)', 'Catatan'],
    ...rows.map(r => [r.occurred_on, typeLabels[r.record_type] || r.record_type,
      r.record_type === 'infaq' ? (r.kind === 'income' ? 'Pemasukan' : 'Pengeluaran') : r.category,
      r.person_name, r.title, Number(r.quantity), Number(r.amount), r.notes])];
};

const ramadhanFiltered = filteredModule;
filteredModule = () => {
  if (page !== 'ramadhan') return ramadhanFiltered();
  if (section === 'ramadhan_laporan') return [];
  const q = ($('#module-search')?.value || '').toLowerCase();
  return ramadhanRows(ramadhanTypes[section])
    .filter(r => reportRows(section, [r])[1].join(' ').toLowerCase().includes(q));
};

const ramadhanModuleTable = moduleTable;
moduleTable = () => {
  if (page !== 'ramadhan') return ramadhanModuleTable();
  if (section === 'ramadhan_laporan') { $('#module-list').innerHTML = plainTable(ramadhanSummary()); return; }
  const rows = filteredModule();
  $('#module-list').innerHTML = plainTable(reportRows(section, rows), rows.map(r =>
    moduleEdit() && !moduleError
      ? `<div class="action-buttons"><button class="link" data-module-edit="ramadhan_records" data-id="${esc(r.id)}">Edit</button>${deleteButton('ramadhan_records', r.id)}</div>`
      : ''));
};

const ramadhanPage = renderModulePage;
renderModulePage = () => {
  if (page !== 'ramadhan') return ramadhanPage();
  if (!moduleTabs.ramadhan.includes(section)) section = 'ramadhan_jadwal';
  const v = ramadhanTotals();
  return top('Pengelolaan Ramadhan', 'Jadwal petugas, takjil, infaq, dan i’tikaf dalam satu tempat.', periodSelect())
    + statusBar() + moduleBanner()
    + (!allowedModule()
      ? '<div class="panel empty">Data Ramadhan hanya dapat diakses oleh admin, bendahara, dan takmir.</div>'
      : `<div class="stats">${stat('Saldo infaq Ramadhan', money(v.infaqIn - v.infaqOut), 'Penerimaan dikurangi pengeluaran', '☾')}${stat('Takjil terkumpul', fmt(v.porsi) + ' porsi', 'Anggaran ' + money(v.anggaranTakjil), '♡')}${stat('Jadwal & petugas', v.jadwal, 'Catatan tahun ' + yearLabel(season), '▤')}${stat("Peserta i'tikaf", fmt(v.peserta) + ' orang', "I'tikaf, sahur & qiyamul lail", '✓')}</div>`
      + `<div class="module-tabs">${moduleTabs.ramadhan.map(t => `<button class="${section === t ? 'selected' : ''}" data-tab="${t}">${tableNames[t]}</button>`).join('')}</div>`
      + `<section class="panel"><div class="panel-head"><div><h3>${tableNames[section]}</h3><p>Catatan tahun ${yearLabel(season)}</p></div>`
      + (moduleEdit() && !moduleError && section !== 'ramadhan_laporan'
        ? `<button class="primary" data-module-add="ramadhan_records">＋ Tambah data</button>` : '')
      + `</div><div class="toolbar"><input id="module-search" aria-label="Cari data Ramadhan" placeholder="Cari nama, kegiatan, atau keterangan…"><button class="secondary" id="module-xlsx">Ekspor ▾</button></div><div id="module-list"></div></section>`
      + '<div class="note">Infaq Ramadhan dicatat terpisah dari kas umum dan dana zakat. Gunakan Edit untuk koreksi atau Hapus untuk menghapus catatan yang tidak digunakan lagi.</div>');
};

const ramadhanForm = fillModuleForm;
fillModuleForm = (t, id) => {
  if (t !== 'ramadhan_records') return ramadhanForm(t, id);
  if (!moduleEdit() || moduleError) return toast(moduleError || 'Hanya admin dan bendahara dapat mengubah data.');
  const r = (db.ramadhan_records || []).find(x => x.id === id) || {};
  const type = r.record_type || ramadhanTypes[section] || 'jadwal';
  let h = yearField(r) + field('occurred_on', 'Tanggal', r.occurred_on || today, 'date');
  if (type === 'jadwal') h += select('category', 'Kegiatan',
    ['Tarawih', 'Kultum / Ceramah', 'Tadarus', 'Buka Bersama', 'Sahur', 'Shalat Idul Fitri', 'Lainnya'].map(x => [x, x]), r.category || 'Tarawih')
    + field('person_name', 'Petugas (imam / bilal / penceramah)', r.person_name || '', 'text', 'required maxlength="150"')
    + field('title', 'Tema / Judul (opsional)', r.title || '', 'text', 'maxlength="250"');
  if (type === 'takjil') h += field('person_name', 'Donatur', r.person_name || '', 'text', 'required maxlength="150"')
    + field('title', 'Menu', r.title || '', 'text', 'required maxlength="250"')
    + field('quantity', 'Jumlah porsi', r.quantity ?? '', 'number', 'required min="1" max="1000000" step="1"')
    + field('amount', 'Anggaran (Rp, opsional)', r.amount ?? 0, 'number', 'min="0" max="999999999999" step="0.01"');
  if (type === 'infaq') h += select('kind', 'Jenis', [['income', 'Pemasukan'], ['expense', 'Pengeluaran']], r.kind || 'income')
    + field('title', 'Sumber / Keperluan', r.title || '', 'text', 'required maxlength="250"')
    + field('amount', 'Nominal (Rp)', r.amount ?? '', 'number', 'required min="0.01" max="999999999999" step="0.01"');
  if (type === 'itikaf') h += field('person_name', 'Nama peserta / Kelompok', r.person_name || '', 'text', 'required maxlength="150"')
    + select('category', 'Kegiatan', ["I'tikaf", 'Sahur', 'Qiyamul Lail', 'Lainnya'].map(x => [x, x]), r.category || "I'tikaf")
    + field('quantity', 'Jumlah orang', r.quantity ?? 1, 'number', 'required min="1" max="1000000" step="1"')
    + field('amount', 'Konsumsi (Rp, opsional)', r.amount ?? 0, 'number', 'min="0" max="999999999999" step="0.01"');
  h += field('notes', 'Catatan (opsional)', r.notes || '', 'text', 'maxlength="1000"');
  const tab = Object.keys(ramadhanTypes).find(k => ramadhanTypes[k] === type);
  $('#modal-title').textContent = (id ? 'Edit · ' : 'Tambah · ') + tableNames[tab];
  $('#form').innerHTML = h + '<p id="form-error" class="error-text" role="alert"></p><button type="submit" class="primary">Simpan data</button>';
  const f = $('#form');
  f.onsubmit = async e => {
    e.preventDefault();
    const b = f.querySelector('[type=submit]'); b.disabled = true;
    try {
      const d = Object.fromEntries(new FormData(f));
      Object.keys(d).forEach(k => { if (typeof d[k] === 'string') d[k] = d[k].trim(); });
      Object.assign(d, {
        record_type: type, year: Number(d.year),
        quantity: Number(d.quantity || 0), amount: Number(d.amount || 0),
        category: d.category || '', person_name: d.person_name || '', title: d.title || '',
        kind: type === 'infaq' ? d.kind : null, notes: d.notes || ''
      });
      if (!Number.isInteger(d.year) || d.year < 2000 || d.year > 2200) throw Error('Tahun tidak valid.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d.occurred_on)) throw Error('Tanggal tidak valid.');
      if (type === 'infaq' && !(d.amount > 0)) throw Error('Nominal infaq wajib lebih dari nol.');
      if ((type === 'takjil' || type === 'itikaf') && !(d.quantity > 0)) throw Error('Jumlah wajib lebih dari nol.');
      await saveModule('ramadhan_records', id, d);
      $('#modal').close(); render(); toast('✓ Data Ramadhan berhasil disimpan');
    } catch (err) {
      $('#form-error').textContent = /ramadhan_records|schema cache|does not exist/i.test(err.message)
        ? 'Pembaruan database Ramadhan belum dipasang. Administrator perlu menjalankan migrasi 20261216_ramadhan.sql di Supabase, lalu coba kembali.'
        : err.message;
    } finally { b.disabled = false; }
  };
  $('#modal').showModal();
};

const ramadhanExport = chooseExport;
chooseExport = () => {
  if (page !== 'ramadhan') return ramadhanExport();
  if (!allowedModule() || moduleError) return toast('Laporan belum tersedia.');
  const matrix = section === 'ramadhan_laporan' ? ramadhanSummary() : reportRows(section, filteredModule());
  const title = tableNames[section] + ' · ' + yearLabel(season);
  uiDialog('Ekspor ' + tableNames[section],
    '<p class="dialog-hint">Data mengikuti pencarian dan tahun yang sedang dipilih.</p><div class="quick-grid"><button id="ramadhan-xlsx">Excel (.xlsx)</button><button id="ramadhan-pdf">PDF · Cetak / Simpan</button></div>');
  $('#ramadhan-xlsx').onclick = () => {
    downloadBlob(SimasExport.xlsx([{ name: 'Data', rows: [...letterheadRows(title), ...numberedExportMatrix(matrix)] }]),
      'SIMAS-' + section + '-' + season + '.xlsx');
    $('#ui-dialog').close();
  };
  $('#ramadhan-pdf').onclick = () => { $('#ui-dialog').close(); printDocument(title, plainTable(matrix)); };
};
