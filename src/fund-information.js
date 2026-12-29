  // Physical quantities are deliberately kept separate from money.
  const fundViews = { zakat: 'money', qurban: 'money' };
  const animalLabels = {
    sapi_pribadi: 'Sapi Pribadi',
    sapi_patungan: 'Sapi Rombongan',
    kambing: 'Kambing Pribadi',
    kerbau: 'Kerbau',
    domba: 'Domba',
  };
  function animalCounts(year) {
    const counts = Object.fromEntries(Object.keys(animalLabels).map((k) => [k, 0]));
    qurbanAutomatic()
      .qurban_animals.filter((a) => Number(a.year) === Number(year))
      .forEach((a) => {
        const k =
          a.species === 'sapi' ? (Number(a.capacity) > 1 ? 'sapi_patungan' : 'sapi_pribadi') : a.species;
        if (k in counts) counts[k]++;
      });
    return counts;
  }
  function physicalFundRows(kind, from, to) {
    return Array.from({ length: to - from + 1 }, (_, i) => {
      const year = from + i;
      if (kind === 'zakat') {
        const entries = (db.zakat_entries || []).filter(
          (r) => Number((r.occurred_on || '').slice(0, 4)) === year,
        );
        return {
          year,
          riceIn: entries
            .filter((r) => r.direction === 'receipt')
            .reduce((s, r) => s + (Number(r.rice_kg) || 0), 0),
          riceOut: entries
            .filter((r) => r.direction === 'distribution')
            .reduce((s, r) => s + (Number(r.rice_kg) || 0), 0),
        };
      }
      return {
        year,
        ...animalCounts(year),
        meat: (db.qurban_distribution || [])
          .filter((r) => Number(r.year) === year && r.collected_at)
          .reduce((s, r) => s + (Number(r.weight_kg) || 0), 0),
      };
    });
  }
  const moneyFundChart = fundChart;
  fundChart = (kind) => {
    if (fundViews[kind] === 'money')
      return moneyFundChart(kind).replaceAll(
        'Penyaluran dana',
        kind === 'qurban' ? 'Pengeluaran' : 'Dana disalurkan',
      );
    const range = dashboardRanges[kind],
      rows = physicalFundRows(kind, range.from, range.to),
      view = fundViews[kind],
      unit = view === 'animals' ? 'ekor' : 'kg',
      series =
        view === 'rice'
          ? [
              ['riceIn', 'Beras diterima', '#3f7e65'],
              ['riceOut', 'Beras disalurkan', '#c4a450'],
            ]
          : view === 'meat'
            ? [['meat', 'Daging tersalurkan', '#3f7e65']]
            : Object.entries(animalLabels).map(([k, l], i) => [
                k,
                l,
                ['#3f7e65', '#c4a450', '#6a8fac', '#a786af', '#bf8060'][i],
              ]),
      values = series.map(([k]) => rows.reduce((s, r) => s + r[k], 0)),
      max = Math.max(1, ...rows.flatMap((r) => series.map(([k]) => r[k]))),
      format = (n) => fmt(n) + ' ' + unit;
    const svg = `<svg class="fund-svg" viewBox="0 0 600 240" role="img" aria-label="Grafik ${kind} dalam ${unit}. Rincian angka tersedia dalam tabel.">${[0, 0.5, 1].map((v) => `<line x1="58" x2="584" y1="${194 - v * 162}" y2="${194 - v * 162}" stroke="#e4e9e1" stroke-dasharray="4 5"/><text x="48" y="${198 - v * 162}" text-anchor="end">${fmt(max * v)}</text>`).join('')}${rows
      .map((r, i) => {
        const step = 526 / rows.length,
          cx = 58 + step * (i + 0.5),
          w = Math.min(23, (step * 0.75) / series.length);
        return `<g>${series.map(([k, l, color], j) => `<rect x="${cx - (w * series.length) / 2 + j * w}" y="${194 - (r[k] / max) * 162}" width="${Math.max(1, w - 2)}" height="${(r[k] / max) * 162}" rx="2" fill="${color}"><title>${r.year} · ${l}: ${format(r[k])}</title></rect>`).join('')}<text x="${cx}" y="217" text-anchor="middle">${r.year}</text></g>`;
      })
      .join('')}</svg>`;
    return `<div class="fund-chart-content" aria-live="polite"><div class="fund-chart-totals">${series.map(([k, l, color], i) => `<div><small><i class="chart-dot" style="background:${color}"></i>${l}</small><strong>${format(values[i])}</strong></div>`).join('')}</div><div class="fund-plot">${values.some((n) => n > 0) ? svg : '<div class="chart-empty"><span>Belum ada data pada rentang tahun ini</span><p>Pilih rentang tahun lain atau catat data baru.</p></div>'}</div><p class="chart-footnote">${view === 'rice' ? 'Berat beras dari transaksi penerimaan dan penyaluran zakat.' : view === 'meat' ? 'Hanya distribusi yang sudah dikonfirmasi diserahkan; alokasi yang belum diserahkan tidak dihitung.' : 'Hewan terdaftar dari kelompok Shohibul Qurban dan arsip hewan lama. Sapi Rombongan dihitung per kelompok maksimal 7 peserta, termasuk kelompok belum penuh. Bukan konfirmasi pembelian atau penyembelihan.'}</p><details class="chart-details"><summary>Lihat rincian per tahun</summary><div class="table-wrap"><table><thead><tr><th scope="col">Tahun</th>${series.map(([, l]) => `<th scope="col">${l} (${unit})</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><td>${yearLabel(r.year)}</td>${series.map(([k]) => `<td>${format(r[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details></div>`;
  };
  const originalFundPanel = fundChartPanel;
  fundChartPanel = (kind) => {
    const views =
      kind === 'zakat'
        ? [
            ['money', 'Dana (Rp)'],
            ['rice', 'Beras (kg)'],
          ]
        : [
            ['money', 'Dana (Rp)'],
            ['animals', 'Hewan (ekor)'],
            ['meat', 'Daging (kg)'],
          ];
    return originalFundPanel(kind)
      .replace('ARUS DANA TAHUNAN', 'REKAP TAHUNAN')
      .replace(
        'Penerimaan & penyaluran ' + kind,
        'Grafik Informasi ' + (kind === 'zakat' ? 'Zakat' : 'Qurban'),
      )
      .replace(
        '<form class="year-range"',
        `<div class="fund-view-tabs" role="group" aria-label="Jenis grafik ${kind}">${views.map(([k, l]) => `<button type="button" data-fund-kind="${kind}" data-fund-view="${k}" aria-pressed="${fundViews[kind] === k}">${l}</button>`).join('')}</div><form class="year-range"`,
      );
  };
  const originalBindDashboard = bindDashboard;
  bindDashboard = () => {
    originalBindDashboard();
    document.querySelectorAll('[data-fund-view]').forEach(
      (b) =>
        (b.onclick = () => {
          const kind = b.dataset.fundKind;
          fundViews[kind] = b.dataset.fundView;
          document
            .querySelectorAll(`[data-fund-kind="${kind}"]`)
            .forEach((t) => t.setAttribute('aria-pressed', String(t === b)));
          $('#chart-' + kind).innerHTML = fundChart(kind);
        }),
    );
  };
  fundSummary = (kind, v, year = dashboardYear) => {
    const z = kind === 'zakat',
      incoming = z ? v.zIn : v.qIn,
      outgoing = z ? v.zOut : v.qOut,
      counts = z ? null : animalCounts(year);
    return `<section class="fund-summary ${z ? 'zakat-summary-card' : 'qurban-summary-card'}"><div class="fund-summary-top"><span class="fund-icon qicon-tile ${z ? 'qicon-amber' : 'qicon-biru'}"><img class="qicon-img" src="icons/${z ? 'kantong-zakat' : 'eid-adha'}.svg" width="26" height="26" alt="" loading="lazy"></span><div><h3>Informasi ${z ? 'Zakat' : 'Qurban'}</h3><small>Tahun kegiatan ${yearLabel(year)}</small></div><button class="link" data-page="${kind}" aria-label="Buka menu ${kind}">${dashboardArrow}</button></div><div class="fund-balance"><small><span class="qicon-tile qicon-mint saldo-icon"><img class="qicon-img" src="icons/dompet.svg" width="26" height="26" alt="" loading="lazy"></span>Saldo ${z ? 'dana' : 'kas'}</small><strong>${money(incoming - outgoing)}</strong></div><div class="fund-split"><div><small>Dana diterima</small><b>${money(incoming)}</b></div><div><small>${z ? 'Dana disalurkan' : 'Pengeluaran'}</small><b>${money(outgoing)}</b></div></div>${
      z
        ? `<div class="physical-metrics"><div><small>Beras diterima</small><strong>${fmt(v.riceIn)} <em>kg</em></strong></div><div><small>Beras disalurkan</small><strong>${fmt(v.riceOut)} <em>kg</em></strong></div><div><small>Sisa beras</small><strong>${fmt(v.riceIn - v.riceOut)} <em>kg</em></strong></div></div>`
        : `<div class="physical-metrics">${Object.entries(counts)
            .filter(([k, n]) => ['sapi_pribadi', 'sapi_patungan', 'kambing'].includes(k) || n > 0)
            .map(
              ([k, n]) => `<div><small>${animalLabels[k]}</small><strong>${n} <em>ekor</em></strong></div>`,
            )
            .join(
              '',
            )}</div><div class="meat-metric"><span>Daging tersalurkan</span><strong>${fmt(v.kg)} <em>kg</em></strong></div><p class="fund-note">${v.collected}/${v.coupons} distribusi selesai. Hewan terdaftar; sapi patungan per kelompok maksimal 7 peserta, termasuk kelompok belum penuh.</p>`
    }</section>`;
  };
  const informationModulePage = renderModulePage;
  renderModulePage = () => {
    const html = informationModulePage();
    if (!allowedModule() || !['zakat', 'qurban'].includes(page)) return html;
    const container = document.createElement('div');
    container.innerHTML = html;
    const stats = container.querySelector('.stats');
    if (stats) {
      const wrapper = document.createElement('div');
      wrapper.className = 'module-information';
      wrapper.innerHTML = fundSummary(page, totals(season), season);
      stats.replaceWith(wrapper);
    }
    container.insertAdjacentHTML(
      'beforeend',
      `<div class="module-information-chart">${fundChartPanel(page)}</div>`,
    );
    return container.innerHTML;
  };

  function meatDistributionBreakdown(from, to) {
    const groups = { shohibul: new Map(), community: new Map() },
      people = new Map((db.qurban_people || []).map((p) => [p.id, p]));
    let packages = 0,
      kg = 0;
    for (const r of db.qurban_distribution || []) {
      if (!r.collected_at || Number(r.year) < from || Number(r.year) > to || !Number.isFinite(Number(r.year)))
        continue;
      const sho = r.recipient_kind === 'shohibul',
        label = sho
          ? animalLabels[people.get(r.shohibul_id)?.qurban_category] || 'Jenis qurban belum diketahui'
          : String(r.village || '')
              .trim()
              .replace(/\s+/g, ' ') || 'Desa/Dusun belum diisi',
        key = label.toLocaleLowerCase('id'),
        map = sho ? groups.shohibul : groups.community;
      if (!map.has(key)) map.set(key, { label, packages: 0, kg: 0 });
      const item = map.get(key),
        count = Number(r.package_count ?? 1),
        weight = Number(r.weight_kg || 0);
      item.packages += count;
      item.kg += weight;
      packages += count;
      kg += weight;
    }
    return {
      packages,
      kg: Number(kg.toFixed(3)),
      shohibul: [...groups.shohibul.values()].sort((a, b) => a.label.localeCompare(b.label, 'id')),
      community: [...groups.community.values()].sort((a, b) => a.label.localeCompare(b.label, 'id')),
    };
  }
  function meatBreakdownSection(title, heading, rows, key) {
    const totalPackages = rows.reduce((s, r) => s + r.packages, 0),
      totalKg = Number(rows.reduce((s, r) => s + r.kg, 0).toFixed(3));
    return (
      '<section class="meat-breakdown" data-meat-breakdown="' +
      key +
      '" style="margin-top:24px"><h4>' +
      title +
      '</h4><p class="fund-note">' +
      fmt(totalPackages) +
      ' paket · ' +
      fmt(totalKg) +
      ' kg diserahkan</p><div class="table-wrap"><table><thead><tr><th scope="col">' +
      heading +
      '</th><th scope="col">Jumlah Paket</th><th scope="col">Total Daging (kg)</th></tr></thead><tbody>' +
      (rows.length
        ? rows
            .map(
              (r) =>
                '<tr><td>' +
                esc(r.label) +
                '</td><td>' +
                fmt(r.packages) +
                '</td><td>' +
                fmt(Number(r.kg.toFixed(3))) +
                '</td></tr>',
            )
            .join('')
        : '<tr><td colspan="3">Belum ada penyaluran yang dikonfirmasi pada rentang tahun ini.</td></tr>') +
      '</tbody><tfoot><tr><td><strong>Total</strong></td><td><strong>' +
      fmt(totalPackages) +
      '</strong></td><td><strong>' +
      fmt(totalKg) +
      '</strong></td></tr></tfoot></table></div></section>'
    );
  }
  const meatDetailChartBefore = fundChart;
  fundChart = (kind) => {
    const html = meatDetailChartBefore(kind);
    if (kind !== 'qurban' || fundViews.qurban !== 'meat') return html;
    const { from, to } = dashboardRanges.qurban,
      data = meatDistributionBreakdown(from, to);
    return (
      html +
      '<div class="meat-distribution-detail" aria-live="polite"><div class="fund-chart-totals"><div><small>Total paket diserahkan</small><strong>' +
      fmt(data.packages) +
      ' paket</strong></div><div><small>Total berat diserahkan</small><strong>' +
      fmt(data.kg) +
      ' kg</strong></div></div><p class="fund-note">Rincian ' +
      esc(yearLabel(from)) +
      ' — ' +
      esc(yearLabel(to)) +
      '. Hanya distribusi yang sudah ditandai diambil. Jumlah paket mencakup bungkus utama dan tambahan.</p>' +
      meatBreakdownSection('Penyaluran ke Shohibul Qurban', 'Jenis Qurban', data.shohibul, 'shohibul') +
      meatBreakdownSection('Penyaluran ke Masyarakat', 'Desa/Dusun', data.community, 'community') +
      '</div>'
    );
  };

  
