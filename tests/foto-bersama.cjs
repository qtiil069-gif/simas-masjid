// Foto bersama Storage: jalur tetap, gerbang peran tulis, fallback lokal/sampel.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { app } = require('./production.cjs');

const visual = fs.readFileSync('src/visual.js', 'utf8');
const migration = fs.readFileSync('migrations/20261230_foto_bersama_storage.sql', 'utf8');

// Bucket privat + policy: baca anggota, tulis admin/bendahara, jalur tetap.
assert.match(migration, /'simas-photos', 'simas-photos', false, 2097152, array\['image\/jpeg'\]/);
assert.match(migration, /simas_photos_member_read[\s\S]*for select to authenticated/);
assert.match(migration, /array\['admin','takmir','bendahara','editor','viewer'\]/);
for (const cmd of ['insert', 'update', 'delete'])
  assert.match(migration, new RegExp(`for ${cmd} to authenticated[\\s\\S]*?array\\['admin','bendahara'\\]`));
assert.match(migration, /\(avatar\|kegiatan\)\\\.jpg/);
assert(!/to anon/.test(migration), 'tidak ada akses anonim');

// Web: baca bersama dulu, fallback localStorage lalu sampel; unggah upsert jpeg.
assert.match(visual, /sharedPhoto\.avatar \|\| localStorage\.getItem\('simas-foto-avatar'\) \|\| samplePhoto\.avatar/);
assert.match(visual, /sharedPhoto\.kegiatan \|\| localStorage\.getItem\('simas-foto-kegiatan'\) \|\| samplePhoto\.kegiatan/);
assert.match(visual, /\/storage\/v1\/object\/simas-photos\/' \+ mosque\.id \+ '\/' \+ kind \+ '\.jpg'/);
assert.match(visual, /'x-upsert': 'true'/);
assert.match(visual, /const canWritePhoto = \(\) => \['admin', 'bendahara'\]\.includes\(role\)/);
assert.match(visual, /Foto bersama hanya dapat diganti admin\/bendahara/);

(async () => {
  const a = app();
  await a.login();
  // Sesudah login, web mencoba membaca kedua foto bersama (mock tanpa blob:
  // fallback sampel tetap tampil, tidak error).
  await new Promise((r) => setTimeout(r, 50));
  const reads = a.calls.filter((c) => c.url.includes('/storage/v1/object/simas-photos/'));
  assert.equal(reads.length, 2, JSON.stringify(a.calls.map((c) => c.url)));
  assert(reads.some((c) => c.url.endsWith('/m1/avatar.jpg')));
  assert(reads.some((c) => c.url.endsWith('/m1/kegiatan.jpg')));
  assert(reads.every((c) => c.opts.headers.Authorization === 'Bearer test-session'));
  a.w.testApi.setPage('pengaturan');
  const panel = a.w.document.querySelector('.photo-editor');
  assert(panel, 'panel Foto tampilan tampil di Pengaturan');
  assert.match(panel.textContent, /tersimpan bersama di server dan tampil di web serta aplikasi Android/);
  assert.equal(panel.querySelectorAll('input[type=file]').length, 2);
  // Peran takmir: teks jujur lokal saja.
  a.w.testApi.setRole('takmir');
  a.w.testApi.setPage('pengaturan');
  assert.match(a.w.document.querySelector('.photo-editor').textContent,
    /Foto bersama hanya dapat diganti admin\/bendahara/);
  a.close();
  console.log('PASS: foto bersama bucket privat, policy peran, jalur avatar/kegiatan, fallback lokal/sampel, panel Pengaturan.');
})().catch((e) => { console.error(e); process.exitCode = 1; });
