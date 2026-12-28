  // Zakat, qurban, and reporting modules; all live requests remain RLS-scoped.
  const extraTables = [
    'zakat_people',
    'zakat_entries',
    'qurban_people',
    'qurban_animals',
    'qurban_shares',
    'qurban_cash',
    'qurban_distribution',
  ];
  const asnaf = ['fakir_miskin', 'amil', 'mualaf', 'riqab', 'gharim', 'fisabilillah', 'ibnu_sabil'];
  const labelAsnaf = {
    fakir_miskin: 'Fakir Miskin',
    fakir: 'Fakir Miskin',
    miskin: 'Fakir Miskin',
    amil: 'Amil',
    mualaf: 'Mualaf',
    riqab: 'Riqab',
    gharim: 'Gharim',
    fisabilillah: 'Fisabilillah',
    ibnu_sabil: 'Ibnu sabil',
  };
  let season = new Date().getFullYear(),
    section = 'zakat_people',
    moduleError = '',
    syncBusy = false,
    lastSync = null,
    pendingModuleSearch = null;
  const allowedModule = () => ['admin', 'bendahara', 'takmir'].includes(role);
  const moduleEdit = () => ['admin', 'bendahara'].includes(role);
  const originalPermission = permitted;
  permitted = (t) => (extraTables.includes(t) ? moduleEdit() : originalPermission(t));
  const fmtFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 }),
    fmt = (n) => fmtFormat.format(Number(n) || 0);
  const tableNames = {
    zakat_people: 'Muzakki & Mustahik',
    zakat_entries: 'Penerimaan & Penyaluran',
    zakat_receipts: 'Penerimaan',
    zakat_distributions: 'Penyaluran',
    qurban_people: 'Shohibul Qurban',
    qurban_animals: 'Hewan Qurban',
    qurban_shares: 'Peserta per Hewan',
    qurban_cash: 'Kas Qurban',
    qurban_distribution: 'Distribusi',
  };
  const moduleTabs = {
    zakat: ['zakat_people', 'zakat_receipts', 'zakat_distributions'],
    qurban: ['qurban_people', 'qurban_animals', 'qurban_shares', 'qurban_cash', 'qurban_distribution'],
  };
  menus.splice(3, 0, ['zakat', 'Zakat'], ['qurban', 'Qurban']);
  menus.push(['laporan', 'Laporan']);
  // Navigasi ringkas 7 menu (visual terpilih): Notulensi di dalam Kegiatan,
  // Inventaris/Pengurus/Laporan di dalam Lainnya. `menus` tetap daftar halaman
  // lengkap untuk breadcrumb & pencarian; yang diringkas hanya tampilannya.
  const navGroups = {
    kegiatan: ['kegiatan', 'notulensi'],
    lainnya: ['inventaris', 'pengurus', 'laporan'],
  };
  const navGroupOf = (id) =>
    Object.keys(navGroups).find((g) => navGroups[g].includes(id)) || null;
  function paintNav() {
    const nameOf = (id) => menus.find((m) => m[0] === id)?.[1] || id;
    const item = (id) =>
      `<button data-page="${id}" aria-label="${nameOf(id)}">${nameOf(id)}</button>`;
    const group = (id, label) =>
      `<span class="nav-group"><button type="button" class="nav-parent" data-nav-group="${id}" aria-haspopup="true" aria-expanded="false">${label}<span class="nav-caret" aria-hidden="true">▾</span></button><span class="nav-menu" role="menu" hidden>${navGroups[id]
        .filter((child) => menus.some((m) => m[0] === child))
        .map(
          (child) =>
            `<button data-page="${child}" role="menuitem"><span class="nav-menu-label">${nameOf(child)}</span><span class="nav-check" aria-hidden="true">✓</span></button>`,
        )
        .join('')}</span></span>`;
    $('#nav').innerHTML = [
      item('dashboard'),
      item('keuangan'),
      group('kegiatan', 'Kegiatan'),
      item('ramadhan'),
      item('zakat'),
      item('qurban'),
      group('lainnya', 'Lainnya'),
    ].join('');
  }
  paintNav();
  function ensureModules() {
    for (const t of extraTables) db[t] ??= [];
  }
  ensureModules();
  async function loadModules() {
    moduleError = '';
    if (!allowedModule()) {
      for (const t of extraTables) db[t] = [];
      return false;
    }
    try {
      const rows = await Promise.all(
        extraTables.map((t) => allRows(t, 'mosque_id=eq.' + mosque.id + '&select=*')),
      );
      let changed = false;
      rows.forEach((r, i) => {
        const t = extraTables[i];
        // Sinkronisasi berkala tidak mengganti data/render bila isinya sama persis.
        if (JSON.stringify(db[t] || []) !== JSON.stringify(r)) {
          db[t] = r;
          changed = true;
        }
      });
      lastSync = new Date();
      return changed;
    } catch (err) {
      moduleError = 'Data modul belum dapat dimuat. Hubungi administrator atau coba sinkronkan kembali.';
      return false;
    }
  }
  const originalLoadLive = loadLive;
  loadLive = async () => {
    await originalLoadLive();
    await loadModules();
  };
  const yearsOf = (r) => r.year ?? Number(r.occurred_on?.slice(0, 4));
  const scoped = (t, y = season) =>
    (t === 'qurban_cash'
      ? qurbanCashRows()
      : ['qurban_animals', 'qurban_shares'].includes(t)
        ? qurbanAutomatic()[t]
        : db[t === 'zakat_receipts' || t === 'zakat_distributions' ? 'zakat_entries' : t] || []
    )
      .filter(
        (r) =>
          (t !== 'zakat_receipts' || r.direction === 'receipt') &&
          (t !== 'zakat_distributions' || r.direction === 'distribution'),
      )
      .filter(
        (r) =>
          t === 'zakat_people' || (t === 'qurban_people' && !r.qurban_category) || yearsOf(r) === Number(y),
      );
  const personMaps = new WeakMap(),
    personName = (t, id) => {
      const rows = db[t] || [];
      let cached = personMaps.get(rows);
      if (!cached || cached.length !== rows.length)
        personMaps.set(rows, (cached = { length: rows.length, map: new Map(rows.map((r) => [r.id, r.full_name])) }));
      const map = cached.map;
      return map.get(id) || '—';
    };
  const animalName = (id) => qurbanAutomatic().qurban_animals.find((r) => r.id === id)?.code || '—';
  function totals(y = season) {
    const z = scoped('zakat_entries', y),
      c = scoped('qurban_cash', y),
      d = scoped('qurban_distribution', y);
    const sum = (rows, k) => rows.reduce((n, r) => n + Number(r[k] || 0), 0);
    const zr = z.filter((r) => r.direction === 'receipt'),
      zd = z.filter((r) => r.direction === 'distribution');
    return {
      zIn: sum(zr, 'amount'),
      zOut: sum(zd, 'amount'),
      riceIn: sum(zr, 'rice_kg'),
      riceOut: sum(zd, 'rice_kg'),
      qIn: sum(
        c.filter((r) => r.kind === 'income'),
        'amount',
      ),
      qOut: sum(
        c.filter((r) => r.kind === 'expense'),
        'amount',
      ),
      kg: sum(
        d.filter((r) => r.collected_at),
        'weight_kg',
      ),
      allocated: sum(d, 'weight_kg'),
      stock: sum(scoped('qurban_animals', y), 'meat_kg'),
      collected: d.filter((r) => r.collected_at).length,
      coupons: d.length,
    };
  }
  function periodSelect() {
    const options = [
      ...new Set([
        new Date().getFullYear(),
        season,
        ...extraTables.flatMap((t) => (db[t] || []).map(yearsOf).filter(Boolean)),
      ]),
    ].sort((a, b) => b - a);
    return `<label class="period-label">Tahun Masehi<select id="season" aria-label="Tahun rekap">${options.map((y) => `<option ${y === season ? 'selected' : ''}>${y}</option>`).join('')}</select></label>`;
  }
  function statusBar() {
    return `<div class="module-status"><span>${live ? '● Database aktif · ' + (lastSync ? 'sinkronisasi ' + lastSync.toLocaleTimeString('id-ID') : 'belum disinkronkan') : '● Belum masuk'}</span>${live ? '<button class="link" id="sync-module">↻ Sinkronkan</button>' : ''}<span>Rekap diperbarui setelah simpan${live ? ' dan setiap 30 detik' : ''}.</span></div>`;
  }
  function moduleBanner() {
    return moduleError ? `<div class="note error-text">${esc(moduleError)}</div>` : '';
  }
  function renderModulePage() {
    if (!moduleTabs[page].includes(section)) section = moduleTabs[page][0];
    let q = page === 'qurban',
      v = totals();
    return (
      top(
        q ? 'Pengelolaan Qurban' : 'Pengelolaan Zakat',
        q
          ? 'Dari amanah peserta hingga distribusi kepada jamaah.'
          : 'Kelola muzakki, mustahik, penerimaan, dan penyaluran.',
        periodSelect(),
      ) +
      statusBar() +
      moduleBanner() +
      (!allowedModule()
        ? '<div class="panel empty">Data jamaah hanya dapat diakses oleh admin, bendahara, dan takmir.</div>'
        : `<div class="stats">${q ? stat('Kas qurban', money(v.qIn - v.qOut), 'Penerimaan dikurangi pengeluaran', '▣') + stat('Shohibul qurban', scoped('qurban_people').length, 'Peserta tahun pilihan + arsip lama', '♧') + stat('Kupon diambil', v.collected + ' / ' + v.coupons, 'Konfirmasi serah terima', '✓') + stat('Daging disalurkan', fmt(v.kg) + ' kg', 'Hanya kupon yang sudah diambil', '↗') : stat('Penerimaan zakat', money(v.zIn), 'Fitrah dan mal · uang', '↙') + stat('Penyaluran zakat', money(v.zOut), 'Fitrah dan mal · uang', '↗') + stat('Sisa dana zakat', money(v.zIn - v.zOut), 'Kas zakat terpisah dari kas umum', '▣') + stat('Sisa beras', fmt(v.riceIn - v.riceOut) + ' kg', 'Beras masuk dikurangi tersalur', '◇')}</div>${false ? '<div class="note">Alokasi kupon melebihi berat daging yang dicatat. Periksa data hewan dan pembagian sebelum distribusi.</div>' : ''}${!q && (v.zOut > v.zIn || v.riceOut > v.riceIn) ? '<div class="note">Terdapat saldo negatif pada rekap. Periksa kelengkapan catatan penerimaan dan penyaluran.</div>' : ''}<div class="module-tabs">${moduleTabs[page].map((t) => `<button class="${section === t ? 'selected' : ''}" data-tab="${t}">${tableNames[t]}</button>`).join('')}</div><section class="panel"><div class="panel-head"><div><h3>${tableNames[section]}</h3><p>${section === 'zakat_people' ? 'Master jamaah · tidak dibatasi tahun' : section === 'qurban_people' ? 'Peserta tahun ' + yearLabel(season) + ' · termasuk arsip lama' : 'Catatan tahun ' + yearLabel(season)}</p></div>${moduleEdit() && !moduleError && !['qurban_animals', 'qurban_shares'].includes(section) ? `<button class="primary" data-module-add="${section}">＋ Tambah data</button>` : ''}</div><div class="toolbar"><input id="module-search" aria-label="Cari data modul" placeholder="Cari nama, nomor kupon, atau keterangan…">${section === 'zakat_people' ? '<select id="module-filter" aria-label="Jenis jamaah"><option value="">Semua jamaah</option><option value="muzakki">Muzakki</option><option value="mustahik">Mustahik</option></select>' : section === 'qurban_distribution' ? '<select id="module-filter" aria-label="Status kupon"><option value="">Semua kupon</option><option value="pending">Belum diambil</option><option value="collected">Sudah diambil</option></select>' : ''}<button class="secondary" id="module-xlsx">Ekspor ▾</button>${!q || ['qurban_distribution', 'qurban_people'].includes(section) ? `<button class="secondary" id="zakat-template">↓ Unduh Template</button>${moduleEdit() && !moduleError ? '<button class="secondary" id="zakat-import">↑ Impor Excel</button>' : ''}` : ''}</div><div id="module-list"></div></section><div class="note">${q ? 'Kas qurban otomatis merekap nominal setoran Shohibul Qurban. Catatan kas lama tetap dihitung; peserta lama tidak dikonversi otomatis. Daftar hewan dan peserta per hewan disusun otomatis; catatan lama tetap tersedia.' : 'Nominal uang dan berat beras dicatat terpisah. Besaran zakat mengikuti ketetapan panitia; aplikasi tidak menghitung kewajiban zakat secara otomatis.'} Gunakan Edit untuk koreksi atau Hapus untuk menghapus catatan yang tidak digunakan lagi.</div>`)
    );
  }
  function reportRows(t, rows = scoped(t)) {
    const cols = {
      zakat_people: ['Nama', 'Jenis', 'Desa/Dusun', 'RW/RT', 'Nama RT', 'Asnab'],
      zakat_entries: [
        'Tanggal',
        'Jamaah',
        'Arus',
        'Jenis zakat',
        'Uang (Rp)',
        'Beras (kg)',
        'Jiwa',
        'Catatan',
      ],
      qurban_people: ['Nama peserta', 'Tahun', 'Jenis qurban', 'Hewan', 'Nominal setoran (Rp)'],
      qurban_animals: [
        'Tahun',
        'Kode',
        'Jenis',
        'Kapasitas bagian',
        'Bagian terisi',
        'Daging (kg)',
        'Harga beli (Rp)',
        'Catatan',
      ],
      qurban_shares: ['Tahun', 'Hewan', 'Peserta', 'Bagian'],
      qurban_cash: ['Tahun', 'Tanggal', 'Jenis', 'Peserta', 'Jumlah (Rp)', 'Keterangan'],
      qurban_distribution: [
        'Tahun',
        'Nomor distribusi',
        'Nama penerima',
        'Nama RT',
        'Dusun RW/RT',
        'Berat (kg)',
        'Status',
        'Waktu diambil',
      ],
    };
    return [
      cols[t],
      ...rows.map((r) =>
        ({
          zakat_people: () => [
            r.full_name,
            r.person_type,
            r.village || r.address || '',
            r.rt_rw || '',
            r.rt_name || '',
            r.asnaf ? labelAsnaf[r.asnaf] : 'Belum ditentukan',
          ],
          zakat_entries: () => [
            r.occurred_on,
            personName('zakat_people', r.party_id),
            r.direction === 'receipt' ? 'Penerimaan' : 'Penyaluran',
            r.zakat_type,
            r.amount,
            r.rice_kg,
            r.people_count,
            r.notes,
          ],
          qurban_people: () => [
            r.full_name,
            r.year || 'Arsip lama',
            r.qurban_category === 'sapi_patungan'
              ? 'Rombongan'
              : r.qurban_category
                ? 'Pribadi'
                : 'Arsip lama',
            qurbanLabels[r.qurban_category] || 'Arsip lama',
            r.nominal || 0,
          ],
          qurban_animals: () => [
            r.year,
            r.code,
            r.species,
            r.capacity,
            qurbanAutomatic()
              .qurban_shares.filter((s) => s.animal_id === r.id)
              .reduce((n, s) => n + Number(s.shares), 0),
            r.meat_kg,
            r.purchase_price,
            r.notes,
          ],
          qurban_shares: () => [
            r.year,
            animalName(r.animal_id),
            personName('qurban_people', r.person_id),
            r.shares,
          ],
          qurban_cash: () => [
            r.year,
            r.occurred_on,
            r.kind === 'income' ? 'Pemasukan' : 'Pengeluaran',
            personName('qurban_people', r.person_id),
            r.amount,
            r.description,
          ],
          qurban_distribution: () => [
            r.year,
            r.coupon,
            r.recipient,
            r.rt_name || '—',
            r.address,
            r.weight_kg,
            r.collected_at ? 'Sudah diambil' : 'Belum diambil',
            r.collected_at ? new Date(r.collected_at).toLocaleString('id-ID') : '—',
          ],
        })[t](),
      ),
    ];
  }
  function filteredModule() {
    const q = ($('#module-search')?.value || '').toLowerCase(),
      filter = $('#module-filter')?.value;
    return scoped(section).filter((r) => {
      return (
        (!q || reportRows(section, [r])[1].join(' ').toLowerCase().includes(q)) &&
        (!filter ||
          (section === 'zakat_people'
            ? r.person_type === filter
            : filter === 'collected'
              ? !!r.collected_at
              : !r.collected_at))
      );
    });
  }
  function moduleTable() {
    const rows = filteredModule(),
      matrix = reportRows(section, rows);
    $('#module-list').innerHTML = screenTable(
      matrix,
      rows.map(
        (r) =>
          `<div class="action-buttons">${moduleEdit() && !moduleError && !String(r.id).startsWith('auto-') ? `<button class="link" data-module-edit="${section}" data-id="${esc(r.id)}">Edit</button>` : ''}${section === 'qurban_distribution' ? `<button class="link" data-coupon="${esc(r.id)}">Cetak kupon</button>${!r.collected_at && moduleEdit() && !moduleError ? `<button class="secondary" data-collect="${esc(r.id)}">Tandai diambil</button>` : ''}` : ''}</div>`,
      ),
    );
  }
  function plainTable(matrix, actions) {
    return `<div class="table-wrap"><table><thead><tr>${matrix[0].map((c) => `<th scope="col">${esc(c)}</th>`).join('')}${actions ? '<th scope="col">AKSI</th>' : ''}</tr></thead><tbody>${
      matrix
        .slice(1)
        .map(
          (r, i) =>
            `<tr>${r.map((v, k) => `<td data-sort-type="${typeof v}" data-sort-value="${esc(v ?? '')}">${esc(typeof v === 'number' ? (String(matrix[0][k]).startsWith('Tahun') ? String(v) : fmt(v)) : v || '—')}</td>`).join('')}${actions ? `<td>${actions[i]}</td>` : ''}</tr>`,
        )
        .join('') ||
      `<tr><td colspan="${matrix[0].length + 1}" class="empty">Belum ada data sesuai pencarian dan tahun pilihan.</td></tr>`
    }</tbody></table></div>`;
  }
  function screenTable(matrix, actions, key = page + ':' + section) {
    const search = $('#module-search')?.value || $('#search')?.value || '',
      filter = $('#module-filter')?.value || $('#filter')?.value || '',
      limitKey = key + ':' + season + ':' + search + ':' + filter,
      shown = Math.min(tableLimit(limitKey), Math.max(0, matrix.length - 1));
    return (
      plainTable([matrix[0], ...matrix.slice(1, shown + 1)], actions?.slice(0, shown)) +
      tablePager(matrix.length - 1, shown, limitKey)
    );
  }
  let reportType = 'summary';
  function summaryMatrix() {
    const rows = [
      [
        'Jenis zakat',
        'Uang diterima (Rp)',
        'Uang disalurkan (Rp)',
        'Saldo uang (Rp)',
        'Beras diterima (kg)',
        'Beras disalurkan (kg)',
        'Sisa beras (kg)',
      ],
    ];
    for (const kind of ['fitrah', 'mal']) {
      const a = scoped('zakat_entries').filter((r) => r.zakat_type === kind || r.zakat_type === 'fitrah_mal'),
        sum = (dir, k) =>
          a
            .filter((r) => r.direction === dir)
            .reduce(
              (n, r) =>
                n +
                Number(
                  r.zakat_type === 'fitrah_mal'
                    ? (kind === 'fitrah' && k === 'amount') || (kind === 'mal' && k === 'rice_kg')
                      ? 0
                      : r[k] || 0
                    : r[k] || 0,
                ),
              0,
            ),
        i = sum('receipt', 'amount'),
        o = sum('distribution', 'amount'),
        ri = sum('receipt', 'rice_kg'),
        ro = sum('distribution', 'rice_kg');
      rows.push([kind === 'fitrah' ? 'Zakat fitrah' : 'Zakat mal', i, o, i - o, ri, ro, ri - ro]);
    }
    return rows;
  }
  function currentReport() {
    return reportType === 'summary' ? summaryMatrix() : reportRows(reportType);
  }
  function renderReports() {
    const v = totals();
    return (
      top(
        'Laporan & Rekapitulasi',
        'Rekap amanah zakat dan qurban untuk pertanggungjawaban takmir.',
        periodSelect(),
      ) +
      statusBar() +
      moduleBanner() +
      (!allowedModule()
        ? '<div class="panel empty">Laporan hanya tersedia bagi admin, bendahara, dan takmir.</div>'
        : `<div class="stats">${stat('Saldo dana zakat', money(v.zIn - v.zOut), 'Tahun ' + season, '▣')}${stat('Saldo kas qurban', money(v.qIn - v.qOut), 'Tahun ' + season, '▣')}${stat('Beras tersedia', fmt(v.riceIn - v.riceOut) + ' kg', 'Zakat masuk dikurangi keluar', '◇')}${stat('Daging tersalurkan', fmt(v.kg) + ' kg', v.collected + ' kupon telah diambil', '✓')}</div><section class="panel"><div class="panel-head"><div><h3>Unduh & cetak laporan</h3><p>Excel (.xlsx) atau cetak / simpan PDF melalui browser</p></div></div><div class="toolbar"><select id="report-type" aria-label="Jenis laporan"><option value="summary">Rekap Zakat Fitrah & Mal</option>${extraTables.map((t) => `<option value="${t}" ${reportType === t ? 'selected' : ''}>${tableNames[t]}</option>`).join('')}</select><button class="primary" id="report-xlsx">↓ Ekspor Excel</button><button class="secondary" id="report-print">Cetak / PDF</button></div><div id="report-table">${screenTable(currentReport(), null, 'laporan:' + reportType)}</div></section>${
            false
              ? `<section class="panel"><div class="panel-head"><h3>Rekap kas & distribusi qurban · ${season}</h3></div>${plainTable(
                  [
                    [
                      'Pemasukan (Rp)',
                      'Pengeluaran (Rp)',
                      'Saldo (Rp)',
                      'Kupon diambil',
                      'Total kupon',
                      'Daging disalurkan (kg)',
                    ],
                    [v.qIn, v.qOut, v.qIn - v.qOut, v.collected, v.coupons, v.kg],
                  ],
                )}</section>`
              : ''
          }<div class="note">Master muzakki/mustahik mencakup semua tahun. Peserta baru, transaksi, hewan, serta kupon mengikuti tahun pilihan; arsip peserta lama tetap terlihat. ${live ? 'Data masjid.' : 'Silakan masuk untuk membuka laporan.'}</div>`)
    );
  }
  const baseDashboard = dashboard;
  dashboard = () => {
    const html = baseDashboard();
    if (!allowedModule()) return html;
    const v = totals(new Date().getFullYear());
    return (
      html +
      `<section class="panel"><div class="panel-head"><div><h3>Amanah zakat & qurban · ${new Date().getFullYear()}</h3><p>Terpisah dari kas umum · diperbarui setelah simpan${live ? ' dan setiap 30 detik' : ''}</p></div><button class="link" data-page="laporan">Buka laporan →</button></div><div class="module-overview"><button data-page="zakat"><small>Saldo dana zakat</small><strong>${money(v.zIn - v.zOut)}</strong><span>Kelola zakat →</span></button><button data-page="qurban"><small>Saldo kas qurban</small><strong>${money(v.qIn - v.qOut)}</strong><span>Kelola qurban →</span></button><button data-page="qurban"><small>Distribusi qurban</small><strong>${v.collected} / ${v.coupons} kupon</strong><span>${fmt(v.kg)} kg diserahkan →</span></button></div></section>${moduleBanner()}`
    );
  };
  const baseRender = render;
  render = () => {
    ensureModules();
    baseRender();
    if ($('#module-list')) {
      if (pendingModuleSearch) {
        if ($('#module-search')) $('#module-search').value = pendingModuleSearch.search || '';
        if ($('#module-filter')) $('#module-filter').value = pendingModuleSearch.filter || '';
        pendingModuleSearch = null;
      }
      moduleTable();
      $('#module-search').oninput = debounce(moduleTable);
      if ($('#module-filter')) $('#module-filter').onchange = moduleTable;
      $('#module-xlsx').onclick = chooseExport;
      $('#zakat-template')?.addEventListener('click', downloadZakatTemplate);
      $('#zakat-import')?.addEventListener('click', openZakatImport);
    }
    $('#season')?.addEventListener('change', (e) => {
      season = Number(e.target.value);
      render();
    });
    $('#report-type')?.addEventListener('change', (e) => {
      reportType = e.target.value;
      render();
    });
    $('#report-xlsx')?.addEventListener('click', () => exportModule(reportType, currentReport()));
    $('#report-print')?.addEventListener('click', () => printReport());
    $('#sync-module')?.addEventListener('click', () => syncModules(true));
  };
  function field(name, label, value = '', type = 'text', attrs = 'required') {
    return input(name, label, value, type, attrs);
  }
  function yearField(r) {
    return field(
      'year',
      'Tahun kegiatan (Masehi)',
      r.year || season,
      'number',
      'required min="2000" max="2200" step="1"',
    );
  }
  function personFields(r) {
    return (
      field(
        'full_name',
        'Nama lengkap',
        r.full_name || '',
        'text',
        'required minlength="2" maxlength="150"',
      ) +
      field('phone', 'Nomor telepon (opsional)', r.phone || '', 'tel', 'maxlength="40"') +
      field('address', 'Alamat / RT', r.address || '', 'text', 'maxlength="500"')
    );
  }
  function fillModuleForm(t, id) {
    if (!moduleEdit() || moduleError) {
      toast(moduleError || 'Hanya admin dan bendahara dapat mengubah data.');
      return;
    }
    const r = db[t].find((x) => x.id === id) || {};
    let h = '';
    if (t === 'zakat_people') h = personFields(r);
    if (t === 'qurban_people') h = qurbanFields(r);
    if (t === 'zakat_people')
      h +=
        select(
          'person_type',
          'Jenis jamaah',
          [
            ['muzakki', 'Muzakki · penunai zakat'],
            ['mustahik', 'Mustahik · penerima zakat'],
          ],
          r.person_type,
        ) +
        select(
          'asnaf',
          'Asnab (khusus mustahik, boleh dilengkapi nanti)',
          [['', 'Pilih asnab'], ...asnaf.map((a) => [a, labelAsnaf[a]])],
          r.asnaf,
        ) +
        field('rt_name', 'Nama RT (opsional)', r.rt_name || '', 'text', 'maxlength="100"') +
        field('village', 'Desa/Dusun', r.village || '', 'text', 'maxlength="250"') +
        field('rt_rw', 'RW/RT', r.rt_rw || '', 'text', 'maxlength="50"') +
        field('household', 'Anggota keluarga', r.household || 1, 'number', 'required min="1" step="1"');
    if (t === 'zakat_entries')
      h =
        select(
          'direction',
          'Arus zakat',
          [
            ['receipt', 'Penerimaan'],
            ['distribution', 'Penyaluran'],
          ],
          r.direction,
        ) +
        select('party_id', 'Nama jamaah', [], r.party_id) +
        select(
          'zakat_type',
          'Jenis zakat',
          [
            ['fitrah', 'Zakat fitrah'],
            ['mal', 'Zakat mal'],
          ],
          r.zakat_type,
        ) +
        field(
          'amount',
          'Uang (Rp)',
          r.amount || 0,
          'number',
          'required min="0" max="999999999999" step="0.01"',
        ) +
        field('rice_kg', 'Beras (kg)', r.rice_kg || 0, 'number', 'required min="0" step="0.001"') +
        field('people_count', 'Jumlah jiwa', r.people_count || 1, 'number', 'required min="1" step="1"') +
        field('occurred_on', 'Tanggal', r.occurred_on || today, 'date') +
        field('notes', 'Keterangan', r.notes || '', 'text', 'maxlength="1000"');
    if (t === 'qurban_animals')
      h =
        yearField(r) +
        field('code', 'Kode hewan', r.code || '', 'text', 'required maxlength="40"') +
        select(
          'species',
          'Jenis hewan',
          [
            ['sapi', 'Sapi'],
            ['kerbau', 'Kerbau'],
            ['kambing', 'Kambing'],
            ['domba', 'Domba'],
          ],
          r.species,
        ) +
        field(
          'capacity',
          'Kapasitas bagian',
          r.capacity || 7,
          'number',
          'required min="1" max="7" step="1"',
        ) +
        field(
          'meat_kg',
          'Berat daging tersedia (kg)',
          r.meat_kg || 0,
          'number',
          'required min="0" step="0.001"',
        ) +
        field(
          'purchase_price',
          'Harga beli (Rp)',
          r.purchase_price || 0,
          'number',
          'required min="0" max="999999999999" step="0.01"',
        ) +
        field('notes', 'Catatan', r.notes || '', 'text', 'maxlength="1000"');
    if (t === 'qurban_shares')
      h =
        select(
          'animal_id',
          'Hewan (tahun pilihan)',
          scoped('qurban_animals').map((a) => [a.id, a.code + ' · ' + a.species]),
          r.animal_id,
        ) +
        select(
          'person_id',
          'Shohibul qurban',
          db.qurban_people.map((p) => [p.id, p.full_name]),
          r.person_id,
        ) +
        field('shares', 'Jumlah bagian', r.shares || 1, 'number', 'required min="1" max="7" step="1"');
    if (t === 'qurban_cash') h = qurbanCashFields(r);
    if (t === 'qurban_distribution') h = distributionFields(r);
    $('#modal-title').textContent = (id ? 'Edit · ' : 'Tambah · ') + tableNames[t];
    $('#form').innerHTML =
      h +
      '<p id="form-error" class="error-text" role="alert"></p><button type="submit" class="primary">Simpan ' +
      'data' +
      '</button>';
    const f = $('#form');
    if (t === 'zakat_entries') {
      const update = () => {
        const type = f.elements.direction.value === 'receipt' ? 'muzakki' : 'mustahik';
        f.elements.party_id.innerHTML = db.zakat_people
          .filter((p) => p.person_type === type)
          .map(
            (p) =>
              `<option value="${esc(p.id)}" ${p.id === r.party_id ? 'selected' : ''}>${esc(p.full_name)}</option>`,
          )
          .join('');
        f.elements.party_id.required = true;
      };
      f.elements.direction.onchange = update;
      update();
    }
    if (t === 'zakat_people') {
      const update = () => {
        const is = f.elements.person_type.value === 'mustahik';
        f.elements.asnaf.disabled = !is;
        f.elements.asnaf.required = false;
        f.elements.rt_name.disabled = !is;
        f.elements.rt_name.required = false;
        f.elements.rt_name.closest('label').hidden = !is;
      };
      f.elements.person_type.onchange = update;
      update();
    }
    if (t === 'qurban_distribution') bindDistributionForm(f);
    if (t === 'qurban_people') bindQurbanForm(f, r);
    if (t === 'qurban_cash') bindQurbanCashForm(f);
    if (t === 'qurban_animals')
      f.elements.species.onchange = () => {
        f.elements.capacity.value = ['kambing', 'domba'].includes(f.elements.species.value) ? 1 : 7;
      };
    f.onsubmit = async (e) => {
      e.preventDefault();
      const b = f.querySelector('button[type=submit]');
      b.disabled = true;
      try {
        const d = Object.fromEntries(new FormData(f));
        for (const k of [
          'year',
          'household',
          'amount',
          'rice_kg',
          'people_count',
          'capacity',
          'meat_kg',
          'purchase_price',
          'shares',
          'weight_kg',
          'nominal',
        ])
          if (k in d) d[k] = Number(d[k]);
        for (const k of Object.keys(d)) if (typeof d[k] === 'string') d[k] = d[k].trim();
        if (t === 'zakat_people') {
          d.asnaf = d.person_type === 'mustahik' ? d.asnaf || null : null;
          d.rt_name = d.person_type === 'mustahik' ? d.rt_name : null;
        }
        if (t === 'qurban_people') {
          delete d.qurban_kind;
          if (d.qurban_category) d.nominal = Number(d.nominal || 0);
        }
        if (t === 'zakat_entries') {
          d.party_role = d.direction === 'receipt' ? 'muzakki' : 'mustahik';
          if (!d.party_id) throw Error('Daftarkan ' + d.party_role + ' terlebih dahulu.');
          if (d.amount <= 0 && d.rice_kg <= 0) throw Error('Isi uang atau berat beras lebih dari nol.');
          if (d.zakat_type === 'mal' && d.rice_kg > 0)
            throw Error('Pencatatan zakat mal pada modul ini menggunakan uang.');
        }
        if (t === 'qurban_cash') prepareQurbanCash(d);
        if (t === 'qurban_shares') {
          const a = db.qurban_animals.find((a) => a.id === d.animal_id);
          if (!a || !d.person_id) throw Error('Daftarkan hewan dan peserta terlebih dahulu.');
          d.year = a.year;
        }
        if (t === 'qurban_distribution') {
          d.coupon = r.coupon || newCoupon(d.year);
          d.package_count = Number(d.package_count);
          d.package_weight_kg = Number(d.package_weight_kg);
          d.weight_kg = distributionTotal(d.package_count, d.package_weight_kg);
          validateDistribution(d);
        }
        validateModule(t, id, d);
        await saveModule(t, id, d);
        $('#modal').close();
        render();
        toastSukses(
          tableNames[t] || 'Data',
          [
            d.full_name || d.recipient || d.code || '',
            d.amount > 0 ? money(d.amount) : d.nominal > 0 ? money(d.nominal) : '',
            d.weight_kg > 0 ? fmt(d.weight_kg) + ' kg' : d.rice_kg > 0 ? fmt(d.rice_kg) + ' kg beras' : '',
          ]
            .filter(Boolean)
            .join(' · '),
        );
      } catch (err) {
        $('#form-error').textContent = /secondary_count|secondary_weight_kg/.test(err.message)
          ? 'Database belum mendukung paket campuran. Jalankan pembaruan SQL 20261116_distribution_mixed_packages.sql di Supabase terlebih dahulu.'
          : err.message;
      } finally {
        b.disabled = false;
      }
    };
    $('#modal').showModal();
  }
  function validateModule(t, id, d) {
    for (const [k, v] of Object.entries(d))
      if (typeof v === 'number' && !Number.isFinite(v)) throw Error('Nilai angka tidak valid: ' + k);
    if (t === 'qurban_people' && d.qurban_category) {
      if (!qurbanLabels[d.qurban_category] || !Number.isInteger(d.year) || d.year < 2000 || d.year > 2200)
        throw Error('Jenis atau tahun qurban tidak valid.');
      if (
        !Number.isFinite(d.nominal) ||
        d.nominal < 0 ||
        d.nominal > 999999999999.99 ||
        Math.abs(d.nominal * 100 - Math.round(d.nominal * 100)) > 0.01
      )
        throw Error('Nominal harus nol atau positif, maksimal 2 desimal.');
      if (d.qurban_category === 'sapi_patungan' && !(d.nominal > 0))
        throw Error('Sapi Rombongan: nominal setoran wajib lebih dari nol.');
    }
    if (t === 'qurban_animals') {
      if (['kambing', 'domba'].includes(d.species) && d.capacity !== 1)
        throw Error('Kapasitas kambing/domba pada modul ini adalah 1 bagian.');
      const filled = db.qurban_shares
        .filter((s) => s.animal_id === id)
        .reduce((n, s) => n + Number(s.shares), 0);
      if (filled > d.capacity) throw Error('Kapasitas lebih kecil dari bagian yang telah terisi.');
      if (id && filled && db.qurban_animals.find((a) => a.id === id).year !== d.year)
        throw Error('Tahun hewan yang memiliki peserta tidak dapat diubah.');
      if (db[t].some((a) => a.id !== id && a.year === d.year && a.code === d.code))
        throw Error('Kode hewan sudah digunakan pada tahun ini.');
    }
    if (t === 'qurban_shares') {
      const a = db.qurban_animals.find((a) => a.id === d.animal_id),
        others = db[t].filter((s) => s.id !== id && s.animal_id === d.animal_id);
      if (others.some((s) => s.person_id === d.person_id))
        throw Error('Peserta sudah ada pada hewan ini. Edit jumlah bagiannya.');
      if (others.reduce((n, s) => n + Number(s.shares), 0) + d.shares > a.capacity)
        throw Error('Jumlah bagian melebihi kapasitas hewan.');
    }
    if (
      t === 'qurban_distribution' &&
      db[t].some((r) => r.id !== id && r.year === d.year && r.coupon === d.coupon)
    )
      throw Error('Nomor kupon sudah digunakan pada tahun ini.');
    if (t === 'zakat_people' && id) {
      const old = db[t].find((r) => r.id === id);
      if (old.person_type !== d.person_type && db.zakat_entries.some((r) => r.party_id === id))
        throw Error('Jenis jamaah yang memiliki transaksi tidak dapat diubah.');
    }
  }
  async function saveModule(t, id, data) {
    if (!moduleEdit()) throw Error('Akses ditolak.');
    if (live) {
      const rows = await api('/rest/v1/' + t + (id ? '?id=eq.' + id + '&mosque_id=eq.' + mosque.id : ''), {
        method: id ? 'PATCH' : 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(id ? data : { ...data, mosque_id: mosque.id }),
      });
      if (!rows?.length) throw Error('Tidak ada data berubah. Periksa hak akses.');
      await loadModules();
      if (moduleError) toast('Data tersimpan; sinkronisasi ulang diperlukan.');
    } else {
      throw Error('Silakan masuk terlebih dahulu.');
    }
  }
  function downloadBlob(blob, name) {
    const a = document.createElement('a'),
      url = URL.createObjectURL(blob);
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  function exportModule(t, matrix) {
    if (!allowedModule() || moduleError) {
      toast('Laporan belum tersedia. Periksa akses dan koneksi.');
      return;
    }
    let sheets = [
      { name: 'Data', rows: [[mosque.name], ['Data masjid'], ['Tahun rekap', season], [], ...matrix] },
    ];
    if (t === 'summary') {
      const v = totals();
      sheets.push({
        name: 'Kas Qurban',
        rows: [
          ['Tahun', season],
          ['Pemasukan', v.qIn],
          ['Pengeluaran', v.qOut],
          ['Saldo', v.qIn - v.qOut],
          ['Kupon diambil', v.collected],
          ['Total kupon', v.coupons],
          ['Daging disalurkan (kg)', v.kg],
        ],
      });
    }
    downloadBlob(SimasExport.xlsx(sheets), 'SIMAS-' + t + '-' + season + '.xlsx');
    toast('✓ Laporan Excel diunduh');
  }
  function printDocument(title, body) {
    let area = $('#print-area');
    if (!area) {
      area = document.createElement('section');
      area.id = 'print-area';
      document.body.appendChild(area);
    }
    area.innerHTML = `<h1>${esc(mosque.name)}</h1><p>${esc(title)} · Tahun ${season}</p><p>${'Data masjid'}</p>${body}<p class="print-foot">Dicetak ${new Date().toLocaleString('id-ID')} · SIMAS</p>`;
    window.print();
  }
  function printReport() {
    if (moduleError || !allowedModule()) return;
    let body = plainTable(currentReport());
    if (reportType === 'summary') {
      const v = totals();
      body +=
        '<h2>Kas & Distribusi Qurban</h2>' +
        plainTable([
          ['Pemasukan', 'Pengeluaran', 'Saldo', 'Kupon diambil', 'Daging disalurkan (kg)'],
          [v.qIn, v.qOut, v.qIn - v.qOut, v.collected, v.kg],
        ]);
    }
    printDocument(reportType === 'summary' ? 'Rekap Zakat Fitrah & Mal' : tableNames[reportType], body);
  }
  async function syncModules(manual = false) {
    if (!live || syncBusy || !allowedModule() || document.hidden || $('#modal').open || $('#ui-dialog').open)
      return;
    syncBusy = true;
    const search = $('#module-search')?.value,
      filter = $('#module-filter')?.value;
    try {
      const changed = await loadModules();
      if ((changed || manual) && ['dashboard', 'ramadhan', 'zakat', 'qurban', 'laporan'].includes(page)) {
        pendingModuleSearch = { search, filter };
        render();
      }
      if (manual)
        toast(moduleError ? 'Sinkronisasi gagal; lihat pesan pada halaman.' : '✓ Data terbaru dimuat');
    } finally {
      syncBusy = false;
    }
  }
  setInterval(() => syncModules(), 30000);
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.tableMore || b.dataset.tableAll) {
      const key = b.dataset.tableMore || b.dataset.tableAll;
      tableLimits.set(
        key,
        b.dataset.tableAll ? Number(b.dataset.tableTotal) : tableLimit(key) + 200,
      );
      if (page === 'notulensi') minutesTable();
      else if ($('#module-list')) moduleTable();
      else if (page === 'laporan') render();
      else if ($('#listing')) renderListing();
      return;
    }
    if (b.dataset.tab) {
      section = b.dataset.tab;
      render();
    }
    if (b.dataset.moduleAdd) fillModuleForm(b.dataset.moduleAdd);
    if (b.dataset.moduleEdit) fillModuleForm(b.dataset.moduleEdit, b.dataset.id);
    if (b.dataset.coupon) {
      const r = db.qurban_distribution.find((x) => x.id === b.dataset.coupon);
      if (r && allowedModule())
        printDocument(
          'Kupon Qurban',
          `<article class="coupon"><small>KUPON PENGAMBILAN DAGING QURBAN · ${yearLabel(r.year)}</small><h2>${esc(r.coupon)}</h2><h3>${esc(r.village || r.recipient || 'Distribusi')}</h3><p>${esc(r.rt_name || '')} · ${esc(r.rt_rw || r.address || '')}</p><p>${esc(distributionComposition(r))}</p><strong>Total ${fmt(r.weight_kg)} kg</strong><p>${r.collected_at ? 'SUDAH DIAMBIL · ' + esc(new Date(r.collected_at).toLocaleString('id-ID')) : 'Belum diambil · Bawa kupon ini kepada panitia.'}</p></article>`,
        );
    }
    if (b.dataset.collect) {
      const r = db.qurban_distribution.find((x) => x.id === b.dataset.collect);
      if (!r || r.collected_at || !moduleEdit()) return;
      if (
        !confirm(
          'Konfirmasi daging sudah diserahkan kepada ' + (r.village || r.recipient) + ' (' + r.coupon + ')?',
        )
      )
        return;
      b.disabled = true;
      try {
        if (live) {
          const rows = await api(
            '/rest/v1/qurban_distribution?id=eq.' +
              r.id +
              '&mosque_id=eq.' +
              mosque.id +
              '&collected_at=is.null',
            {
              method: 'PATCH',
              headers: { Prefer: 'return=representation' },
              body: JSON.stringify({ collected_at: new Date().toISOString() }),
            },
          );
          await loadModules();
          if (!rows?.length) {
            render();
            toast('Kupon sudah diproses atau akses berubah.');
            return;
          }
        } else await saveModule('qurban_distribution', r.id, { collected_at: new Date().toISOString() });
        render();
        toast('✓ Pengambilan berhasil dicatat');
      } catch (err) {
        toast(err.message);
        b.disabled = false;
      }
    }
  });

  
