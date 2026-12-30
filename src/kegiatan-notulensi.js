  // Kegiatan jangka panjang & jangka pendek (bulanan, mingguan) + Notulensi Rapat.
  extraTables.push('meeting_minutes');
  menus.splice(3, 0, ['notulensi', 'Notulensi Rapat']);
  paintNav();
  Object.assign(tableNames, { meeting_minutes: 'Notulensi Rapat' });
  moduleTabs.notulensi = ['meeting_minutes'];
  ensureModules();

  const horizonLabels = {
    jangka_panjang: 'Jangka Panjang',
    bulanan: 'Jangka Pendek · Bulanan',
    mingguan: 'Jangka Pendek · Mingguan',
  };
  const statusLabels = { rencana: 'Rencana', berlangsung: 'Berlangsung', selesai: 'Selesai' };
  let horizonFilter = '';
  // Takmir read-only di notulensi (keputusan Lei 30/12/2026); tulis hanya admin+bendahara.
  const canEditMinutes = () => ['admin', 'bendahara'].includes(role) && !moduleError;
  const minutesRows = () =>
    [...(db.meeting_minutes || [])].sort((a, b) =>
      String(b.meeting_date).localeCompare(String(a.meeting_date)),
    );

  // Izin hapus notulensi mengikuti peran pengurus rapat.
  const minutesPermitted = permitted;
  permitted = (t) => (t === 'meeting_minutes' ? canEditMinutes() : minutesPermitted(t));

  // --- Kegiatan: form tambah/edit dilengkapi jenis, status, penanggung jawab ---
  const kegiatanShowForm = showForm;
  showForm = (t, id) => {
    kegiatanShowForm(t, id);
    if (t !== 'events' || !permitted('events')) return;
    const r = db.events.find((x) => x.id === id) || {};
    const f = $('#form');
    const extra =
      select('horizon', 'Jenis kegiatan', Object.entries(horizonLabels), r.horizon || 'mingguan') +
      select('status', 'Status', Object.entries(statusLabels), r.status || 'rencana') +
      input(
        'repeat_pattern',
        'Pola berulang (mis. Setiap Jumat / Tanggal 1 tiap bulan)',
        r.repeat_pattern || '',
        'text',
        'maxlength="150"',
      ) +
      input('person_in_charge', 'Penanggung jawab', r.person_in_charge || '', 'text', 'maxlength="150"') +
      input('location', 'Lokasi', r.location || '', 'text', 'maxlength="250"') +
      input('target', 'Target kegiatan', r.target || '', 'text', 'maxlength="500"');
    f.querySelector('button[type=submit]').insertAdjacentHTML('beforebegin', extra);
  };

  // Kalender & daftar kegiatan mengikuti filter jenis.
  const kegiatanEventsForDay = eventsForDay;
  eventsForDay = (d) =>
    kegiatanEventsForDay(d).filter((e) => !horizonFilter || (e.horizon || 'mingguan') === horizonFilter);
  const kegiatanRenderListing = renderListing;
  renderListing = () => {
    kegiatanRenderListing();
    if (page !== 'kegiatan' || !horizonFilter) return;
    const q = ($('#search')?.value || '').toLowerCase();
    const items = db.events.filter(
      (r) =>
        (r.horizon || 'mingguan') === horizonFilter &&
        [r.title, r.description, r.person_in_charge, r.location].join(' ').toLowerCase().includes(q),
    );
    $('#listing').innerHTML =
      `<div class="page-cards">${items.map((r) => `<article class="content-card"><span class="badge ${r.is_published ? '' : 'expense'}">${r.is_published ? 'Dipublikasikan' : 'Draf'}</span> <span class="badge">${esc(horizonLabels[r.horizon || 'mingguan'])}</span> <span class="badge">${esc(statusLabels[r.status || 'rencana'])}</span><h3>${esc(r.title)}</h3><p>${esc(r.description || '')}</p><small>${date(r.starts_at)}${r.person_in_charge ? ' · PJ: ' + esc(r.person_in_charge) : ''}${r.repeat_pattern ? ' · ' + esc(r.repeat_pattern) : ''}</small>${actions('events', r)}</article>`).join('') || '<div class="empty">Belum ada kegiatan jenis ini.</div>'}</div>`;
  };

  // Detail kegiatan menampilkan jenis, status, PJ, lokasi, target.
  const kegiatanOpenEvent = openEvent;
  openEvent = (id) => {
    kegiatanOpenEvent(id);
    const e = db.events.find((r) => r.id === id);
    if (!e || !$('#ui-dialog-body')) return;
    $('#ui-dialog-body').insertAdjacentHTML(
      'beforeend',
      `<p><span class="badge">${esc(horizonLabels[e.horizon || 'mingguan'])}</span> <span class="badge">${esc(statusLabels[e.status || 'rencana'])}</span></p>` +
        (e.repeat_pattern ? `<p><strong>Pola berulang:</strong> ${esc(e.repeat_pattern)}</p>` : '') +
        (e.person_in_charge ? `<p><strong>Penanggung jawab:</strong> ${esc(e.person_in_charge)}</p>` : '') +
        (e.location ? `<p><strong>Lokasi:</strong> ${esc(e.location)}</p>` : '') +
        (e.target ? `<p><strong>Target:</strong> ${esc(e.target)}</p>` : ''),
    );
  };

  // --- Notulensi Rapat ---
  const minutesReportRows = reportRows;
  reportRows = (t, rows) => {
    if (t !== 'meeting_minutes') return minutesReportRows(t, rows);
    rows = rows || minutesRows();
    return [
      [
        'Tanggal',
        'Judul rapat',
        'Pimpinan',
        'Peserta',
        'Agenda',
        'Hasil pembahasan',
        'Keputusan',
        'Tindak lanjut',
      ],
      ...rows.map((r) => [
        r.meeting_date,
        r.title,
        r.leader,
        r.attendees,
        r.agenda,
        r.discussion,
        r.decisions,
        r.follow_up,
      ]),
    ];
  };

  const minutesModulePage = renderModulePage;
  renderModulePage = () => {
    if (page !== 'notulensi') return minutesModulePage();
    const rows = minutesRows();
    const year = new Date().getFullYear();
    return (
      top('Notulensi Rapat', 'Arsip hasil rapat ta’mir: agenda, keputusan, dan tindak lanjut.', '') +
      statusBar() +
      moduleBanner() +
      (!allowedModule()
        ? '<div class="panel empty">Notulensi rapat hanya dapat diakses oleh admin, bendahara, dan takmir.</div>'
        : `<div class="stats">${stat('Total notulensi', rows.length, 'Seluruh arsip rapat', '▤')}${stat('Rapat tahun ' + year, rows.filter((r) => String(r.meeting_date).startsWith(String(year))).length, 'Tercatat tahun ini', '▦')}${stat('Ada tindak lanjut', rows.filter((r) => (r.follow_up || '').trim()).length, 'Notulensi dengan tindak lanjut', '✓')}</div>` +
          `<section class="panel"><div class="panel-head"><div><h3>Daftar Notulensi Rapat</h3><p>Terbaru di atas${canEditMinutes() ? ' · klik Edit untuk koreksi' : ' · akses baca untuk takmir'}</p></div>${canEditMinutes() ? '<button class="primary" id="minutes-add">＋ Tambah notulensi</button>' : ''}</div>` +
          `<div class="toolbar"><input id="module-search" aria-label="Cari notulensi" placeholder="Cari judul, pimpinan, peserta, keputusan…"><button class="secondary" id="module-xlsx">Ekspor ▾</button><button class="secondary" id="minutes-template">↓ Unduh Template</button>${canEditMinutes() ? '<button class="secondary" id="minutes-import">↑ Impor Excel</button>' : ''}</div><div id="module-list"></div></section>` +
          '<div class="note">Tindak lanjut tuliskan siapa mengerjakan apa dan batas waktunya, supaya mudah dipantau pada rapat berikutnya.</div>')
    );
  };

  function minutesTable() {
    const q = ($('#module-search')?.value || '').toLowerCase();
    const rows = minutesRows().filter((r) =>
      [r.title, r.leader, r.attendees, r.agenda, r.decisions, r.follow_up]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
    const matrix = [
      ['Tanggal', 'Judul rapat', 'Pimpinan', 'Keputusan', 'Tindak lanjut'],
      ...rows.map((r) => [r.meeting_date, r.title, r.leader, r.decisions, r.follow_up]),
    ];
    $('#module-list').innerHTML = screenTable(
      matrix,
      rows.map((r) =>
        canEditMinutes()
          ? `<div class="action-buttons"><button class="link" data-minutes-edit="${esc(r.id)}">Edit</button><button class="link" data-delete="meeting_minutes" data-id="${esc(r.id)}">Hapus</button></div>`
          : '',
      ),
    );
  }

  function minutesForm(id) {
    if (!canEditMinutes()) return toast('Hanya admin dan bendahara yang dapat mengubah notulensi.');
    const r = (db.meeting_minutes || []).find((x) => x.id === id) || {};
    const area = (name, label, value, rows) =>
      `<label>${label}<textarea name="${name}" rows="${rows}">${esc(value || '')}</textarea></label>`;
    $('#modal-title').textContent = (id ? 'Edit · ' : 'Tambah · ') + 'Notulensi Rapat';
    $('#form').innerHTML =
      field('meeting_date', 'Tanggal rapat', r.meeting_date || today, 'date') +
      field('title', 'Judul rapat', r.title || '', 'text', 'required minlength="3" maxlength="200"') +
      field('leader', 'Pimpinan rapat', r.leader || '', 'text', 'maxlength="150"') +
      area('attendees', 'Peserta yang hadir', r.attendees, 3) +
      area('agenda', 'Agenda', r.agenda, 3) +
      area('discussion', 'Hasil pembahasan', r.discussion, 5) +
      area('decisions', 'Keputusan', r.decisions, 4) +
      area('follow_up', 'Tindak lanjut (siapa · apa · batas waktu)', r.follow_up, 3) +
      '<p id="form-error" class="error-text" role="alert"></p><button type="submit" class="primary">Simpan notulensi</button>';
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
        await save('meeting_minutes', id, d);
        $('#modal').close();
        render();
        toastSukses('Notulensi rapat', d.title);
      } catch (err) {
        $('#form-error').textContent = err.message;
      } finally {
        b.disabled = false;
      }
    };
    $('#modal').showModal();
  }

  // Ekspor, template, dan impor notulensi.
  const minutesHeaders = [
    'Tanggal',
    'Judul rapat',
    'Pimpinan',
    'Peserta',
    'Agenda',
    'Hasil pembahasan',
    'Keputusan',
    'Tindak lanjut',
  ];
  function downloadMinutesTemplate() {
    downloadBlob(
      SimasExport.xlsx([
        { name: 'Data', rows: [minutesHeaders] },
        {
          name: 'Petunjuk',
          rows: [
            ['Kolom', 'Ketentuan'],
            ['Tanggal', 'Tanggal Excel atau YYYY-MM-DD. Wajib diisi.'],
            ['Judul rapat', 'Wajib diisi, minimal 3 karakter.'],
            [
              'Impor',
              'Maksimal 1000 baris / 2 MB. Baris yang sama persis dengan notulensi yang sudah ada tidak digandakan.',
            ],
          ],
        },
      ]),
      'Template-notulensi-rapat.xlsx',
    );
  }
  function parseMinutesRows(matrix, date1904 = false) {
    const records = [],
      errors = [],
      duplicates = [],
      seen = new Map();
    const str = (v) => String(v ?? '').trim();
    if (JSON.stringify((matrix[0] || []).map(str)) !== JSON.stringify(minutesHeaders))
      return { records, errors: ['Kolom tidak sesuai. Unduh template dari menu ini.'], duplicates };
    if (matrix.length > 1001) return { records, errors: ['Maksimal 1000 baris.'], duplicates };
    matrix.slice(1).forEach((a, i) => {
      if (a.every((v) => !str(v))) return;
      try {
        let day = a[0];
        if (typeof day === 'number') {
          const dt = XLSX.SSF.parse_date_code(day, date1904 ? { date1904: true } : undefined);
          if (!dt) throw Error('Tanggal Excel tidak valid.');
          day = `${dt.y}-${String(dt.m).padStart(2, '0')}-${String(dt.d).padStart(2, '0')}`;
        }
        day = str(day);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || new Date(day).toISOString().slice(0, 10) !== day)
          throw Error('Tanggal harus YYYY-MM-DD dan valid.');
        const d = {
          meeting_date: day,
          title: str(a[1]),
          leader: str(a[2]),
          attendees: str(a[3]),
          agenda: str(a[4]),
          discussion: str(a[5]),
          decisions: str(a[6]),
          follow_up: str(a[7]),
        };
        if (d.title.length < 3) throw Error('Judul rapat minimal 3 karakter.');
        const key = JSON.stringify(d);
        if (seen.has(key)) duplicates.push({ row: i + 2, firstRow: seen.get(key), name: d.title });
        else seen.set(key, i + 2);
        records.push(d);
      } catch (err) {
        errors.push('Baris ' + (i + 2) + ': ' + err.message);
      }
    });
    if (!records.length && !errors.length) errors.push('Belum ada data.');
    return { records, errors, duplicates };
  }
  function openMinutesImport() {
    if (!canEditMinutes()) return;
    uiDialog(
      'Impor Excel · Notulensi Rapat',
      '<p>Gunakan template menu ini. Semua baris diperiksa sebelum disimpan.</p><label>Berkas Excel (.xlsx)<input id="minutes-file" type="file" accept=".xlsx"></label><div id="minutes-preview"></div><p id="minutes-error" role="alert" class="error-text"></p><div class="action-buttons"><button class="primary" id="minutes-save" disabled>Simpan hasil impor</button><button class="secondary" id="minutes-cancel">Batal / perbaiki berkas</button></div>',
    );
    let ready = [];
    const file = $('#minutes-file'),
      button = $('#minutes-save'),
      error = $('#minutes-error');
    $('#minutes-cancel').onclick = () => $('#ui-dialog').close();
    file.onchange = async () => {
      ready = [];
      button.disabled = true;
      error.textContent = '';
      const f = file.files[0];
      if (!f) return;
      try {
        if (f.size > 2 * 1024 * 1024 || !/\.xlsx$/i.test(f.name))
          throw Error('Pilih berkas .xlsx maksimal 2 MB.');
        await ensureXlsx();
        const book = XLSX.read(await f.arrayBuffer(), { type: 'array', sheetRows: 1002, cellFormula: true });
        const sheet = book.Sheets.Data;
        if (!sheet) throw Error('Sheet Data tidak ditemukan.');
        if (Object.entries(sheet).some(([k, v]) => !k.startsWith('!') && v.f))
          throw Error('Formula tidak diperbolehkan. Tempel sebagai nilai terlebih dahulu.');
        const parsed = parseMinutesRows(
          XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: true, blankrows: true }),
          !!book.Workbook?.WBProps?.date1904,
        );
        ready = parsed.records;
        $('#minutes-preview').innerHTML =
          `<p><strong>${ready.length} baris valid</strong> · ${parsed.errors.length} kesalahan</p>` +
          (parsed.duplicates.length
            ? `<p class="note">${parsed.duplicates.length} baris duplikat dalam file tidak akan digandakan.</p>`
            : '') +
          plainTable(reportRows('meeting_minutes', ready.slice(0, 20)));
        if (parsed.errors.length) error.textContent = parsed.errors.slice(0, 10).join(' · ');
        button.disabled = !!parsed.errors.length || !ready.length;
      } catch (err) {
        error.textContent = err.message;
      }
    };
    button.onclick = async () => {
      button.disabled = true;
      try {
        const existing = new Set(
          minutesRows().map((r) =>
            JSON.stringify({
              meeting_date: r.meeting_date,
              title: r.title,
              leader: r.leader,
              attendees: r.attendees,
              agenda: r.agenda,
              discussion: r.discussion,
              decisions: r.decisions,
              follow_up: r.follow_up,
            }),
          ),
        );
        const fresh = [...new Map(ready.map((d) => [JSON.stringify(d), d])).values()].filter(
          (d) => !existing.has(JSON.stringify(d)),
        );
        if (fresh.length) {
          const rows = await api('/rest/v1/meeting_minutes', {
            method: 'POST',
            headers: { Prefer: 'return=representation' },
            body: JSON.stringify(fresh.map((d) => ({ ...d, mosque_id: mosque.id }))),
          });
          if (!rows || rows.length !== fresh.length)
            throw Error('Jumlah hasil tidak sesuai. Periksa daftar sebelum mengulang impor.');
          await loadModules();
        }
        $('#ui-dialog').close();
        render();
        toast(
          '✓ Impor notulensi selesai · ' +
            fresh.length +
            ' baru · ' +
            (ready.length - fresh.length) +
            ' tidak digandakan',
        );
      } catch (err) {
        error.textContent = err.message;
        button.disabled = false;
      }
    };
  }

  const minutesExport = chooseExport;
  chooseExport = () => {
    if (page !== 'notulensi') return minutesExport();
    if (!allowedModule() || moduleError) return toast('Laporan belum tersedia.');
    const q = ($('#module-search')?.value || '').toLowerCase();
    const rows = minutesRows().filter((r) =>
      [r.title, r.leader, r.attendees, r.agenda, r.decisions, r.follow_up]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
    const matrix = reportRows('meeting_minutes', rows);
    const title = 'Notulensi Rapat · ' + new Date().getFullYear();
    uiDialog(
      'Ekspor Notulensi Rapat',
      '<p class="dialog-hint">Data mengikuti pencarian yang sedang dipilih.</p><div class="quick-grid"><button id="minutes-xlsx">Excel (.xlsx)</button><button id="minutes-pdf">PDF · Cetak / Simpan</button></div>',
    );
    $('#minutes-xlsx').onclick = () => {
      downloadBlob(
        SimasExport.xlsx([
          { name: 'Notulensi', rows: [...letterheadRows(title), ...numberedExportMatrix(matrix)] },
        ]),
        'SIMAS-notulensi-rapat.xlsx',
      );
      $('#ui-dialog').close();
    };
    $('#minutes-pdf').onclick = () => {
      $('#ui-dialog').close();
      const cell = (text) =>
        String(text ?? '')
          .split(/\n+/)
          .map((line) => line.trim())
          .filter(Boolean)
          .map(
            (line) =>
              `<div style="text-align:left;hyphens:auto;padding-left:1.3em;text-indent:-1.3em;margin-bottom:6px;line-height:1.4">${esc(line)}</div>`,
          )
          .join('') || '—';
      const head = [
        'No.',
        'Tanggal',
        'Judul rapat',
        'Pimpinan',
        'Peserta',
        'Agenda',
        'Hasil pembahasan',
        'Keputusan',
        'Tindak lanjut',
      ];
      const widths = [3, 8, 10, 9, 11, 13, 20, 15, 11];
      const body = `<style>@media print{@page{size:A4 landscape;margin:12mm}}</style><div class="table-wrap"><table style="width:100%;table-layout:fixed;font-size:10.5px;line-height:1.4">
      <colgroup>${widths.map((w) => `<col style="width:${w}%">`).join('')}</colgroup>
      <thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead>
      <tbody>${
        rows
          .map(
            (r, i) => `<tr>
        <td style="text-align:center;vertical-align:top">${i + 1}</td>
        <td style="vertical-align:top">${esc(r.meeting_date)}</td>
        <td style="vertical-align:top">${cell(r.title)}</td>
        <td style="vertical-align:top">${cell(r.leader)}</td>
        <td style="vertical-align:top">${cell(r.attendees)}</td>
        <td style="vertical-align:top">${cell(r.agenda)}</td>
        <td style="vertical-align:top">${cell(r.discussion)}</td>
        <td style="vertical-align:top">${cell(r.decisions)}</td>
        <td style="vertical-align:top">${cell(r.follow_up)}</td>
      </tr>`,
          )
          .join('') || '<tr><td colspan="9" class="empty">Belum ada notulensi.</td></tr>'
      }</tbody></table></div>`;
      printDocument(title, body);
    };
  };

  // Pasang tombol-tombol halaman Kegiatan & Notulensi setelah render.
  const kegiatanRender = render;
  render = () => {
    kegiatanRender();
    if (page === 'kegiatan' && $('#main')) {
      const counts = (h) => db.events.filter((e) => (e.horizon || 'mingguan') === h).length;
      const bar = `<div class="calendar-toolbar"><div class="segmented" aria-label="Jenis kegiatan">${[['', 'Semua (' + db.events.length + ')'], ...Object.entries(horizonLabels).map(([h, l]) => [h, l + ' (' + counts(h) + ')'])].map(([h, l]) => `<button data-horizon-filter="${h}" class="${horizonFilter === h ? 'selected' : ''}" aria-pressed="${horizonFilter === h}">${l}</button>`).join('')}</div></div>`;
      $('.page-top')?.insertAdjacentHTML('afterend', bar);
      document.querySelectorAll('[data-horizon-filter]').forEach(
        (b) =>
          (b.onclick = () => {
            horizonFilter = b.dataset.horizonFilter;
            render();
          }),
      );
    }
    if (page === 'notulensi' && $('#module-list')) {
      minutesTable();
      $('#module-search').oninput = debounce(minutesTable);
      $('#module-xlsx').onclick = chooseExport;
      $('#pivot-export')?.remove();
      $('#minutes-add')?.addEventListener('click', () => minutesForm());
      $('#minutes-template').onclick = downloadMinutesTemplate;
      $('#minutes-import')?.addEventListener('click', openMinutesImport);
      document
        .querySelectorAll('[data-minutes-edit]')
        .forEach((b) => (b.onclick = () => minutesForm(b.dataset.minutesEdit)));
    }
  };

  
