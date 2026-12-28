  // Menu Ramadhan: jadwal & petugas, takjil, infaq, i'tikaf, dan laporan.
  // Satu tabel ramadhan_records; tab memfilter record_type. RLS sama seperti modul zakat/qurban.
  extraTables.push('ramadhan_records');
  deletable.push('ramadhan_records');
  menus.splice(3, 0, ['ramadhan', 'Ramadhan']);
  paintNav();

  const ramadhanTypes = {
    ramadhan_jadwal: 'jadwal',
    ramadhan_takjil: 'takjil',
    ramadhan_infaq: 'infaq',
    ramadhan_itikaf: 'itikaf',
  };
  Object.assign(tableNames, {
    ramadhan_records: 'Ramadhan (semua catatan)',
    ramadhan_jadwal: 'Jadwal & Petugas',
    ramadhan_takjil: 'Takjil & Buka Bersama',
    ramadhan_infaq: 'Infaq Ramadhan',
    ramadhan_itikaf: "I'tikaf & Sahur",
    ramadhan_laporan: 'Laporan Ramadhan',
  });
  moduleTabs.ramadhan = [...Object.keys(ramadhanTypes), 'ramadhan_laporan'];
  ensureModules();

  const ramadhanRows = (type, y = season) =>
    (db.ramadhan_records || [])
      .filter((r) => r.year === Number(y) && (!type || r.record_type === type))
      .sort((a, b) => String(a.occurred_on).localeCompare(String(b.occurred_on)));
  function ramadhanTotals(y = season) {
    const infaq = ramadhanRows('infaq', y),
      takjil = ramadhanRows('takjil', y);
    const sum = (rows, k) => rows.reduce((n, r) => n + Number(r[k] || 0), 0);
    return {
      infaqIn: sum(
        infaq.filter((r) => r.kind === 'income'),
        'amount',
      ),
      infaqOut: sum(
        infaq.filter((r) => r.kind === 'expense'),
        'amount',
      ),
      porsi: sum(takjil, 'quantity'),
      anggaranTakjil: sum(takjil, 'amount'),
      jadwal: ramadhanRows('jadwal', y).length,
      peserta: sum(ramadhanRows('itikaf', y), 'quantity'),
    };
  }

  // Format jadwal ta'jil persis lembar Ta'mir Masjid Sabilillah:
  // kop + judul + satu baris per hari berisi 3 nama pemberi + KET.
  const takjilIsBuka = (r) =>
    /buka\s*bersama/i.test([r.title, r.category, r.person_name, r.notes].join(' '));
  function takjilSchedule(rows) {
    const all = ramadhanRows('takjil');
    const dayNo = new Map();
    [...new Set(all.map((r) => r.occurred_on))].forEach((d, i) => dayNo.set(d, i + 1));
    const groups = new Map();
    [...rows]
      .sort((a, b) => String(a.occurred_on).localeCompare(String(b.occurred_on)))
      .forEach((r) => {
        if (!groups.has(r.occurred_on)) groups.set(r.occurred_on, []);
        groups.get(r.occurred_on).push(r);
      });
    return [...groups.entries()].map(([date, rs]) => {
      const buka = rs.some(takjilIsBuka);
      const names = rs
        .filter((r) => !takjilIsBuka(r))
        .flatMap((r) => String(r.person_name || '').split(',').map((x) => x.trim()).filter(Boolean));
      const noted = rs
        .map((r) => String(r.notes || '').trim())
        .filter((n) => n && !/^hari ke-\d+/i.test(n));
      const ket = [...names.slice(3), ...noted].join(' · ');
      const parsed = rs.map((r) => /hari ke-(\d+)/i.exec(r.notes || '')?.[1]).find(Boolean);
      return { date, records: rs, buka, names: names.slice(0, 3), ket, day: Number(parsed || dayNo.get(date) || 0) };
    });
  }
  function takjilDateLabel(date) {
    const d = new Date(date + 'T00:00:00Z');
    if (isNaN(d)) return date;
    const f = (o) => new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', ...o }).format(d);
    return `${f({ weekday: 'long' })}, ${f({ day: '2-digit' })} ${f({ month: 'long' })} ${f({ year: 'numeric' })}`;
  }
  function takjilTitle(rows) {
    const first = rows?.[0]?.occurred_on;
    const hijri = first && typeof hijriYearOf === 'function'
      ? hijriYearOf(new Date(first + 'T00:00:00Z'))
      : '';
    return `JADWAL PEMBERIAN TA'JIL|DI MASJID SABILILLAH TAHUN ${hijri ? hijri + ' H / ' : ''}${season} M`;
  }
  function takjilScheduleHTML(rows, actions, withKop = false) {
    const days = takjilSchedule(rows);
    const [t1, t2] = takjilTitle(rows).split('|');
    const body = days.length
      ? days.map((g) => `<tr${g.buka ? ' class="takjil-buka"' : ''}><td class="takjil-center">${g.day || ''}</td><td>${esc(takjilDateLabel(g.date))}</td>${g.buka ? '<td colspan="3" class="takjil-center"><b>BUKA BERSAMA</b></td>' : [0, 1, 2].map((i) => `<td>${esc(g.names[i] || '')}</td>`).join('')}<td>${esc(g.ket)}</td>${actions ? `<td class="takjil-actions">${g.records.map((r) => actions(r)).join('')}</td>` : ''}</tr>`).join('')
      : `<tr><td colspan="${actions ? 7 : 6}" class="empty">Belum ada jadwal ta'jil sesuai pencarian dan tahun pilihan.</td></tr>`;
    const kop = withKop ? `<div class="takjil-kop"><div>TA'MIR MASJID</div><div class="takjil-kop-name">" SABILILLAH "</div><div>DESA MARGOMULYO KECAMATAN KEREK</div><div class="takjil-kop-addr">Alamat: Jl. Raya Desa Margomulyo Kecamatan Kerek Kabupaten Tuban</div></div><div class="takjil-title"><div>${esc(t1)}</div><div>${esc(t2)}</div></div>` : '';
    return `<div class="takjil-sheet">${kop}<div class="table-wrap"><table class="takjil-table"><thead><tr><th scope="col" rowspan="2">HARI<br>KE</th><th scope="col" rowspan="2">HARI, TANGGAL</th><th scope="col" colspan="3">NAMA PEMBERI TA'JIL</th><th scope="col" rowspan="2">KET.</th>${actions ? '<th scope="col" rowspan="2">AKSI</th>' : ''}</tr><tr><th scope="col">1</th><th scope="col">2</th><th scope="col">3</th></tr></thead><tbody>${body}</tbody></table></div></div>`;
  }
  function takjilScheduleSheet(rows) {
    const days = takjilSchedule(rows);
    const [t1, t2] = takjilTitle(rows).split('|');
    const head = [
      ["TA'MIR MASJID"], ['" SABILILLAH "'], ['DESA MARGOMULYO KECAMATAN KEREK'],
      ['Alamat: Jl. Raya Desa Margomulyo Kecamatan Kerek Kabupaten Tuban'], [],
      [t1], [t2], [],
      ['HARI KE', 'HARI, TANGGAL', "NAMA PEMBERI TA'JIL", '', '', 'KET.'],
      ['', '', 1, 2, 3, ''],
    ];
    const body = days.map((g) => g.buka
      ? [g.day, takjilDateLabel(g.date), 'BUKA BERSAMA', '', '', g.ket]
      : [g.day, takjilDateLabel(g.date), g.names[0] || '', g.names[1] || '', g.names[2] || '', g.ket]);
    const merges = ['A1:F1', 'A2:F2', 'A3:F3', 'A4:F4', 'A6:F6', 'A7:F7', 'A9:A10', 'B9:B10', 'C9:E9', 'F9:F10'];
    days.forEach((g, i) => { if (g.buka) merges.push(`C${11 + i}:E${11 + i}`); });
    return { name: "Jadwal Ta'jil", rows: [...head, ...body], merges, boldRows: [0, 1, 2, 5, 6, 8, 9], centerRows: [0, 1, 2, 3, 5, 6, 8, 9], highlightRows: days.map((g, i) => (g.buka ? 10 + i : -1)).filter((i) => i >= 0) };
  }

  function ramadhanSummary(y = season) {
    const v = ramadhanTotals(y);
    return [
      ['Rekap Ramadhan ' + yearLabel(y), 'Jumlah'],
      ['Jadwal & petugas tercatat', v.jadwal],
      ['Takjil / buka bersama (porsi)', v.porsi],
      ['Anggaran takjil (Rp)', v.anggaranTakjil],
      ['Infaq Ramadhan diterima (Rp)', v.infaqIn],
      ['Infaq Ramadhan dikeluarkan (Rp)', v.infaqOut],
      ['Saldo infaq Ramadhan (Rp)', v.infaqIn - v.infaqOut],
      ["Peserta i'tikaf & sahur (orang)", v.peserta],
    ];
  }

  const ramadhanReportRows = reportRows;
  reportRows = (t, rows) => {
    if (t === 'ramadhan_laporan') return ramadhanSummary();
    if (t !== 'ramadhan_records' && !ramadhanTypes[t]) return ramadhanReportRows(t, rows);
    const type = ramadhanTypes[t];
    rows = rows || ramadhanRows(type);
    if (type === 'jadwal')
      return [
        ['Tanggal', 'Kegiatan', 'Petugas', 'Tema / Judul', 'Catatan'],
        ...rows.map((r) => [r.occurred_on, r.category, r.person_name, r.title, r.notes]),
      ];
    if (type === 'takjil')
      return [
        ['Tanggal', 'Donatur', 'Menu', 'Jumlah porsi', 'Anggaran (Rp)', 'Catatan'],
        ...rows.map((r) => [
          r.occurred_on,
          r.person_name,
          r.title,
          Number(r.quantity),
          Number(r.amount),
          r.notes,
        ]),
      ];
    if (type === 'infaq')
      return [
        ['Tanggal', 'Jenis', 'Sumber / Keperluan', 'Nominal (Rp)', 'Catatan'],
        ...rows.map((r) => [
          r.occurred_on,
          r.kind === 'income' ? 'Pemasukan' : 'Pengeluaran',
          r.title,
          Number(r.amount),
          r.notes,
        ]),
      ];
    if (type === 'itikaf')
      return [
        ['Tanggal', 'Nama peserta / Kelompok', 'Kegiatan', 'Jumlah orang', 'Konsumsi (Rp)', 'Catatan'],
        ...rows.map((r) => [
          r.occurred_on,
          r.person_name,
          r.category,
          Number(r.quantity),
          Number(r.amount),
          r.notes,
        ]),
      ];
    const typeLabels = {
      jadwal: 'Jadwal & Petugas',
      takjil: 'Takjil & Buka Bersama',
      infaq: 'Infaq Ramadhan',
      itikaf: "I'tikaf & Sahur",
    };
    return [
      [
        'Tanggal',
        'Bagian',
        'Kegiatan / Jenis',
        'Nama / Donatur / Petugas',
        'Judul / Menu / Keperluan',
        'Jumlah',
        'Nominal (Rp)',
        'Catatan',
      ],
      ...rows.map((r) => [
        r.occurred_on,
        typeLabels[r.record_type] || r.record_type,
        r.record_type === 'infaq' ? (r.kind === 'income' ? 'Pemasukan' : 'Pengeluaran') : r.category,
        r.person_name,
        r.title,
        Number(r.quantity),
        Number(r.amount),
        r.notes,
      ]),
    ];
  };

  const ramadhanFiltered = filteredModule;
  filteredModule = () => {
    if (page !== 'ramadhan') return ramadhanFiltered();
    if (section === 'ramadhan_laporan') return [];
    const q = ($('#module-search')?.value || '').toLowerCase();
    const rows = ramadhanRows(ramadhanTypes[section]);
    return q
      ? rows.filter((r) => reportRows(section, [r])[1].join(' ').toLowerCase().includes(q))
      : rows;
  };

  const ramadhanModuleTable = moduleTable;
  moduleTable = () => {
    if (page !== 'ramadhan') return ramadhanModuleTable();
    if (section === 'ramadhan_laporan') {
      $('#module-list').innerHTML = plainTable(ramadhanSummary());
      return;
    }
    const rows = filteredModule();
    if (section === 'ramadhan_takjil') {
      $('#module-list').innerHTML = takjilScheduleHTML(
        rows,
        moduleEdit() && !moduleError
          ? (r) =>
              `<div class="action-buttons"><button class="link" data-module-edit="ramadhan_records" data-id="${esc(r.id)}">Edit</button>${deleteButton('ramadhan_records', r.id)}</div>`
          : null,
      );
      return;
    }
    $('#module-list').innerHTML = screenTable(
      reportRows(section, rows),
      rows.map((r) =>
        moduleEdit() && !moduleError
          ? `<div class="action-buttons"><button class="link" data-module-edit="ramadhan_records" data-id="${esc(r.id)}">Edit</button>${deleteButton('ramadhan_records', r.id)}</div>`
          : '',
      ),
    );
  };

  const ramadhanPage = renderModulePage;
  renderModulePage = () => {
    if (page !== 'ramadhan') return ramadhanPage();
    if (!moduleTabs.ramadhan.includes(section)) section = 'ramadhan_jadwal';
    const v = ramadhanTotals();
    return (
      top(
        'Pengelolaan Ramadhan',
        'Jadwal petugas, takjil, infaq, dan i’tikaf dalam satu tempat.',
        periodSelect(),
      ) +
      statusBar() +
      moduleBanner() +
      (!allowedModule()
        ? '<div class="panel empty">Data Ramadhan hanya dapat diakses oleh admin, bendahara, dan takmir.</div>'
        : `<div class="stats">${stat('Saldo infaq Ramadhan', money(v.infaqIn - v.infaqOut), 'Penerimaan dikurangi pengeluaran', '☾')}${stat('Takjil terkumpul', fmt(v.porsi) + ' porsi', 'Anggaran ' + money(v.anggaranTakjil), '♡')}${stat('Jadwal & petugas', v.jadwal, 'Catatan tahun ' + yearLabel(season), '▤')}${stat("Peserta i'tikaf", fmt(v.peserta) + ' orang', "I'tikaf, sahur & qiyamul lail", '✓')}</div>` +
          `<div class="module-tabs">${moduleTabs.ramadhan.map((t) => `<button class="${section === t ? 'selected' : ''}" data-tab="${t}">${tableNames[t]}</button>`).join('')}</div>` +
          `<section class="panel"><div class="panel-head"><div><h3>${tableNames[section]}</h3><p>Catatan tahun ${yearLabel(season)}</p></div>` +
          (moduleEdit() && !moduleError && section !== 'ramadhan_laporan'
            ? `<button class="primary" data-module-add="ramadhan_records">＋ Tambah data</button>`
            : '') +
          `</div><div class="toolbar"><input id="module-search" aria-label="Cari data Ramadhan" placeholder="Cari nama, kegiatan, atau keterangan…"><button class="secondary" id="module-xlsx">Ekspor ▾</button>${section !== 'ramadhan_laporan' ? `<button class="secondary" id="ramadhan-template">↓ Unduh Template</button>${moduleEdit() && !moduleError ? '<button class="secondary" id="ramadhan-import">↑ Impor Excel</button>' : ''}` : ''}</div><div id="module-list"></div></section>` +
          '<div class="note">Infaq Ramadhan dicatat terpisah dari kas umum dan dana zakat. Gunakan Edit untuk koreksi atau Hapus untuk menghapus catatan yang tidak digunakan lagi.</div>')
    );
  };

  const ramadhanForm = fillModuleForm;
  fillModuleForm = (t, id) => {
    if (t !== 'ramadhan_records') return ramadhanForm(t, id);
    if (!moduleEdit() || moduleError)
      return toast(moduleError || 'Hanya admin dan bendahara dapat mengubah data.');
    const r = (db.ramadhan_records || []).find((x) => x.id === id) || {};
    const type = r.record_type || ramadhanTypes[section] || 'jadwal';
    let h = yearField(r) + field('occurred_on', 'Tanggal', r.occurred_on || today, 'date');
    if (type === 'jadwal')
      h +=
        select(
          'category',
          'Kegiatan',
          [
            'Tarawih',
            'Kultum / Ceramah',
            'Tadarus',
            'Buka Bersama',
            'Sahur',
            'Shalat Idul Fitri',
            'Lainnya',
          ].map((x) => [x, x]),
          r.category || 'Tarawih',
        ) +
        field(
          'person_name',
          'Petugas (imam / bilal / penceramah)',
          r.person_name || '',
          'text',
          'required maxlength="150"',
        ) +
        field('title', 'Tema / Judul (opsional)', r.title || '', 'text', 'maxlength="250"');
    if (type === 'takjil')
      h +=
        field('person_name', 'Donatur', r.person_name || '', 'text', 'required maxlength="150"') +
        field('title', 'Menu', r.title || '', 'text', 'required maxlength="250"') +
        field(
          'quantity',
          'Jumlah porsi',
          r.quantity ?? '',
          'number',
          'required min="1" max="1000000" step="1"',
        ) +
        field(
          'amount',
          'Anggaran (Rp, opsional)',
          r.amount ?? 0,
          'number',
          'min="0" max="999999999999" step="0.01"',
        );
    if (type === 'infaq')
      h +=
        select(
          'kind',
          'Jenis',
          [
            ['income', 'Pemasukan'],
            ['expense', 'Pengeluaran'],
          ],
          r.kind || 'income',
        ) +
        field('title', 'Sumber / Keperluan', r.title || '', 'text', 'required maxlength="250"') +
        field(
          'amount',
          'Nominal (Rp)',
          r.amount ?? '',
          'number',
          'required min="0.01" max="999999999999" step="0.01"',
        );
    if (type === 'itikaf')
      h +=
        field(
          'person_name',
          'Nama peserta / Kelompok',
          r.person_name || '',
          'text',
          'required maxlength="150"',
        ) +
        select(
          'category',
          'Kegiatan',
          ["I'tikaf", 'Sahur', 'Qiyamul Lail', 'Lainnya'].map((x) => [x, x]),
          r.category || "I'tikaf",
        ) +
        field(
          'quantity',
          'Jumlah orang',
          r.quantity ?? 1,
          'number',
          'required min="1" max="1000000" step="1"',
        ) +
        field(
          'amount',
          'Konsumsi (Rp, opsional)',
          r.amount ?? 0,
          'number',
          'min="0" max="999999999999" step="0.01"',
        );
    h += field('notes', 'Catatan (opsional)', r.notes || '', 'text', 'maxlength="1000"');
    const tab = Object.keys(ramadhanTypes).find((k) => ramadhanTypes[k] === type);
    $('#modal-title').textContent = (id ? 'Edit · ' : 'Tambah · ') + tableNames[tab];
    $('#form').innerHTML =
      h +
      '<p id="form-error" class="error-text" role="alert"></p><button type="submit" class="primary">Simpan data</button>';
    const f = $('#form');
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
          record_type: type,
          year: Number(d.year),
          quantity: Number(d.quantity || 0),
          amount: Number(d.amount || 0),
          category: d.category || '',
          person_name: d.person_name || '',
          title: d.title || '',
          kind: type === 'infaq' ? d.kind : null,
          notes: d.notes || '',
        });
        if (!Number.isInteger(d.year) || d.year < 2000 || d.year > 2200) throw Error('Tahun tidak valid.');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(d.occurred_on)) throw Error('Tanggal tidak valid.');
        if (type === 'infaq' && !(d.amount > 0)) throw Error('Nominal infaq wajib lebih dari nol.');
        if ((type === 'takjil' || type === 'itikaf') && !(d.quantity > 0))
          throw Error('Jumlah wajib lebih dari nol.');
        await saveModule('ramadhan_records', id, d);
        $('#modal').close();
        render();
        toastSukses(
          tableNames[tab] || 'Data Ramadhan',
          [
            d.title || d.person_name || d.category || '',
            d.amount > 0 ? money(d.amount) : '',
            d.quantity > 0 ? fmt(d.quantity) + (type === 'takjil' ? ' porsi' : ' orang') : '',
          ]
            .filter(Boolean)
            .join(' · '),
        );
      } catch (err) {
        $('#form-error').textContent = /ramadhan_records|schema cache|does not exist/i.test(err.message)
          ? 'Pembaruan database Ramadhan belum dipasang. Administrator perlu menjalankan migrasi 20261216_ramadhan.sql di Supabase, lalu coba kembali.'
          : err.message;
      } finally {
        b.disabled = false;
      }
    };
    $('#modal').showModal();
  };

  const ramadhanExport = chooseExport;
  chooseExport = () => {
    if (page !== 'ramadhan') return ramadhanExport();
    if (!allowedModule() || moduleError) return toast('Laporan belum tersedia.');
    const matrix = section === 'ramadhan_laporan' ? ramadhanSummary() : reportRows(section, filteredModule());
    const title = tableNames[section] + ' · ' + yearLabel(season);
    uiDialog(
      'Ekspor ' + tableNames[section],
      '<p class="dialog-hint">Data mengikuti pencarian dan tahun yang sedang dipilih.</p><div class="quick-grid"><button id="ramadhan-xlsx">Excel (.xlsx)</button><button id="ramadhan-pdf">PDF · Cetak / Simpan</button></div>',
    );
    $('#ramadhan-xlsx').onclick = () => {
      downloadBlob(
        SimasExport.xlsx(
          section === 'ramadhan_takjil'
            ? [takjilScheduleSheet(filteredModule())]
            : [{ name: 'Data', rows: [...letterheadRows(title), ...numberedExportMatrix(matrix)] }],
        ),
        'SIMAS-' + section + '-' + season + '.xlsx',
      );
      $('#ui-dialog').close();
    };
    $('#ramadhan-pdf').onclick = () => {
      $('#ui-dialog').close();
      if (section === 'ramadhan_takjil') {
        let area = $('#print-area');
        if (!area) { area = document.createElement('section'); area.id = 'print-area'; document.body.appendChild(area); }
        area.innerHTML = takjilScheduleHTML(filteredModule(), null, true) + `<p class="print-foot">Dicetak ${new Date().toLocaleString('id-ID')} · SIMAS</p>`;
        window.print();
      }
      else printDocument(title, plainTable(matrix));
    };
  };

  // Download Template + Import Excel per tab Ramadhan (selain Laporan).
  const ramadhanHeaders = {
    jadwal: ['Tahun', 'Tanggal', 'Kegiatan', 'Petugas', 'Tema / Judul', 'Catatan'],
    takjil: ['Tahun', 'Tanggal', 'Donatur', 'Menu', 'Jumlah porsi', 'Anggaran (Rp)', 'Catatan'],
    infaq: ['Tahun', 'Tanggal', 'Jenis', 'Sumber / Keperluan', 'Nominal (Rp)', 'Catatan'],
    itikaf: [
      'Tahun',
      'Tanggal',
      'Nama peserta / Kelompok',
      'Kegiatan',
      'Jumlah orang',
      'Konsumsi (Rp)',
      'Catatan',
    ],
  };
  const ramadhanDropdowns = {
    jadwal: [
      {
        range: 'C2:C1001',
        values: [
          'Tarawih',
          'Kultum / Ceramah',
          'Tadarus',
          'Buka Bersama',
          'Sahur',
          'Shalat Idul Fitri',
          'Lainnya',
        ],
      },
    ],
    takjil: [],
    infaq: [{ range: 'C2:C1001', values: ['Pemasukan', 'Pengeluaran'] }],
    itikaf: [{ range: 'D2:D1001', values: ["I'tikaf", 'Sahur', 'Qiyamul Lail', 'Lainnya'] }],
  };
  function downloadRamadhanTemplate() {
    const type = ramadhanTypes[section];
    if (!type) return;
    downloadBlob(
      SimasExport.xlsx([
        { name: 'Data', rows: [ramadhanHeaders[type]], validations: ramadhanDropdowns[type] },
        {
          name: 'Petunjuk',
          rows: [
            ['Kolom', 'Ketentuan'],
            ['Tahun', 'Tahun kegiatan Masehi, contoh ' + season + '. Wajib diisi.'],
            ['Tanggal', 'Tanggal Excel atau YYYY-MM-DD; teks DD-MM-YY juga diterima. Wajib diisi.'],
            [
              'Dropdown',
              'Kolom Kegiatan/Jenis: klik selnya lalu pilih dari dropdown (baris 2–1001). Jangan mengubah nama kolom.',
            ],
            [
              'Jumlah & Nominal',
              'Angka saja tanpa titik ribuan. Infaq: nominal wajib lebih dari 0. Takjil/i’tikaf: jumlah wajib lebih dari 0, anggaran/konsumsi boleh 0.',
            ],
            [
              'Impor',
              'Maksimal 1000 baris / 2 MB. Baris yang sama persis dengan data yang sudah ada tidak digandakan.',
            ],
          ],
        },
      ]),
      'Template-' + section + '.xlsx',
    );
  }
  function parseRamadhanRows(matrix, type, date1904 = false) {
    const headers = ramadhanHeaders[type],
      records = [],
      errors = [],
      duplicates = [],
      seen = new Map();
    const str = (v) => String(v ?? '').trim();
    if (JSON.stringify((matrix[0] || []).map(str)) !== JSON.stringify(headers))
      return { records, errors: ['Kolom tidak sesuai. Unduh template dari menu ini.'], duplicates };
    if (matrix.length > 1001) return { records, errors: ['Maksimal 1000 baris.'], duplicates };
    matrix.slice(1).forEach((a, i) => {
      if (a.every((v) => !str(v))) return;
      try {
        if (a.slice(headers.length).some((v) => str(v))) throw Error('Ada kolom tambahan.');
        const d = {
          record_type: type,
          year: Number(a[0]),
          occurred_on: flowDate(a[1], date1904),
          category: '',
          person_name: '',
          title: '',
          quantity: 0,
          amount: 0,
          kind: null,
          notes: '',
        };
        if (type === 'jadwal')
          Object.assign(d, {
            category: str(a[2]),
            person_name: str(a[3]),
            title: str(a[4]),
            notes: str(a[5]),
          });
        if (type === 'takjil')
          Object.assign(d, {
            person_name: str(a[2]),
            title: str(a[3]),
            quantity: Number(a[4]),
            amount: Number(a[5] || 0),
            notes: str(a[6]),
          });
        if (type === 'infaq')
          Object.assign(d, {
            kind:
              str(a[2]).toLowerCase() === 'pemasukan'
                ? 'income'
                : str(a[2]).toLowerCase() === 'pengeluaran'
                  ? 'expense'
                  : '',
            title: str(a[3]),
            amount: Number(a[4]),
            notes: str(a[5]),
          });
        if (type === 'itikaf')
          Object.assign(d, {
            person_name: str(a[2]),
            category: str(a[3]),
            quantity: Number(a[4]),
            amount: Number(a[5] || 0),
            notes: str(a[6]),
          });
        if (!Number.isInteger(d.year) || d.year < 2000 || d.year > 2200) throw Error('Tahun tidak valid.');
        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(d.occurred_on) ||
          new Date(d.occurred_on).toISOString().slice(0, 10) !== d.occurred_on
        )
          throw Error('Tanggal tidak valid.');
        const dropdown = ramadhanDropdowns[type][0];
        if (
          dropdown &&
          !dropdown.values.includes(
            type === 'infaq'
              ? d.kind === 'income'
                ? 'Pemasukan'
                : d.kind === 'expense'
                  ? 'Pengeluaran'
                  : ''
              : d.category,
          )
        )
          throw Error('Pilihan dropdown tidak valid: ' + dropdown.values.join(', ') + '.');
        if ((type === 'jadwal' || type === 'takjil' || type === 'itikaf') && d.person_name.length < 2)
          throw Error('Nama wajib diisi (minimal 2 karakter).');
        if ((type === 'takjil' || type === 'infaq') && !d.title)
          throw Error(type === 'takjil' ? 'Menu wajib diisi.' : 'Sumber / Keperluan wajib diisi.');
        if (!Number.isFinite(d.quantity) || !Number.isFinite(d.amount) || d.amount < 0)
          throw Error('Jumlah/nominal tidak valid.');
        if (type === 'infaq' && !(d.amount > 0)) throw Error('Nominal infaq wajib lebih dari nol.');
        if ((type === 'takjil' || type === 'itikaf') && (!Number.isInteger(d.quantity) || d.quantity < 1))
          throw Error('Jumlah wajib bilangan bulat minimal 1.');
        if (d.notes.length > 1000) throw Error('Catatan maksimal 1000 karakter.');
        const key = JSON.stringify(d);
        if (seen.has(key)) duplicates.push({ row: i + 2, firstRow: seen.get(key) });
        else seen.set(key, i + 2);
        records.push(d);
      } catch (err) {
        errors.push('Baris ' + (i + 2) + ': ' + err.message);
      }
    });
    if (!records.length && !errors.length) errors.push('Belum ada data.');
    return { records, errors, duplicates };
  }
  function openRamadhanImport() {
    const type = ramadhanTypes[section];
    if (!type || !moduleEdit() || moduleError) return;
    const tab = section;
    uiDialog(
      'Impor Excel · ' + tableNames[tab],
      '<p>Gunakan template menu ini. Semua baris diperiksa sebelum disimpan; data yang sama persis tidak digandakan.</p><label>Berkas Excel (.xlsx)<input id="ramadhan-file" type="file" accept=".xlsx"></label><div id="ramadhan-preview"></div><p id="ramadhan-error" role="alert" class="error-text"></p><div class="action-buttons"><button class="primary" id="ramadhan-save" disabled>Simpan hasil impor</button><button class="secondary" id="ramadhan-cancel">Batal / perbaiki berkas</button></div>',
    );
    let ready = [],
      hasErrors = true,
      saving = false;
    const file = $('#ramadhan-file'),
      button = $('#ramadhan-save'),
      error = $('#ramadhan-error');
    $('#ramadhan-cancel').onclick = () => {
      if (!saving) $('#ui-dialog').close();
    };
    file.onchange = async () => {
      button.disabled = true;
      ready = [];
      hasErrors = true;
      error.textContent = '';
      $('#ramadhan-preview').innerHTML = '';
      try {
        const f = file.files[0];
        if (!f) return;
        if (f.size > 2 * 1024 * 1024 || !/\.xlsx$/i.test(f.name)) throw Error('Gunakan .xlsx maksimal 2 MB.');
        await ensureXlsx();
        const book = XLSX.read(await f.arrayBuffer(), { type: 'array', sheetRows: 1002, cellFormula: true });
        const sheet = book.Sheets.Data;
        if (!sheet) throw Error('Sheet Data tidak ditemukan.');
        if (Object.entries(sheet).some(([k, v]) => !k.startsWith('!') && v.f))
          throw Error('Gunakan nilai langsung tanpa formula.');
        const result = parseRamadhanRows(
          XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: true, blankrows: true }),
          type,
          !!book.Workbook?.WBProps?.date1904,
        );
        ready = result.records;
        hasErrors = !!result.errors.length;
        error.textContent = result.errors.join('\n');
        $('#ramadhan-preview').innerHTML =
          '<p>' +
          ready.length +
          ' baris valid · ' +
          result.duplicates.length +
          ' baris duplikat dalam berkas (disimpan satu kali). Pratinjau maksimal 20 baris.</p>' +
          plainTable(reportRows(tab, ready.slice(0, 20)));
        button.disabled = hasErrors || !ready.length;
      } catch (err) {
        error.textContent = err.message;
      }
    };
    button.onclick = async () => {
      if (saving || hasErrors || !ready.length) return;
      saving = true;
      button.disabled = true;
      file.disabled = true;
      try {
        const keyOf = (r) =>
          JSON.stringify([
            r.record_type,
            r.year,
            r.occurred_on,
            r.category || '',
            r.person_name || '',
            r.title || '',
            Number(r.quantity || 0),
            Number(r.amount || 0),
            r.kind || null,
            r.notes || '',
          ]);
        const existing = new Set((db.ramadhan_records || []).map(keyOf));
        const fresh = [],
          seenKeys = new Set();
        for (const r of ready) {
          const k = keyOf(r);
          if (existing.has(k) || seenKeys.has(k)) continue;
          seenKeys.add(k);
          fresh.push({ ...r, mosque_id: mosque.id });
        }
        for (let i = 0; i < fresh.length; i += 100)
          await api('/rest/v1/ramadhan_records', {
            method: 'POST',
            headers: { Prefer: 'return=representation' },
            body: JSON.stringify(fresh.slice(i, i + 100)),
          });
        await loadModules();
        $('#ui-dialog').close();
        render();
        toast(
          '✓ ' +
            fresh.length +
            ' data Ramadhan baru disimpan · ' +
            (ready.length - fresh.length) +
            ' duplikat tidak ditambahkan',
        );
      } catch (err) {
        error.textContent = /ramadhan_records|schema cache|does not exist/i.test(err.message)
          ? 'Pembaruan database Ramadhan belum dipasang. Administrator perlu menjalankan migrasi 20261216_ramadhan.sql di Supabase.'
          : err.message;
        file.disabled = false;
        ready = [];
        hasErrors = true;
      } finally {
        saving = false;
      }
    };
  }
  const ramadhanRender = render;
  render = () => {
    ramadhanRender();
    if (page !== 'ramadhan') return;
    $('#ramadhan-template')?.addEventListener('click', downloadRamadhanTemplate);
    $('#ramadhan-import')?.addEventListener('click', openRamadhanImport);
  };

  
