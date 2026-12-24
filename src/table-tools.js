  // Shared table sorting and filtered report/pivot exports. No database mutations.
  tableNames.qurban_summary = 'Rekap Qurban';
  const tableSorts = new Map();
  let zakatExportKind = '';
  const zakatExportOptions = [
    ['', 'Semua jenis zakat'],
    ['fitrah', 'Zakat fitrah saja'],
    ['mal', 'Zakat mal saja'],
    ['fitrah_mal', 'Zakat fitrah & mal'],
  ];
  const isZakatReport = () =>
    page === 'zakat' || (page === 'laporan' && (reportType === 'summary' || reportType.startsWith('zakat_')));
  const matchZakat = (r) => !zakatExportKind || r.zakat_type === zakatExportKind;
  const filterKindLabel = () =>
    zakatExportOptions.find(([k]) => k === zakatExportKind)?.[1] || 'Semua jenis zakat';
  function filterZakatRows(t, rows) {
    if (!zakatExportKind) return rows;
    if (t === 'zakat_people') {
      const ids = new Set(
        scoped('zakat_entries')
          .filter(matchZakat)
          .map((r) => r.party_id),
      );
      return rows.filter((p) => ids.has(p.id));
    }
    return rows.filter(matchZakat);
  }
  const kindFilteredModule = filteredModule;
  filteredModule = () => {
    const rows = kindFilteredModule();
    return page === 'zakat' ? filterZakatRows(section, rows) : rows;
  };
  const unfilteredCurrentReport = currentReport;
  currentReport = () => {
    if (reportType === 'qurban_summary') return qurbanReportExtra();
    if (reportType === 'summary') {
      const rows = scoped('zakat_entries').filter(matchZakat);
      return zakatSummaryFor(rows);
    }
    if (reportType.startsWith('zakat_'))
      return reportRows(reportType, filterZakatRows(reportType, scoped(reportType)));
    return unfilteredCurrentReport();
  };
  function zakatSummaryFor(rows) {
    return [
      [
        'Jenis zakat',
        'Uang diterima (Rp)',
        'Uang disalurkan (Rp)',
        'Saldo uang (Rp)',
        'Beras diterima (kg)',
        'Beras disalurkan (kg)',
        'Sisa beras (kg)',
      ],
      ...['fitrah', 'mal'].map((k) => {
        const sum = (dir, field) =>
          rows
            .filter((r) => r.direction === dir && (r.zakat_type === k || r.zakat_type === 'fitrah_mal'))
            .reduce(
              (n, r) =>
                n +
                (r.zakat_type === 'fitrah_mal' &&
                ((k === 'fitrah' && field === 'amount') || (k === 'mal' && field === 'rice_kg'))
                  ? 0
                  : Number(r[field] || 0)),
              0,
            );
        const i = sum('receipt', 'amount'),
          o = sum('distribution', 'amount'),
          ri = sum('receipt', 'rice_kg'),
          ro = sum('distribution', 'rice_kg');
        return [k === 'fitrah' ? 'Zakat fitrah' : 'Zakat mal', i, o, i - o, ri, ro, ri - ro];
      }),
    ];
  }
  function tableKey(headers) {
    return [page, page === 'laporan' ? reportType : section, headers.join('|')].join('::');
  }
  const collator = new Intl.Collator('id', { numeric: true, sensitivity: 'base' });
  function sortableValue(v) {
    if (typeof v === 'number') return v;
    const s = String(v ?? '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return Date.parse(s);
    if (/^[+−-]?\s*(Rp\s*)?[\d.,]+$/.test(s) && /\d/.test(s)) {
      return Number(
        s
          .replace(/Rp|\s|\./g, '')
          .replace(',', '.')
          .replace('−', '-'),
      );
    }
    const m = s.match(/^(\d{1,2})\s+(Jan|Feb|Mar|Apr|Mei|Jun|Jul|Agu|Sep|Okt|Nov|Des)\s+(\d{4})$/i);
    if (m)
      return Date.UTC(
        Number(m[3]),
        ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agu', 'sep', 'okt', 'nov', 'des'].indexOf(
          m[2].toLowerCase(),
        ),
        Number(m[1]),
      );
    return s;
  }
  function compareValues(a, b) {
    a = sortableValue(a);
    b = sortableValue(b);
    return typeof a === 'number' && typeof b === 'number' ? a - b : collator.compare(String(a), String(b));
  }
  function sortedMatrix(matrix) {
    const state = tableSorts.get(tableKey(matrix[0]));
    if (!state) return matrix;
    return [
      matrix[0],
      ...matrix
        .slice(1)
        .map((r, i) => ({ r, i }))
        .sort((a, b) => state.dir * compareValues(a.r[state.col], b.r[state.col]) || a.i - b.i)
        .map((x) => x.r),
    ];
  }
  function cellSortValue(cell) {
    return cell?.dataset.sortType === 'number'
      ? Number(cell.dataset.sortValue)
      : (cell?.dataset.sortValue ?? cell?.textContent ?? '');
  }
  function decorateTableSorting() {
    if (typeof document === 'undefined') return;
    document.querySelectorAll('#main table').forEach((table) => {
      if (table.dataset.sortReady) return;
      table.dataset.sortReady = '1';
      const heads = [...table.querySelectorAll('thead th')],
        labels = heads.map((h) => h.textContent.trim()),
        dataLabels = labels.filter((l) => l && l.toLowerCase() !== 'aksi'),
        key = tableKey(dataLabels);
      function apply(col, dir) {
        const body = table.tBodies[0];
        if (!body) return;
        const rows = [...body.rows].filter(
          (r) => r.cells.length === heads.length && !r.querySelector('td[colspan]'),
        );
        rows
          .map((r, i) => ({ r, i }))
          .sort(
            (a, b) =>
              dir * compareValues(cellSortValue(a.r.cells[col]), cellSortValue(b.r.cells[col])) || a.i - b.i,
          )
          .forEach(({ r }) => body.appendChild(r));
        heads.forEach((h, i) => {
          if (!h.querySelector('button')) return;
          h.setAttribute('aria-sort', i === col ? (dir === 1 ? 'ascending' : 'descending') : 'none');
          h.querySelector('.sort-arrow').textContent = i === col ? (dir === 1 ? ' ↑' : ' ↓') : ' ↕';
        });
      }
      heads.forEach((h, col) => {
        if (!labels[col] || labels[col].toLowerCase() === 'aksi') return;
        h.setAttribute('aria-sort', 'none');
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'table-sort';
        b.textContent = labels[col];
        b.setAttribute('aria-label', 'Urutkan ' + labels[col]);
        const arrow = document.createElement('span');
        arrow.className = 'sort-arrow';
        arrow.setAttribute('aria-hidden', 'true');
        arrow.textContent = ' ↕';
        b.append(arrow);
        h.replaceChildren(b);
        b.onclick = () => {
          const old = tableSorts.get(key),
            dir = old?.col === col ? -old.dir : 1;
          tableSorts.set(key, { col, dir });
          apply(col, dir);
        };
      });
      const old = tableSorts.get(key);
      if (old) apply(old.col, old.dir);
    });
  }
  // Observe replacements made by search, tabs and automatic synchronization.
  let decorateQueued = false;
  new MutationObserver((records) => {
    if (
      decorateQueued ||
      !records.some((r) =>
        [...r.addedNodes].some(
          (n) => n.nodeType === 1 && (n.tagName === 'TABLE' || n.querySelector?.('table')),
        ),
      )
    )
      return;
    decorateQueued = true;
    requestAnimationFrame(() => {
      decorateQueued = false;
      decorateTableSorting();
    });
  }).observe($('#main'), { childList: true, subtree: true });
  function pivotMatrix(matrix, groupColumn, measures) {
    const headers = matrix[0],
      rows = matrix.slice(1),
      numeric = measures
        ? measures.map((m) => m.index)
        : headers
            .map((h, i) => i)
            .filter(
              (i) =>
                i !== groupColumn &&
                !/tahun|nomor|telepon|id|kode|^No\./i.test(headers[i]) &&
                rows.some((r) => typeof r[i] === 'number') &&
                rows.every((r) => typeof r[i] === 'number'),
            );
    const groups = new Map();
    for (const r of rows) {
      const key = String(r[groupColumn] ?? '').trim() || 'Belum diisi';
      if (!groups.has(key)) groups.set(key, [key, 0, ...numeric.map(() => 0)]);
      const row = groups.get(key);
      row[1]++;
      numeric.forEach((c, j) => (row[j + 2] += Number(r[c]) || 0));
    }
    const result = [
      [
        'Kelompok: ' + headers[groupColumn],
        'Jumlah catatan',
        ...numeric.map((i, j) => (measures ? measures[j].label : headers[i])),
      ],
      ...[...groups.values()].sort((a, b) => collator.compare(a[0], b[0])),
    ];
    if (rows.length || measures)
      result.push([
        'TOTAL',
        rows.length,
        ...numeric.map((i) => rows.reduce((n, r) => n + (Number(r[i]) || 0), 0)),
      ]);
    return result;
  }
  function reportContext() {
    return [
      'Tahun ' + yearLabel(season),
      isZakatReport() ? filterKindLabel() : '',
      page === 'laporan' ? '' : $('#module-search')?.value ? 'Pencarian: ' + $('#module-search').value : '',
    ]
      .filter(Boolean)
      .join(' · ');
  }
  function pivotSource() {
    if (isZakatReport()) {
      const type = page === 'laporan' ? reportType : section;
      let rows;
      if (type === 'zakat_people') {
        const people = page === 'laporan' ? filterZakatRows(type, scoped(type)) : filteredModule();
        const ids = new Set(people.map((p) => p.id));
        rows = scoped('zakat_entries').filter((r) => ids.has(r.party_id) && matchZakat(r));
      } else
        rows =
          page === 'laporan'
            ? scoped(type === 'summary' ? 'zakat_entries' : type).filter(matchZakat)
            : filteredModule();
      return reportRows('zakat_entries', rows);
    }
    if (page === 'ramadhan')
      return section === 'ramadhan_laporan' ? ramadhanSummary() : reportRows(section, filteredModule());
    if (page === 'laporan')
      return reportType === 'qurban_summary'
        ? reportRows('qurban_distribution', scoped('qurban_distribution'))
        : currentReport();
    if (page === 'qurban') return reportRows(section, filteredModule());
    return coreReport();
  }
  function zakatPivotMeasures(source) {
    const measures = [];
    if (zakatExportKind !== 'mal')
      measures.push({ index: source[0].indexOf('Fitrah (kg)'), label: 'Total fitrah (kg)' });
    if (zakatExportKind !== 'fitrah')
      measures.push({ index: source[0].indexOf('Uang (Rp)'), label: 'Total mal (Rp)' });
    return measures.filter((m) => m.index >= 0);
  }
  function zakatExportTotals(source, label = 'TOTAL') {
    const measures = zakatPivotMeasures(source),
      rows = source.slice(1),
      dir = source[0].indexOf('Arus');
    const sum = (items) =>
      measures.map((m) =>
        Number(
          items.reduce((n, r) => n + Number(r[m.index] || 0), 0).toFixed(m.label.includes('(kg)') ? 3 : 2),
        ),
      );
    const headers = ['Ringkasan', ...measures.map((m) => m.label)];
    if (!measures.length) return [];
    const mixed = rows.some((r) => r[dir] === 'Penerimaan') && rows.some((r) => r[dir] === 'Penyaluran');
    if (mixed) {
      const incoming = sum(rows.filter((r) => r[dir] === 'Penerimaan')),
        outgoing = sum(rows.filter((r) => r[dir] === 'Penyaluran'));
      return [
        headers,
        ['TOTAL PENERIMAAN', ...incoming],
        ['TOTAL PENYALURAN', ...outgoing],
        [
          'SALDO',
          ...incoming.map((n, i) =>
            Number((n - outgoing[i]).toFixed(measures[i].label.includes('(kg)') ? 3 : 2)),
          ),
        ],
      ];
    }
    return [headers, [label, ...sum(rows)]];
  }
  function exportTotalsRows() {
    return isZakatReport() ? zakatExportTotals(pivotSource()) : [];
  }
  function pivotFlowSource(flow) {
    if (isZakatReport()) {
      let rows = scoped('zakat_entries').filter(matchZakat);
      if (page === 'zakat' && section === 'zakat_people') {
        const ids = new Set(filteredModule().map((p) => p.id));
        rows = rows.filter((r) => ids.has(r.party_id));
      }
      const q = page === 'laporan' ? '' : ($('#module-search')?.value || '').toLowerCase();
      rows = rows.filter(
        (r) =>
          (!flow || r.direction === flow) &&
          (!q || reportRows('zakat_entries', [r])[1].join(' ').toLowerCase().includes(q)),
      );
      return reportRows('zakat_entries', rows);
    }
    if (!flow) {
      const incoming = scoped('qurban_cash').filter((r) => r.kind === 'income'),
        outgoing =
          page === 'qurban' && section === 'qurban_distribution'
            ? filteredModule()
            : scoped('qurban_distribution');
      return [
        [
          'Jenis Data',
          'Kategori / Kelompok',
          'Nama / Sumber',
          'Jumlah Paket',
          'Daging (kg)',
          'Penerimaan (Rp)',
        ],
        ...incoming.map((r) => {
          const row = reportRows('qurban_cash', [r])[1];
          return ['Penerimaan', row[1], row[2], 0, 0, Number(r.amount || 0)];
        }),
        ...outgoing.map((r) => {
          const sho = r.recipient_kind === 'shohibul',
            person = shohibulFor(r);
          return [
            'Distribusi',
            sho
              ? qurbanLabels[person?.qurban_category] || 'Jenis qurban belum diketahui'
              : r.village || 'Desa/Dusun belum diisi',
            sho ? r.recipient || person?.full_name || '—' : r.rt_name || '—',
            Number(r.package_count ?? 1),
            Number(r.weight_kg || 0),
            0,
          ];
        }),
      ];
    }
    if (flow === 'receipt')
      return reportRows(
        'qurban_cash',
        scoped('qurban_cash').filter((r) => r.kind === 'income'),
      );
    if (flow === 'distribution') {
      const rows =
        page === 'qurban' && section === 'qurban_distribution'
          ? filteredModule()
          : scoped('qurban_distribution');
      return distributionAudienceMatrix(
        rows,
        page === 'qurban' && section === 'qurban_distribution' ? distributionAudience : '',
      ).slice(0, -1);
    }
    return pivotSource();
  }
  function openPivotExport() {
    if (['zakat', 'qurban', 'laporan', 'ramadhan'].includes(page) && (!allowedModule() || moduleError))
      return toast('Laporan belum tersedia.');
    const supported =
      isZakatReport() || page === 'qurban' || (page === 'laporan' && reportType.startsWith('qurban'));
    const initial = isZakatReport()
      ? page === 'zakat' && section === 'zakat_receipts'
        ? 'receipt'
        : page === 'zakat' && section === 'zakat_distributions'
          ? 'distribution'
          : ''
      : page === 'qurban' && section === 'qurban_cash'
        ? 'receipt'
        : 'distribution';
    const choices = isZakatReport()
      ? [
          ['', 'Keduanya — Penerimaan & Distribusi / Penyaluran'],
          ['receipt', 'Penerimaan'],
          ['distribution', 'Distribusi / Penyaluran'],
        ]
      : [
          ['', 'Keduanya — Penerimaan & Distribusi Qurban'],
          ['receipt', 'Penerimaan dana qurban'],
          ['distribution', 'Distribusi daging qurban'],
        ];
    const title = 'Rekap pivot',
      baseContext = reportContext();
    uiDialog(
      'Ekspor tabel pivot',
      '<p>Pilih sumber data dan pengelompokan. Data mengikuti tahun pilihan. Pivot distribusi qurban mengikuti filter penerima dan pencarian pada tab Distribusi.</p>' +
        (supported ? select('pivot_flow', 'Data yang diekspor', choices, initial) : '') +
        select('pivot_group', 'Kelompokkan berdasarkan', [], '') +
        '<p id="pivot-context"></p><div id="pivot-preview"></div><div class="action-buttons"><button class="primary" id="pivot-excel">Ekspor pivot Excel</button><button class="primary" id="pivot-pdf">Ekspor pivot PDF</button></div>',
    );
    const group = $('#ui-dialog select[name=pivot_group]'),
      flow = $('#ui-dialog select[name=pivot_flow]');
    let source, matrix, context;
    const update = () => {
      matrix = pivotMatrix(
        source,
        Number(group.value),
        isZakatReport() ? zakatPivotMeasures(source) : undefined,
      );
      $('#pivot-preview').innerHTML = plainTable(matrix);
    };
    const changeSource = () => {
      const old = group.selectedOptions[0]?.textContent;
      source = supported ? pivotFlowSource(flow.value) : pivotSource();
      context = baseContext + (flow ? ' · ' + flow.selectedOptions[0].textContent : '');
      $('#pivot-context').textContent = context;
      const candidates = source[0]
        .map((h, i) => [i, h])
        .filter(([i, h]) =>
          isZakatReport()
            ? ['Desa/Dusun', 'RW/RT', 'Nama RT', 'Kategori Asnab'].includes(h)
            : page === 'ramadhan'
              ? [
                  'Kegiatan',
                  'Petugas',
                  'Donatur',
                  'Menu',
                  'Jenis',
                  'Sumber / Keperluan',
                  'Nama peserta / Kelompok',
                ].includes(h)
              : !/^No\.?$/.test(h) && !source.slice(1).some((r) => typeof r[i] === 'number'),
        );
      const options = candidates.length ? candidates : source[0].map((h, i) => [i, h]);
      group.innerHTML = options.map(([i, h]) => '<option value="' + i + '">' + esc(h) + '</option>').join('');
      group.value = String(
        (options.find(([, h]) => h === old) ||
          (isZakatReport() && flow && flow.value === 'distribution'
            ? options.find(([, h]) => h === 'Kategori Asnab')
            : undefined) ||
          options.find(([, h]) => ['Desa/Dusun', 'Wilayah/Dusun', 'Kategori'].includes(h)) ||
          options[0])[0],
      );
      update();
    };
    group.onchange = update;
    if (flow) flow.onchange = changeSource;
    changeSource();
    const selectedTitle = () =>
      'Rekap Data ' +
      (flow
        ? flow.selectedOptions[0].textContent + (isZakatReport() ? ' Zakat' : '')
        : tableNames[section] || menus.find((m) => m[0] === page)?.[1] || 'Data');
    $('#pivot-excel').onclick = () => {
      const title = selectedTitle(),
        groupLabel = source[0][Number(group.value)];
      downloadBlob(
        SimasExport.xlsx([
          pivotExportSheet('Rekap', title, matrix, groupLabel),
          pivotExportSheet(
            'Data Sumber',
            title + ' · Data Sumber',
            source,
            groupLabel,
            isZakatReport() ? zakatExportTotals(source) : [],
          ),
        ]),
        'SIMAS-Rekap-Data-' + season + '.xlsx',
      );
      $('#ui-dialog').close();
    };
    $('#pivot-pdf').onclick = () => {
      const title = selectedTitle(),
        groupLabel = source[0][Number(group.value)];
      $('#ui-dialog').close();
      printPivotDocument(title, matrix, groupLabel);
    };
  }
  function pivotPeriod() {
    return (
      'Periode Tahun: ' +
      yearLabel(['zakat', 'qurban', 'laporan', 'ramadhan'].includes(page) ? season : new Date().getFullYear())
    );
  }
  function pivotExportSheet(name, title, matrix, group, extra = []) {
    const table = numberedExportMatrix(matrix),
      width = Math.max(4, ...table.map((r) => r.length)),
      col = (n) => {
        let s = '';
        for (n++; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
        return s;
      },
      rows = [
        [mosque.name],
        [mosque.address || ''],
        [mosque.city || ''],
        [],
        [title],
        [pivotPeriod()],
        ['Kelompok: ' + group],
        [],
        ...table,
        ...(extra.length ? [[], ...extra] : []),
      ],
      boldRows = [0, 4, 8],
      centerRows = [0, 1, 2, 4, 5, 6],
      merges = [0, 1, 2, 4, 5, 6].map((i) => 'A' + (i + 1) + ':' + col(width - 1) + (i + 1));
    rows.forEach((r, i) => {
      if (r.some((v) => /^TOTAL|^SUBTOTAL|^SALDO/.test(String(v)))) boldRows.push(i);
    });
    rows.push([], []);
    const signature = rows.length,
      split = Math.floor(width / 2);
    const sign = Array(width).fill('');
    sign[0] = 'Pembuat';
    sign[split] = 'Mengetahui';
    rows.push(sign, [], [], []);
    const names = Array(width).fill('');
    names[0] = '(____________________)';
    names[split] = '(____________________)';
    rows.push(names);
    for (const i of [signature, signature + 4]) {
      centerRows.push(i);
      merges.push(
        'A' + (i + 1) + ':' + col(split - 1) + (i + 1),
        col(split) + (i + 1) + ':' + col(width - 1) + (i + 1),
      );
    }
    boldRows.push(signature);
    return { name, rows, boldRows, centerRows, merges };
  }
  async function printPivotDocument(title, matrix, group) {
    let area = $('#print-area');
    if (!area) {
      area = document.createElement('section');
      area.id = 'print-area';
      document.body.appendChild(area);
    }
    const box = document.createElement('div');
    box.innerHTML = plainTable(numberedExportMatrix(matrix));
    box.querySelectorAll('tr').forEach((tr) => {
      if ([...tr.cells].some((c) => /^TOTAL|^SUBTOTAL|^SALDO/.test(c.textContent.trim())))
        tr.style.fontWeight = '700';
    });
    area.innerHTML =
      letterheadHTML() +
      '<h2 style="text-align:center;font-weight:700">' +
      esc(title) +
      '</h2><p style="text-align:center">' +
      esc(pivotPeriod()) +
      '</p><p style="text-align:center">Kelompok: ' +
      esc(group) +
      (isZakatReport() ? ' · ' + esc(filterKindLabel()) : '') +
      '</p>' +
      box.innerHTML +
      '<div style="display:flex;justify-content:space-around;text-align:center;margin-top:40px;break-inside:avoid"><div><strong>Pembuat</strong><p style="margin-top:80px">(____________________)</p></div><div><strong>Mengetahui</strong><p style="margin-top:80px">(____________________)</p></div></div>';
    await Promise.all([...area.querySelectorAll('img')].map((img) => img.decode().catch(() => {})));
    window.print();
  }

  const toolRender = render;
  render = () => {
    toolRender();
    const exportButton = $('#module-xlsx') || $('#report-xlsx');
    if (exportButton && page === 'zakat' && allowedModule()) {
      exportButton.insertAdjacentHTML(
        'beforebegin',
        select('zakat_export_kind', '', zakatExportOptions, zakatExportKind),
      );
      const filter = $('#main select[name=zakat_export_kind]');
      filter.id = 'zakat-export-kind';
      filter.setAttribute('aria-label', 'Jenis zakat');
      filter.onchange = () => {
        zakatExportKind = filter.value;
        if (page === 'laporan') {
          const table = $('#report-table');
          table.innerHTML = screenTable(currentReport(), null, 'laporan:' + reportType);
        } else moduleTable();
        decorateTableSorting();
      };
    }
    if (page === 'laporan' && exportButton) {
      const old = $('#report-type'),
        year = $('#season');
      old.innerHTML =
        '<optgroup label="Zakat"><option value="fitrah">Zakat fitrah</option><option value="mal">Zakat mal</option><option value="fitrah_mal">Zakat fitrah & mal</option></optgroup><option value="qurban">Qurban</option>';
      old.value = reportType === 'qurban_summary' ? 'qurban' : zakatExportKind || 'fitrah_mal';
      old.onchange = (e) => {
        const value = e.target.value;
        reportType = value === 'qurban' ? 'qurban_summary' : 'summary';
        zakatExportKind = value === 'qurban' || value === 'fitrah_mal' ? '' : value;
        render();
      };
      // Replace legacy listener so selection values do not become table names.
      const choice = old.cloneNode(true);
      old.replaceWith(choice);
      choice.onchange = old.onchange;
      if (year) {
        const wrapper = year.closest('label');
        exportButton.before(year);
        wrapper?.remove();
      }
    }
    const anchor = exportButton || $('#core-report') || $('#export');
    if (anchor) {
      anchor.insertAdjacentHTML(
        'afterend',
        '<button type="button" class="primary" id="pivot-export">Ekspor pivot ▾</button>',
      );
      $('#pivot-export').onclick = openPivotExport;
    }
    if (page === 'laporan') {
      const excel = $('#report-xlsx'),
        pdf = $('#report-print');
      if (excel) excel.onclick = null;
      if (pdf) pdf.onclick = null;
    }
    decorateTableSorting();
  };
  function qurbanReportExtra() {
    const v = totals();
    return [
      [
        'Pemasukan (Rp)',
        'Pengeluaran (Rp)',
        'Saldo (Rp)',
        'Distribusi diambil',
        'Total distribusi',
        'Daging disalurkan (kg)',
      ],
      [v.qIn, v.qOut, v.qIn - v.qOut, v.collected, v.coupons, v.kg],
    ];
  }
  // Replace legacy report click handlers through capture so they cannot export unfiltered totals.
  document.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest('#report-xlsx,#report-print');
      if (!b || page !== 'laporan') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!allowedModule() || moduleError) return;
      const matrix = sortedMatrix(currentReport()),
        totalRows = exportTotalsRows(),
        title = (tableNames[reportType] || 'Rekap Zakat Fitrah & Mal') + ' · ' + reportContext();
      if (b.id === 'report-print')
        printDocument(
          title,
          plainTable(matrix) +
            (totalRows.length ? '<h3>Total sesuai filter</h3>' + plainTable(totalRows) : ''),
        );
      else
        downloadBlob(
          SimasExport.xlsx([
            {
              name: 'Laporan',
              rows: [...letterheadRows(title), ...numberedExportMatrix(matrix), [], ...totalRows],
            },
            ...[],
          ]),
          'SIMAS-Laporan-' + season + '.xlsx',
        );
    },
    true,
  );
  chooseExport = () => {
    const t = section,
      matrix = sortedMatrix(reportRows(t, filteredModule())),
      totalRows = exportTotalsRows(),
      title = tableNames[t] + ' · ' + reportContext();
    uiDialog(
      'Ekspor ' + tableNames[t],
      '<p>' +
        esc(reportContext()) +
        '</p><div class="quick-grid"><button id="export-excel">Excel (.xlsx)</button><button id="export-pdf">PDF</button><button id="export-pivot">Tabel pivot · Excel / PDF</button></div>',
    );
    $('#export-excel').onclick = () => {
      downloadBlob(
        SimasExport.xlsx([
          {
            name: 'Data',
            rows: [...letterheadRows(title), ...numberedExportMatrix(matrix), [], ...totalRows],
          },
        ]),
        'SIMAS-' + t + '-' + season + '.xlsx',
      );
      $('#ui-dialog').close();
    };
    $('#export-pdf').onclick = () => {
      $('#ui-dialog').close();
      printDocument(
        title,
        plainTable(matrix) + (totalRows.length ? '<h3>Total sesuai filter</h3>' + plainTable(totalRows) : ''),
      );
    };
    $('#export-pivot').onclick = openPivotExport;
  };

  // Detailed recipient lists retain the active year, search and zakat-kind filters.
  function distributionGroups(source, by) {
    const index = { village: 2, rt_rw: 3, rt_name: 4, asnaf: 5 }[by],
      groups = new Map();
    for (const row of source.slice(1)) {
      const key = String(row[index] ?? '').trim();
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(row);
    }
    return [...groups]
      .sort((a, b) => collator.compare(a[0], b[0]))
      .map(([key, rows]) => ({
        key,
        source: [source[0], ...rows],
        label: key || 'Belum diisi',
        matrix: [
          by === 'rt_rw'
            ? ['RW/RT', 'Dusun/Desa', 'Nama Penerima']
            : ['Dusun/Desa', 'RW/RT', 'Nama Penerima'],
          ...rows
            .sort(
              (a, b) =>
                collator.compare(a[2], b[2]) || collator.compare(a[3], b[3]) || collator.compare(a[1], b[1]),
            )
            .map((r) => (by === 'rt_rw' ? [r[3], r[2], r[1]] : [r[2], r[3], r[1]])),
        ],
      }));
  }
  const standardZakatExport = chooseExport;
  chooseExport = () => {
    if (section !== 'zakat_distributions') return standardZakatExport();
    if (!allowedModule() || moduleError) return toast('Laporan belum tersedia.');
    const source = sortedMatrix(reportRows(section, filteredModule())),
      context = reportContext(),
      title = 'Penyaluran Zakat · ' + context;
    uiDialog(
      'Ekspor penyaluran zakat',
      '<p>' +
        esc(context) +
        '</p>' +
        select(
          'distribution_group',
          'Kelompokkan berdasarkan',
          [
            ['', 'Tanpa pengelompokan · data lengkap'],
            ['village', 'Desa/Dusun'],
            ['rt_name', 'Nama RT'],
            ['rt_rw', 'RW/RT'],
            ['asnaf', 'Kategori Asnab'],
          ],
          '',
        ) +
        '<div id="distribution-value-wrap" hidden>' +
        select('distribution_value', 'Pilih kelompok', [['', 'Semua kelompok']], '') +
        '</div><div id="distribution-export-preview" style="max-height:45vh;overflow:auto"></div><div class="action-buttons"><button class="primary" id="export-excel">Excel (.xlsx)</button><button class="primary" id="export-pdf">PDF</button><button class="secondary" id="export-pivot">Tabel pivot</button></div>',
    );
    const group = $('#ui-dialog [name=distribution_group]'),
      value = $('#ui-dialog [name=distribution_value]');
    let groups = [],
      selected = [];
    const groupLabel = () =>
      ({ village: 'Desa/Dusun', rt_name: 'Nama RT', rt_rw: 'RW/RT', asnaf: 'Kategori Asnab' })[group.value];
    const selectedSource = () => [source[0], ...selected.flatMap((g) => g.source.slice(1))];
    const body = () =>
      !group.value
        ? plainTable(source) + '<h3>Total sesuai filter</h3>' + plainTable(zakatExportTotals(source))
        : (selected.length
            ? selected
                .map(
                  (g) =>
                    '<h3>' +
                    esc(groupLabel() + ': ' + g.label) +
                    '</h3>' +
                    plainTable(g.matrix) +
                    plainTable(zakatExportTotals(g.source, 'SUBTOTAL')),
                )
                .join('')
            : '<p>Tidak ada data sesuai filter.</p>') +
          '<h3>Total keseluruhan pilihan</h3>' +
          plainTable(zakatExportTotals(selectedSource()));
    const refresh = () => {
      selected = value.value === '' ? groups : groups.filter((g, i) => String(i) === value.value);
      $('#distribution-export-preview').innerHTML = body();
    };
    group.onchange = () => {
      groups = group.value ? distributionGroups(source, group.value) : [];
      $('#distribution-value-wrap').hidden = !group.value;
      value.innerHTML =
        '<option value="">Semua kelompok</option>' +
        groups.map((g, i) => '<option value="' + i + '">' + esc(g.label) + '</option>').join('');
      refresh();
    };
    value.onchange = refresh;
    group.onchange();
    $('#export-excel').onclick = () => {
      let numOffset = 0;
      const rows = group.value
        ? [
            ...selected.flatMap((g) => {
              const numbered = numberedExportMatrix(g.matrix, numOffset);
              numOffset += g.matrix.length - 1;
              return [
                [groupLabel() + ': ' + g.label],
                ...numbered,
                [],
                ...zakatExportTotals(g.source, 'SUBTOTAL'),
                [],
              ];
            }),
            ...zakatExportTotals(selectedSource()),
          ]
        : [...numberedExportMatrix(source), [], ...zakatExportTotals(source)];
      downloadBlob(
        SimasExport.xlsx([{ name: 'Penyaluran', rows: [...letterheadRows(title), [context], [], ...rows] }]),
        'SIMAS-Penyaluran-' + season + '.xlsx',
      );
      $('#ui-dialog').close();
    };
    $('#export-pdf').onclick = () => {
      const html = body();
      $('#ui-dialog').close();
      printDocument(title, '<p>' + esc(context) + '</p>' + html);
    };
    $('#export-pivot').onclick = openPivotExport;
  };

  
