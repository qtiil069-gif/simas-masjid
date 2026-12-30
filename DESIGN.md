# DESIGN.md — Website SIM Masjid Sabilillah Margomulyo

Dokumen arah desain resmi website SIM Masjid. Dibuat 24 Desember 2026 atas perintah Lei,
dengan skill anti-slop (antislop, antislop-ui, antislop-layoutmobile, antislop-human,
antislop-copywriting, antislop-code, antislop-pixel) dan skill desain web
(frontend-design, web-design-guidelines, design-taste-frontend, impeccable, design-review).

Mode anti-slop: **during** — aturan diterapkan saat merancang dan membangun, bukan sesudahnya.
Mode permukaan (impeccable): **Operate** — pengurus menyelesaikan tugas; keterbacaan,
konsistensi, dan kecepatan mengalahkan ekspresi. Identitas merek hidup di detail yang presisi.

Keputusan Lei yang lebih spesifik selalu lebih tinggi dari dokumen ini:
mockup/visual yang disetujui Lei adalah spesifikasi persis, izin deploy per perubahan,
gaya /unslop, tabel takjil hari + 3 pemberi dengan kop hanya di ekspor.

---

## 1. Identitas

- Produk: sistem informasi manajemen Masjid Sabilillah, Desa Margomulyo, Kecamatan Kerek,
  Kabupaten Tuban. Pengguna: pengurus ta'mir (admin, bendahara, takmir), terutama dari HP Android.
- Rasa yang dituju: amanah, tenang, rapi seperti buku kas yang dirawat baik — bukan dashboard
  SaaS generik, bukan brosur. Setiap elemen harus punya alasan fungsi.
- Satu momen berkesan per halaman, sisanya diam dan disiplin. Di Beranda momennya kartu hijau
  hitung mundur Ramadhan; di halaman lain tidak ada dekorasi yang berebut perhatian.

## 2. Palet warna

Tema krem terang + hijau zamrud (keputusan Lei, mengikuti visual yang disetujui).
Warna diambil dari identitas masjid, bukan gradien bawaan AI. Tidak ada gradien
biru-ungu, tidak ada glow, tidak ada orb blur.

| Token | Hex | Peran |
|---|---|---|
| `--krem` | `#FAF7EF` | Latar halaman |
| `--krem-lembut` | `#F1F4F0` | Latar panel sekunder, baris tabel bergantian |
| `--putih` | `#FFFFFF` | Permukaan kartu, tabel, dialog |
| `--zamrud` | `#0E7A5F` | Warna utama: tombol primer, menu aktif, tautan |
| `--zamrud-tua` | `#0B5C46` | Hover tombol primer, judul kartu hijau |
| `--zamrud-gelap` | `#0B3D2E` | Kartu hijau besar (hitung mundur, ringkasan zakat/qurban) |
| `--zamrud-teks` | `#123528` | Teks judul |
| `--teks` | `#202D26` | Teks isi |
| `--teks-lembut` | `#65765E` | Label, sublabel, keterangan |
| `--mint` | `#E3F1E7` | Header tabel, chip terpilih, ubin ikon hijau |
| `--garis` | `#E0E7DA` | Garis tepi kartu dan tabel |
| `--emas` | `#F2C651` | Aksen tunggal: tombol tambah (+), penanda penting, aksen ikon |
| `--emas-lembut` | `#FAF0D2` | Ubin ikon emas |
| `--pastel-biru` | `#E1ECFA` | Ubin ikon biru |
| `--pastel-ungu` | `#ECE4F7` | Ubin ikon ungu |
| `--pastel-merah` | `#FBE7E2` | Ubin ikon merah muda |
| `--kuning-jadwal` | `#FFFF00` | Hanya baris BUKA BERSAMA pada tabel takjil (sesuai gambar Lei) |
| `--bahaya` | `#B3261E` | Hapus, galat |
| `--sukses` | `#0E7A5F` | Berhasil (sama zamrud, bukan hijau baru) |
| `--aksen-kas` | `#059669` | Aksen bersama web–Android: ubin ikon kas (emerald Android) |
| `--aksen-zakat` | `#D97706` | Aksen bersama web–Android: ubin ikon zakat (amber Android) |
| `--aksen-qurban` | `#0284C7` | Aksen bersama web–Android: ubin ikon qurban (biru Android) |
| `--aksen-kas-lembut` | `#ECFDF5` | Latar ubin ikon kas |
| `--aksen-zakat-lembut` | `#FEF3C7` | Latar ubin ikon zakat |
| `--aksen-qurban-lembut` | `#E0F2FE` | Latar ubin ikon qurban |

Aturan: emas adalah aksen, bukan warna kedua yang bersaing — maksimal satu elemen emas
menonjol per layar di luar ubin ikon. Warna pastel hanya untuk ubin ikon, tidak untuk
latar panel besar. Teks di atas zamrud selalu putih; teks di atas emas selalu `--zamrud-teks`.

Token bersama web–Android (audit lintas platform 28/12/2026, disetujui Lei): aksen
kas/zakat/qurban di atas sama persis dengan Android dan dipakai pada ubin ikon kartu
Beranda, kartu ringkasan dana, dan ikon statistik halaman terkait. Penyelarasan
bertahap: latar krem, tombol primer zamrud, dan kartu hijau gelap web tetap; aksen
tidak dipakai untuk teks kecil (kontras amber/emerald di atas putih di bawah 4,5:1).
Hex lama di luar token sudah dipindah ke variabel `--warna-<hex>` bernilai persis
sama pada `:root` final `dist/app.css`; aturan baru wajib memakai token semantik,
bukan menambah hex langsung.

## 3. Tipografi

- Keluarga: **DM Sans** untuk seluruh antarmuka (satu keluarga, bobot membedakan peran).
  Angka uang dan tabel memakai `font-variant-numeric: tabular-nums` agar kolom sejajar.
- Skala (desktop / HP):
  - Judul halaman: 28/24 px, bobot 700, jarak baris 1.2
  - Judul panel: 17/16 px, bobot 700
  - Angka ringkasan: 26/22 px, bobot 700
  - Isi: 15/15 px, bobot 400, jarak baris 1.55
  - Label kartu: 13 px, bobot 600, warna `--teks-lembut`
  - Sublabel/keterangan: 13 px, bobot 400, warna `--teks-lembut`
  - Tabel: 14 px; header tabel 13 px bobot 700
- Tidak ada label ALL-CAPS ber-tracking lebar di atas setiap judul. Tidak ada satu kata
  judul yang diwarnai/dimiringkan sebagai dekorasi. Panjang baris teks bebas maks ±75 karakter.
- Bahasa antarmuka: Bahasa Indonesia penuh. Istilah baku: Beranda, Impor, Unduh, Asnab
  (tampilan), Shohibul, Ta'jil pada judul jadwal resmi, Takjil pada nama menu.

## 4. Tata letak

- Lebar konten maks 1240 px, tepi kiri-kanan sama, bantalan halaman 24 px (HP 16 px).
- Spasi memakai kelipatan 4: 4, 8, 12, 16, 20, 24, 32, 40. Jarak antar panel 20 px.
- Radius berjenjang, bukan semua pill: kartu/panel 20 px, ubin ikon 14 px,
  tombol dan chip 999 px (pill hanya untuk aksi), input 12 px, dialog 24 px, tabel 16 px.
- Bayangan hanya penanda elevasi: kartu diam tanpa bayangan besar (garis tepi `--garis`
  saja); dialog dan dropdown memakai satu bayangan lembut. Tidak ada glow.
- Tanpa glassmorphism: panel dan dialog opak. Blur latar dilarang (berat di GPU HP dan
  sudah terbukti membuat perpindahan menu nyendat).

### Navigasi (keputusan Lei, sudah live)

- 7 menu: **Beranda · Kas · Kegiatan ▾ · Ramadhan · Zakat · Qurban · Lainnya ▾** (istilah navigasi sama dengan Android sejak 28/12/2026; judul halaman kas tetap "Keuangan")
  - Kegiatan ▾ berisi Kegiatan dan Notulensi Rapat.
  - Lainnya ▾ berisi Inventaris, Pengurus, Laporan.
- Header: logo kubah + SIMASJID / Masjid Sabilillah Margomulyo di kiri; pill Cari…,
  tombol + hijau (Catat amanah baru), foto avatar di kanan.
- Menu aktif: pill zamrud, teks putih. Induk dropdown ikut aktif saat anaknya dibuka.
- HP: navigasi bawah 5 item Beranda · Kas · Catat (+) · Zakat · Lainnya. Tombol + di header juga berlabel Catat (title/aria-label).
  Target sentuh min 44×44 px.
- Tidak ada bilah ikon melayang (icon-rail) — sudah dihapus atas perintah Lei.

### Kartu ringkasan

Pola wajib (pelajaran dari kartu bertumpuk 24/12): ubin ikon pastel di kiri,
badan kartu berisi **label kecil → angka besar → sublabel** bertumpuk vertikal.
Dilarang memosisikan label/angka secara absolut menimpa elemen lain.
Kartu yang bisa diklik harus benar-benar bisa diklik; tidak ada tombol palsu.
Kartu sebaris sama tinggi; ubin ikon tidak menekan teks.

Angka ringkasan **tidak pernah patah di tengah** (pelajaran screenshot Lei 24/12:
"Rp 78.100.0 / 00"): `white-space: nowrap`, ukuran menyesuaikan lebar kartu
(`clamp`), dan dilarang `overflow-wrap: anywhere` pada angka. Nilai Rp1 juta
ke atas diringkas pada angka besar — **Rp78,1 jt**, **Rp3,17 jt**, Rp1,25 M —
dengan nilai persisnya di awal sublabel ("Rp 78.100.000 · 835 penerima ·
618 kg fitrah"). Berlaku semua kartu statistik semua menu (Beranda, Keuangan,
Zakat, Qurban 5 kartu, Ramadhan).

Judul teks pada kartu (mis. Kegiatan Terdekat) lebih kecil dari angka (20 px),
patah hanya antar kata (`word-break: normal`), maks 2 baris lalu ellipsis,
judul utuh tersedia lewat atribut `title`. Sublabel rapi satu-dua baris utuh.
Kartu Beranda menjadi 2 kolom pada lebar ≤1180 px dan 1 kolom pada ≤640 px,
sebelum teksnya sempit.

### Tabel

- Header mint, teks header tebal, garis baris `--garis`, baris bergantian krem lembut.
- Tabel besar tampil bertahap 100 baris + tombol "Tampilkan lebih banyak / semua".
  Ekspor dan pencarian selalu menjangkau seluruh data.
- Tabel takjil format khusus Lei: Hari Ke | Hari, Tanggal | Nama Pemberi Ta'jil 1·2·3 | Ket.,
  baris BUKA BERSAMA kuning menyatu. Kop ta'mir hanya pada ekspor PDF/Excel, bukan di layar.
- Ekspor mempertahankan bentuk tabel; penomoran urut berurutan; tanpa justify di kolom sempit.

### Tombol, chip, input

- Primer: pill zamrud, teks putih, hover `--zamrud-tua`, tekan turun 1 px.
- Sekunder: pill putih garis `--garis`, teks `--zamrud-teks`.
- Bahaya: teks `--bahaya`, hanya untuk hapus, selalu dengan konfirmasi.
- Chip filter: pill; terpilih mint dengan teks zamrud tua dan garis zamrud.
- Input: label di atas field, field putih radius 12, garis `--garis`,
  fokus garis zamrud + cincin fokus terlihat (keyboard tidak boleh kehilangan penanda).
- Keadaan nonaktif: opacity 0,55 dan kursor not-allowed; jangan hanya mengandalkan warna.

### Ikon

- Satu icon pack buatan sendiri: siluet terisi dua nada (zamrud + aksen emas)
  di ubin pastel membulat. Subjek harus terbaca: dompet, tangan+hati, kambing,
  sapi, bulan+bintang, kalender, dokumen, kotak, orang, grafik, pin, jam.
- Sapi rombongan dibedakan dari sapi pribadi (kepala sapi + orang).
- Ikon kategori asnab per kategori, bukan per urutan.
- Emoji dilarang sebagai ikon antarmuka. Ikon tidak boleh menutupi teks.
- Foto avatar pengurus dan foto kegiatan adalah foto sungguhan/sampel yang bisa
  diganti Lei di Pengaturan → Foto tampilan. Sejak 30/12/2026 foto yang diganti
  admin/bendahara tersimpan bersama di bucket privat Supabase Storage
  `simas-photos` (`<mosque_id>/avatar.jpg` + `kegiatan.jpg`, baca anggota
  masjid, tulis admin/bendahara) dan tampil juga di Android; tanpa foto
  bersama, urutan fallback localStorage perangkat lalu foto sampel.

## 5. Gerak dan performa

- Gerak hanya menjawab tindakan pengguna (membuka dropdown/dialog, pindah menu).
  Transisi menu maks 220 ms, animasi masuk maks 180 ms dan 3 blok, tanpa scale.
- `prefers-reduced-motion` dihormati: animasi dimatikan.
- Perpindahan menu harus mulus di HP Android: tabel bertahap, pencarian di-debounce,
  data tidak di-render ulang bila tidak berubah, library Excel dimuat hanya saat impor.
- Aset berpenanda versi boleh ter-cache; `index.html` tetap anti-cache agar menu
  baru langsung muncul setelah deploy.

## 6. Aksesibilitas

- Kontras teks isi terhadap latar minimal 4,5:1; label lembut tidak lebih terang dari `#65765E`.
- Semua tombol ikon punya `aria-label`; header tabel memakai `scope="col"`.
- Fokus keyboard selalu terlihat; dialog mengembalikan fokus ke pemicunya.
- Warna bukan satu-satunya penanda status — sertakan teks (mis. "Lunas", "Draf").

## 7. Aturan anti-slop yang wajib dijaga

1. Setiap elemen dekoratif harus lulus uji tujuan: bila tidak membantu pengurus
   menyelesaikan tugas, hapus. Tidak ada dekorasi pengisi.
2. Tidak ada gradien generik, glow, orb blur, glassmorphism berlebihan.
3. Tidak ada radius/bayangan yang sama untuk semua elemen.
4. Tidak ada teks contoh generik; angka dan nama berasal dari data asli SIM.
   Sampel foto ditandai sebagai sampel dan bisa diganti.
5. Tidak ada kode mati tertinggal setelah perubahan: markup, CSS, dan JS khusus
   fitur yang dihapus ikut dibuang pada perubahan yang sama.
6. Satu lapisan gaya yang terdokumentasi; jangan menumpuk tambalan CSS tanpa
   menghapus yang digantikannya.
7. Feedback simpan spesifik seperti Android lewat helper `toastSukses(nama, detail)`
   di `src/core.js`: sebut entitas + nominal/detail (mis. "✓ Transaksi kas pemasukan
   berhasil disimpan · Rp500.000"), bukan "Data berhasil disimpan" generik.
8. Copywriting: kalimat pendek, kata kerja jelas pada tombol ("Simpan Penyaluran",
   bukan "Submit"), tanpa jargon Inggris yang tidak perlu.
9. Sebelum menyerahkan perubahan tampilan: screenshot hasil nyata dibandingkan
   dengan visual yang disetujui Lei, deviasi disebutkan jujur beserta alasannya.

## 8. Yang sengaja tidak disentuh dokumen ini

- Rantai timpa-fungsi JS penopang zakat/qurban/ramadhan/notulensi (refactor
  arsitektur adalah proyek tersendiri, bukan bersih-bersih).
- Skema database, migrasi, format keterangan kas qurban, kupon distribusi,
  logika anti-dobel impor, RPC simas_save_zakat.
- Sesi token di memori dan anti-cache `index.html`.
