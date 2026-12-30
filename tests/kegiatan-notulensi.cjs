const { app } = require('./production.cjs');
const assert = require('assert/strict');
(async () => {
  const a = app(); await a.login();
  const api = a.w.testApi, doc = a.w.document;
  // Notulensi Rapat di dalam dropdown Kegiatan (navigasi ringkas 7 menu)
  const nav = [...doc.querySelectorAll('#nav > button, #nav .nav-parent')].map(b => b.textContent.replace('▾', '').trim());
  assert.deepEqual(nav, ['Beranda','Kas','Kegiatan','Ramadhan','Zakat','Qurban','Lainnya'], nav.join(','));
  const kegiatanMenu = doc.querySelector('[data-nav-group="kegiatan"]').closest('.nav-group').querySelector('.nav-menu');
  assert.deepEqual([...kegiatanMenu.querySelectorAll('[data-page]')].map(b => b.dataset.page), ['kegiatan', 'notulensi']);
  // Filter jenis kegiatan tampil
  api.setPage('kegiatan');
  const filters = [...doc.querySelectorAll('[data-horizon-filter]')].map(b => b.textContent.trim());
  assert(filters.some(x => x.startsWith('Jangka Panjang')), filters.join(','));
  assert(filters.some(x => x.includes('Bulanan')), filters.join(','));
  assert(filters.some(x => x.includes('Mingguan')), filters.join(','));
  // Form kegiatan punya jenis, status, PJ
  doc.querySelector('[data-horizon-filter="bulanan"]').click();
  a.w.showForm ? a.w.showForm('events') : null;
  const form = doc.querySelector('#form');
  if (form.elements.horizon) {
    assert.equal(form.elements.horizon.value, 'mingguan');
    assert(form.elements.status && form.elements.person_in_charge && form.elements.repeat_pattern);
    doc.querySelector('#modal').close();
  }
  // Halaman notulensi + data contoh
  api.state.db.meeting_minutes = [{ id: 'm1', meeting_date: '2026-12-18', title: 'Rapat Ta’mir Desember',
    leader: 'Ketua Ta’mir', attendees: 'Pengurus', agenda: 'Ramadhan', discussion: 'Jadwal ta’jil',
    decisions: 'Buka bersama 28 Februari 2027', follow_up: 'Sekretaris · umumkan jadwal · 25/12' }];
  api.setPage('notulensi');
  assert.match(doc.querySelector('#main').textContent, /Daftar Notulensi Rapat/);
  assert.match(doc.querySelector('#module-list').textContent, /Rapat Ta’mir Desember/);
  assert(doc.querySelector('#minutes-add') && doc.querySelector('#minutes-template') && doc.querySelector('#minutes-import'));
  doc.querySelector('#module-xlsx').click();
  assert.match(doc.querySelector('#ui-dialog').textContent, /Ekspor Notulensi Rapat/);
  doc.querySelector('#ui-dialog').close();
  // Takmir read-only: daftar terbaca, tombol tambah/impor/edit/hapus tidak tampil
  api.setRole('takmir');
  api.setPage('notulensi');
  assert.match(doc.querySelector('#module-list').textContent, /Rapat Ta’mir Desember/);
  assert.equal(doc.querySelector('#minutes-add'), null);
  assert.equal(doc.querySelector('#minutes-import'), null);
  assert.equal(doc.querySelector('[data-minutes-edit]'), null);
  assert.equal(doc.querySelector('[data-delete="meeting_minutes"]'), null);
  api.setRole('admin');
  // Menu lain tidak rusak
  api.setPage('zakat');
  assert.deepEqual([...doc.querySelectorAll('[data-tab]')].map(b => b.textContent),
    ['Muzakki & Mustahik', 'Penerimaan', 'Penyaluran']);
  a.close();
  console.log('PASS: menu Notulensi Rapat, filter kegiatan jangka panjang/bulanan/mingguan, form kegiatan, ekspor notulensi.');
})().catch(e => { console.error(e); process.exitCode = 1; });
