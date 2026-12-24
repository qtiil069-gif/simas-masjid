  // New inputs and reports; legacy ledgers remain intact.
  const qurbanLabels = {
    sapi_pribadi: 'Sapi Pribadi',
    sapi_patungan: 'Sapi Rombongan',
    kambing: 'Kambing Pribadi',
  };
  let cashRowsCache = null;
  function qurbanCashRows() {
    if (
      cashRowsCache &&
      cashRowsCache.cash === db.qurban_cash &&
      cashRowsCache.people === db.qurban_people &&
      cashRowsCache.cashLength === (db.qurban_cash || []).length &&
      cashRowsCache.peopleLength === (db.qurban_people || []).length &&
      cashRowsCache.nominal ===
        (db.qurban_people || []).reduce((n, p) => n + Number(p.nominal || 0), 0)
    )
      return cashRowsCache.rows;
    const rows = [
      ...(db.qurban_cash || []),
      ...(db.qurban_people || [])
        .filter((p) => p.qurban_category && Number(p.nominal) > 0)
        .map((p) => ({
          id: 'auto-' + p.id,
          year: p.year,
          person_id: p.id,
          kind: 'income',
          amount: Number(p.nominal),
          occurred_on: (p.created_at || today).slice(0, 10),
          description: 'Otomatis · ' + qurbanLabels[p.qurban_category],
        })),
    ];
    cashRowsCache = {
      cash: db.qurban_cash,
      people: db.qurban_people,
      cashLength: (db.qurban_cash || []).length,
      peopleLength: (db.qurban_people || []).length,
      nominal: (db.qurban_people || []).reduce((n, p) => n + Number(p.nominal || 0), 0),
      rows,
    };
    return rows;
  }
  let automaticCache = null;
  function qurbanAutomatic() {
    if (
      automaticCache &&
      automaticCache.people === db.qurban_people &&
      automaticCache.animals === db.qurban_animals &&
      automaticCache.shares === db.qurban_shares &&
      automaticCache.key ===
        (db.qurban_people || []).map((p) => p.id + p.qurban_category + p.year).join('|') +
          '#' +
          (db.qurban_animals || []).length +
          '#' +
          (db.qurban_shares || []).length
    )
      return automaticCache.result;
    const animals = [...(db.qurban_animals || [])],
      shares = [...(db.qurban_shares || [])],
      groups = new Map(),
      counts = {};
    const people = [...(db.qurban_people || [])]
      .filter((p) => p.qurban_category)
      .sort((a, b) => (a.created_at || '').localeCompare(b.created_at || '') || a.id.localeCompare(b.id));
    for (const p of people) {
      const pooled = p.qurban_category === 'sapi_patungan',
        key = p.year + '-' + p.qurban_category;
      let a = pooled ? groups.get(key) : null;
      if (!a || a.filled === a.capacity) {
        counts[key] = (counts[key] || 0) + 1;
        a = {
          id: 'auto-animal-' + p.id,
          year: p.year,
          code:
            'AUTO-' +
            p.year +
            '-' +
            { sapi_pribadi: 'SP', sapi_patungan: 'PT', kambing: 'KB' }[p.qurban_category] +
            '-' +
            String(counts[key]).padStart(3, '0'),
          species: p.qurban_category === 'kambing' ? 'kambing' : 'sapi',
          capacity: pooled ? 7 : 1,
          filled: 0,
          meat_kg: 0,
          purchase_price: 0,
          notes: pooled
            ? 'Kelompok otomatis menurut urutan pendaftaran; maksimal 7 peserta.'
            : 'Qurban pribadi · 1 pemilik',
        };
        animals.push(a);
        groups.set(key, a);
      }
      a.filled++;
      shares.push({ id: 'auto-share-' + p.id, year: p.year, animal_id: a.id, person_id: p.id, shares: 1 });
    }
    const result = { qurban_animals: animals, qurban_shares: shares };
    automaticCache = {
      people: db.qurban_people,
      animals: db.qurban_animals,
      shares: db.qurban_shares,
      key:
        (db.qurban_people || []).map((p) => p.id + p.qurban_category + p.year).join('|') +
        '#' +
        (db.qurban_animals || []).length +
        '#' +
        (db.qurban_shares || []).length,
      result,
    };
    return result;
  }
  function qurbanFields(r) {
    let h = field(
      'full_name',
      'Nama lengkap',
      r.full_name || '',
      'text',
      'required minlength="2" maxlength="150"',
    );
    if (r.id && !r.qurban_category)
      return (
        h +
        '<p class="note">Arsip peserta lama. Kas dan pembagian sebelumnya tetap dipertahankan. Untuk kegiatan baru, tambahkan peserta pada tahun yang sesuai.</p>'
      );
    return (
      h +
      yearField(r) +
      select(
        'qurban_kind',
        'Jenis qurban',
        [
          ['pribadi', 'Pribadi'],
          ['patungan', 'Rombongan'],
        ],
        r.qurban_category === 'sapi_patungan' ? 'patungan' : 'pribadi',
      ) +
      select(
        'qurban_category',
        'Pilihan hewan',
        Object.entries(qurbanLabels),
        r.qurban_category || 'sapi_pribadi',
      ) +
      field(
        'nominal',
        'Nominal setoran diterima (Rp)',
        r.nominal || '',
        'number',
        'min="0" max="999999999999.99" step="0.01"',
      ) +
      '<p class="note">Isi nominal yang sudah diterima panitia. Nominal ini langsung masuk ke Kas Qurban. Sapi Pribadi dan Kambing Pribadi boleh tanpa nominal jika menyerahkan hewan; hanya setoran uang yang dicatat ke kas. Sapi Rombongan wajib nominal positif.</p>'
    );
  }
  function bindQurbanForm(f) {
    if (!f.elements.qurban_category) return;
    const kind = f.elements.qurban_kind,
      animal = f.elements.qurban_category,
      nominal = f.elements.nominal;
    const sync = () => {
      const required = animal.value === 'sapi_patungan';
      nominal.closest('label').hidden = false;
      nominal.disabled = false;
      nominal.required = required;
      nominal.min = required ? '0.01' : '0';
      nominal.placeholder = required ? 'Wajib diisi' : 'Opsional, kosong = 0';
    };
    kind.onchange = () => {
      animal.value = kind.value === 'patungan' ? 'sapi_patungan' : 'sapi_pribadi';
      sync();
    };
    animal.onchange = () => {
      kind.value = animal.value === 'sapi_patungan' ? 'patungan' : 'pribadi';
      sync();
    };
    sync();
  }
  const simpleModulePage = renderModulePage;
  renderModulePage = () => {
    let html = simpleModulePage();
    if (page === 'qurban' && allowedModule()) {
      const people = scoped('qurban_people');
      html += `<div class="qurban-summary">${Object.entries(qurbanLabels)
        .map(
          ([k, l]) =>
            `<span>${l}: <strong>${people.filter((p) => p.qurban_category === k).length} peserta</strong></span>`,
        )
        .join(
          '',
        )}</div><p class="note">Sapi Rombongan dikelompokkan otomatis per 7 peserta sesuai urutan pendaftaran. Kelompok terakhir bisa belum penuh. Perubahan jenis/tahun peserta dapat menyusun ulang kelompok; daftar ini bukan konfirmasi pembelian hewan.</p>`;
    }
    return html;
  };
  function chooseExport() {
    const t = section,
      matrix = reportRows(t, filteredModule());
    uiDialog(
      'Ekspor ' + tableNames[t],
      '<p class="dialog-hint">Data mengikuti pencarian dan tahun yang sedang dipilih.</p><div class="quick-grid"><button id="export-excel"><strong>Excel (.xlsx)</strong><span>Unduh untuk diolah kembali</span></button><button id="export-pdf"><strong>PDF</strong><span>Cetak / Simpan sebagai PDF</span></button></div>',
    );
    $('#export-excel').onclick = () => {
      exportModule(t, matrix);
      $('#ui-dialog').close();
    };
    $('#export-pdf').onclick = () => {
      $('#ui-dialog').close();
      printDocument(tableNames[t], plainTable(matrix));
    };
  }
  const zakatHeaders = {
    zakat_people: ['Nama Lengkap', 'Jenis Jamaah', 'Desa/Dusun', 'RW/RT', 'Nama RT', 'Asnab'],
    zakat_entries: [
      'Tanggal',
      'ID Jamaah',
      'Arus',
      'Jenis Zakat',
      'Uang (Rp)',
      'Beras (kg)',
      'Jumlah Jiwa',
      'Catatan',
    ],
  };
  const legacyPeopleHeaders = [
    'Nama Lengkap',
    'Jenis Jamaah',
    'Asnaf',
    'Nama RT',
    'Anggota Keluarga',
    'Telepon',
    'Alamat',
  ];
  function downloadZakatTemplate() {
    const t = section;
    const instructions =
      t === 'zakat_people'
        ? [
            ['Jenis Jamaah', 'Pilih dari dropdown: muzakki atau mustahik'],
            ['Asnab', 'Khusus mustahik, pilih dari dropdown: ' + asnaf.map((a) => labelAsnaf[a]).join(', ')],
            ['Desa/Dusun, RW/RT, Nama RT', 'Opsional, boleh kosong'],
            [
              'Data lama',
              'Template ini untuk menambah jamaah baru. Untuk mengisi/mengubah asnaf penerima lama, gunakan file penyaluran dan upload di tab Penyaluran.',
            ],
          ]
        : [
            ['Tanggal', 'Teks YYYY-MM-DD, contoh 2026-11-06'],
            ['ID Jamaah', 'Salin ID dari sheet Referensi Jamaah'],
            ['Arus', 'penerimaan atau penyaluran'],
            ['Jenis Zakat', 'fitrah atau mal'],
            ['Nilai', 'Uang atau beras harus lebih dari 0; mal hanya uang'],
            ['Jumlah Jiwa', 'Bilangan bulat minimal 1'],
          ];
    const sheets = [
      {
        name: 'Data',
        rows: [zakatHeaders[t]],
        validations:
          t === 'zakat_people'
            ? [
                { range: 'B2:B1001', values: ['muzakki', 'mustahik'] },
                { range: 'F2:F1001', values: asnaf.map((a) => labelAsnaf[a]) },
              ]
            : [],
      },
      {
        name: 'Petunjuk',
        rows: [
          ['Aturan', 'Keterangan'],
          ['Impor', 'Menambah data baru, bukan memperbarui data lama. Maksimal 1000 baris / 2 MB.'],
          [
            'Isi',
            'Isi sheet Data mulai baris 2. Jangan ubah judul kolom. Angka tanpa Rp atau pemisah ribuan.',
          ],
          ['Formula', 'Gunakan nilai langsung, bukan formula.'],
          ...instructions,
        ],
      },
    ];
    if (t === 'zakat_entries')
      sheets.push({
        name: 'Referensi Jamaah',
        rows: [
          ['ID Jamaah', 'Nama', 'Jenis'],
          ...db.zakat_people.map((p) => [p.id, p.full_name, p.person_type]),
        ],
      });
    downloadBlob(SimasExport.xlsx(sheets), 'Template-' + t + '.xlsx');
  }
  function parseZakatRows(matrix, t) {
    const errors = [],
      records = [],
      seen = new Set();
    const norm = (v) => String(v ?? '').trim();
    const givenRaw = JSON.stringify((matrix[0] || []).map(norm));
    const given = JSON.stringify((matrix[0] || []).map((v) => (norm(v) === 'Asnaf' ? 'Asnab' : norm(v))));
    const legacyPeople = t === 'zakat_people' && givenRaw === JSON.stringify(legacyPeopleHeaders);
    if (!legacyPeople && given !== JSON.stringify(zakatHeaders[t]))
      return { records, errors: ['Judul kolom tidak sesuai. Gunakan Unduh Template pada tab ini.'] };
    const headerCount = legacyPeople ? legacyPeopleHeaders.length : zakatHeaders[t].length;
    if (matrix.length > 1001) return { records, errors: ['Maksimal 1000 baris per impor.'] };
    const text = (v, label, max, required = false) => {
      v = norm(v);
      if (required && !v) throw Error(label + ' wajib diisi');
      if (v.length > max) throw Error(label + ' terlalu panjang');
      return v;
    };
    const num = (v, label, min, max, integer = false) => {
      if (norm(v) === '' || !/^\d+(\.\d+)?$/.test(norm(v)))
        throw Error(label + ' harus angka tanpa pemisah ribuan');
      let n = Number(v);
      if (!Number.isFinite(n) || n < min || n > max || (integer && !Number.isInteger(n)))
        throw Error(label + ' di luar batas');
      return n;
    };
    for (let i = 1; i < matrix.length; i++) {
      let a = matrix[i];
      if (a.every((v) => !norm(v))) continue;
      try {
        if (a.length > headerCount && a.slice(headerCount).some((v) => norm(v)))
          throw Error('Ada kolom tambahan');
        let d;
        if (t === 'zakat_people') {
          d = legacyPeople
            ? {
                full_name: text(a[0], 'Nama', 150, true),
                person_type: norm(a[1]).toLowerCase(),
                asnaf:
                  norm(a[2])
                    .toLowerCase()
                    .replace(/\s+/g, '_')
                    .replace(/^(fakir|miskin)$/, 'fakir_miskin') || null,
                rt_name: text(a[3], 'Nama RT', 100) || null,
                household: num(a[4], 'Anggota keluarga', 1, 100000, true),
                phone: text(a[5], 'Telepon', 40),
                address: text(a[6], 'Alamat', 500),
              }
            : {
                full_name: text(a[0], 'Nama', 150, true),
                person_type: norm(a[1]).toLowerCase(),
                village: text(a[2], 'Desa/Dusun', 250),
                rt_rw: text(a[3], 'RW/RT', 50),
                rt_name: text(a[4], 'Nama RT', 100) || null,
                asnaf:
                  norm(a[5])
                    .toLowerCase()
                    .replace(/\s+/g, '_')
                    .replace(/^(fakir|miskin)$/, 'fakir_miskin') || null,
                household: 1,
                phone: '',
                address: text(a[2], 'Desa/Dusun', 250),
              };
          if (d.full_name.length < 2) throw Error('Nama minimal 2 karakter');
          if (!['muzakki', 'mustahik'].includes(d.person_type))
            throw Error('Jenis jamaah harus muzakki / mustahik');
          if (d.person_type === 'mustahik' && !asnaf.includes(d.asnaf))
            throw Error('Mustahik wajib mempunyai asnaf yang valid');
          if (d.person_type === 'muzakki') {
            d.asnaf = null;
            d.rt_name = null;
          }
          const key = d.person_type + '|' + d.full_name.toLowerCase();
          if (
            seen.has(key) ||
            db.zakat_people.some(
              (p) =>
                p.person_type === d.person_type && p.full_name.toLowerCase() === d.full_name.toLowerCase(),
            )
          )
            throw Error('Nama dan jenis jamaah sudah ada. Periksa data sebelum menambah duplikat.');
          seen.add(key);
        } else {
          let day = a[0];
          if (typeof day === 'number') {
            const date = XLSX.SSF.parse_date_code(day);
            if (!date) throw Error('Tanggal Excel tidak valid');
            day = `${date.y}-${String(date.m).padStart(2, '0')}-${String(date.d).padStart(2, '0')}`;
          }
          day = norm(day);
          if (
            !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
            !Number.isFinite(Date.parse(day)) ||
            new Date(day).toISOString().slice(0, 10) !== day
          )
            throw Error('Tanggal harus YYYY-MM-DD dan valid');
          const directions = {
            penerimaan: 'receipt',
            penyaluran: 'distribution',
            receipt: 'receipt',
            distribution: 'distribution',
          };
          d = {
            occurred_on: day,
            party_id: norm(a[1]),
            direction: directions[norm(a[2]).toLowerCase()],
            zakat_type: norm(a[3])
              .toLowerCase()
              .replace(/^zakat\s+/, ''),
            amount: num(a[4], 'Uang', 0, 999999999999),
            rice_kg: num(a[5], 'Beras', 0, 999999999),
            people_count: num(a[6], 'Jumlah jiwa', 1, 100000, true),
            notes: text(a[7], 'Catatan', 1000),
          };
          if (d.zakat_type === 'mall') d.zakat_type = 'mal';
          if (!d.direction || !['fitrah', 'mal'].includes(d.zakat_type))
            throw Error('Arus atau jenis zakat tidak valid');
          d.party_role = d.direction === 'receipt' ? 'muzakki' : 'mustahik';
          if (!db.zakat_people.some((p) => p.id === d.party_id && p.person_type === d.party_role))
            throw Error('ID jamaah tidak ditemukan atau jenis jamaah tidak cocok dengan arus');
          if (d.amount <= 0 && d.rice_kg <= 0) throw Error('Isi uang atau beras lebih dari nol');
          if (d.zakat_type === 'mal' && d.rice_kg > 0) throw Error('Zakat mal hanya dicatat dalam uang');
          if (
            Math.abs(d.amount * 100 - Math.round(d.amount * 100)) > 0.0001 ||
            Math.abs(d.rice_kg * 1000 - Math.round(d.rice_kg * 1000)) > 0.0001
          )
            throw Error('Uang maksimal 2 desimal; beras maksimal 3 desimal');
          const key = JSON.stringify(d);
          if (
            seen.has(key) ||
            db.zakat_entries.some((r) =>
              Object.keys(d).every((k) => String(r[k] ?? '') === String(d[k] ?? '')),
            )
          )
            throw Error('Transaksi identik sudah ada. Periksa agar tidak terimpor dua kali.');
          seen.add(key);
        }
        records.push(d);
      } catch (err) {
        errors.push('Baris ' + (i + 1) + ': ' + err.message);
      }
    }
    if (!records.length && !errors.length) errors.push('Sheet Data belum berisi data.');
    return { records, errors };
  }
  function openZakatImport() {
    const t = section;
    if (!moduleEdit() || moduleError) return;
    uiDialog(
      'Impor Excel · ' + tableNames[t],
      '<p class="dialog-hint">Gunakan template dari tab ini. Semua baris diperiksa sebelum disimpan. Maksimal 1000 baris, 2 MB.</p><label>Pilih berkas Excel (.xlsx)<input id="import-file" type="file" accept=".xlsx"></label><div id="import-result" aria-live="polite"></div><button id="import-save" class="primary" disabled>Simpan hasil impor</button>',
    );
    let ready = [];
    const fileInput = $('#import-file'),
      result = $('#import-result'),
      saveButton = $('#import-save');
    fileInput.onchange = async () => {
      ready = [];
      saveButton.disabled = true;
      const file = fileInput.files[0];
      if (!file) return;
      try {
        if (file.size > 2 * 1024 * 1024 || !/\.xlsx$/i.test(file.name))
          throw Error('Pilih berkas .xlsx berukuran maksimal 2 MB.');
        await ensureXlsx();
        const book = XLSX.read(await file.arrayBuffer(), {
          type: 'array',
          sheetRows: 1002,
          cellFormula: true,
        });
        const sheet = book.Sheets.Data;
        if (!sheet) throw Error('Sheet Data tidak ditemukan.');
        if (Object.entries(sheet).some(([k, v]) => !k.startsWith('!') && v.f))
          throw Error('Formula tidak diperbolehkan. Tempel sebagai nilai terlebih dahulu.');
        const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: true, blankrows: true });
        const head = JSON.stringify((matrix[0] || []).map((v) => String(v ?? '').trim()));
        const isFlowFile =
          t === 'zakat_people' &&
          (head === JSON.stringify(flowHeaders(true)) || head === JSON.stringify(legacyFlowHeaders));
        window.__simasFlowImport = isFlowFile;
        const parsed = isFlowFile
          ? parseFlowRows(matrix, true, !!book.Workbook?.WBProps?.date1904)
          : parseZakatRows(matrix, t);
        ready = parsed.records;
        result.innerHTML = `<p><strong>${ready.length} baris valid</strong> · ${parsed.errors.length} kesalahan</p>${parsed.errors.length ? '<ul class="import-errors">' + parsed.errors.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul><p>Perbaiki berkas, lalu pilih ulang. Belum ada data disimpan.</p>' : ''}<div class="import-preview">${plainTable(reportRows(window.__simasFlowImport ? 'zakat_distributions' : t, ready.slice(0, 20)))}</div>${window.__simasFlowImport ? '<p>File penyaluran terdeteksi: asnaf penerima lama akan diperbarui, transaksi tidak digandakan.</p>' : ''}<p>Pratinjau menampilkan maksimal 20 baris.</p>`;
        saveButton.disabled = !!parsed.errors.length || !ready.length;
      } catch (err) {
        result.textContent = err.message;
      }
    };
    saveButton.onclick = async () => {
      saveButton.disabled = true;
      fileInput.disabled = true;
      try {
        if (!moduleEdit() || moduleError) throw Error('Akses berubah. Muat ulang halaman.');
        if (live) {
          if (window.__simasFlowImport) {
            const res = await importZakatBatches(ready);
            window.__simasFlowImport = false;
            $('#ui-dialog').close();
            render();
            toast(
              '✓ Asnab diperbarui · ' +
                res.saved +
                ' transaksi baru · ' +
                res.skipped +
                ' data lama tidak digandakan',
            );
            return;
          }
          const rows = await api('/rest/v1/' + t, {
            method: 'POST',
            headers: { Prefer: 'return=representation' },
            body: JSON.stringify(ready.map((r) => ({ ...r, mosque_id: mosque.id }))),
          });
          if (!rows || rows.length !== ready.length)
            throw Error('Jumlah hasil tidak sesuai. Periksa daftar sebelum mengulang impor.');
          await loadModules();
        } else {
          throw Error('Silakan masuk terlebih dahulu.');
        }
        $('#ui-dialog').close();
        render();
        toast('✓ ' + ready.length + ' baris berhasil diimpor');
      } catch (err) {
        result.textContent = err.message + ' — Periksa daftar data sebelum mencoba lagi.';
        fileInput.disabled = false;
        ready = [];
      }
    };
  }

  
