const { app } = require('./production.cjs');
const assert = require('assert/strict');
(async () => {
  const a = app();
  await a.login();
  const doc = a.w.document;
  const open = () => {
    doc.querySelector('#modal').close();
    doc.querySelector('#ui-dialog').close();
    doc.querySelector('#quick-create').click();
    assert(doc.querySelector('#ui-dialog').open, 'dialog tambah cepat terbuka');
  };
  open();
  const groups = [...doc.querySelectorAll('.quick-group h3')].map((h) => h.textContent);
  assert.deepEqual(groups, ['Masjid & Kegiatan', 'Ramadhan', 'Zakat', 'Qurban']);
  const labels = [...doc.querySelectorAll('[data-quick-type] strong')].map((s) => s.textContent);
  assert.deepEqual(labels, [
    'Kegiatan baru',
    'Notulensi Rapat',
    'Transaksi kas',
    'Inventaris',
    'Pengurus',
    'Jadwal & Petugas',
    'Takjil & Buka Bersama',
    'Infaq Ramadhan',
    "I'tikaf & Sahur",
    'Muzakki / Mustahik',
    'Penerimaan Zakat',
    'Penyaluran Zakat',
    'Shohibul Qurban',
    'Kas Qurban',
    'Distribusi Qurban',
  ]);
  // Setiap entri membuka halaman/tab dan formulir tambah yang benar.
  const cases = [
    ['Kegiatan baru', /Tambah kegiatan/],
    ['Notulensi Rapat', /Tambah · Notulensi Rapat/],
    ['Transaksi kas', /Tambah transaksi/],
    ['Inventaris', /Tambah inventaris/],
    ['Pengurus', /Tambah pengurus/],
    ['Jadwal & Petugas', /Tambah · Jadwal & Petugas/],
    ['Takjil & Buka Bersama', /Tambah · Takjil & Buka Bersama/],
    ['Infaq Ramadhan', /Tambah · Infaq Ramadhan/],
    ["I'tikaf & Sahur", /Tambah · I'tikaf & Sahur/],
    ['Muzakki / Mustahik', /Tambah · Muzakki & Mustahik/],
    ['Penerimaan Zakat', /Tambah · Penerimaan Zakat/],
    ['Penyaluran Zakat', /Tambah · Penyaluran Zakat/],
    ['Shohibul Qurban', /Tambah · Shohibul Qurban/],
    ['Kas Qurban', /Tambah · Kas Qurban/],
    ['Distribusi Qurban', /Tambah · Distribusi/],
  ];
  for (const [label, title] of cases) {
    open();
    const button = [...doc.querySelectorAll('[data-quick-type]')].find(
      (b) => b.querySelector('strong').textContent === label,
    );
    assert(button, label);
    button.click();
    const shown = doc.querySelector('#modal').open
      ? doc.querySelector('#modal-title').textContent
      : doc.querySelector('#ui-dialog-title').textContent;
    assert.match(shown, title, label + ' -> ' + shown);
    assert(
      doc.querySelector('#modal').open || doc.querySelector('#ui-dialog').open,
      label + ' membuka formulir',
    );
  }
  a.close();
  console.log('PASS: dialog Catat amanah baru lengkap 15 entri tergrup, semua membuka formulir yang benar.');
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
