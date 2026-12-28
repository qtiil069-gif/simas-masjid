  // Separate ledgers with atomic transaction + jamaah writes through an RLS-scoped RPC.
  const zakatFlowTab = (t) => ['zakat_receipts', 'zakat_distributions'].includes(t);
  const zakatKindLabels = { fitrah: 'Zakat fitrah', mal: 'Zakat mal', fitrah_mal: 'Zakat fitrah & mal' };
  const zakatPartyMaps = new WeakMap(),
    zakatParty = (r) => {
      const rows = db.zakat_people || [];
      let cached = zakatPartyMaps.get(rows);
      if (!cached || cached.length !== rows.length)
        zakatPartyMaps.set(rows, (cached = { length: rows.length, map: new Map(rows.map((p) => [p.id, p])) }));
      const map = cached.map;
      return map.get(r.party_id) || {};
    };
  const flowReportRows = reportRows;
  reportRows = (t, rows = scoped(t)) => {
    if (t === 'zakat_entries' || zakatFlowTab(t)) {
      const distribution = t === 'zakat_distributions',
        combined = t === 'zakat_entries';
      return [
        [
          'Tanggal',
          'Nama',
          'Desa/Dusun',
          'RW/RT',
          'Nama RT',
          ...(combined ? ['Arus', 'Kategori Asnab'] : [distribution ? 'Kategori Asnab' : 'Arus']),
          'Jenis zakat',
          'Fitrah (kg)',
          'Uang (Rp)',
          'Catatan',
        ],
        ...rows.map((r) => {
          const p = zakatParty(r),
            asnab =
              r.direction === 'distribution' ? labelAsnaf[r.asnaf || p.asnaf] || 'Belum ditentukan' : '—';
          return [
            r.occurred_on,
            r.party_name || p.full_name || '—',
            r.village ?? p.village ?? p.address ?? '',
            r.rt_rw ?? p.rt_rw ?? '',
            r.rt_name ?? p.rt_name ?? '',
            ...(combined
              ? [r.direction === 'receipt' ? 'Penerimaan' : 'Penyaluran', asnab]
              : [distribution ? asnab : r.direction === 'receipt' ? 'Penerimaan' : 'Penyaluran']),
            zakatKindLabels[r.zakat_type] || r.zakat_type,
            Number(r.rice_kg),
            Number(r.amount),
            r.notes,
          ];
        }),
      ];
    }
    if (t === 'zakat_people')
      return [
        ['Nama', 'Jenis', 'Desa/Dusun', 'RW/RT', 'Nama RT', 'Asnab'],
        ...rows.map((p) => [
          p.full_name,
          p.person_type,
          p.village || p.address || '',
          p.rt_rw || '',
          p.rt_name || '',
          labelAsnaf[p.asnaf] || 'Belum ditentukan',
        ]),
      ];
    return flowReportRows(t, rows);
  };
  const flowModuleTable = moduleTable;
  moduleTable = () => {
    if (!zakatFlowTab(section)) return flowModuleTable();
    const rows = filteredModule();
    $('#module-list').innerHTML = screenTable(
      reportRows(section, rows),
      rows.map((r) =>
        moduleEdit() && !moduleError
          ? `<div class="action-buttons"><button class="link" data-module-edit="zakat_entries" data-id="${esc(r.id)}">Edit</button>${deleteButton('zakat_entries', r.id)}</div>`
          : '',
      ),
    );
  };
  const flowFillForm = fillModuleForm;
  fillModuleForm = (t, id) => {
    if (t !== 'zakat_entries' && !zakatFlowTab(t)) return flowFillForm(t, id);
    if (!moduleEdit() || moduleError) return toast(moduleError || 'Akses ditolak.');
    const r = db.zakat_entries.find((x) => x.id === id) || {},
      direction = r.direction || (t === 'zakat_distributions' ? 'distribution' : 'receipt'),
      distribution = direction === 'distribution',
      roleName = distribution ? 'mustahik' : 'muzakki',
      p = zakatParty(r),
      requestId = id || crypto.randomUUID();
    const options = db.zakat_people
      .filter((p) => p.person_type === roleName)
      .map((p) => [
        p.id,
        p.full_name +
          ' · ' +
          (p.village || p.address || 'Alamat belum diisi') +
          (p.rt_rw ? ' · ' + p.rt_rw : ''),
      ]);
    const kinds = Object.entries(zakatKindLabels).filter(([k]) => distribution || k !== 'fitrah_mal');
    const legacyCash = r.zakat_type === 'fitrah' && Number(r.amount) > 0;
    $('#modal-title').textContent =
      (id ? 'Edit · ' : 'Tambah · ') + (distribution ? 'Penyaluran' : 'Penerimaan') + ' Zakat';
    $('#form').innerHTML =
      select(
        'party_id',
        distribution ? 'Pilih penerima' : 'Pilih nama penyalur',
        [['', '＋ Tambah nama baru'], ...options],
        r.party_id || '',
      ) +
      field(
        'full_name',
        distribution ? 'Nama penerima' : 'Nama penyalur',
        r.party_name || p.full_name || '',
        'text',
        'required minlength="2" maxlength="150"',
      ) +
      field(
        'village',
        'Desa/Dusun',
        r.village ?? p.village ?? p.address ?? '',
        'text',
        'required maxlength="250"',
      ) +
      (distribution
        ? field('rt_rw', 'RW/RT (opsional)', r.rt_rw ?? p.rt_rw ?? '', 'text', 'maxlength="50"') +
          field('rt_name', 'Nama RT (opsional)', r.rt_name ?? p.rt_name ?? '', 'text', 'maxlength="100"') +
          select(
            'asnaf',
            'Kategori Asnab (opsional)',
            [['', 'Belum ditentukan'], ...asnaf.map((a) => [a, labelAsnaf[a]])],
            p.asnaf || '',
          )
        : '') +
      select('zakat_type', 'Jenis zakat', kinds, r.zakat_type || 'fitrah') +
      field(
        'rice_kg',
        distribution ? 'Jumlah fitrah diterima (kg)' : 'Jumlah paket zakat diterima — total berat (kg)',
        r.rice_kg || '',
        'number',
        'min="0.001" max="999999999.999" step="0.001"',
      ) +
      field(
        'amount',
        distribution ? 'Jumlah mal diterima (Rp)' : 'Jumlah zakat mal diterima (Rp)',
        r.amount || '',
        'number',
        'min="0.01" max="999999999999.99" step="0.01"',
      ) +
      (legacyCash
        ? '<p class="note">Arsip fitrah uang: nominal lama tetap dapat dikoreksi. Input fitrah baru menggunakan kg.</p>'
        : '') +
      field('occurred_on', 'Tanggal', r.occurred_on || today, 'date') +
      field('notes', 'Catatan (opsional)', r.notes || '', 'text', 'maxlength="1000"') +
      '<p class="note">Data jamaah diperbarui otomatis setelah transaksi berhasil disimpan. Nama baru menjadi ' +
      (distribution ? 'Mustahik' : 'Muzakki') +
      '.</p><p id="form-error" class="error-text" role="alert"></p><button type="submit" class="primary">Simpan data</button>';
    const f = $('#form'),
      sync = () => {
        const k = f.elements.zakat_type.value;
        for (const [name, on] of [
          ['rice_kg', k !== 'mal'],
          ['amount', k !== 'fitrah' || legacyCash],
        ]) {
          const el = f.elements[name];
          el.disabled = !on;
          el.required = on;
          el.closest('label').hidden = !on;
        }
        if (legacyCash && k === 'fitrah') {
          f.elements.rice_kg.required = false;
          f.elements.rice_kg.min = '0';
        }
      };
    f.elements.zakat_type.onchange = sync;
    f.elements.party_id.onchange = () => {
      const p = db.zakat_people.find((p) => p.id === f.elements.party_id.value);
      for (const key of ['full_name', 'village', 'rt_rw', 'rt_name', 'asnaf'])
        if (f.elements[key])
          f.elements[key].value = p ? (key === 'village' ? p.village || p.address || '' : p[key] || '') : '';
    };
    sync();
    f.onsubmit = async (e) => {
      e.preventDefault();
      const b = f.querySelector('[type=submit]');
      b.disabled = true;
      try {
        const d = Object.fromEntries(new FormData(f));
        Object.keys(d).forEach((k) => {
          if (typeof d[k] === 'string') d[k] = d[k].trim();
        });
        Object.assign(d, {
          id: requestId,
          is_new: !id,
          direction,
          amount: Number(d.amount || 0),
          rice_kg: Number(d.rice_kg || 0),
          people_count: r.people_count || 1,
        });
        validateZakatFlow(d, legacyCash);
        await saveZakatFlow([d]);
        $('#modal').close();
        render();
        toastSukses(
          (distribution ? 'Penyaluran ' : 'Penerimaan ') +
            (zakatKindLabels[d.zakat_type] || d.zakat_type),
          d.full_name +
            ' · ' +
            [d.amount > 0 ? money(d.amount) : '', d.rice_kg > 0 ? fmt(d.rice_kg) + ' kg' : '']
              .filter(Boolean)
              .join(' + '),
        );
      } catch (err) {
        $('#form-error').textContent = zakatFlowError(err);
      } finally {
        b.disabled = false;
      }
    };
    $('#modal').showModal();
  };
  function validateZakatFlow(d, legacyCash = false) {
    if (
      !['receipt', 'distribution'].includes(d.direction) ||
      !zakatKindLabels[d.zakat_type] ||
      (d.direction === 'receipt' && d.zakat_type === 'fitrah_mal')
    )
      throw Error('Jenis atau arus zakat tidak valid.');
    if (d.asnaf && !asnaf.includes(d.asnaf))
      throw Error(
        'Kategori Asnab tidak valid. Pilih dari dropdown: ' +
          asnaf.map((a) => labelAsnaf[a]).join(', ') +
          '.',
      );
    if (
      !d.full_name ||
      d.full_name.length < 2 ||
      d.full_name.length > 150 ||
      !d.village ||
      d.village.length > 250
    )
      throw Error('Lengkapi nama dan Desa/Dusun.');
    if ((d.rt_rw || '').length > 50 || (d.rt_name || '').length > 100)
      throw Error('RW/RT maksimal 50 karakter dan Nama RT maksimal 100 karakter.');
    for (const [k, max, digits] of [
      ['amount', 999999999999.99, 2],
      ['rice_kg', 999999999.999, 3],
    ])
      if (
        !Number.isFinite(d[k]) ||
        d[k] < 0 ||
        d[k] > max ||
        Math.abs(d[k] * 10 ** digits - Math.round(d[k] * 10 ** digits)) > 0.001
      )
        throw Error('Nilai tidak valid: rupiah maksimal 2 desimal, kg maksimal 3 desimal.');
    if (d.zakat_type === 'mal' && (d.amount <= 0 || d.rice_kg !== 0))
      throw Error('Zakat mal wajib nominal rupiah positif tanpa beras.');
    if (
      d.zakat_type === 'fitrah' &&
      (legacyCash ? d.amount <= 0 && d.rice_kg <= 0 : d.rice_kg <= 0 || d.amount !== 0)
    )
      throw Error('Zakat fitrah wajib berat kg positif.');
    if (d.zakat_type === 'fitrah_mal' && (d.amount <= 0 || d.rice_kg <= 0))
      throw Error('Isi kedua jumlah: fitrah (kg) dan mal (Rp).');
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(d.occurred_on) ||
      !Number.isFinite(Date.parse(d.occurred_on)) ||
      new Date(d.occurred_on).toISOString().slice(0, 10) !== d.occurred_on
    )
      throw Error('Tanggal tidak valid.');
  }
  function zakatFlowError(err) {
    if (/(?:RT\/RW|RW\/RT) dan Nama RT wajib/i.test(err.message))
      return 'Database masih memakai aturan RT wajib. Administrator perlu menjalankan 20261112_zakat_optional_rt.sql, lalu impor ulang.';
    return /simas_save_zakat|PGRST202|schema cache|does not exist/i.test(err.message)
      ? 'Pembaruan database zakat belum dipasang. Administrator perlu menjalankan migrasi 20261112_zakat_flow.sql di Supabase, lalu coba kembali.'
      : err.message;
  }
  async function saveZakatFlow(rows) {
    if (!live || !moduleEdit() || moduleError)
      throw Error('Silakan masuk dengan akses admin atau bendahara.');
    await api('/rest/v1/rpc/simas_save_zakat', {
      method: 'POST',
      body: JSON.stringify({ p_mosque: mosque.id, p_rows: rows }),
    });
    await loadModules();
    if (moduleError) toast('Data tersimpan. Sinkronkan kembali untuk memperbarui daftar.');
  }
  // Templates are specific to the active ledger; imports use the same atomic writer.
  const flowTemplate = downloadZakatTemplate,
    flowImport = openZakatImport;
  const flowHeaders = (distribution) => [
    'Tanggal',
    distribution ? 'Nama Penerima' : 'Nama Penyalur',
    'Desa/Dusun',
    ...(distribution ? ['RW/RT', 'Nama RT', 'Kategori Asnab'] : []),
    'Jenis Zakat',
    'Fitrah (kg)',
    'Mal (Rp)',
    'Catatan',
  ];
  const legacyFlowHeaders = [
    'Tanggal',
    'Nama Penerima',
    'Desa/Dusun',
    'RW/RT',
    'Nama RT',
    'Jenis Zakat',
    'Fitrah (kg)',
    'Mal (Rp)',
    'Catatan',
  ];
  downloadZakatTemplate = () => {
    if (!zakatFlowTab(section)) return flowTemplate();
    const distribution = section === 'zakat_distributions';
    downloadBlob(
      SimasExport.xlsx([
        {
          name: 'Data',
          rows: [flowHeaders(distribution)],
          validations: distribution
            ? [
                { range: 'F2:F1001', values: asnaf.map((a) => labelAsnaf[a]) },
                { range: 'G2:G1001', values: ['Zakat fitrah', 'Zakat mal', 'Zakat fitrah & mal'] },
              ]
            : [{ range: 'D2:D1001', values: ['Zakat fitrah', 'Zakat mal'] }],
        },
        {
          name: 'Petunjuk',
          rows: [
            ['Kolom', 'Ketentuan'],
            [
              'Tanggal',
              'Tanggal Excel atau YYYY-MM-DD; teks DD-MM-YY juga diterima (26 = 2026). Wajib diisi.',
            ],
            [
              'RW/RT, Nama RT, Catatan',
              'Opsional, boleh kosong. Isi RW dahulu, lalu RT (contoh 002/001). Jangan menghapus kolom.',
            ],
            ...(distribution
              ? [
                  [
                    'Kategori Asnab',
                    'Klik sel Kategori Asnab, lalu pilih dari dropdown (baris 2–1001): ' +
                      asnaf.map((a) => labelAsnaf[a]).join(', ') +
                      '. Boleh dikosongkan bila belum ditentukan.',
                  ],
                ]
              : []),
            [
              'Jenis Zakat',
              'Klik sel Jenis Zakat, lalu pilih dari dropdown (baris 2–1001). Jangan mengubah nama kolom.',
            ],
            [
              'Jumlah',
              'Fitrah: isi kg; mal: isi rupiah; gabungan: isi keduanya. Kolom tidak terpakai isi 0.',
            ],
            [
              'Nama',
              'Jamaah dengan nama, Desa/Dusun, dan RW/RT sama dipakai kembali; jika lebih dari satu, gunakan form untuk memilih nama.',
            ],
            [
              'Impor',
              'Maksimal 1000 baris / 2 MB. Baris identik disimpan satu kali; data berbeda menambah transaksi baru.',
            ],
          ],
        },
      ]),
      'Template-' + section + '.xlsx',
    );
  };
  function flowDate(value, date1904 = false) {
    if (typeof value === 'number') {
      const d = XLSX.SSF.parse_date_code(value, { date1904 });
      if (!d) throw Error('Tanggal Excel tidak valid.');
      return (
        String(d.y).padStart(4, '0') + '-' + String(d.m).padStart(2, '0') + '-' + String(d.d).padStart(2, '0')
      );
    }
    const text = String(value ?? '').trim(),
      m = text.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2}|\d{4})$/);
    if (!m) return text;
    return (
      (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0')
    );
  }
  function parseFlowRows(matrix, distribution, date1904 = false) {
    let headers = flowHeaders(distribution);
    const records = [],
      errors = [],
      duplicates = [],
      seen = new Map(),
      str = (v) => String(v ?? '').trim(),
      given = JSON.stringify((matrix[0] || []).map(str));
    if (distribution && given === JSON.stringify(legacyFlowHeaders)) headers = legacyFlowHeaders;
    else if (given !== JSON.stringify(headers))
      return { records, errors: ['Kolom tidak sesuai. Unduh template dari menu ini.'] };
    const hasAsnab = headers.includes('Kategori Asnab');
    if (matrix.length > 1001) return { records, errors: ['Maksimal 1000 baris.'] };
    matrix.slice(1).forEach((a, i) => {
      if (a.every((v) => !str(v))) return;
      try {
        if (a.slice(headers.length).some((v) => str(v))) throw Error('Ada kolom tambahan.');
        const off = distribution ? (hasAsnab ? 3 : 2) : 0;
        const d = {
          occurred_on: flowDate(a[0], date1904),
          full_name: str(a[1]),
          village: str(a[2]),
          rt_rw: distribution ? str(a[3]) : '',
          rt_name: distribution ? str(a[4]) : '',
          asnaf: hasAsnab
            ? str(a[5])
                .toLowerCase()
                .replace(/\s+/g, '_')
                .replace(/^(fakir|miskin)$/, 'fakir_miskin')
            : '',
          zakat_type: str(a[3 + off])
            .toLowerCase()
            .replace(/^zakat\s+/, '')
            .replace('mall', 'mal')
            .replace(/fitrah\s*&\s*mal/, 'fitrah_mal'),
          rice_kg: Number(a[4 + off] || 0),
          amount: Number(a[5 + off] || 0),
          notes: str(a[6 + off]),
          direction: distribution ? 'distribution' : 'receipt',
          people_count: 1,
        };
        if (d.notes.length > 1000) throw Error('Catatan maksimal 1000 karakter.');
        validateZakatFlow(d);
        const key = JSON.stringify(d);
        if (seen.has(key)) duplicates.push({ row: i + 2, firstRow: seen.get(key), name: d.full_name });
        else seen.set(key, i + 2);
        records.push({ ...d, id: crypto.randomUUID(), is_new: true });
      } catch (err) {
        errors.push('Baris ' + (i + 2) + ': ' + err.message);
      }
    });
    if (!records.length && !errors.length) errors.push('Belum ada data.');
    return { records, errors, duplicates };
  }
  openZakatImport = () => {
    if (!zakatFlowTab(section)) return flowImport();
    if (!moduleEdit() || moduleError) return;
    const t = section;
    uiDialog(
      'Impor Excel · ' + tableNames[t],
      '<p>Gunakan template menu ini. Semua baris diperiksa sebelum disimpan.</p><label>Berkas Excel (.xlsx)<input id="flow-file" type="file" accept=".xlsx"></label><div id="flow-preview"></div><div id="flow-duplicates" class="note" hidden role="status"></div><p id="flow-error" role="alert" class="error-text"></p><div class="action-buttons"><button class="primary" id="flow-save" disabled>Simpan hasil impor</button><button class="secondary" id="flow-cancel">Batal / perbaiki berkas</button></div>',
    );
    let ready = [],
      duplicates = [],
      hasErrors = true,
      reading = 0,
      saving = false;
    const file = $('#flow-file'),
      button = $('#flow-save'),
      error = $('#flow-error'),
      warning = $('#flow-duplicates'),
      cancel = $('#flow-cancel');
    cancel.onclick = () => {
      if (saving) return;
      reading++;
      ready = [];
      $('#ui-dialog').close();
    };
    file.onchange = async () => {
      const version = ++reading;
      button.disabled = true;
      ready = [];
      duplicates = [];
      hasErrors = true;
      error.textContent = '';
      warning.hidden = true;
      warning.innerHTML = '';
      button.textContent = 'Simpan hasil impor';
      $('#flow-preview').innerHTML = '';
      try {
        const f = file.files[0];
        if (!f) return;
        if (f.size > 2 * 1024 * 1024 || !/\.xlsx$/i.test(f.name)) throw Error('Gunakan .xlsx maksimal 2 MB.');
        const bytes = await f.arrayBuffer();
        if (version !== reading) return;
        await ensureXlsx();
        const book = XLSX.read(bytes, { type: 'array', sheetRows: 1002, cellFormula: true }),
          sheet = book.Sheets.Data;
        if (!sheet) throw Error('Sheet Data tidak ditemukan.');
        if (Object.entries(sheet).some(([k, v]) => !k.startsWith('!') && v.f))
          throw Error('Gunakan nilai langsung tanpa formula.');
        const result = parseFlowRows(
          XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: true, blankrows: true }),
          t === 'zakat_distributions',
          !!book.Workbook?.WBProps?.date1904,
        );
        ready = result.records;
        duplicates = result.duplicates || [];
        hasErrors = !!result.errors.length;
        error.textContent = result.errors.join('\n');
        $('#flow-preview').innerHTML =
          '<p>' +
          ready.length +
          ' baris valid · ' +
          duplicates.length +
          ' baris duplikat dalam berkas. Pratinjau maksimal 20 baris.</p>' +
          plainTable(
            reportRows(
              t,
              ready.slice(0, 20).map((r) => ({ ...r, party_name: r.full_name })),
            ),
          );
        if (duplicates.length) {
          warning.hidden = false;
          warning.innerHTML =
            '<strong>Data duplikat ditemukan</strong><ul class="import-errors">' +
            duplicates
              .map(
                (d) =>
                  '<li>Baris ' + d.row + ' sama dengan baris ' + d.firstRow + ' — ' + esc(d.name) + '</li>',
              )
              .join('') +
            '</ul><p>Baris yang seluruh datanya sama akan disimpan satu kali. Data identik yang sudah ada tetap dipertahankan tanpa menambah total. Nama sama dengan rincian berbeda tetap dicatat terpisah.</p>';
          button.textContent = 'Simpan tanpa duplikat';
        }
        button.disabled = hasErrors || !ready.length;
      } catch (err) {
        if (version !== reading) return;
        error.textContent = err.message;
      }
    };
    button.onclick = async () => {
      if (saving || hasErrors || !ready.length) return;

      saving = true;
      button.disabled = true;
      file.disabled = true;
      cancel.disabled = true;
      try {
        const result = await importZakatBatches(
          ready,
          (done, total) => (button.textContent = 'Memproses ' + done + ' / ' + total),
        );
        $('#ui-dialog').close();
        render();
        toast(
          '✓ ' +
            result.saved +
            ' transaksi baru disimpan · ' +
            result.skipped +
            ' duplikat identik tidak ditambahkan',
        );
      } catch (err) {
        error.textContent =
          err.message + ' Pilih ulang berkas untuk melanjutkan; data identik tidak akan digandakan.';
        file.disabled = false;
        ready = [];
        hasErrors = true;
      } finally {
        saving = false;
        cancel.disabled = false;
      }
    };
  };

  async function importZakatBatches(rows, progress = () => {}) {
    if (!live || !moduleEdit() || moduleError)
      throw Error('Silakan masuk dengan akses admin atau bendahara.');
    let saved = 0,
      skipped = 0,
      done = 0;
    try {
      for (let i = 0; i < rows.length; i += 25) {
        const result = await api('/rest/v1/rpc/simas_import_zakat', {
          method: 'POST',
          body: JSON.stringify({ p_mosque: mosque.id, p_rows: rows.slice(i, i + 25) }),
        });
        saved += result.saved;
        skipped += result.skipped;
        done += rows.slice(i, i + 25).length;
        progress(done, rows.length);
      }
    } catch (err) {
      const reason = /PGRST202|schema cache|does not exist/i.test(err.message)
        ? 'Jalankan migrasi 20261114_zakat_import.sql di Supabase terlebih dahulu.'
        : /statement timeout/i.test(err.message)
          ? 'Proses database melewati batas waktu. Penyebab pastinya perlu diperiksa pada log Supabase.'
          : err.message;
      throw Error(done + ' baris sudah selesai diproses. ' + reason);
    } finally {
      await loadModules();
    }
    return { saved, skipped };
  }

  
