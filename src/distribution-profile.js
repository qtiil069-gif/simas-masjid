  // Shared letterhead, distribution import and permission-scoped record deletion.
  const newCoupon = (y) => 'Q-' + y + '-' + crypto.randomUUID();
  zakatHeaders.qurban_distribution = [
    'Tahun Kegiatan',
    'Nama Penerima',
    'Nama RT',
    'Dusun RW/RT',
    'Berat (kg)',
  ];
  const oldTemplate = downloadZakatTemplate;
  downloadZakatTemplate = () => {
    if (section !== 'qurban_distribution') return oldTemplate();
    downloadBlob(
      SimasExport.xlsx([
        { name: 'Data', rows: [zakatHeaders.qurban_distribution] },
        {
          name: 'Petunjuk',
          rows: [
            ['Kolom', 'Ketentuan'],
            ['Tahun Kegiatan', 'Bilangan bulat 2000–2200'],
            ['Nama Penerima', 'Wajib; minimal 2 karakter'],
            ['Nama RT', 'Wajib'],
            ['Dusun RW/RT', 'Wajib; contoh Dusun Krajan RW 02/RT 01'],
            ['Berat (kg)', 'Angka positif, maksimal 3 desimal; tanpa pemisah ribuan'],
            [
              'Impor',
              'Isi sheet Data mulai baris 2. Maksimal 1000 baris / 2 MB. Nomor distribusi otomatis. Tidak mengubah data lama.',
            ],
          ],
        },
      ]),
      'Template-Distribusi-Qurban.xlsx',
    );
  };
  const oldParser = parseZakatRows;
  parseZakatRows = (matrix, t) => {
    if (t !== 'qurban_distribution') return oldParser(matrix, t);
    const errors = [],
      records = [],
      seen = new Set(),
      str = (v) => String(v ?? '').trim();
    if (JSON.stringify((matrix[0] || []).map(str)) !== JSON.stringify(zakatHeaders[t]))
      return { records, errors: ['Judul kolom tidak sesuai. Gunakan template Distribusi.'] };
    if (matrix.length > 1001) return { records, errors: ['Maksimal 1000 baris per impor.'] };
    matrix.slice(1).forEach((a, i) => {
      if (a.every((v) => !str(v))) return;
      try {
        const d = {
          year: Number(a[0]),
          recipient: str(a[1]),
          rt_name: str(a[2]),
          address: str(a[3]),
          weight_kg: Number(a[4]),
        };
        if (a.slice(5).some((v) => str(v))) throw Error('Ada kolom tambahan.');
        if (!Number.isInteger(d.year) || d.year < 2000 || d.year > 2200) throw Error('Tahun tidak valid.');
        if (
          d.recipient.length < 2 ||
          d.recipient.length > 150 ||
          !d.rt_name ||
          d.rt_name.length > 100 ||
          !d.address ||
          d.address.length > 500
        )
          throw Error('Lengkapi nama penerima, nama RT, dan Dusun RW/RT sesuai batas panjang.');
        if (!/^\d+(\.\d{1,3})?$/.test(str(a[4])) || !(d.weight_kg > 0) || d.weight_kg > 999999999)
          throw Error('Berat harus positif, maksimal 3 desimal.');
        const key = [d.year, d.recipient, d.rt_name, d.address].join('|').toLowerCase();
        if (
          seen.has(key) ||
          db.qurban_distribution.some(
            (r) => [r.year, r.recipient, r.rt_name || '', r.address || ''].join('|').toLowerCase() === key,
          )
        )
          throw Error('Penerima dengan alamat yang sama sudah tercatat pada tahun ini.');
        seen.add(key);
        records.push({ ...d, coupon: newCoupon(d.year) });
      } catch (err) {
        errors.push('Baris ' + (i + 2) + ': ' + err.message);
      }
    });
    if (!records.length && !errors.length) errors.push('Sheet Data belum berisi data.');
    return { records, errors };
  };
  const logoSafe = (value) =>
    typeof value === 'string' &&
    value.length <= 300000 &&
    /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(value)
      ? value
      : '';
  function letterheadHTML() {
    const logo = logoSafe(mosque.logo_data_url);
    return `<div class="report-letterhead">${logo ? `<img src="${logo}" alt="Logo masjid">` : ''}<div><h1>${esc(mosque.name)}</h1><p>${esc(mosque.address || '')}${mosque.city ? ' · ' + esc(mosque.city) : ''}</p>${mosque.phone ? `<p>Tel. ${esc(mosque.phone)}</p>` : ''}</div></div>`;
  }
  function letterheadRows(title) {
    return [[mosque.name], [mosque.address || ''], [mosque.city || ''], [title], ['Data masjid'], []];
  }
  printDocument = async (title, body) => {
    let area = $('#print-area');
    if (!area) {
      area = document.createElement('section');
      area.id = 'print-area';
      document.body.appendChild(area);
    }
    area.innerHTML =
      letterheadHTML() +
      `<h2>${esc(title)}</h2>${['zakat', 'qurban', 'laporan'].includes(page) ? `<p>Tahun rekap: ${season}</p>` : ''}<p>${'Data masjid'}</p>${body}<p class="print-foot">Dicetak ${new Date().toLocaleString('id-ID')} · SIMAS</p>`;
    await Promise.all([...area.querySelectorAll('img')].map((img) => img.decode().catch(() => {})));
    window.print();
  };
  exportModule = (t, matrix) => {
    if (!allowedModule() || moduleError) return toast('Laporan belum tersedia.');
    const title = (tableNames[t] || 'Rekap Zakat Fitrah & Mal') + ' · ' + season;
    const sheets = [{ name: 'Data', rows: [...letterheadRows(title), ...numberedExportMatrix(matrix)] }];
    if (t === 'summary') {
      const v = totals();
      sheets.push({
        name: 'Kas Qurban',
        rows: [
          ...letterheadRows('Kas Qurban · ' + season),
          ['Pemasukan', v.qIn],
          ['Pengeluaran', v.qOut],
          ['Saldo', v.qIn - v.qOut],
          ['Distribusi diambil', v.collected],
          ['Total distribusi', v.coupons],
          ['Daging tersalurkan (kg)', v.kg],
        ],
      });
    }
    downloadBlob(SimasExport.xlsx(sheets), 'SIMAS-' + t + '-' + season + '.xlsx');
    toast('✓ Laporan Excel diunduh');
  };
  function coreReport() {
    const t = mapping[page],
      q = ($('#search')?.value || '').toLowerCase(),
      kind = $('#filter')?.value;
    let rows = (db[t] || []).filter(
      (r) =>
        [r.title, r.name, r.description, r.user_id, r.role].join(' ').toLowerCase().includes(q) &&
        (!kind || r.kind === kind),
    );
    if (t === 'events')
      rows = rows.filter(
        (r) =>
          calendarFilter === 'all' || (calendarFilter === 'published' ? r.is_published : !r.is_published),
      );
    const data = {
      finance_transactions: () => [
        ['Tanggal', 'Kategori', 'Keterangan', 'Jenis', 'Nominal (Rp)'],
        ...rows.map((r) => [
          r.occurred_on,
          db.finance_categories.find((c) => c.id === r.category_id)?.name || '',
          r.description,
          r.kind === 'income' ? 'Pemasukan' : 'Pengeluaran',
          Number(r.amount),
        ]),
      ],
      events: () => [
        ['Kegiatan', 'Deskripsi', 'Mulai', 'Selesai', 'Status'],
        ...rows.map((r) => [
          r.title,
          r.description,
          date(r.starts_at),
          r.ends_at ? date(r.ends_at) : '',
          r.is_published ? 'Dipublikasikan' : 'Draf',
        ]),
      ],
      assets: () => [
        ['Nama barang', 'Jumlah', 'Kondisi', 'Lokasi'],
        ...rows.map((r) => [r.name, r.quantity, r.condition, r.location]),
      ],
      memberships: () => [['ID pengguna', 'Peran'], ...rows.map((r) => [r.user_id, r.role])],
    };
    return data[t]?.() || [['Data']];
  }
  function chooseCoreExport() {
    const title = menus.find((m) => m[0] === page)?.[1] || 'Laporan',
      matrix = coreReport();
    uiDialog(
      'Ekspor ' + title,
      '<p>Data mengikuti pencarian/filter yang aktif. Kop memakai identitas masjid dari Pengaturan.</p><div class="quick-grid"><button id="core-xlsx">Excel (.xlsx)</button><button id="core-pdf">PDF · Cetak / Simpan</button></div>',
    );
    $('#core-xlsx').onclick = () => {
      downloadBlob(
        SimasExport.xlsx([
          { name: 'Laporan', rows: [...letterheadRows(title), ...numberedExportMatrix(matrix)] },
        ]),
        'SIMAS-' + title + '.xlsx',
      );
      $('#ui-dialog').close();
    };
    $('#core-pdf').onclick = () => {
      $('#ui-dialog').close();
      printDocument(title, plainTable(matrix));
    };
  }
  const deletable = [
    'finance_transactions',
    'finance_categories',
    'events',
    'assets',
    'memberships',
    ...extraTables,
  ];
  function deleteButton(t, id) {
    return `<button class="link danger" data-remove="${t}" data-id="${esc(id)}">Hapus</button>`;
  }
  function deletionProblem(t, id) {
    if (t === 'memberships') {
      const r = db.memberships.find((r) => r.user_id === id);
      if (id === session?.user.id) return 'Keanggotaan akun sendiri tidak dapat dihapus.';
      if (r?.role === 'admin' && db.memberships.filter((r) => r.role === 'admin').length <= 1)
        return 'Admin terakhir tidak dapat dihapus.';
    }
    const refs = {
      finance_categories: [['finance_transactions', 'category_id']],
      zakat_people: [['zakat_entries', 'party_id']],
      qurban_people: [
        ['qurban_shares', 'person_id'],
        ['qurban_cash', 'person_id'],
      ],
      qurban_animals: [['qurban_shares', 'animal_id']],
    };
    if ((refs[t] || []).some(([table, key]) => (db[table] || []).some((r) => r[key] === id)))
      return 'Data masih digunakan catatan lain. Hapus atau koreksi catatan terkait terlebih dahulu.';
    return '';
  }
  async function removeRecord(t, id) {
    if (!permitted(t) || !deletable.includes(t)) throw Error('Akses ditolak.');
    const problem = deletionProblem(t, id);
    if (problem) throw Error(problem);
    if (live) {
      const key = t === 'memberships' ? 'user_id' : 'id';
      const rows = await api(
        '/rest/v1/' + t + '?' + key + '=eq.' + encodeURIComponent(id) + '&mosque_id=eq.' + mosque.id,
        { method: 'DELETE', headers: { Prefer: 'return=representation' } },
      );
      if (!rows?.length) throw Error('Data tidak terhapus. Periksa akses atau muat ulang.');
      await loadLive();
    } else {
      throw Error('Silakan masuk terlebih dahulu.');
    }
  }
  function confirmDelete(t, id) {
    if (!permitted(t)) return;
    const r = db[t]?.find((r) => (r.id || r.user_id) === id);
    if (!r) return toast('Data otomatis mengikuti sumber Shohibul Qurban.');
    const problem = deletionProblem(t, id);
    if (problem) return toast(problem);
    uiDialog(
      'Hapus data?',
      `<p>Hapus <strong>${esc(r.full_name || r.recipient || r.title || r.name || r.description || r.user_id || 'catatan ini')}</strong>?</p><p>Penghapusan permanen. Rekap terkait akan dihitung ulang. ${t === 'qurban_people' && r.qurban_category ? 'Kelompok hewan, pembagian peserta, dan penerimaan otomatis peserta ini juga diperbarui.' : ''}</p><p id="delete-error" class="error-text" role="alert"></p><div class="action-buttons"><button id="cancel-delete" class="secondary">Batal</button><button id="confirm-delete" class="primary danger">Ya, hapus</button></div>`,
    );
    $('#cancel-delete').onclick = () => $('#ui-dialog').close();
    $('#confirm-delete').onclick = async () => {
      const b = $('#confirm-delete');
      b.disabled = true;
      try {
        await removeRecord(t, id);
        $('#ui-dialog').close();
        render();
        toast('✓ Data berhasil dihapus');
      } catch (err) {
        $('#delete-error').textContent = /foreign key|violates.*constraint/i.test(err.message)
          ? 'Data masih digunakan catatan lain. Hapus catatan terkait terlebih dahulu.'
          : err.message;
        b.disabled = false;
      }
    };
  }
  document.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const t = b.dataset.remove || b.dataset.delete;
      if (t) {
        e.preventDefault();
        e.stopImmediatePropagation();
        confirmDelete(t, b.dataset.id);
      }
    },
    true,
  );
  const oldShowForm = showForm;
  showForm = (t, id) => {
    oldShowForm(t, id);
    if (t === 'finance_categories' && id && $('#modal').open) {
      $('#form').elements.kind.value = db[t].find((r) => r.id === id)?.kind || 'income';
      $('#form').elements.kind.disabled = true;
    }
  };
  const profileSettings = settings;
  settings = () =>
    profileSettings() +
    `<section class="panel settings-panel"><h3>Identitas & kop surat masjid</h3><p>Nama dan alamat digunakan pada semua laporan Excel dan PDF. Logo menggantikan logo SIMAS di kiri atas, serta ditampilkan pada identitas masjid dan kop PDF.</p>${letterheadHTML()}${permitted('mosques') ? `<form id="profile-form">${input('name', 'Nama masjid', mosque.name, 'text', 'required minlength="2" maxlength="150"')}${input('address', 'Alamat masjid', mosque.address || '', 'text', 'required maxlength="500"')}${input('city', 'Kota / kabupaten', mosque.city || '', 'text', 'maxlength="150"')}${input('phone', 'Telepon', mosque.phone || '', 'text', 'maxlength="40"')}<label>Ikon / logo masjid (PNG, JPG, WebP; maksimal 200 KB)<input id="mosque-logo-file" type="file" accept="image/png,image/jpeg,image/webp"></label><div id="logo-preview">${logoSafe(mosque.logo_data_url) ? `<img class="logo-preview" src="${logoSafe(mosque.logo_data_url)}" alt="Logo masjid">` : ''}</div><label><input type="checkbox" name="remove_logo"> Gunakan ikon bawaan</label><p id="profile-error" class="error-text" role="alert"></p><button class="primary" type="submit">Simpan identitas masjid</button></form>` : '<p>Hanya admin dapat mengubah identitas masjid.</p>'}</section>`;
  function bindProfile() {
    const f = $('#profile-form');
    if (!f) return;
    let logo = mosque.logo_data_url || '',
      pending = false,
      valid = true;
    $('#mosque-logo-file').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      pending = true;
      valid = false;
      $('#profile-error').textContent = '';
      try {
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 200 * 1024)
          throw Error('Gunakan PNG, JPG, atau WebP maksimal 200 KB.');
        const data = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(Error('Berkas gagal dibaca.'));
          reader.readAsDataURL(file);
        });
        if (!logoSafe(data)) throw Error('Format logo tidak valid.');
        const img = new Image();
        img.src = data;
        await img.decode();
        logo = data;
        valid = true;
        $('#logo-preview').innerHTML = `<img class="logo-preview" src="${data}" alt="Pratinjau logo">`;
      } catch (err) {
        $('#profile-error').textContent = err.message;
      } finally {
        pending = false;
      }
    };
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (pending || (!valid && !f.elements.remove_logo.checked)) {
        toast('Tunggu logo selesai dibaca atau pilih berkas yang valid.');
        return;
      }
      const b = f.querySelector('[type=submit]');
      b.disabled = true;
      try {
        const d = Object.fromEntries(new FormData(f));
        delete d.remove_logo;
        for (const k of Object.keys(d)) d[k] = d[k].trim();
        if (d.name.length < 2 || !d.address) throw Error('Lengkapi nama dan alamat masjid.');
        d.logo_data_url = f.elements.remove_logo.checked ? null : logo || null;
        await save('mosques', mosque.id, d);
        render();
        toast('✓ Identitas dan kop surat diperbarui');
      } catch (err) {
        $('#profile-error').textContent = err.message;
      } finally {
        b.disabled = false;
      }
    };
  }
  function decorateDeletes() {
    document.querySelectorAll('[data-edit],[data-module-edit]').forEach((b) => {
      const t = b.dataset.edit || b.dataset.moduleEdit;
      if (
        deletable.includes(t) &&
        permitted(t) &&
        !b.parentElement.querySelector('[data-delete],[data-remove]')
      )
        b.insertAdjacentHTML('afterend', deleteButton(t, b.dataset.id));
    });
  }
  const defaultBrandIcon = $('.brand-icon').innerHTML;
  function renderMosqueIdentity() {
    const logo = logoSafe(mosque.logo_data_url),
      brand = $('#home-link'),
      icon = brand.querySelector('.brand-icon');
    brand.classList.toggle('has-mosque-logo', !!logo);
    brand.setAttribute('aria-label', mosque.name + ' — Beranda');
    brand.title = mosque.name;
    icon.innerHTML = logo ? `<img src="${logo}" alt="Logo ${esc(mosque.name)}">` : defaultBrandIcon;
    const chip = $('.workspace-chip');
    $('#mosque-name').textContent = mosque.name;
    $('#mosque-name').title = mosque.name;
    $('#mosque-city').textContent = mosque.address || mosque.city || '';
    chip.title = [mosque.name, mosque.address || mosque.city].filter(Boolean).join(' · ');
    $('.workspace-symbol').innerHTML = logo ? `<img src="${logo}" alt="">` : '<svg class="mosque-icon " viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M27.2 2.6a4.2 4.2 0 1 0 2.9 6.4A5.2 5.2 0 0 1 27.2 2.6Z" fill="currentColor" stroke="none"/><path d="M24 9v3"/><path d="M13.5 25c0-6.5 6.2-8.6 10.5-13.5C28.3 16.4 34.5 18.5 34.5 25Z"/><path d="M24 11.5c-3.2 4.2-5 8-5 13.5M24 11.5c3.2 4.2 5 8 5 13.5"/><path d="M12 25h24M14 28.5h20"/><path d="M12 43V28.5h24V43"/><path d="M19.5 43v-7.5a4.5 4.5 0 0 1 9 0V43"/><path d="M24 32.2a1.6 1.6 0 1 0 1.1 2.4A2 2 0 0 1 24 32.2Z" fill="currentColor" stroke="none"/><path d="M15.8 39v-4.2a1.7 1.7 0 0 1 3.4 0V39M28.8 39v-4.2a1.7 1.7 0 0 1 3.4 0V39"/><path d="M5 43V20h5v23M4 20h7M5.2 20c0-3.4 1.6-4.6 2.3-7 .7 2.4 2.3 3.6 2.3 7"/><path d="M7.5 13V9.5M8.6 7.6a1.7 1.7 0 1 0 1.2 2.6A2.1 2.1 0 0 1 8.6 7.6Z" fill="currentColor" stroke="none"/><path d="M6.4 27v-2.6a1.1 1.1 0 0 1 2.2 0V27M4.6 31h5.8"/><path d="M38 43V20h5v23M37 20h7M38.2 20c0-3.4 1.6-4.6 2.3-7 .7 2.4 2.3 3.6 2.3 7"/><path d="M40.5 13V9.5M41.6 7.6a1.7 1.7 0 1 0 1.2 2.6A2.1 2.1 0 0 1 41.6 7.6Z" fill="currentColor" stroke="none"/><path d="M39.4 27v-2.6a1.1 1.1 0 0 1 2.2 0V27M37.6 31h5.8"/><path d="M3 43h42M5.5 46h37"/></svg>';
  }
  const profileRender = render;
  render = () => {
    profileRender();
    renderMosqueIdentity();
    bindProfile();
    if (page === 'keuangan' && permitted('finance_categories')) {
      const panel = document.createElement('section');
      panel.className = 'panel';
      panel.innerHTML =
        '<div class="panel-head"><h3>Kategori keuangan</h3></div>' +
        plainTable(
          [
            ['Nama kategori', 'Jenis'],
            ...db.finance_categories.map((c) => [c.name, c.kind === 'income' ? 'Pemasukan' : 'Pengeluaran']),
          ],
          db.finance_categories.map((c) => actions('finance_categories', c)),
        );
      $('#main').appendChild(panel);
    }
    decorateDeletes();
    if (
      mapping[page] &&
      page !== 'pengumuman' &&
      (page !== 'pengurus' || role === 'admin') &&
      (page !== 'keuangan' || ['admin', 'takmir', 'bendahara'].includes(role))
    ) {
      const existing = $('#export');
      if (existing) {
        existing.textContent = 'Ekspor ▾';
        existing.onclick = chooseCoreExport;
      } else {
        $('.page-top')?.insertAdjacentHTML(
          'beforeend',
          '<button id="core-report" class="secondary">Ekspor ▾</button>',
        );
        $('#core-report')?.addEventListener('click', chooseCoreExport);
      }
    }
    if (['inventaris', 'pengurus'].includes(page)) {
      const add = $('.page-top [data-add]'),
        exp = $('#core-report');
      if (exp) {
        const group = document.createElement('div');
        group.className = 'page-actions';
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', 'Aksi ' + page);
        exp.before(group);
        group.append(exp);
        if (add) group.append(add);
      }
    }
  };
  const listingWithDelete = renderListing;
  renderListing = () => {
    listingWithDelete();
    decorateDeletes();
  };
  const moduleWithDelete = moduleTable;
  moduleTable = () => {
    moduleWithDelete();
    decorateDeletes();
  };
  const oldOpenEvent = openEvent;
  openEvent = (id) => {
    oldOpenEvent(id);
    const edit = $('[data-ui-event-edit]');
    if (edit && permitted('events')) edit.insertAdjacentHTML('afterend', deleteButton('events', id));
  };

  
