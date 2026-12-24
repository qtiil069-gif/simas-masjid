const { app } = require('./production.cjs');
const assert = require('assert/strict');
(async () => {
  const a = app();
  await a.login();
  const db = a.w.testApi.state.db,
    year = new Date().getFullYear(),
    doc = a.w.document;
  db.zakat_people = Array.from({ length: 835 }, (_, i) => ({
    id: 'zp' + i,
    full_name: 'Penerima ' + i,
    person_type: 'mustahik',
    village: 'Margomulyo',
    rt_rw: 'RW 01/RT 02',
    rt_name: 'Bapak RT',
    asnaf: 'fakir_miskin',
  }));
  db.zakat_entries = [];
  db.qurban_people = [];
  db.qurban_cash = [];
  db.qurban_animals = [];
  db.qurban_shares = [];
  db.qurban_distribution = Array.from({ length: 2945 }, (_, i) => ({
    id: 'qd' + i,
    year,
    coupon: 'Q-' + i,
    recipient: 'Penerima ' + i,
    village: 'Margomulyo',
    rt_rw: 'RW 01/RT 02',
    rt_name: 'Bapak RT',
    weight_kg: 0.5,
    package_count: 1,
    collected_at: year + '-06-01',
    recipient_kind: 'penerima',
  }));

  // Tabel besar hanya menampilkan 100 baris pertama di layar.
  a.w.testApi.setPage('zakat');
  a.w.testApi.setSection('zakat_people');
  assert.equal(doc.querySelectorAll('#module-list tbody tr').length, 100);
  assert.match(doc.querySelector('.table-pager').textContent, /100 dari 835 baris/);
  doc.querySelector('[data-table-more]').click();
  assert.equal(doc.querySelectorAll('#module-list tbody tr').length, 300);

  // Pencarian tetap menemukan baris di luar 100 pertama (setelah debounce).
  const search = doc.querySelector('#module-search');
  search.value = 'Penerima 834';
  search.dispatchEvent(new a.w.Event('input', { bubbles: true }));
  await new Promise((r) => setTimeout(r, 250));
  assert.equal(doc.querySelectorAll('#module-list tbody tr').length, 1);
  assert.match(doc.querySelector('#module-list').textContent, /Penerima 834/);

  // Distribusi qurban bertahap; Pilih Semua tetap mencakup seluruh filter.
  a.w.testApi.setPage('qurban');
  a.w.testApi.setSection('qurban_distribution');
  assert.equal(doc.querySelectorAll('#module-list tbody tr').length, 100);
  const all = doc.querySelector('#distribution-select-all');
  all.checked = true;
  all.dispatchEvent(new a.w.Event('change', { bubbles: true }));
  assert.match(doc.querySelector('#distribution-selected').textContent, /2945 dipilih/);

  // Ekspor tetap memakai seluruh baris, bukan hanya yang tampil.
  const matrix = a.w.testApi.reportRows('qurban_distribution');
  assert.equal(matrix.length, 2945 + 2); // header + data + total

  console.log('PASS: tabel layar bertahap, pencarian penuh, pilih semua filter, ekspor lengkap.');
  a.close();
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
