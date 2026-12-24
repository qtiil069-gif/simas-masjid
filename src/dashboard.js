  // Dashboard: independent funds and calendar-year aggregation, never mixed units.
  const dashboardArrow =
    '<svg class="dashboard-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14"/></svg>';
  const dashboardYear = new Date().getFullYear();
  const dashboardRanges = {
    zakat: { from: dashboardYear - 4, to: dashboardYear },
    qurban: { from: dashboardYear - 4, to: dashboardYear },
  };
  function annualFundRows(kind, from, to) {
    const rows = Array.from({ length: to - from + 1 }, (_, i) => ({ year: from + i, income: 0, expense: 0 }));
    const source = kind === 'zakat' ? db.zakat_entries || [] : qurbanCashRows();
    source.forEach((r) => {
      const year = kind === 'zakat' ? Number((r.occurred_on || '').slice(0, 4)) : Number(r.year);
      if (year < from || year > to || !Number.isInteger(year)) return;
      const side = kind === 'zakat' ? (r.direction === 'receipt' ? 'income' : 'expense') : r.kind;
      if (side === 'income' || side === 'expense') rows[year - from][side] += Number(r.amount) || 0;
    });
    return rows;
  }
  function fundChart(kind) {
    const range = dashboardRanges[kind],
      rows = annualFundRows(kind, range.from, range.to),
      incoming = rows.reduce((s, r) => s + r.income, 0),
      outgoing = rows.reduce((s, r) => s + r.expense, 0),
      max = Math.max(1, ...rows.flatMap((r) => [r.income, r.expense]));
    const label = kind === 'zakat' ? 'Zakat' : 'Qurban',
      compact = (n) =>
        new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
    const svg = `<svg class="fund-svg" viewBox="0 0 600 240" role="img" aria-label="Grafik penerimaan dan penyaluran dana ${label} per tahun. Rincian tersedia pada tabel di bawah.">${[0, 0.5, 1].map((v) => `<line x1="58" x2="584" y1="${194 - v * 162}" y2="${194 - v * 162}" stroke="#e4e9e1" stroke-dasharray="4 5"/><text x="48" y="${198 - v * 162}" text-anchor="end">${compact(max * v)}</text>`).join('')}${rows
      .map((r, i) => {
        const step = 526 / rows.length,
          cx = 58 + step * (i + 0.5),
          w = Math.min(23, step * 0.28);
        return `<g>${['income', 'expense'].map((s, j) => `<rect x="${cx + (j ? 3 : -w - 3)}" y="${194 - (r[s] / max) * 162}" width="${w}" height="${(r[s] / max) * 162}" rx="3" fill="${j ? '#c4a450' : '#3f7e65'}"><title>${r.year} · ${j ? 'Penyaluran' : 'Penerimaan'}: ${money(r[s])}</title></rect>`).join('')}<text x="${cx}" y="217" text-anchor="middle">${r.year}</text></g>`;
      })
      .join('')}</svg>`;
    return `<div class="fund-chart-content" aria-live="polite"><div class="fund-chart-totals"><div><small><i class="chart-dot"></i>Penerimaan</small><strong>${money(incoming)}</strong></div><div><small><i class="chart-dot out"></i>Penyaluran dana</small><strong>${money(outgoing)}</strong></div></div><div class="fund-plot">${incoming || outgoing ? svg : '<div class="chart-empty"><span>Belum ada transaksi dana</span><p>Pilih rentang tahun lain atau catat transaksi baru.</p></div>'}</div><p class="chart-footnote">${kind === 'zakat' ? 'Dana fitrah & mal dalam rupiah. Beras dicatat terpisah dalam kg.' : 'Penerimaan termasuk nominal Shohibul Qurban. Penyaluran dana = pengeluaran kas; daging dicatat terpisah dalam kg.'}</p><details class="chart-details"><summary>Lihat rincian per tahun</summary><div class="table-wrap"><table><thead><tr><th scope="col">Tahun</th><th scope="col">Penerimaan</th><th scope="col">Penyaluran dana</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${yearLabel(r.year)}</td><td>${money(r.income)}</td><td>${money(r.expense)}</td></tr>`).join('')}</tbody></table></div></details></div>`;
  }
  function fundChartPanel(kind) {
    const range = dashboardRanges[kind],
      label = kind === 'zakat' ? 'Zakat' : 'Qurban';
    return `<section class="panel fund-chart"><div class="panel-head"><div><div class="dashboard-eyebrow">ARUS DANA TAHUNAN</div><h3>Penerimaan & penyaluran ${label.toLowerCase()}</h3></div></div><form class="year-range" data-fund-range="${kind}"><label>Dari tahun<input name="from" aria-label="Tahun awal grafik ${label}" type="number" min="2000" max="2200" value="${range.from}" required></label><span>—</span><label>Sampai tahun<input name="to" aria-label="Tahun akhir grafik ${label}" type="number" min="2000" max="2200" value="${range.to}" required></label><button class="secondary" type="submit">Terapkan</button><p class="range-error" role="alert"></p></form><div id="chart-${kind}">${fundChart(kind)}</div></section>`;
  }
  function bindDashboard() {
    document.querySelectorAll('[data-fund-range]').forEach(
      (f) =>
        (f.onsubmit = (e) => {
          e.preventDefault();
          const from = Number(f.elements.from.value),
            to = Number(f.elements.to.value),
            error = f.querySelector('.range-error');
          if (
            !Number.isInteger(from) ||
            !Number.isInteger(to) ||
            from < 2000 ||
            to > 2200 ||
            from > to ||
            to - from > 19
          ) {
            error.textContent = 'Pilih tahun 2000–2200, urutan awal ≤ akhir, maksimal 20 tahun.';
            return;
          }
          error.textContent = '';
          dashboardRanges[f.dataset.fundRange] = { from, to };
          $('#chart-' + f.dataset.fundRange).innerHTML = fundChart(f.dataset.fundRange);
        }),
    );
  }
  function fundSummary(kind, v) {
    const z = kind === 'zakat',
      incoming = z ? v.zIn : v.qIn,
      outgoing = z ? v.zOut : v.qOut;
    return `<section class="fund-summary ${z ? '' : 'qurban-summary-card'}"><div class="fund-summary-top"><span class="fund-icon">${lucide(z?'heart-handshake':'beef')}</span><div><h3>${z ? 'Dana zakat' : 'Kas qurban'}</h3><small>Tahun kegiatan ${yearLabel(dashboardYear)}</small></div><button class="link" data-page="${kind}" aria-label="Buka menu ${kind}">${dashboardArrow}</button></div><div class="fund-balance"><small>Saldo ${z ? 'dana' : 'kas'}</small><strong>${money(incoming - outgoing)}</strong></div><div class="fund-split"><div><small>Penerimaan</small><b>${money(incoming)}</b></div><div><small>Penyaluran dana</small><b>${money(outgoing)}</b></div></div><p class="fund-note">${z ? `Beras diterima <b>${fmt(v.riceIn)} kg</b> · disalurkan <b>${fmt(v.riceOut)} kg</b>` : `Daging diserahkan <b>${fmt(v.kg)} kg</b> · <b>${v.collected}/${v.coupons}</b> distribusi selesai`}</p></section>`;
  }
  function cashTrend() {
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - 5 + i);
      const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'),
        rows = db.finance_transactions.filter((t) => t.occurred_on.startsWith(key));
      return {
        label: d.toLocaleDateString('id-ID', { month: 'short' }),
        income: rows.filter((t) => t.kind === 'income').reduce((n, t) => n + Number(t.amount), 0),
        expense: rows.filter((t) => t.kind === 'expense').reduce((n, t) => n + Number(t.amount), 0),
      };
    });
    const max = Math.max(1, ...months.flatMap((m) => [m.income, m.expense])),
      x = (i) => 64 + i * 112,
      y = (n) => 216 - (n / max) * 166,
      points = (k) => months.map((m, i) => `${x(i)},${y(m[k])}`).join(' '),
      compact = (n) =>
        new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
    return `<div class="cash-legend"><span><i></i>Pemasukan</span><span><i></i>Pengeluaran</span><small>6 bulan terakhir · Rupiah</small></div><svg class="cash-trend" viewBox="0 0 660 260" role="img" aria-label="Arus kas umum enam bulan terakhir. Rincian tersedia di bawah grafik."><defs><linearGradient id="cash-area" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#edc956" stop-opacity=".22"/><stop offset="1" stop-color="#edc956" stop-opacity="0"/></linearGradient></defs>${[0, 0.5, 1].map((v) => `<line x1="64" x2="624" y1="${y(v * max)}" y2="${y(v * max)}" stroke="currentColor" opacity=".1" stroke-dasharray="3 5"/><text x="52" y="${y(v * max) + 4}" text-anchor="end">${compact(v * max)}</text>`).join('')}<polygon points="64,216 ${points('income')} 624,216" fill="url(#cash-area)"/><polyline points="${points('income')}" stroke="#edc956" fill="none" stroke-width="2.5" stroke-linejoin="round"/><polyline points="${points('expense')}" stroke="#8cbfa7" fill="none" stroke-width="2" stroke-dasharray="5 5" stroke-linejoin="round"/>${months.map((m, i) => `<g><circle cx="${x(i)}" cy="${y(m.income)}" r="3.5" fill="#edc956"><title>${m.label}: masuk ${money(m.income)}, keluar ${money(m.expense)}</title></circle><text x="${x(i)}" y="244" text-anchor="middle">${m.label}</text></g>`).join('')}</svg>${months.every((m) => !m.income && !m.expense) ? '<p class="cash-empty">Belum ada transaksi kas umum dalam enam bulan terakhir.</p>' : ''}<details class="chart-details"><summary>Lihat rincian bulanan</summary><div class="table-wrap">${plainTable([['Bulan', 'Pemasukan', 'Pengeluaran'], ...months.map((m) => [m.label, money(m.income), money(m.expense)])])}</div></details>`;
  }
  function overviewCard(label, value, note, color, icon, judul = false) {
    return `<section class="overview-card ${color}${judul ? ' is-title' : ''}"><span class="overview-symbol">${svgIcon(icon)}</span><div class="overview-card-body"><span class="overview-label">${label}</span><strong${judul ? ` title="${value}"` : ''}>${value}</strong><small>${note}</small></div></section>`;
  }
  function ramadhanCountdown() {
    // 1 Ramadhan 1448 H diperkirakan 8 Februari 2027 (KHGT Muhammadiyah);
    // sesudah lewat, maju perkiraan tahun Hijriah berikutnya (+354 hari).
    let target = new Date(2027, 1, 8),
      hijri = 1448;
    while (target < new Date(new Date().toDateString())) {
      target = new Date(target.getTime() + 354 * 86400000);
      hijri++;
    }
    const days = Math.ceil((target - new Date(new Date().toDateString())) / 86400000);
    return `<section class="ramadhan-card"><small>Menuju</small><h3>Ramadhan ${hijri} H</h3><p>1 Ramadhan ${hijri} H · ${date(target)} <span class="ramadhan-note">(perkiraan KHGT)</span></p><div class="ramadhan-count"><span><strong>${days}</strong><small>Hari lagi</small></span></div><button class="ramadhan-button" data-page="ramadhan">Lihat Agenda Ramadhan →</button></section>`;
  }
  dashboard = () => {
    const s = sums(),
      fin = ['admin', 'takmir', 'bendahara'].includes(role),
      ev = db.events
        .filter((e) => new Date(e.starts_at) >= new Date())
        .sort((a, b) => a.starts_at.localeCompare(b.starts_at)),
      v = allowedModule() ? totals(dashboardYear) : null,
      zakatRecipients = v
        ? scoped('zakat_entries', dashboardYear).filter((r) => r.direction === 'distribution').length
        : 0,
      next = ev[0];
    return (
      top(
        'Assalamu’alaikum, Pengurus Masjid Sabilillah',
        `${date(new Date())} · Berikut ringkasan pengelolaan masjid hari ini.`,
        `<div class="overview-actions"><button class="secondary" data-page="laporan">Lihat Laporan</button>${permitted('finance_transactions') ? '<button class="primary" data-add="finance_transactions">Catat transaksi</button>' : ''}</div>`,
      ) +
      `<div class="overview-cards">${(() => { const ym = new Date().toISOString().slice(0, 7); let mi = 0, mo = 0; for (const t of db.finance_transactions) { if (String(t.occurred_on || t.created_at || '').slice(0, 7) === ym) { if (t.kind === 'income') mi += Number(t.amount); else mo += Number(t.amount); } } const bulan = new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }); return overviewCard('Total Saldo Kas Masjid', fin ? moneyShort(s.balance) : 'Akses terbatas', fin && Math.abs(s.balance) >= 1e6 ? `${money(s.balance)} · kas umum` : 'Kas umum · seluruh transaksi', 'card-emerald', 'keuangan') + overviewCard('Pemasukan Bulan Ini', fin ? moneyShort(mi) : 'Akses terbatas', fin ? `${money(mi)} · ${bulan}` : 'Khusus pengurus keuangan', 'card-green', 'penerimaan') + overviewCard('Pengeluaran Bulan Ini', fin ? moneyShort(mo) : 'Akses terbatas', fin ? `${money(mo)} · ${bulan}` : 'Khusus pengurus keuangan', 'card-red', 'penyaluran') + overviewCard('Total Saldo Zakat', v ? moneyShort(v.zIn - v.zOut) : 'Akses terbatas', v ? `${money(v.zIn - v.zOut)} · ${zakatRecipients} penerima · ${fmt(v.riceOut)} kg fitrah tersalurkan` : 'Khusus pengurus zakat', 'card-slate', 'zakat'); })()}</div>
 <div class="overview-main overview-main-visual"><section class="panel overview-trend"><div class="panel-head"><div><h3>Arus Kas</h3><p>6 bulan terakhir</p></div><button class="link" data-page="keuangan">Lihat keuangan</button></div>${fin ? cashTrend() : '<div class="empty">Akses keuangan terbatas.</div>'}</section><section class="panel overview-agenda"><div class="panel-head"><div><h3>Kegiatan Mendatang</h3></div><button class="link" data-page="kegiatan">Lihat Semua</button></div>${eventRows(ev.slice(0, 3))}<div class="overview-quick">${permitted('events') ? '<button class="secondary" data-add="events">Buat kegiatan</button>' : ''}<button class="secondary" data-page="laporan">Laporan</button></div></section>${ramadhanCountdown()}</div>
 ${v ? `<div class="dashboard-section-heading"><div><h2>Amanah zakat & qurban</h2><p>Dana khusus dikelola terpisah dari kas umum · ${yearLabel(dashboardYear)}</p></div><button class="link" data-page="laporan">Lihat laporan</button></div><div class="fund-summary-grid">${fundSummary('zakat', v)}${fundSummary('qurban', v)}</div>${moduleBanner()}<div class="fund-chart-grid">${fundChartPanel('zakat')}${fundChartPanel('qurban')}</div>` : ''}
 <section class="panel"><div class="panel-head"><div><span class="dashboard-eyebrow">CATATAN KAS UMUM</span><h3>Transaksi terbaru</h3></div><button class="link" data-page="keuangan">Semua transaksi</button></div>${fin ? txTable([...db.finance_transactions].sort((a, b) => b.occurred_on.localeCompare(a.occurred_on)).slice(0, 5)) : '<div class="empty">Akses keuangan terbatas.</div>'}</section>`
    );
  };

  
