const { app } = require('./production.cjs');
const assert = require('assert/strict');
(async () => {
  const a = app();
  await a.login();
  const doc = a.w.document;
  const top = [...doc.querySelectorAll('#nav > button, #nav .nav-parent')].map((b) => b.textContent.replace('▾', '').trim());
  assert.deepEqual(top, ['Beranda', 'Kas', 'Kegiatan', 'Ramadhan', 'Zakat', 'Qurban', 'Lainnya']);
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
  assert.match(main, /Saldo Kas/);
  assert.match(main, /Zakat Tersalurkan/);
  assert.match(main, /Saldo Qurban/);
  assert.match(main, /Ramadhan 1448 H/);
  assert(doc.querySelector('#bottom-nav'));
  // Istilah navigasi sama dengan Android: Kas + Catat (judul halaman tetap Keuangan)
  assert.deepEqual([...doc.querySelectorAll('#bottom-nav button')].map((b) => b.textContent.replace(/[⌂▣＋♡⋯]/g, '').trim()),
    ['Beranda', 'Kas', 'Catat', 'Zakat', 'Lainnya']);
  a.w.testApi.setPage('keuangan');
  assert.equal(doc.querySelector('.page-top h1').textContent, 'Keuangan');
  a.w.testApi.setPage('dashboard');
  // Kartu Ramadhan tanpa ikon bulan
  assert(!doc.querySelector('.ramadhan-card').textContent.includes('☾'), 'ikon bulan Ramadhan dihapus');
  // Dropdown mobile: panel tetap, bukan menu absolut yang terpotong overflow
  Object.defineProperty(a.w, 'innerWidth', { value: 390, configurable: true });
  parent.click();
  const sheet = doc.querySelector('#mobile-nav-sheet');
  assert(sheet && !sheet.hidden, 'sheet Kegiatan terbuka di mobile');
  assert.deepEqual([...sheet.querySelectorAll('[data-page]')].map((b) => b.dataset.page), ['kegiatan', 'notulensi']);
  assert.equal(parent.getAttribute('aria-expanded'), 'true');
  sheet.querySelector('[data-page="notulensi"]').click();
  assert(sheet.hidden, 'sheet tertutup setelah memilih Notulensi');
  assert(parent.classList.contains('active'), 'induk Kegiatan aktif (mobile)');
  // Tombol Lainnya di navigasi bawah membuka dropdown, bukan langsung Inventaris
  const bottomLainnya = doc.querySelector('#bottom-nav [data-mobile-group="lainnya"]');
  assert(bottomLainnya, 'bottom Lainnya adalah dropdown');
  bottomLainnya.click();
  assert(!sheet.hidden, 'sheet Lainnya terbuka dari bottom nav');
  assert.deepEqual([...sheet.querySelectorAll('[data-page]')].map((b) => b.dataset.page), ['inventaris', 'pengurus', 'laporan']);
  bottomLainnya.click();
  assert(sheet.hidden, 'sheet Lainnya tertutup saat diketuk lagi');
  bottomLainnya.click();
  doc.dispatchEvent(new a.w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert(sheet.hidden, 'sheet tertutup dengan Escape');
  Object.defineProperty(a.w, 'innerWidth', { value: 1280, configurable: true });
  console.log('PASS: navigasi ringkas 7 menu, dropdown Kegiatan/Lainnya desktop+mobile, penanda aktif, Beranda tanpa ikon bulan.');
  a.close();
})().catch((e) => { console.error(e); process.exitCode = 1; });
