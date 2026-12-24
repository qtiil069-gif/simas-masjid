  let distributionAudience = '';
  const distributionKind = (r) => r.recipient_kind || 'penerima';
  const shohibulMaps = new WeakMap(),
    shohibulFor = (r) => {
      const rows = db.qurban_people || [];
      let cached = shohibulMaps.get(rows);
      if (!cached || cached.length !== rows.length)
        shohibulMaps.set(rows, (cached = { length: rows.length, map: new Map(rows.map((p) => [p.id, p])) }));
      const map = cached.map;
      return map.get(r.shohibul_id);
    };
  const oldAudiencePage = renderModulePage;
  renderModulePage = () => {
    let html = oldAudiencePage();
    if (page === 'qurban' && section === 'qurban_distribution') {
      const box = document.createElement('div');
      box.innerHTML = html;
      const f = box.querySelector('#module-filter');
      if (f) {
        f.setAttribute('aria-label', 'Jenis penerima distribusi');
        f.innerHTML = [
          ['', 'Keduanya'],
          ['shohibul', 'Shohibul Qurban'],
          ['penerima', 'Penerima Qurban'],
        ]
          .map(
            ([v, l]) =>
              '<option value="' +
              v +
              '" ' +
              (v === distributionAudience ? 'selected' : '') +
              '>' +
              l +
              '</option>',
          )
          .join('');
      }
      return box.innerHTML;
    }
    return html;
  };
  const oldAudienceFiltered = filteredModule;
  filteredModule = () => {
    if (section !== 'qurban_distribution' || page !== 'qurban') return oldAudienceFiltered();
    distributionAudience = $('#module-filter')?.value || '';
    const q = ($('#module-search')?.value || '').trim().toLowerCase();
    return scoped(section).filter(
      (r) =>
        (!distributionAudience || distributionKind(r) === distributionAudience) &&
        [r.village, r.address, r.rt_rw, r.rt_name, r.recipient, r.coupon, r.notes, shohibulFor(r)?.full_name]
          .join(' ')
          .toLowerCase()
          .includes(q),
    );
  };
  function distributionArea(r) {
    const raw = String(r.rt_rw || '').trim(),
      rw = raw.match(/RW\s*(\d+)/i),
      rt = raw.match(/RT\s*(\d+)/i);
    if (rw || rt) return { rw: rw?.[1] || '', rt: rt?.[1] || '' };
    const parts = raw.split('/').map((v) => v.trim());
    return { rw: parts[0] || '', rt: parts[1] || '' };
  }
  function distributionAudienceMatrix(rows, kind = distributionAudience) {
    const heads =
      kind === 'shohibul'
        ? ['No.', 'Nama', 'Jenis Qurban', 'Alokasi (Bks)', 'Berat (Kg)', 'Catatan']
        : kind === 'penerima'
          ? ['No.', 'Wilayah/Dusun', 'Nama RT', 'RT', 'RW', 'Alokasi (Bks)', 'Berat (Kg)', 'Catatan']
          : [
              'No.',
              'Jenis Penerima',
              'Nama',
              'Jenis Qurban',
              'Wilayah/Dusun',
              'Nama RT',
              'RT',
              'RW',
              'Alokasi (Bks)',
              'Berat (Kg)',
              'Catatan',
            ];
    const data = rows.map((r, i) => {
      const p = shohibulFor(r),
        name = r.recipient || p?.full_name || '—',
        category = qurbanLabels[p?.qurban_category] || 'Arsip lama',
        count = Number(r.package_count ?? 1),
        kg = Number(r.weight_kg || 0),
        notes = r.notes || '',
        village = r.village || r.address || 'Arsip lama',
        area = distributionArea(r),
        sho = distributionKind(r) === 'shohibul';
      return kind === 'shohibul'
        ? [i + 1, name, category, count, kg, notes]
        : kind === 'penerima'
          ? [i + 1, village, r.rt_name || '—', area.rt || '—', area.rw || '—', count, kg, notes]
          : [
              i + 1,
              sho ? 'Shohibul Qurban' : 'Masyarakat',
              sho ? name : '—',
              sho ? category : '—',
              sho ? '—' : village,
              sho ? '—' : r.rt_name || '—',
              sho ? '—' : area.rt || '—',
              sho ? '—' : area.rw || '—',
              count,
              kg,
              notes,
            ];
    });
    const total = Array(heads.length).fill('');
    total[1] = 'TOTAL KESELURUHAN';
    total[heads.indexOf('Alokasi (Bks)')] = rows.reduce((n, r) => n + Number(r.package_count ?? 1), 0);
    total[heads.indexOf('Berat (Kg)')] = Number(
      rows.reduce((n, r) => n + Number(r.weight_kg || 0), 0).toFixed(3),
    );
    return [heads, ...data, total];
  }
  const reportBeforeAudience = reportRows;
  reportRows = (t, rows = scoped(t)) =>
    t === 'qurban_distribution'
      ? distributionAudienceMatrix(
          rows,
          page === 'qurban' &&
            rows.every((r) => !distributionAudience || distributionKind(r) === distributionAudience)
            ? $('#module-filter')?.value || distributionAudience
            : '',
        )
      : reportBeforeAudience(t, rows);
  const tableBeforeAudience = moduleTable;
  moduleTable = () => {
    if (page !== 'qurban' || section !== 'qurban_distribution') return tableBeforeAudience();
    const rows = filteredModule(),
      matrix = reportRows(section, rows),
      total = matrix.pop();
    const actions = rows.map(
      (r) =>
        '<div class="action-buttons">' +
        (moduleEdit() && !moduleError
          ? '<button class="link" data-module-edit="qurban_distribution" data-id="' +
            esc(r.id) +
            '">Edit</button>'
          : '') +
        '<button class="link" data-coupon="' +
        esc(r.id) +
        '">Cetak kupon</button>' +
        (!r.collected_at && moduleEdit() && !moduleError
          ? '<button class="secondary" data-collect="' + esc(r.id) + '">Tandai diambil</button>'
          : '') +
        '</div>',
    );
    $('#module-list').innerHTML = screenTable(matrix, actions).replace(
      '</table>',
      '<tfoot><tr>' +
        total
          .map((v) => '<td><strong>' + esc(typeof v === 'number' ? fmt(v) : v) + '</strong></td>')
          .join('') +
        '<td></td></tr></tfoot></table>',
    );
    decorateDeletes();
  };
  const sourceBeforeAudience = pivotSource;
  pivotSource = () => {
    const matrix = sourceBeforeAudience();
    return (page === 'qurban' && section === 'qurban_distribution') ||
      (page === 'laporan' && reportType === 'qurban_summary')
      ? matrix.slice(0, -1)
      : matrix;
  };
  distributionFields = (r) => {
    const area = distributionArea(r);
    return (
      yearField(r) +
      select(
        'recipient_kind',
        'Jenis penerima',
        [
          ['penerima', 'Masyarakat / Penerima Qurban'],
          ['shohibul', 'Shohibul Qurban'],
        ],
        distributionKind(r),
      ) +
      '<div data-distribution-shohibul>' +
      select(
        'shohibul_id',
        'Nama',
        [
          ['', 'Pilih shohibul'],
          ...(db.qurban_people || [])
            .filter((p) => p.year === Number(r.year || season))
            .map((p) => [p.id, p.full_name]),
        ],
        r.shohibul_id || '',
      ) +
      field('shohibul_category_display', 'Jenis Qurban', '', 'text', 'readonly disabled') +
      '</div><div data-distribution-community>' +
      field(
        'village',
        'Wilayah/Dusun',
        r.village || r.address || '',
        'text',
        'required minlength="2" maxlength="200"',
      ) +
      field('rt_name', 'Nama RT', r.rt_name || '', 'text', 'required maxlength="100"') +
      field('distribution_rt', 'RT', area.rt, 'text', 'required maxlength="40"') +
      field('distribution_rw', 'RW', area.rw, 'text', 'required maxlength="40"') +
      '</div>' +
      field(
        'package_count',
        'Alokasi (Bks)',
        r.package_count ?? 1,
        'number',
        'required min="1" max="1000000" step="1"',
      ) +
      field(
        'package_weight_kg',
        'Berat per Bungkus (Kg)',
        r.package_weight_kg ?? r.weight_kg ?? 2,
        'number',
        'required min="0.001" max="999999999.999" step="0.001"',
      ) +
      field('weight_kg', 'Berat (Kg) · Total', r.weight_kg ?? 2, 'number', 'readonly') +
      '<p id="distribution-formula" class="note" aria-live="polite"></p>' +
      field('notes', 'Catatan (opsional)', r.notes || '', 'text', 'maxlength="1000"') +
      '<p class="note">Nomor urut otomatis. Jenis qurban mengikuti data Shohibul Qurban. Berat total = alokasi bungkus × berat per bungkus.</p>'
    );
  };
  const bindBeforeAudience = bindDistributionForm;
  bindDistributionForm = (f) => {
    bindBeforeAudience(f);
    const category = () => {
      const p = (db.qurban_people || []).find((p) => p.id === f.elements.shohibul_id.value);
      f.elements.shohibul_category_display.value = qurbanLabels[p?.qurban_category] || '';
    };
    const sync = () => {
      const sho = f.elements.recipient_kind.value === 'shohibul';
      for (const [selector, enabled] of [
        ['[data-distribution-shohibul]', sho],
        ['[data-distribution-community]', !sho],
      ]) {
        const box = f.querySelector(selector);
        box.hidden = !enabled;
        box.querySelectorAll('input,select').forEach((el) => {
          if (el.name === 'shohibul_category_display') return;
          el.disabled = !enabled;
          el.required = enabled;
        });
      }
      category();
    };
    f.elements.recipient_kind.onchange = sync;
    f.elements.shohibul_id.onchange = category;
    f.elements.year.addEventListener('change', () => {
      const old = f.elements.shohibul_id.value;
      f.elements.shohibul_id.innerHTML =
        '<option value="">Pilih shohibul</option>' +
        (db.qurban_people || [])
          .filter((p) => p.year === Number(f.elements.year.value))
          .map((p) => '<option value="' + esc(p.id) + '">' + esc(p.full_name) + '</option>')
          .join('');
      f.elements.shohibul_id.value = old;
      category();
    });
    sync();
  };
  const validateBeforeAudience = validateDistribution;
  validateDistribution = (d) => {
    if ('distribution_rt' in d || 'distribution_rw' in d) {
      const rt = String(d.distribution_rt || '').trim(),
        rw = String(d.distribution_rw || '').trim();
      if (d.recipient_kind !== 'shohibul' && (!rt || !rw || rt.length > 40 || rw.length > 40))
        throw Error('Isi RT dan RW, masing-masing maksimal 40 karakter.');
      d.rt_rw = rw + '/' + rt;
      delete d.distribution_rt;
      delete d.distribution_rw;
    }
    if (!Number.isInteger(Number(d.year)) || d.year < 2000 || d.year > 2200)
      throw Error('Tahun harus 2000–2200.');
    d.recipient_kind = d.recipient_kind || 'penerima';
    if (!['penerima', 'shohibul'].includes(d.recipient_kind)) throw Error('Jenis penerima tidak valid.');
    if (String(d.notes || '').length > 1000) throw Error('Catatan maksimal 1000 karakter.');
    if (d.recipient_kind === 'shohibul') {
      const p = shohibulFor(d);
      if (!p || p.year !== Number(d.year)) throw Error('Pilih shohibul pada tahun kegiatan yang sesuai.');
      distributionTotal(d.package_count, d.package_weight_kg);
      d.recipient = p.full_name;
      d.village = null;
      d.rt_rw = null;
      d.rt_name = null;
    } else {
      validateBeforeAudience(d);
      d.shohibul_id = null;
      d.recipient = null;
    }
  };
  const audienceHeaders = [
    'Tahun Kegiatan',
    'Jenis Penerima',
    'ID Shohibul',
    'Desa/Dusun',
    'RW/RT',
    'Nama RT',
    'Jumlah Paket',
    'Berat per Paket (kg)',
    'Total Kg',
    'Catatan',
  ];
  const audienceTemplate = downloadZakatTemplate;
  downloadZakatTemplate = () => {
    if (section !== 'qurban_distribution') return audienceTemplate();
    downloadBlob(
      SimasExport.xlsx([
        {
          name: 'Data',
          rows: [audienceHeaders],
          validations: [{ range: 'B2:B1001', values: ['Shohibul Qurban', 'Penerima Qurban'] }],
        },
        {
          name: 'Referensi Shohibul',
          rows: [
            ['ID Shohibul', 'Nama', 'Jenis Qurban', 'Tahun'],
            ...(db.qurban_people || [])
              .filter((p) => p.year === season)
              .map((p) => [p.id, p.full_name, qurbanLabels[p.qurban_category], yearLabel(p.year)]),
          ],
        },
        {
          name: 'Petunjuk',
          rows: [
            ['Kolom', 'Ketentuan'],
            ['Tahun Kegiatan', 'Isi tahun Masehi 2000–2200. Pilihan saat ini: ' + yearLabel(season)],
            ['Jenis Penerima', 'Shohibul Qurban atau Penerima Qurban.'],
            ['ID Shohibul', 'Shohibul: salin ID dari Referensi Shohibul. Penerima umum: kosongkan.'],
            [
              'Alamat',
              'Penerima umum wajib Desa/Dusun, RW/RT, Nama RT. Shohibul: ketiga kolom boleh kosong.',
            ],
            ['Jumlah Paket', 'Bilangan bulat positif.'],
            ['Berat per Paket (kg)', 'Angka positif, maksimal 3 desimal.'],
            ['Total Kg', 'Boleh kosong, dihitung jumlah paket × berat per paket.'],
            ['Catatan', 'Opsional, maksimal 1000 karakter.'],
            ['Batas', '1000 baris, 2 MB, tanpa formula Excel.'],
          ],
        },
      ]),
      'Template-Distribusi-Qurban.xlsx',
    );
  };
  const audienceParser = parseZakatRows;
  parseZakatRows = (matrix, t) => {
    if (t !== 'qurban_distribution' || JSON.stringify(matrix[0]) !== JSON.stringify(audienceHeaders))
      return audienceParser(matrix, t);
    const records = [],
      errors = [],
      seen = new Set(),
      str = (v) => String(v ?? '').trim();
    if (matrix.length > 1001) return { records, errors: ['Maksimal 1000 baris.'] };
    matrix.slice(1).forEach((r, i) => {
      if (r.every((v) => !str(v))) return;
      try {
        if (r.slice(10).some((v) => str(v))) throw Error('Ada kolom tambahan.');
        const d = {
          year: Number(r[0]),
          recipient_kind: { 'shohibul qurban': 'shohibul', 'penerima qurban': 'penerima' }[
            str(r[1]).toLowerCase()
          ],
          shohibul_id: str(r[2]) || null,
          village: str(r[3]),
          rt_rw: str(r[4]),
          rt_name: str(r[5]),
          package_count: Number(r[6]),
          package_weight_kg: Number(r[7]),
          notes: str(r[9]),
        };
        if (!d.recipient_kind) throw Error('Jenis penerima wajib dipilih.');
        if (d.recipient_kind === 'penerima' && d.shohibul_id)
          throw Error('ID Shohibul harus kosong untuk penerima umum.');
        validateDistribution(d);
        d.weight_kg = distributionTotal(d.package_count, d.package_weight_kg);
        if (str(r[8]) && Number(r[8]) !== d.weight_kg)
          throw Error('Total Kg tidak sesuai jumlah paket × berat.');
        const key = JSON.stringify(d);
        if (
          seen.has(key) ||
          db.qurban_distribution.some((x) =>
            Object.keys(d).every((k) => String(x[k] ?? '') === String(d[k] ?? '')),
          )
        )
          throw Error('Distribusi identik sudah ada.');
        seen.add(key);
        records.push({ ...d, coupon: newCoupon(d.year) });
      } catch (err) {
        errors.push('Baris ' + (i + 2) + ': ' + err.message);
      }
    });
    if (!records.length && !errors.length) errors.push('Belum ada data.');
    return { records, errors };
  };

  // Recipient-specific templates; retain the previous import formats for existing files.
  const distributionTemplateHeaders = {
    shohibul: [
      'No',
      'Nama',
      'Jenis Qurban',
      'Alokasi (Bks)',
      'Berat per Bungkus (Kg)',
      'Berat (Kg)',
      'Catatan',
      'Tahun Kegiatan',
      'ID Shohibul',
    ],
    penerima: [
      'No',
      'Wilayah/Dusun',
      'Nama RT',
      'RT',
      'RW',
      'Alokasi (Bks)',
      'Berat per Bungkus (Kg)',
      'Berat (Kg)',
      'Catatan',
      'Tahun Kegiatan',
    ],
  };
  function downloadDistributionTemplate(kind) {
    const sho = kind === 'shohibul',
      people = (db.qurban_people || []).filter((p) => p.year === season),
      rows = [distributionTemplateHeaders[kind]],
      instructions = [
        ['Kolom', 'Ketentuan'],
        ['Jenis template', sho ? 'Penyaluran ke Shohibul Qurban' : 'Penyaluran ke Masyarakat'],
        ['No', 'Opsional. Nomor urut ditampilkan otomatis oleh aplikasi.'],
        [
          'Tahun Kegiatan',
          'Isi tahun Masehi, atau kosongkan untuk tahun yang dipilih saat impor. Saat ini: ' +
            yearLabel(season),
        ],
        ['Alokasi (Bks)', 'Wajib bilangan bulat positif.'],
        ['Berat per Bungkus (Kg)', 'Wajib angka positif, maksimal 3 desimal.'],
        [
          'Berat (Kg)',
          'Total: alokasi × berat per bungkus. Boleh kosong agar dihitung aplikasi; jangan gunakan formula Excel.',
        ],
        ['Catatan', 'Opsional.'],
        [
          'RT dan RW',
          'Khusus masyarakat: isi terpisah. Format sel sebagai teks untuk mempertahankan nol di depan.',
        ],
        [
          'Nama / Jenis Qurban',
          'Khusus shohibul: harus sesuai data peserta pada tahun kegiatan; salin dari Referensi Shohibul.',
        ],
        [
          'ID Shohibul',
          'Opsional jika nama dan jenis cocok tepat satu peserta. Jika nama sama, salin ID dari Referensi Shohibul.',
        ],
        ['Batas', 'Maksimal 1000 baris dan 2 MB. Isi sheet Data.'],
      ];
    const sheets = [
      {
        name: 'Data',
        rows,
        ...(sho ? { validations: [{ range: 'C2:C1001', values: Object.values(qurbanLabels) }] } : {}),
      },
      { name: 'Petunjuk', rows: instructions },
    ];
    if (sho)
      sheets.push({
        name: 'Referensi Shohibul',
        rows: [
          ['Nama', 'Jenis Qurban', 'Tahun Kegiatan', 'ID Shohibul'],
          ...people.map((p) => [p.full_name, qurbanLabels[p.qurban_category] || 'Arsip lama', p.year, p.id]),
        ],
      });
    downloadBlob(
      SimasExport.xlsx(sheets),
      'Template-Distribusi-' + (sho ? 'Shohibul' : 'Masyarakat') + '-' + season + '.xlsx',
    );
  }
  const recipientTemplateBefore = downloadZakatTemplate;
  downloadZakatTemplate = () => {
    if (section !== 'qurban_distribution') return recipientTemplateBefore();
    const kind = $('#module-filter')?.value || distributionAudience;
    if (['shohibul', 'penerima'].includes(kind)) return downloadDistributionTemplate(kind);
    uiDialog(
      'Download Template Distribusi',
      '<p>Pilih template sesuai penerima distribusi.</p><div class="quick-grid"><button id="template-shohibul">Shohibul Qurban</button><button id="template-community">Masyarakat / Penerima Qurban</button></div>',
    );
    $('#template-shohibul').onclick = () => {
      downloadDistributionTemplate('shohibul');
      $('#ui-dialog').close();
    };
    $('#template-community').onclick = () => {
      downloadDistributionTemplate('penerima');
      $('#ui-dialog').close();
    };
  };
  const recipientParserBefore = parseZakatRows;
  parseZakatRows = (matrix, t) => {
    const str = (v) => String(v ?? '').trim(),
      kind = Object.keys(distributionTemplateHeaders).find(
        (k) => JSON.stringify((matrix[0] || []).map(str)) === JSON.stringify(distributionTemplateHeaders[k]),
      );
    if (t !== 'qurban_distribution' || !kind) return recipientParserBefore(matrix, t);
    const sho = kind === 'shohibul',
      records = [],
      errors = [],
      seen = new Set();
    if (matrix.length > 1001) return { records, errors: ['Maksimal 1000 baris.'] };
    matrix.slice(1).forEach((r, i) => {
      if (r.every((v) => !str(v))) return;
      try {
        if (r.slice(distributionTemplateHeaders[kind].length).some((v) => str(v)))
          throw Error('Ada kolom tambahan.');
        const d = {
          recipient_kind: kind,
          year: str(r[sho ? 7 : 9]) ? Number(r[sho ? 7 : 9]) : Number(season),
          package_count: Number(r[sho ? 3 : 5]),
          package_weight_kg: Number(r[sho ? 4 : 6]),
          notes: str(r[sho ? 6 : 8]),
        };
        if (sho) {
          const name = str(r[1]),
            label = str(r[2]),
            id = str(r[8]),
            matches = (db.qurban_people || []).filter(
              (p) =>
                p.year === d.year &&
                p.full_name.trim().toLowerCase() === name.toLowerCase() &&
                (qurbanLabels[p.qurban_category] || 'Arsip lama').toLowerCase() === label.toLowerCase() &&
                (!id || p.id === id),
            );
          if (matches.length !== 1)
            throw Error(
              matches.length
                ? 'Nama peserta sama. Isi ID Shohibul dari sheet Referensi Shohibul.'
                : 'Nama dan Jenis Qurban harus sesuai peserta pada tahun kegiatan.',
            );
          d.shohibul_id = matches[0].id;
        } else {
          d.village = str(r[1]);
          d.rt_name = str(r[2]);
          d.distribution_rt = str(r[3]);
          d.distribution_rw = str(r[4]);
        }
        validateDistribution(d);
        d.weight_kg = distributionTotal(d.package_count, d.package_weight_kg);
        const total = str(r[sho ? 5 : 7]);
        if (total && (!Number.isFinite(Number(total)) || Math.abs(Number(total) - d.weight_kg) > 0.000001))
          throw Error('Berat (Kg) harus sama dengan alokasi × berat per bungkus.');
        const key = JSON.stringify(d);
        if (
          seen.has(key) ||
          (db.qurban_distribution || []).some((x) =>
            Object.keys(d).every((k) => String(x[k] ?? '') === String(d[k] ?? '')),
          )
        )
          throw Error('Distribusi identik sudah ada.');
        seen.add(key);
        records.push({ ...d, coupon: newCoupon(d.year) });
      } catch (err) {
        errors.push('Baris ' + (i + 2) + ': ' + err.message);
      }
    });
    if (!records.length && !errors.length) errors.push('Belum ada data.');
    return { records, errors };
  };

  // Mixed shohibul allocations. package_count is always the TOTAL number of bags.
  function shohibulAllocation(category) {
    if (category === 'sapi_pribadi') return { primary: 1, weight: 2, secondary: 40, secondaryWeight: 0.5 };
    if (['sapi_patungan', 'kambing'].includes(category))
      return { primary: 1, weight: 1, secondary: 7, secondaryWeight: 0.5 };
    return null;
  }
  function mixedDistributionTotal(d) {
    const count = Number(d.package_count),
      extra = Number(d.secondary_count || 0),
      weight = Number(d.secondary_weight_kg || 0);
    if (!Number.isInteger(extra) || extra < 0 || extra >= count || (!extra && weight !== 0))
      throw Error('Jumlah bungkus tambahan tidak valid.');
    const total =
      distributionTotal(count - extra, d.package_weight_kg) + (extra ? distributionTotal(extra, weight) : 0);
    if (total > 999999999.999) throw Error('Total berat melebihi batas.');
    return Number(total.toFixed(3));
  }
  function distributionComposition(r) {
    const n = Number(r.secondary_count || 0);
    return n
      ? fmt(Number(r.package_count) - n) +
          ' bks × ' +
          fmt(Number(r.package_weight_kg)) +
          ' kg + ' +
          fmt(n) +
          ' bks × ' +
          fmt(Number(r.secondary_weight_kg)) +
          ' kg'
      : fmt(Number(r.package_count || 1)) +
          ' bks × ' +
          fmt(Number(r.package_weight_kg ?? r.weight_kg)) +
          ' kg';
  }
  const mixedFieldsBefore = distributionFields;
  distributionFields = (r) => {
    const box = document.createElement('div');
    box.innerHTML = mixedFieldsBefore(r);
    box
      .querySelector('[name=package_weight_kg]')
      .closest('label')
      .insertAdjacentHTML('beforebegin', '<span data-standard-weight hidden></span>');
    box.lastElementChild.textContent =
      'Nomor urut otomatis. Jenis qurban mengikuti data Shohibul Qurban. Total berat mengikuti rincian bungkus.';
    const count = box.querySelector('[name=package_count]');
    count
      .closest('label')
      .insertAdjacentHTML(
        'beforebegin',
        '<div data-mixed-allocation data-existing="' +
          (r.id ? 'yes' : 'no') +
          '" data-migrated="' +
          (r.secondary_count !== undefined ? 'yes' : 'no') +
          '">' +
          field(
            'primary_count',
            'Bungkus utama',
            Number(r.package_count || 1) - Number(r.secondary_count || 0),
            'number',
            'min="1" max="1000000" step="1"',
          ) +
          field(
            'secondary_count',
            'Bungkus tambahan',
            r.secondary_count || 0,
            'number',
            'min="0" max="999999" step="1"',
          ) +
          field(
            'secondary_weight_kg',
            'Berat per Bungkus Tambahan (Kg)',
            r.secondary_weight_kg || 0,
            'number',
            'min="0" max="999999999.999" step="0.001"',
          ) +
          '<button type="button" id="allocation-default" class="secondary">Gunakan alokasi sesuai jenis qurban</button></div>',
      );
    return box.innerHTML;
  };
  const mixedBindBefore = bindDistributionForm;
  bindDistributionForm = (f) => {
    mixedBindBefore(f);
    const box = f.querySelector('[data-mixed-allocation]'),
      baseCount = f.elements.package_count.oninput,
      kindBefore = f.elements.recipient_kind.onchange,
      personBefore = f.elements.shohibul_id.onchange;
    const update = () => {
      if (f.elements.recipient_kind.value !== 'shohibul') return baseCount();
      try {
        const primary = Number(f.elements.primary_count.value),
          secondary = Number(f.elements.secondary_count.value);
        if (!Number.isInteger(primary) || primary < 1)
          throw Error('Jumlah bungkus utama harus bilangan bulat positif.');
        f.elements.package_count.value = primary + secondary;
        const data = {
          package_count: primary + secondary,
          package_weight_kg: Number(f.elements.package_weight_kg.value),
          secondary_count: secondary,
          secondary_weight_kg: Number(f.elements.secondary_weight_kg.value),
        };
        f.elements.weight_kg.value = mixedDistributionTotal(data);
        $('#distribution-formula').textContent =
          distributionComposition(data) + ' = ' + fmt(Number(f.elements.weight_kg.value)) + ' kg';
      } catch (err) {
        f.elements.weight_kg.value = '';
        $('#distribution-formula').textContent = err.message;
      }
    };
    const defaults = () => {
      const p = (db.qurban_people || []).find((p) => p.id === f.elements.shohibul_id.value),
        rule = shohibulAllocation(p?.qurban_category);
      if (rule) {
        f.elements.primary_count.value = rule.primary;
        f.elements.package_weight_kg.value = rule.weight;
        f.elements.secondary_count.value = rule.secondary;
        f.elements.secondary_weight_kg.value = rule.secondaryWeight;
      }
      update();
    };
    const sync = () => {
      const sho = f.elements.recipient_kind.value === 'shohibul';
      box.hidden = !sho;
      box.querySelectorAll('input,button').forEach((el) => (el.disabled = !sho));
      if (!sho && box.dataset.migrated === 'yes') {
        for (const name of ['secondary_count', 'secondary_weight_kg']) {
          f.elements[name].disabled = false;
          f.elements[name].value = 0;
        }
      }
      const weightLabel = f.elements.package_weight_kg.closest('label');
      if (sho) f.elements.primary_count.closest('label').after(weightLabel);
      else f.querySelector('[data-standard-weight]').after(weightLabel);
      f.elements.package_weight_kg.disabled = false;
      weightLabel.firstChild.textContent = sho ? 'Berat per Bungkus Utama (Kg)' : 'Berat per Bungkus (Kg)';
      f.elements.package_count.readOnly = sho;
      update();
    };
    f.elements.recipient_kind.onchange = () => {
      kindBefore();
      sync();
      if (f.elements.recipient_kind.value === 'shohibul') defaults();
    };
    f.elements.shohibul_id.onchange = () => {
      personBefore();
      defaults();
    };
    f.elements.year.addEventListener('change', update);
    for (const name of [
      'primary_count',
      'secondary_count',
      'secondary_weight_kg',
      'package_weight_kg',
      'package_count',
    ])
      f.elements[name].oninput = update;
    f.querySelector('#allocation-default').onclick = defaults;
    sync();
  };
  const mixedValidateBefore = validateDistribution;
  validateDistribution = (d) => {
    if ('primary_count' in d) {
      const primary = Number(d.primary_count);
      if (!Number.isInteger(primary) || primary < 1)
        throw Error('Jumlah bungkus utama harus bilangan bulat positif.');
      d.secondary_count = Number(d.secondary_count || 0);
      d.secondary_weight_kg = Number(d.secondary_weight_kg || 0);
      d.package_count = primary + d.secondary_count;
      delete d.primary_count;
    }
    mixedValidateBefore(d);
    if (d.secondary_count !== undefined) {
      if (d.recipient_kind !== 'shohibul' && Number(d.secondary_count) !== 0)
        throw Error('Paket campuran hanya untuk Shohibul Qurban.');
      d.weight_kg = mixedDistributionTotal(d);
    } else d.weight_kg = distributionTotal(d.package_count, d.package_weight_kg);
  };
  const mixedMatrixBefore = distributionAudienceMatrix;
  distributionAudienceMatrix = (rows, kind = distributionAudience) => {
    const matrix = mixedMatrixBefore(rows, kind);
    if (kind === 'penerima') return matrix;
    const at = matrix[0].indexOf('Berat (Kg)');
    matrix[0].splice(at, 0, 'Rincian Bungkus');
    rows.forEach((r, i) => matrix[i + 1].splice(at, 0, distributionComposition(r)));
    matrix[matrix.length - 1].splice(at, 0, '');
    return matrix;
  };
  const mixedTemplateHeaders = [
    'No',
    'Nama',
    'Jenis Qurban',
    'Bungkus Utama',
    'Kg per Bungkus Utama',
    'Bungkus Tambahan',
    'Kg per Bungkus Tambahan',
    'Total Bungkus',
    'Total Berat (Kg)',
    'Catatan',
    'Tahun Kegiatan',
    'ID Shohibul',
  ];
  const mixedDownloadBefore = downloadDistributionTemplate;
  downloadDistributionTemplate = (kind) => {
    if (kind !== 'shohibul') return mixedDownloadBefore(kind);
    const people = (db.qurban_people || []).filter((p) => p.year === season);
    downloadBlob(
      SimasExport.xlsx([
        {
          name: 'Data',
          rows: [mixedTemplateHeaders],
          validations: [{ range: 'C2:C1001', values: Object.values(qurbanLabels) }],
        },
        {
          name: 'Referensi Shohibul',
          rows: [
            ['Nama', 'Jenis Qurban', 'Tahun Kegiatan', 'ID Shohibul'],
            ...people.map((p) => [
              p.full_name,
              qurbanLabels[p.qurban_category] || 'Arsip lama',
              p.year,
              p.id,
            ]),
          ],
        },
        {
          name: 'Petunjuk',
          rows: [
            ['Kolom', 'Ketentuan'],
            [
              'Nama dan Jenis Qurban',
              'Wajib sesuai Referensi Shohibul. Jenis qurban tersedia sebagai dropdown.',
            ],
            ['Sapi Rombongan / Kambing Pribadi', '1 × 1 kg + 7 × 0.5 kg = 8 bungkus, 4.5 kg.'],
            ['Sapi Pribadi', '1 × 2 kg + 40 × 0.5 kg = 41 bungkus, 22 kg.'],
            [
              'Empat kolom komposisi',
              'Kosongkan SEMUA untuk memakai alokasi sesuai jenis saat impor. Jika ingin mengubah alokasi, isi keempat kolom.',
            ],
            [
              'Total Bungkus / Total Berat (Kg)',
              'Boleh kosong, otomatis dihitung saat impor. Jika diisi harus sesuai komposisi. Jangan gunakan formula Excel.',
            ],
            ['No / Catatan', 'Opsional; nomor urut otomatis.'],
            [
              'Tahun Kegiatan',
              'Boleh kosong untuk mengikuti tahun yang dipilih saat impor. Saat ini ' + yearLabel(season),
            ],
            [
              'ID Shohibul',
              'Opsional jika nama dan jenis cocok tepat satu peserta. Jika nama sama, isi ID dari referensi.',
            ],
            ['Batas', '1000 baris, 2 MB. Isi sheet Data. Data lama tidak diubah otomatis.'],
          ],
        },
      ]),
      'Template-Distribusi-Shohibul-' + season + '.xlsx',
    );
  };
  const mixedParserBefore = parseZakatRows;
  parseZakatRows = (matrix, t) => {
    const str = (v) => String(v ?? '').trim();
    if (
      t !== 'qurban_distribution' ||
      JSON.stringify((matrix[0] || []).map(str)) !== JSON.stringify(mixedTemplateHeaders)
    )
      return mixedParserBefore(matrix, t);
    const records = [],
      errors = [],
      seen = new Set();
    if (matrix.length > 1001) return { records, errors: ['Maksimal 1000 baris.'] };
    matrix.slice(1).forEach((r, i) => {
      if (r.every((v) => !str(v))) return;
      try {
        if (r.slice(12).some((v) => str(v))) throw Error('Ada kolom tambahan.');
        const year = str(r[10]) ? Number(r[10]) : Number(season),
          matches = (db.qurban_people || []).filter(
            (p) =>
              p.year === year &&
              p.full_name.trim().toLowerCase() === str(r[1]).toLowerCase() &&
              (qurbanLabels[p.qurban_category] || 'Arsip lama').toLowerCase() === str(r[2]).toLowerCase() &&
              (!str(r[11]) || p.id === str(r[11])),
          );
        if (matches.length !== 1)
          throw Error(
            matches.length
              ? 'Nama peserta sama. Isi ID Shohibul dari Referensi Shohibul.'
              : 'Nama dan Jenis Qurban harus sesuai peserta pada tahun kegiatan.',
          );
        const p = matches[0],
          values = [r[3], r[4], r[5], r[6]],
          empty = values.every((v) => !str(v));
        if (!empty && values.some((v) => !str(v)))
          throw Error('Isi keempat kolom komposisi atau kosongkan semuanya.');
        const rule = empty
          ? shohibulAllocation(p.qurban_category)
          : {
              primary: Number(r[3]),
              weight: Number(r[4]),
              secondary: Number(r[5]),
              secondaryWeight: Number(r[6]),
            };
        if (!rule) throw Error('Isi komposisi bungkus untuk peserta arsip lama.');
        const d = {
          year,
          recipient_kind: 'shohibul',
          shohibul_id: p.id,
          primary_count: rule.primary,
          package_count: rule.primary + rule.secondary,
          package_weight_kg: rule.weight,
          secondary_count: rule.secondary,
          secondary_weight_kg: rule.secondaryWeight,
          notes: str(r[9]),
        };
        validateDistribution(d);
        if (str(r[7]) && Number(r[7]) !== d.package_count)
          throw Error('Total Bungkus tidak sesuai komposisi.');
        if (str(r[8]) && (!Number.isFinite(Number(r[8])) || Math.abs(Number(r[8]) - d.weight_kg) > 0.000001))
          throw Error('Total Berat (Kg) tidak sesuai komposisi.');
        const key = JSON.stringify(d);
        if (
          seen.has(key) ||
          (db.qurban_distribution || []).some((x) =>
            Object.keys(d).every((k) => String(x[k] ?? '') === String(d[k] ?? '')),
          )
        )
          throw Error('Distribusi identik sudah ada.');
        seen.add(key);
        records.push({ ...d, coupon: newCoupon(d.year) });
      } catch (err) {
        errors.push('Baris ' + (i + 2) + ': ' + err.message);
      }
    });
    if (!records.length && !errors.length) errors.push('Belum ada data.');
    return { records, errors };
  };

  function distributionCouponHTML(r) {
    return (
      '<article class="coupon" style="break-inside:avoid;page-break-inside:avoid;margin-bottom:24px"><small>KUPON PENGAMBILAN DAGING QURBAN · ' +
      esc(yearLabel(r.year)) +
      '</small><h2>' +
      esc(r.coupon) +
      '</h2><h3>' +
      esc(r.village || r.recipient || 'Distribusi') +
      '</h3><p>' +
      esc(r.rt_name || '') +
      ' · ' +
      esc(r.rt_rw || r.address || '') +
      '</p><p>' +
      esc(distributionComposition(r)) +
      '</p><strong>Total ' +
      fmt(Number(r.weight_kg)) +
      ' kg</strong><p>' +
      (r.collected_at ? 'SUDAH DIAMBIL' : 'Belum diambil · Bawa kupon ini kepada panitia.') +
      '</p></article>'
    );
  }
  const bulkDistributionTableBefore = moduleTable;
  moduleTable = () => {
    bulkDistributionTableBefore();
    if (page !== 'qurban' || section !== 'qurban_distribution' || !allowedModule() || moduleError) return;
    const root = $('#module-list'),
      table = root.querySelector('table'),
      rows = filteredModule();
    if (!table || !rows.length) return;
    const selected = new Set();
    const head = document.createElement('th');
    head.innerHTML =
      '<input type="checkbox" id="distribution-select-all" aria-label="Pilih semua data sesuai filter" style="width:auto">';
    table.tHead.rows[0].prepend(head);
    [...table.tBodies[0].rows].forEach((tr, i) => {
      if (!rows[i]) return;
      const cell = document.createElement('td');
      cell.innerHTML =
        '<input type="checkbox" data-distribution-select="' +
        esc(rows[i].id) +
        '" aria-label="Pilih ' +
        esc(rows[i].recipient || rows[i].village || rows[i].coupon) +
        '" style="width:auto">';
      tr.prepend(cell);
    });
    if (table.tFoot) table.tFoot.rows[0].prepend(document.createElement('td'));
    root.insertAdjacentHTML(
      'afterbegin',
      '<div class="toolbar" id="distribution-bulk"><span id="distribution-selected" aria-live="polite">0 dipilih</span><button type="button" class="primary" id="distribution-print-selected" disabled>Cetak kupon terpilih</button>' +
        (moduleEdit()
          ? '<button type="button" class="primary" id="distribution-collect-selected" disabled>Tandai diambil terpilih</button>'
          : '') +
        '<span>Pilih Semua mengikuti pencarian dan filter aktif.</span></div>',
    );
    const all = root.querySelector('#distribution-select-all'),
      boxes = [...root.querySelectorAll('[data-distribution-select]')],
      print = root.querySelector('#distribution-print-selected'),
      collect = root.querySelector('#distribution-collect-selected');
    const chosen = () => rows.filter((r) => selected.has(r.id));
    const sync = () => {
      all.checked = selected.size === rows.length;
      all.indeterminate = selected.size > 0 && selected.size < rows.length;
      root.querySelector('#distribution-selected').textContent = selected.size + ' dipilih';
      print.disabled = !selected.size;
      if (collect) collect.disabled = !chosen().some((r) => !r.collected_at);
    };
    all.onchange = () => {
      // Pilih Semua mengikuti seluruh hasil filter, bukan hanya baris yang sedang ditampilkan.
      rows.forEach((r) => (all.checked ? selected.add(r.id) : selected.delete(r.id)));
      boxes.forEach((b) => (b.checked = all.checked));
      sync();
    };
    boxes.forEach(
      (b) =>
        (b.onchange = () => {
          if (b.checked) selected.add(b.dataset.distributionSelect);
          else selected.delete(b.dataset.distributionSelect);
          sync();
        }),
    );
    print.onclick = () => {
      if (allowedModule() && !moduleError && chosen().length)
        printDocument(
          'Kupon Qurban · ' + chosen().length + ' penerima',
          chosen().map(distributionCouponHTML).join(''),
        );
    };
    if (collect)
      collect.onclick = async () => {
        if (!moduleEdit() || moduleError || !live) return;
        const pending = chosen().filter((r) => !r.collected_at);
        if (
          !pending.length ||
          !confirm(
            'Tandai ' +
              pending.length +
              ' distribusi terpilih sudah diambil? Data yang sudah diambil tidak diubah.',
          )
        )
          return;
        collect.disabled = true;
        let updated = 0,
          error = '';
        try {
          const timestamp = new Date().toISOString();
          for (let i = 0; i < pending.length; i += 100) {
            const ids = pending.slice(i, i + 100).map((r) => r.id);
            const result = await api(
              '/rest/v1/qurban_distribution?mosque_id=eq.' +
                encodeURIComponent(mosque.id) +
                '&id=in.(' +
                ids.map(encodeURIComponent).join(',') +
                ')&collected_at=is.null',
              {
                method: 'PATCH',
                headers: { Prefer: 'return=representation' },
                body: JSON.stringify({ collected_at: timestamp }),
              },
            );
            updated += result?.length || 0;
          }
        } catch (err) {
          error = err.message;
        }
        try {
          await loadModules();
        } catch (err) {
          error = error || err.message;
        }
        render();
        toast(
          updated +
            ' distribusi berhasil ditandai diambil.' +
            (error
              ? ' Sebagian proses belum selesai: ' + error
              : updated < pending.length
                ? ' Data lain mungkin sudah diambil atau tidak dapat diubah.'
                : ''),
        );
      };
  };

  
