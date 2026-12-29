  // Expense categories are stored in the existing description field for schema compatibility.
  const qurbanExpenseCategories = {
    hewan: 'Pembelian Hewan',
    operasional: 'Biaya Operasional',
    lainnya: 'Pengeluaran Lainnya',
  };
  function qurbanExpenseInfo(r) {
    const raw = String(r.description || '');
    for (const [key, label] of Object.entries(qurbanExpenseCategories)) {
      const prefix = '[' + label + '] ';
      if (raw.startsWith(prefix)) return { key, label, description: raw.slice(prefix.length) };
    }
    return { key: 'lainnya', label: qurbanExpenseCategories.lainnya, description: raw };
  }
  function qurbanCashSummary(rows = scoped('qurban_cash')) {
    const sum = (a) => a.reduce((n, r) => n + Number(r.amount || 0), 0),
      income = rows.filter((r) => r.kind === 'income'),
      expense = rows.filter((r) => r.kind === 'expense');
    return {
      income: sum(income),
      shohibul: sum(income.filter((r) => String(r.id).startsWith('auto-'))),
      operationalIncome: sum(income.filter((r) => qurbanOperationalInfo(r))),
      legacy: sum(income.filter((r) => !String(r.id).startsWith('auto-') && !qurbanOperationalInfo(r))),
      expense: sum(expense),
      hewan: sum(expense.filter((r) => qurbanExpenseInfo(r).key === 'hewan')),
      operasional: sum(expense.filter((r) => qurbanExpenseInfo(r).key === 'operasional')),
      lainnya: sum(expense.filter((r) => qurbanExpenseInfo(r).key === 'lainnya')),
      balance: sum(income) - sum(expense),
    };
  }
  const qurbanOperationalKinds = { sapi_pribadi: 'Sapi Perorangan', kambing: 'Kambing' };
  function qurbanOperationalInfo(r) {
    if (r.kind !== 'income') return null;
    for (const [key, label] of Object.entries(qurbanOperationalKinds)) {
      const prefix = '[Operasional Shohibul:' + label + '] ';
      if (String(r.description || '').startsWith(prefix)) {
        try {
          const value = JSON.parse(r.description.slice(prefix.length));
          if (typeof value.nama === 'string' && typeof value.catatan === 'string')
            return { key, label, name: value.nama, description: value.catatan };
        } catch (_) {}
      }
    }
    return null;
  }
  function qurbanCashFields(r) {
    const op = qurbanOperationalInfo(r);
    if (r.id && r.kind === 'income' && !op)
      return (
        yearField(r) +
        '<input type="hidden" name="kind" value="income">' +
        field('person_id', 'ID peserta terkait (arsip)', r.person_id || '', 'text', 'readonly') +
        field(
          'amount',
          'Penerimaan lama (Rp)',
          r.amount || '',
          'number',
          'required min="0.01" max="999999999999.99" step="0.01"',
        ) +
        field('occurred_on', 'Tanggal', r.occurred_on || today, 'date', 'required') +
        field('description', 'Keterangan', r.description || '', 'text', 'required maxlength="1000"') +
        '<p class="note">Ini penerimaan arsip lama. Setoran utama baru mengikuti nominal Shohibul Qurban.</p>'
      );
    const info = qurbanExpenseInfo(r);
    return (
      yearField(r) +
      select(
        'cash_type',
        'Jenis transaksi',
        [
          ['expense', 'Pengeluaran'],
          ['operational_income', 'Penerimaan Operasional Shohibul Qurban'],
        ],
        op ? 'operational_income' : 'expense',
      ) +
      '<input type="hidden" name="kind" value="' +
      (op ? 'income' : 'expense') +
      '"><input type="hidden" name="person_id" value="' +
      esc(op ? '' : r.person_id || '') +
      '">' +
      field('occurred_on', 'Tanggal transaksi', r.occurred_on || today, 'date', 'required') +
      '<div data-cash-expense>' +
      select(
        'expense_category',
        'Kategori pengeluaran',
        Object.entries(qurbanExpenseCategories),
        r.id ? info.key : 'hewan',
      ) +
      '</div><div data-cash-operational>' +
      select(
        'operational_kind',
        'Jenis qurban',
        Object.entries(qurbanOperationalKinds),
        op?.key || 'sapi_pribadi',
      ) +
      field(
        'payer_name',
        'Nama Shohibul Qurban',
        op?.name || '',
        'text',
        'required minlength="2" maxlength="150"',
      ) +
      '</div>' +
      field(
        'amount',
        'Nominal transaksi (Rp)',
        r.amount || '',
        'number',
        'required min="0.01" max="999999999999.99" step="0.01"',
      ) +
      field(
        'description',
        'Keterangan',
        op ? op.description : info.description,
        'text',
        'maxlength="650" placeholder="Contoh: iuran operasional atau pembelian hewan"',
      ) +
      '<p class="note">Penerimaan operasional adalah tambahan uang untuk biaya kegiatan dari shohibul Sapi Perorangan atau Kambing. Jangan masukkan kembali setoran utama yang sudah tercatat pada Shohibul Qurban. Nama pemberi dicatat pada transaksi ini; nominal utama peserta tidak diubah.</p>'
    );
  }
  function bindQurbanCashForm(f) {
    if (!f.elements.cash_type) return;
    const sync = () => {
      const incoming = f.elements.cash_type.value === 'operational_income';
      f.elements.kind.value = incoming ? 'income' : 'expense';
      for (const [selector, enabled] of [
        ['[data-cash-operational]', incoming],
        ['[data-cash-expense]', !incoming],
      ]) {
        const box = f.querySelector(selector);
        box.hidden = !enabled;
        box.querySelectorAll('input,select').forEach((el) => (el.disabled = !enabled));
      }
      f.elements.description.required = !incoming;
    };
    f.elements.cash_type.onchange = sync;
    sync();
  }
  function prepareQurbanCash(d) {
    d.person_id = d.person_id || null;
    const incoming = d.cash_type === 'operational_income';
    if (incoming) {
      if (!qurbanOperationalKinds[d.operational_kind]) throw Error('Pilih Sapi Perorangan atau Kambing.');
      const name = String(d.payer_name || '').trim();
      if (name.length < 2 || name.length > 150) throw Error('Nama Shohibul Qurban wajib 2–150 karakter.');
      d.kind = 'income';
      d.person_id = null;
      d.description =
        '[Operasional Shohibul:' +
        qurbanOperationalKinds[d.operational_kind] +
        '] ' +
        JSON.stringify({ nama: name, catatan: String(d.description || '').trim() });
    } else if (d.kind === 'expense') {
      if (!qurbanExpenseCategories[d.expense_category]) throw Error('Pilih kategori pengeluaran.');
      if (!String(d.description || '').trim()) throw Error('Isi keterangan pengeluaran.');
      d.description = '[' + qurbanExpenseCategories[d.expense_category] + '] ' + d.description;
    }
    for (const key of ['cash_type', 'operational_kind', 'payer_name', 'expense_category']) delete d[key];
    if (
      !['income', 'expense'].includes(d.kind) ||
      !Number.isFinite(d.amount) ||
      d.amount <= 0 ||
      d.amount > 999999999999.99 ||
      Math.abs(d.amount * 100 - Math.round(d.amount * 100)) > 0.0001
    )
      throw Error('Nominal wajib lebih dari nol, maksimal 2 desimal.');
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(d.occurred_on) ||
      !Number.isFinite(Date.parse(d.occurred_on)) ||
      new Date(d.occurred_on).toISOString().slice(0, 10) !== d.occurred_on
    )
      throw Error('Tanggal transaksi tidak valid.');
    if (d.description.length > 1000) throw Error('Keterangan terlalu panjang.');
  }
  let qurbanCashFilter = 'all';
  const cashPageBefore = renderModulePage;
  renderModulePage = () => {
    const html = cashPageBefore();
    if (page !== 'qurban' || section !== 'qurban_cash' || !allowedModule()) return html;
    const box = document.createElement('div');
    box.innerHTML = html;
    const s = qurbanCashSummary();
    const info = box.querySelector('.module-information');
    if (info)
      info.innerHTML = `<section class="qurban-cash-overview"><div class="qurban-cash-headline"><div><small><span class="qicon-tile qicon-mint saldo-icon"><img class="qicon-img" src="icons/dompet.svg" width="26" height="26" alt="" loading="lazy"></span>SISA KAS QURBAN · ${esc(yearLabel(season))}</small><strong>${money(s.balance)}</strong><p>Setoran yang diterima, dikurangi pembelian hewan dan biaya kegiatan.</p></div><div><span>Total pengeluaran</span><b>${money(s.expense)}</b></div></div><div class="stats">${stat('Dana Shohibul Qurban', money(s.shohibul), 'Otomatis dari nominal setoran peserta', '↙')}${stat('Penerimaan Operasional', money(s.operationalIncome), 'Iuran tambahan Sapi Perorangan dan Kambing', '↙')}${stat('Pembelian Hewan', money(s.hewan), 'Belanja sapi, kambing, atau hewan qurban', '♧')}${stat('Biaya Operasional', money(s.operasional), 'Pakan, transportasi, konsumsi, dan keperluan kegiatan', '▣')}${stat('Pengeluaran Lainnya', money(s.lainnya), 'Termasuk pengeluaran lama yang belum dikategorikan', '↗')}</div>${s.legacy ? '<p class="note">Penerimaan arsip lama ' + money(s.legacy) + ' tetap diperhitungkan. Total dana masuk ' + money(s.income) + '.</p>' : ''}${s.balance < 0 ? '<p class="error-text">Pengeluaran melebihi dana yang tercatat. Periksa kelengkapan penerimaan dan transaksi belanja.</p>' : ''}</section>`;
    const list = box.querySelector('#module-list'),
      panel = list?.closest('.panel');
    if (panel) {
      panel.querySelector('h3').textContent = 'Riwayat Kas Qurban';
      panel.querySelector('.panel-head p').textContent =
        'Catat penerimaan operasional shohibul serta belanja hewan dan biaya kegiatan.';
      const add = panel.querySelector('[data-module-add]');
      if (add) add.textContent = '＋ Input transaksi';
      const toolbar = panel.querySelector('.toolbar');
      toolbar.insertAdjacentHTML(
        'afterbegin',
        '<select id="module-filter" aria-label="Filter transaksi kas qurban">' +
          [
            ['expense', 'Semua pengeluaran'],
            ['hewan', 'Pembelian Hewan'],
            ['operasional', 'Biaya Operasional'],
            ['lainnya', 'Pengeluaran Lainnya'],
            ['operational_income', 'Penerimaan Operasional Shohibul'],
            ['income', 'Semua penerimaan'],
            ['all', 'Semua transaksi'],
          ]
            .map(
              ([v, l]) =>
                '<option value="' +
                v +
                '" ' +
                (v === qurbanCashFilter ? 'selected' : '') +
                '>' +
                l +
                '</option>',
            )
            .join('') +
          '</select>',
      );
    }
    return box.innerHTML;
  };
  const cashRowsBefore = reportRows;
  reportRows = (t, rows = scoped(t)) =>
    t !== 'qurban_cash'
      ? cashRowsBefore(t, rows)
      : [
          [
            'Tanggal',
            'Kategori',
            'Shohibul / Sumber dana',
            'Keterangan',
            'Pemasukan (Rp)',
            'Pengeluaran (Rp)',
          ],
          ...rows.map((r) => [
            r.occurred_on,
            r.kind === 'income'
              ? String(r.id).startsWith('auto-')
                ? 'Setoran Shohibul Qurban'
                : qurbanOperationalInfo(r)
                  ? 'Penerimaan Operasional · ' + qurbanOperationalInfo(r).label
                  : 'Penerimaan arsip'
              : qurbanExpenseInfo(r).label,
            r.kind === 'income'
              ? qurbanOperationalInfo(r)?.name || personName('qurban_people', r.person_id)
              : 'Kas Qurban',
            r.kind === 'expense'
              ? qurbanExpenseInfo(r).description
              : qurbanOperationalInfo(r)?.description || (!qurbanOperationalInfo(r) ? r.description : ''),
            r.kind === 'income' ? Number(r.amount) : 0,
            r.kind === 'expense' ? Number(r.amount) : 0,
          ]),
        ];
  const cashFilterBefore = filteredModule;
  filteredModule = () => {
    if (section !== 'qurban_cash') return cashFilterBefore();
    const q = ($('#module-search')?.value || '').toLowerCase(),
      filter = $('#module-filter')?.value || qurbanCashFilter;
    qurbanCashFilter = filter;
    return scoped('qurban_cash')
      .filter(
        (r) =>
          (filter === 'all' ||
            (filter === 'operational_income'
              ? !!qurbanOperationalInfo(r)
              : ['income', 'expense'].includes(filter)
                ? r.kind === filter
                : r.kind === 'expense' && qurbanExpenseInfo(r).key === filter)) &&
          (!q || reportRows('qurban_cash', [r])[1].join(' ').toLowerCase().includes(q)),
      )
      .sort((a, b) => String(b.occurred_on).localeCompare(String(a.occurred_on)));
  };
  const cashTableBefore = moduleTable;
  moduleTable = () => {
    if (section !== 'qurban_cash') return cashTableBefore();
    const rows = filteredModule(),
      matrix = numberedExportMatrix(reportRows('qurban_cash', rows)),
      s = qurbanCashSummary(rows),
      actions = rows.map(
        (r) =>
          '<div class="action-buttons">' +
          (moduleEdit() && !moduleError && !String(r.id).startsWith('auto-')
            ? '<button class="link" data-module-edit="qurban_cash" data-id="' + esc(r.id) + '">Edit</button>'
            : String(r.id).startsWith('auto-')
              ? 'Otomatis dari Shohibul'
              : '') +
          '</div>',
      );
    $('#module-list').innerHTML = screenTable(matrix, actions).replace(
      '</table>',
      '<tfoot><tr><td colspan="5"><strong>Total ' +
        rows.length +
        ' transaksi sesuai filter</strong></td><td><strong>' +
        money(s.income) +
        '</strong></td><td><strong>' +
        money(s.expense) +
        '</strong></td><td></td></tr></tfoot></table>',
    );
    decorateDeletes();
    decorateTableSorting();
  };
  const cashExportBefore = chooseExport;
  chooseExport = () => {
    if (section !== 'qurban_cash') return cashExportBefore();
    if (!allowedModule() || moduleError) return toast('Laporan belum tersedia.');
    const rows = filteredModule(),
      s = qurbanCashSummary(rows),
      matrix = [
        ...reportRows('qurban_cash', rows),
        ['TOTAL ' + rows.length + ' TRANSAKSI', '', '', '', s.income, s.expense],
      ],
      title = 'Kas Qurban · ' + yearLabel(season);
    uiDialog(
      'Ekspor Kas Qurban',
      '<p>Data mengikuti tahun, kategori, dan pencarian aktif. Nilai total ditampilkan terpisah antara penerimaan dan pengeluaran.</p><div class="quick-grid"><button id="export-excel">Excel (.xlsx)</button><button id="export-pdf">PDF · Cetak / Simpan</button></div>',
    );
    $('#export-excel').onclick = () => {
      exportModule('qurban_cash', matrix);
      $('#ui-dialog').close();
    };
    $('#export-pdf').onclick = () => {
      $('#ui-dialog').close();
      printDocument(title, plainTable(matrix));
    };
  };
  const cashSummaryBefore = qurbanReportExtra;
  qurbanReportExtra = () => {
    const s = qurbanCashSummary();
    const old = cashSummaryBefore();
    return [
      [
        ...old[0],
        'Dana Shohibul (Rp)',
        'Penerimaan arsip (Rp)',
        'Pembelian Hewan (Rp)',
        'Biaya Operasional (Rp)',
        'Pengeluaran Lainnya (Rp)',
        'Penerimaan Operasional Shohibul (Rp)',
      ],
      [...old[1], s.shohibul, s.legacy, s.hewan, s.operasional, s.lainnya, s.operationalIncome],
    ];
  };

  
