const { app } = require('./production.cjs');
const assert = require('assert/strict');
(async () => {
  const a = app();
  await a.login();
  const doc = a.w.document;
  const top = [...doc.querySelectorAll('#nav > button, #nav .nav-parent')].map((b) => b.textContent.replace('▾', '').trim());
  assert.deepEqual(top, ['Beranda', 'Keuangan', 'Kegiatan', 'Ramadhan', 'Zakat', 'Qurban', 'Lainnya']);
  // Dropdown Kegiatan berisi Kegiatan + Notulensi, berfungsi
  const parent = doc.querySelector('[data-nav-group="kegiatan"]');
  parent.click();
  const menu = parent.closest('.nav-group').querySelector('.nav-menu');
  assert.equal(menu.hidden, false);
  assert.deepEqual([...menu.querySelectorAll('[data-page]')].map((b) => b.dataset.page), ['kegiatan', 'notulensi']);
  menu.querySelector('[data-page="notulensi"]').click();
  assert.equal(menu.hidden, true);
  assert(parent.classList.contains('active'), 'induk Kegiatan aktif saat Notulensi');
  assert(menu.querySelector('[data-page="notulensi"]').classList.contains('active'));
  // Dropdown Lainnya
  const lainnya = doc.querySelector('[data-nav-group="lainnya"]');
  lainnya.click();
  const menu2 = lainnya.closest('.nav-group').querySelector('.nav-menu');
  assert.deepEqual([...menu2.querySelectorAll('[data-page]')].map((b) => b.dataset.page), ['inventaris', 'pengurus', 'laporan']);
  menu2.querySelector('[data-page="laporan"]').click();
  assert(lainnya.classList.contains('active'), 'induk Lainnya aktif saat Laporan');
  // Beranda visual: sapaan + kartu + Ramadhan
  a.w.testApi.setPage('dashboard');
  const main = doc.querySelector('#main').textContent;
  assert.match(main, /Assalamu’alaikum, Pengurus Masjid Sabilillah/);
  assert.match(main, /Total Saldo Kas Masjid/);
  assert.match(main, /Total Saldo Zakat/);
  assert.match(main, /Pemasukan Bulan Ini/);
  assert.match(main, /Ramadhan 1448 H/);
  assert(doc.querySelector('#bottom-nav'));
  console.log('PASS: navigasi ringkas 7 menu, dropdown Kegiatan/Lainnya, penanda aktif, Beranda visual.');
  a.close();
})().catch((e) => { console.error(e); process.exitCode = 1; });
