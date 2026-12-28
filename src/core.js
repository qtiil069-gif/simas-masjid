(() => {
  let xlsxPromise;
  const ensureXlsx = () =>
    window.XLSX
      ? Promise.resolve(window.XLSX)
      : (xlsxPromise ??= new Promise((resolve, reject) => {
          const script = document.createElement('script');
          const version = document.querySelector('script[src^="export.js"]')?.src.split('?v=')[1];
          script.src = 'vendor/xlsx.full.min.js' + (version ? '?v=' + version : '');
          script.onload = () => resolve(window.XLSX);
          script.onerror = () => reject(Error('Gagal memuat pembaca Excel. Periksa koneksi lalu coba lagi.'));
          document.head.append(script);
        }));
  const $ = (s) => document.querySelector(s),
    esc = (s) =>
      String(s ?? '').replace(
        /[&<>"']/g,
        (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
      );
  const moneyFormat = new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }),
    dateFormat = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
    money = (n) => moneyFormat.format(n || 0),
    date = (s) => dateFormat.format(new Date(s));
  // Angka kartu ringkasan tidak pernah patah di tengah: nilai besar diringkas
  // (Rp78,1 jt) dan nilai persisnya ditulis di sublabel kartu.
  const moneyShort = (n) => {
    const v = Number(n) || 0,
      abs = Math.abs(v),
      ringkas = (x, satuan) =>
        'Rp' + (v < 0 ? '-' : '') + x.toFixed(2).replace(/\.?0+$/, '').replace('.', ',') + ' ' + satuan;
    if (abs >= 1e9) return ringkas(abs / 1e9, 'M');
    if (abs >= 1e6) return ringkas(abs / 1e6, 'jt');
    return money(v);
  };
  const debounce = (fn, ms = 160) => {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), ms);
    };
  };
  // Tabel layar ditampilkan bertahap agar menu besar tetap mulus di HP;
  // ekspor/cetak tetap memakai seluruh baris.
  const tableLimits = new Map(),
    tableLimit = (key) => tableLimits.get(key) || 100,
    tablePager = (total, shown, key) =>
      total > shown
        ? `<div class="table-pager"><span>Menampilkan ${shown} dari ${total} baris</span><button type="button" class="secondary" data-table-more="${esc(key)}">Tampilkan lebih banyak</button><button type="button" class="link" data-table-all="${esc(key)}" data-table-total="${total}">Tampilkan semua</button></div>`
        : total > 100
          ? `<div class="table-pager"><span>Menampilkan semua ${total} baris</span></div>`
          : '';
  const icons = [
    '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 9h18M16 14h5M6 3h11"/>',
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 11h18m-12 4h3"/>',
    '<path d="M4 10h4l12-5v14L8 14H4zm3 4 2 7h4l-2-6M20 10h2"/>',
    '<path d="m3 7 9-4 9 4v11l-9 4-9-4Zm0 0 9 4 9-4M12 11v11"/>',
    '<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M17 4a4 4 0 0 1 0 8m1 3a5 5 0 0 1 4 5"/>',
  ];
  const menus = [
    ['dashboard', 'Beranda'],
    ['keuangan', 'Kas'],
    ['kegiatan', 'Kegiatan'],
    ['inventaris', 'Inventaris'],
    ['pengurus', 'Pengurus'],
  ];
  $('#nav').innerHTML = menus
    .map(
      ([id, name], i) =>
        `<button data-page="${id}"><svg viewBox="0 0 24 24">${icons[i]}</svg>${name}</button>`,
    )
    .join('');
  const deploymentConfig = /* SIMAS_DEPLOYMENT */null;
  let config = deploymentConfig,
    session = null,
    live = false,
    page = 'dashboard',
    role = null,
    mosque = {},
    db = {};
  const today = new Date().toISOString().slice(0, 10);
  function resetState() {
    session = null;
    live = false;
    role = null;
    mosque = { id: null, name: 'Masjid Sabilillah Margomulyo', city: 'Kerek, Tuban' };
    db = Object.fromEntries(
      [
        'finance_categories',
        'finance_transactions',
        'events',
        'announcements',
        'assets',
        'memberships',
        'finance_audit',
      ].map((t) => [t, []]),
    );
  }
  resetState();
  function toast(s) {
    $('#toast').textContent = s;
    $('#toast').style.display = 'block';
    setTimeout(() => ($('#toast').style.display = 'none'), 4000);
  }
  // Feedback simpan spesifik seperti Android: sebut entitas + nominal/detail
  // agar pengurus tahu persis data apa yang tersimpan tanpa memeriksa tabel.
  function toastSukses(nama, detail = '') {
    toast('✓ ' + nama + ' berhasil disimpan' + (detail ? ' · ' + detail : ''));
  }
  function permitted(t) {
    return {
      finance_transactions: ['admin', 'bendahara'],
      finance_categories: ['admin', 'bendahara'],
      events: ['admin', 'takmir', 'editor'],
      announcements: ['admin', 'takmir', 'editor'],
      assets: ['admin', 'takmir'],
      memberships: ['admin'],
      mosques: ['admin'],
    }[t]?.includes(role);
  }
  async function api(path, opts = {}) {
    const r = await fetch(config.url + path, {
      ...opts,
      headers: {
        apikey: config.key,
        ...(session ? { Authorization: 'Bearer ' + session.access_token } : {}),
        'Content-Type': 'application/json',
        ...opts.headers,
      },
    });
    const raw = await r.text();
    let data;
    try {
      data = raw ? JSON.parse(raw) : null;
    } catch {
      throw Error('Layanan sedang tidak tersedia. Coba kembali nanti.');
    }
    if (r.status === 401 && !path.startsWith('/auth/')) {
      resetState();
      ensureModules();
      openLogin();
      $('#auth-error').textContent = 'Sesi Anda berakhir. Silakan masuk kembali.';
    }
    if (!r.ok) throw Error(data?.msg || data?.message || data?.error_description || 'Permintaan gagal');
    return data;
  }
  async function allRows(table, filter) {
    let all = [];
    for (let start = 0; ; start += 1000) {
      const rows = await api(
        `/rest/v1/${table}?${filter}&order=${table === 'memberships' ? 'user_id' : 'id'}.asc&limit=1000&offset=${start}`,
      );
      all.push(...rows);
      if (rows.length < 1000) return all;
    }
  }
  async function loadLive() {
    const own = await api(
      '/rest/v1/memberships?user_id=eq.' + encodeURIComponent(session.user.id) + '&select=*',
    );
    if (!own.length)
      throw Error(
        'Akun belum terdaftar sebagai pengurus masjid. Hubungi administrator masjid untuk mengaktifkan akses.',
      );
    let chosen = own.find((x) => x.mosque_id === mosque.id) || own[0];
    role = chosen.role;
    mosque = (await api('/rest/v1/mosques?id=eq.' + chosen.mosque_id + '&select=*'))[0];
    if (!mosque) throw Error('Masjid tidak ditemukan.');
    db = {};
    for (const t of [
      'events',
      'assets',
      'memberships',
      'finance_categories',
      'finance_transactions',
      'finance_audit',
    ]) {
      if (
        (t.startsWith('finance_') && !['admin', 'bendahara', 'takmir'].includes(role)) ||
        (t === 'finance_audit' && role === 'takmir')
      ) {
        db[t] = [];
        continue;
      }
      db[t] = await allRows(t, 'mosque_id=eq.' + mosque.id + '&select=*');
    }
    db.own = own;
    live = true;
  }
  function top(title, sub, action = '') {
    return `<div class="page-top"><div><h1>${title}</h1><p>${sub}</p></div>${action}</div>`;
  }
  function sums() {
    let income = 0,
      expense = 0;
    for (const t of db.finance_transactions) {
      if (t.kind === 'income') income += Number(t.amount);
      else expense += Number(t.amount);
    }
    return { income, expense, balance: income - expense };
  }
  function stat(label, value, sub, icon, cl = '') {
    // Nilai rupiah besar pada kartu statistik diringkas agar tidak patah;
    // nilai persisnya tetap tampil di awal sublabel.
    const persis = /^Rp\s?([\d.]+)$/.exec(String(value).trim()),
      nominal = persis ? Number(persis[1].replaceAll('.', '')) : 0;
    if (nominal >= 1e6) {
      sub = `${money(nominal)} · ${sub}`;
      value = moneyShort(nominal);
    }
    return `<div class="stat"><div class="stat-top">${label}<span class="stat-icon">${icon}</span></div><h3>${value}</h3><small class="${cl}">${sub}</small></div>`;
  }
  function eventRows(items) {
    return items.length
      ? items
          .map(
            (e) =>
              `<div class="event"><div class="event-day">${new Date(e.starts_at).getDate()}<small>${new Date(e.starts_at).toLocaleDateString('id-ID', { month: 'short' }).toUpperCase()}</small></div><div><h4>${esc(e.title)}</h4><p>${new Date(e.starts_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} · ${e.is_published ? 'Dipublikasikan' : 'Draf'}</p></div></div>`,
          )
          .join('')
      : '<div class="empty">Belum ada kegiatan mendatang.</div>';
  }
  function txTable(items, actions = false) {
    return `<div class="table-wrap"><table><thead><tr><th scope="col">TRANSAKSI</th><th scope="col">TANGGAL</th><th scope="col">JENIS</th><th scope="col">NOMINAL</th>${actions ? '<th scope="col"></th>' : ''}</tr></thead><tbody>${items.length ? items.map((t) => `<tr><td><strong>${esc(t.description || 'Transaksi')}</strong><small>${esc(db.finance_categories.find((c) => c.id === t.category_id)?.name || '')}</small></td><td>${date(t.occurred_on)}</td><td><span class="badge ${t.kind === 'expense' ? 'expense' : ''}">${t.kind === 'income' ? 'Pemasukan' : 'Pengeluaran'}</span></td><td class="${t.kind === 'income' ? 'positive' : 'negative'}">${t.kind === 'income' ? '+' : '−'} ${money(t.amount)}</td>${actions ? `<td>${permitted('finance_transactions') ? `<button class="link" data-edit="finance_transactions" data-id="${esc(t.id)}">Edit</button>` : ''}</td>` : ''}</tr>`).join('') : `<tr><td colspan="5" class="empty">Belum ada transaksi.</td></tr>`}</tbody></table></div>`;
  }
  function chart() {
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - 5 + i);
      const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      const rows = db.finance_transactions.filter((t) => t.occurred_on.startsWith(k));
      return {
        name: d.toLocaleDateString('id-ID', { month: 'short' }),
        inc: rows.filter((t) => t.kind === 'income').reduce((a, t) => a + Number(t.amount), 0),
        exp: rows.filter((t) => t.kind === 'expense').reduce((a, t) => a + Number(t.amount), 0),
      };
    });
    const max = Math.max(...months.flatMap((m) => [m.inc, m.exp]), 1);
    return `<div class="chart"><div class="ticks"><span>${money(max)}</span><span>${money(max / 2)}</span><span>Rp0</span></div><div class="bars">${months.map((m) => `<div class="bar-pair" title="${m.name}: masuk ${money(m.inc)}, keluar ${money(m.exp)}"><i style="height:${(m.inc / max) * 100}%"></i><i style="height:${(m.exp / max) * 100}%"></i><span>${m.name}</span></div>`).join('')}</div></div><div class="legend"><span>Pemasukan</span><span>Pengeluaran</span></div>`;
  }
  function dashboard() {
    const s = sums(),
      fin = ['admin', 'takmir', 'bendahara'].includes(role),
      ev = db.events
        .filter((e) => new Date(e.starts_at) >= new Date())
        .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    return (
      top(
        'Dashboard',
        'Assalamu’alaikum. Selamat datang di ruang kelola masjid.',
        `<div class="date">◷ &nbsp; ${date(new Date())}</div>`,
      ) +
      `<section class="hero"><div><div class="eyebrow">AMANAH DALAM SETIAP LANGKAH</div><h2>Masjid yang terkelola.<br>Jamaah yang berdaya.</h2><p>Satukan ikhtiar, wujudkan pengelolaan masjid yang lebih baik.</p></div><svg class="hero-art" viewBox="0 0 280 190" fill="none" aria-hidden="true"><path d="M30 190V85h15v105M28 85h19l-9-20-10 20M35 65V40M240 190V85h15v105M238 85h19l-9-20-10 20M245 65V40" stroke="#d2c394"/><path d="M72 190v-70h140v70M70 120h145C205 78 164 77 142 40c-22 37-61 38-72 80Z" fill="#b8bc8f" fill-opacity=".12" stroke="#c9c59a"/><path d="M115 190v-35c0-22 27-34 27-34s27 12 27 34v35M88 190v-30m106 30v-30M142 40V25" stroke="#c9c59a"/><path d="M147 10a9 9 0 1 0 8 13 10 10 0 0 1-8-13Z" fill="#c9c59a"/></svg></section><div class="stats">${stat('Saldo kas masjid', fin ? money(s.balance) : 'Terbatas', 'Akumulasi seluruh transaksi', '▣')}${stat('Total pemasukan', fin ? money(s.income) : 'Terbatas', 'Dana amanah yang diterima', '↙', 'positive')}${stat('Total pengeluaran', fin ? money(s.expense) : 'Terbatas', 'Untuk kemakmuran masjid', '↗')}${stat('Kegiatan mendatang', String(ev.length).padStart(2, '0'), 'Agenda yang telah dijadwalkan', '▦')}</div><div class="dashboard-grid"><div><section class="panel"><div class="panel-head"><div><h3>Ringkasan keuangan</h3><p>Arus kas masjid selama 6 bulan terakhir</p></div><button class="secondary" data-page="keuangan">Lihat detail ↗</button></div>${fin ? chart() : '<div class="empty">Akses keuangan khusus admin, takmir, dan bendahara.</div>'}</section><section class="panel"><div class="panel-head"><div><h3>Transaksi terbaru</h3><p>Catatan amanah yang selalu terjaga</p></div><button class="link" data-page="keuangan">Lihat semua →</button></div>${txTable([...db.finance_transactions].sort((a, b) => b.occurred_on.localeCompare(a.occurred_on)).slice(0, 4))}</section></div><div><section class="panel"><div class="panel-head"><div><h3>Agenda masjid</h3><p>Bersama dalam kebaikan</p></div><button class="link" data-page="kegiatan">Semua →</button></div>${eventRows(ev.slice(0, 3))}</section><section class="panel"><div class="panel-head"><h3>Akses cepat</h3></div><div class="quick"><button data-add="finance_transactions"><b>＋</b>Catat transaksi</button><button data-add="events"><b>▦</b>Buat kegiatan</button><button data-page="pengaturan"><b>⚙</b>Koneksi</button></div></section></div></div>`
    );
  }
  const mapping = {
    keuangan: 'finance_transactions',
    kegiatan: 'events',
    pengumuman: 'announcements',
    inventaris: 'assets',
    pengurus: 'memberships',
  };
  function actions(t, r) {
    return permitted(t)
      ? `<div class="action-buttons"><button class="secondary" data-edit="${t}" data-id="${esc(r.id || r.user_id)}">Edit</button>${!['finance_transactions', 'memberships'].includes(t) ? `<button class="link" data-delete="${t}" data-id="${esc(r.id)}">Hapus</button>` : ''}</div>`
      : '';
  }
  function listPage() {
    let t = mapping[page],
      name = page === 'keuangan' ? 'Keuangan' : menus.find((x) => x[0] === page)[1];
    if (page === 'keuangan' && !['admin', 'takmir', 'bendahara'].includes(role))
      return (
        top(name, 'Catatan keuangan masjid') +
        '<div class="panel empty">Peran Anda tidak memiliki akses keuangan.</div>'
      );
    if (page === 'pengurus' && role !== 'admin')
      return (
        top(name, 'Keanggotaan masjid') +
        '<div class="panel empty">Pengelolaan pengurus hanya tersedia untuk admin.</div>'
      );
    return (
      top(
        name,
        {
          keuangan: 'Catat dan pantau setiap amanah dengan transparan.',
          kegiatan: 'Rencanakan kegiatan, eratkan kebersamaan jamaah.',
          pengumuman: 'Sampaikan kabar dan informasi kepada jamaah.',
          inventaris: 'Jaga dan kelola fasilitas masjid dengan tertib.',
          pengurus: 'Kelola keanggotaan dan pembagian peran pengurus.',
        }[page],
        permitted(t)
          ? `<button class="primary" data-add="${t}">＋ Tambah ${page === 'keuangan' ? 'transaksi' : page}</button>`
          : '',
      ) +
      (page === 'keuangan'
        ? `<div class="stats">${stat('Saldo kas', money(sums().balance), 'Seluruh transaksi', '▣')}${stat('Pemasukan', money(sums().income), 'Seluruh transaksi', '↙')}${stat('Pengeluaran', money(sums().expense), 'Seluruh transaksi', '↗')}${stat('Jumlah transaksi', db[t].length, 'Tercatat dalam sistem', '≡')}</div>`
        : '') +
      `<section class="panel"><div class="toolbar"><input id="search" placeholder="Cari ${page}…" aria-label="Cari ${page}">${page === 'keuangan' ? `<select id="filter" aria-label="Jenis transaksi"><option value="">Semua jenis</option><option value="income">Pemasukan</option><option value="expense">Pengeluaran</option></select><button class="secondary" id="export">Unduh CSV</button>${permitted('finance_categories') ? '<button class="secondary" data-add="finance_categories">＋ Kategori</button>' : ''}` : ''}</div><div id="listing"></div></section>` +
      (page === 'keuangan'
        ? '<div class="note">Gunakan Edit untuk pembetulan atau Hapus untuk menghapus transaksi. Perubahan dan penghapusan database dicatat dalam audit.</div>'
        : '')
    );
  }
  function renderListing() {
    const t = mapping[page],
      q = ($('#search')?.value || '').toLowerCase(),
      kind = $('#filter')?.value;
    const items = db[t].filter(
      (r) =>
        [r.title, r.name, r.description, r.user_id, r.role].join(' ').toLowerCase().includes(q) &&
        (!kind || r.kind === kind),
    );
    const shown = items.slice(0, tableLimit('listing:' + page + ':' + q + ':' + (kind || '')));
    if (page === 'keuangan') {
      $('#listing').innerHTML =
        txTable(shown, true) + tablePager(items.length, shown.length, 'listing:' + page + ':' + q + ':' + (kind || ''));
      return;
    }
    if (page === 'inventaris' || page === 'pengurus') {
      $('#listing').innerHTML =
        `<div class="table-wrap"><table><thead><tr>${(page === 'inventaris' ? ['NAMA BARANG', 'JUMLAH', 'KONDISI', 'LOKASI', ''] : ['ID PENGGUNA', 'PERAN', '']).map((s) => `<th scope="col">${s}</th>`).join('')}</tr></thead><tbody>${shown.map((r) => `<tr>${(page === 'inventaris' ? [esc(r.name), r.quantity, `<span class="badge">${esc(r.condition.replace('_', ' '))}</span>`, esc(r.location || '—')] : [esc(r.user_id), `<span class="badge">${esc(r.role)}</span>`]).map((s) => `<td>${s}</td>`).join('')}<td>${actions(t, r)}</td></tr>`).join('') || '<tr><td class="empty" colspan="5">Belum ada data.</td></tr>'}</tbody></table></div>` +
        tablePager(items.length, shown.length, 'listing:' + page + ':' + q + ':' + (kind || ''));
      return;
    }
    $('#listing').innerHTML =
      `<div class="page-cards">${shown.map((r) => `<article class="content-card"><span class="badge ${r.is_published ? '' : 'expense'}">${r.is_published ? 'Dipublikasikan' : 'Draf'}</span><h3>${esc(r.title)}</h3><p>${esc(r.description || r.body)}</p><small>${date(r.starts_at || r.created_at)}</small>${actions(t, r)}</article>`).join('') || '<div class="empty">Belum ada data. Tambahkan catatan pertama Anda.</div>'}</div>` +
      tablePager(items.length, shown.length, 'listing:' + page + ':' + q + ':' + (kind || ''));
  }
  function settings() {
    return (
      top('Pengaturan', 'Kelola identitas masjid dan akun Anda.') +
      `<section class="panel settings-panel"><h3>Akun pengurus</h3><p>${esc(session?.user?.email)} · ${esc(role)}</p><button class="secondary" id="logout">Keluar dari akun</button></section>`
    );
  }
  function render() {
    document
      .querySelectorAll('nav button')
      .forEach((b) => b.classList.toggle('active', b.dataset.page === page));
    $('#breadcrumb').innerHTML =
      'Ruang kerja / <b>' + esc(menus.find((m) => m[0] === page)?.[1] || 'Pengaturan') + '</b>';
    $('#connection').textContent = live ? '● Terhubung' : '● Belum masuk';
    $('#user-label').textContent = live ? session.user.email : 'Pengurus';
    $('#role-label').textContent = live ? role : 'Silakan masuk';
    $('#mosque-name').textContent = mosque.name;
    $('#mosque-city').textContent = mosque.city || 'Ruang kelola masjid';
    $('#main').innerHTML = moduleTabs[page]
      ? renderModulePage()
      : page === 'laporan'
        ? renderReports()
        : page === 'dashboard'
          ? dashboard()
          : page === 'pengaturan'
            ? settings()
            : listPage();
    if ($('#listing')) renderListing();
    $('#search')?.addEventListener('input', debounce(renderListing));
    $('#filter')?.addEventListener('change', renderListing);
    $('#switch-mosque')?.addEventListener('change', async (e) => {
      const old = mosque;
      try {
        mosque = { id: e.target.value };
        await loadLive();
        render();
      } catch (err) {
        mosque = old;
        toast(err.message);
      }
    });
  }
  function input(name, label, value = '', type = 'text', attrs = '') {
    return `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${attrs}></label>`;
  }
  function select(name, label, values, value) {
    return `<label>${label}<select name="${name}">${values.map(([v, l]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  }
  function showForm(t, id) {
    if (!permitted(t)) {
      toast('Peran Anda tidak dapat menambah atau mengubah data ini.');
      return;
    }
    let r = t === 'mosques' ? mosque : db[t]?.find((r) => (r.id || r.user_id) === id) || {},
      html = '';
    $('#modal-title').textContent =
      (id ? 'Edit ' : 'Tambah ') +
      {
        events: 'kegiatan',
        announcements: 'pengumuman',
        assets: 'inventaris',
        memberships: 'pengurus',
        finance_transactions: 'transaksi',
        finance_categories: 'kategori',
        mosques: 'profil masjid',
      }[t];
    if (t === 'events' || t === 'announcements') {
      html =
        input('title', 'Judul', r.title || '', 'text', 'required minlength="3" maxlength="180"') +
        `<label>${t === 'events' ? 'Deskripsi' : 'Isi pengumuman'}<textarea name="${t === 'events' ? 'description' : 'body'}" rows="4">${esc(r.description || r.body || '')}</textarea></label>`;
      if (t === 'events')
        html +=
          input(
            'starts_at',
            'Mulai',
            r.starts_at ? localDateTime(r.starts_at) : '',
            'datetime-local',
            'required',
          ) +
          input('ends_at', 'Selesai (opsional)', r.ends_at ? localDateTime(r.ends_at) : '', 'datetime-local');
      html += `<label><input name="is_published" type="checkbox" ${r.is_published ? 'checked' : ''}> Publikasikan untuk jamaah</label>`;
    }
    if (t === 'assets')
      html =
        input('name', 'Nama barang', r.name || '', 'text', 'required minlength="2" maxlength="160"') +
        input('quantity', 'Jumlah', r.quantity ?? 1, 'number', 'required min="0" step="1"') +
        select(
          'condition',
          'Kondisi',
          [
            ['baik', 'Baik'],
            ['perlu_perbaikan', 'Perlu perbaikan'],
            ['rusak', 'Rusak'],
          ],
          r.condition,
        ) +
        input('location', 'Lokasi', r.location || '') +
        input('acquired_on', 'Tanggal perolehan', r.acquired_on || '', 'date');
    if (t === 'memberships')
      html =
        (id
          ? `<p>${esc(id)}</p>`
          : input('user_id', 'ID pengguna pengurus', '', 'text', 'required pattern="[0-9a-fA-F-]{36}"')) +
        select(
          'role',
          'Peran',
          ['admin', 'takmir', 'bendahara', 'editor', 'viewer'].map((x) => [x, x]),
          r.role || 'viewer',
        );
    if (t === 'finance_categories')
      html =
        input('name', 'Nama kategori', r.name || '', 'text', 'required minlength="2" maxlength="100"') +
        select(
          'kind',
          'Jenis',
          [
            ['income', 'Pemasukan'],
            ['expense', 'Pengeluaran'],
          ],
          'income',
        );
    if (t === 'finance_transactions') {
      html =
        select(
          'category_id',
          'Kategori',
          [
            ...db.finance_categories.map((c) => [
              c.id,
              c.name + ' · ' + (c.kind === 'income' ? 'Pemasukan' : 'Pengeluaran'),
            ]),
            ['__other', 'Lainnya · tulis manual'],
          ],
          r.category_id,
        ) +
        `<div id="custom-category" hidden>${input('custom_name', 'Nama kategori lainnya', '', 'text', 'minlength="2" maxlength="100"')}${select(
          'custom_kind',
          'Jenis transaksi',
          [
            ['income', 'Pemasukan'],
            ['expense', 'Pengeluaran'],
          ],
          'income',
        )}</div>` +
        input(
          'amount',
          'Nominal (Rp)',
          r.amount || '',
          'number',
          'required min="0.01" step="0.01" max="9999999999999999"',
        ) +
        input('description', 'Keterangan', r.description || '') +
        input('occurred_on', 'Tanggal', r.occurred_on || today, 'date', 'required');
    }
    if (t === 'mosques')
      html =
        input('name', 'Nama masjid', r.name, 'text', 'required minlength="2" maxlength="150"') +
        input('address', 'Alamat', r.address || '') +
        input('city', 'Kota', r.city || '') +
        input('phone', 'Telepon', r.phone || '');
    $('#form').innerHTML =
      html +
      '<p class="error-text" id="form-error" role="alert"></p><button class="primary" type="submit">Simpan ' +
      'data' +
      '</button>';
    $('#modal').showModal();
    if (t === 'finance_transactions') {
      const f = $('#form'),
        toggle = () => {
          const yes = f.elements.category_id.value === '__other';
          $('#custom-category').hidden = !yes;
          f.elements.custom_name.disabled = !yes;
          f.elements.custom_kind.disabled = !yes;
          f.elements.custom_name.required = yes;
        };
      f.elements.category_id.onchange = toggle;
      toggle();
    }
    $('#form').onsubmit = async (e) => {
      e.preventDefault();
      const b = e.target.querySelector('button[type=submit]');
      b.disabled = true;
      try {
        const data = Object.fromEntries(new FormData(e.target));
        if (t === 'events' || t === 'announcements')
          data.is_published = e.target.elements.is_published.checked;
        if (t === 'events') {
          data.starts_at = new Date(data.starts_at).toISOString();
          data.ends_at = data.ends_at ? new Date(data.ends_at).toISOString() : null;
          if (data.ends_at && data.ends_at < data.starts_at)
            throw Error('Waktu selesai harus setelah waktu mulai.');
        }
        if (t === 'assets') {
          data.quantity = Number(data.quantity);
          data.acquired_on = data.acquired_on || null;
        }
        if (t === 'finance_transactions') {
          data.amount = Number(data.amount);
          if (data.category_id === '__other') {
            const name = data.custom_name.trim(),
              kind = data.custom_kind;
            if (name.length < 2) throw Error('Nama kategori minimal 2 karakter.');
            let cat = db.finance_categories.find(
              (c) => c.name.toLowerCase() === name.toLowerCase() && c.kind === kind,
            );
            if (!cat) {
              await save('finance_categories', null, { name, kind });
              cat = db.finance_categories.find((c) => c.name === name && c.kind === kind);
            }
            if (!cat) throw Error('Kategori belum tersedia. Coba lagi.');
            data.category_id = cat.id;
          }
          delete data.custom_name;
          delete data.custom_kind;
          data.kind = db.finance_categories.find((c) => c.id === data.category_id).kind;
        }
        if (t === 'memberships' && id === session?.user.id && data.role !== 'admin')
          throw Error('Perubahan peran admin sendiri tidak tersedia untuk mencegah kehilangan akses.');
        await save(t, id, data);
        $('#modal').close();
        render();
        toastSukses(
          {
            events: 'Kegiatan',
            announcements: 'Pengumuman',
            assets: 'Inventaris',
            memberships: 'Pengurus',
            finance_transactions:
              'Transaksi kas ' + (data.kind === 'income' ? 'pemasukan' : 'pengeluaran'),
            finance_categories: 'Kategori kas',
            mosques: 'Profil masjid',
          }[t] || 'Data',
          t === 'finance_transactions'
            ? money(data.amount) + (data.description ? ' · ' + data.description : '')
            : t === 'assets'
              ? data.name + ' · ' + data.quantity + ' unit'
              : data.title || data.name || data.role || '',
        );
      } catch (err) {
        $('#form-error').textContent = err.message;
      } finally {
        b.disabled = false;
      }
    };
  }
  function localDateTime(s) {
    const d = new Date(s);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  }
  async function save(t, id, data) {
    if (live) {
      const filter =
        t === 'memberships'
          ? `user_id=eq.${id}&mosque_id=eq.${mosque.id}`
          : `id=eq.${id}${t === 'mosques' ? '' : '&mosque_id=eq.' + mosque.id}`;
      const payload = id ? data : { ...data, mosque_id: mosque.id };
      const rows = await api('/rest/v1/' + t + (id ? '?' + filter : ''), {
        method: id ? 'PATCH' : 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(payload),
      });
      if (!rows?.length) throw Error('Tidak ada data berubah. Periksa izin akun.');
      await loadLive();
    } else {
      throw Error('Silakan masuk terlebih dahulu.');
    }
  }

  document.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.page) {
      page = b.dataset.page;
      render();
      window.scrollTo(0, 0);
    }
    if (b.dataset.add) showForm(b.dataset.add);
    if (b.dataset.edit) showForm(b.dataset.edit, b.dataset.id);
    if (b.dataset.delete) {
      const t = b.dataset.delete,
        id = b.dataset.id;
      if (!permitted(t)) return;
      if (!confirm('Hapus data ini? Tindakan ini tidak dapat dibatalkan.')) return;
      try {
        if (live) {
          const rows = await api('/rest/v1/' + t + '?id=eq.' + id + '&mosque_id=eq.' + mosque.id, {
            method: 'DELETE',
            headers: { Prefer: 'return=representation' },
          });
          if (!rows?.length) throw Error('Data tidak terhapus. Periksa izin akun.');
          await loadLive();
        } else {
          throw Error('Silakan masuk terlebih dahulu.');
        }
        render();
        toast('✓ Data berhasil dihapus');
      } catch (err) {
        toast(err.message);
      }
    }
  });
  $('#close-modal').onclick = () => $('#modal').close();

  
