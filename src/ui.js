  // Presentation layer inspired by the supplied reference: top pill navigation,
  // softly staggered page entrances, and an interactive activity calendar.
  const uiMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let uiPreviousPage = null,
    calendarMode = 'month',
    calendarDate = new Date(),
    calendarFilter = 'all';
  const uiIcons = {
    dashboard: icons[0],
    keuangan: icons[1],
    kegiatan: icons[2],
    zakat:
      '<path d="M8 7 6 2l4 1 2-1 2 1 4-1-2 5M8 7h8M8 9c-2 2-4 5-4 8 0 3 3 4 8 4s8-1 8-4c0-3-2-6-4-8M8 9h8"/><path d="M12 12v6m0-4c-2 0-3-1-3-2 2 0 3 1 3 2Zm0 3c2 0 3-1 3-2-2 0-3 1-3 2Z"/>',
    qurban:
      '<path d="M8 8C5 6 5 3 7 2m9 6c3-2 3-5 1-6M8 9 2 7c0 4 2 5 5 5m9-3 6-2c0 4-2 5-5 5M8 8c2-2 6-2 8 0l1 5-3 6h-4l-3-6 1-5ZM10 19l2 3 2-3"/><path d="M9 12h1m4 0h1m-4 4h2"/>',
    inventaris: icons[4],
    pengurus: icons[5],
    notulensi:
      '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h7M9 17h7"/>',
    ramadhan:
      '<path d="M20 14A8.5 8.5 0 1 1 10 4a7 7 0 0 0 10 10Z"/><path d="m18 3 .6 1.8L20.5 5.4l-1.9.6L18 7.8l-.6-1.8-1.9-.6 1.9-.6Z"/>',
    takjil:
      '<path d="M5 10h14l-1.5 10h-11Z"/><path d="M8 10c0-3 1.5-5 4-5s4 2 4 5M9 15h6"/>',
    infaq:
      '<path d="M12 20s-7-4.3-9-9c-1.2-2.8.6-6 3.7-6C9 5 10.8 6.4 12 8c1.2-1.6 3-3 5.3-3 3.1 0 4.9 3.2 3.7 6-2 4.7-9 9-9 9Z"/>',
    itikaf:
      '<path d="M4 21v-8a8 8 0 0 1 16 0v8"/><path d="M2 21h20M12 5V3M10 21v-4a2 2 0 0 1 4 0v4"/>',
    laporan: '<path d="M4 20h17M7 16V9m5 7V4m5 12v-6"/>',
    pengaturan: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/>',
  };
  const svgIcon = (id) =>
    `<svg viewBox="0 0 24 24" aria-hidden="true">${uiIcons[id] || uiIcons.dashboard}</svg>`;
  $('#nav').innerHTML = menus
    .map(([id, name]) => `<button data-page="${id}" aria-label="${name}">${name}</button>`)
    .join('');
  let pillAnimation = null,
    pillTarget = '';
  function movePill() {
    const active = $('#nav button.active'),
      pill = $('#nav-pill'),
      wrap = $('.nav-wrap');
    if (!active) {
      pill.style.opacity = '0';
      pillTarget = '';
      return;
    }
    const box = active.getBoundingClientRect(),
      parent = wrap.getBoundingClientRect(),
      left = box.left - parent.left,
      width = box.width,
      top = box.top - parent.top;
    const target = [left, width, top, box.height].join(':');
    if (target === pillTarget) return;
    const old = pill.getBoundingClientRect(),
      start = old.left - parent.left,
      startWidth = old.width,
      wasVisible = pill.style.opacity === '1';
    pillAnimation?.cancel();
    pillTarget = target;
    pill.style.opacity = '1';
    pill.style.top = top + 'px';
    pill.style.height = box.height + 'px';
    pill.style.width = width + 'px';
    pill.style.transform = `translateX(${left}px)`;
    if (wasVisible && !uiMotion.matches && pill.animate) {
      const forward = left > start,
        stretchLeft = Math.min(start, left),
        stretchWidth = Math.max(start + startWidth, left + width) - stretchLeft;
      pillAnimation = pill.animate(
        [
          { transform: `translateX(${start}px)`, width: startWidth + 'px' },
          { transform: `translateX(${stretchLeft}px)`, width: stretchWidth + 'px', offset: 0.42 },
          { transform: `translateX(${left}px)`, width: width + 'px' },
        ],
        { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)' },
      );
    }
  }
  new ResizeObserver(movePill).observe($('#nav'));
  $('#nav').addEventListener('scroll', movePill, { passive: true });
  $('#nav').addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    const buttons = [...$('#nav').querySelectorAll('button')],
      i = buttons.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const next =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? buttons.length - 1
          : (i + (e.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
    buttons[next].focus();
  });
  let pageAnimations = [],
    uiPreviousSection = null;
  function enterPage(target = null) {
    pageAnimations.forEach((a) => a.cancel());
    pageAnimations = [];
    if (uiMotion.matches || !Element.prototype.animate) return;
    // Animate only top-level sections: no nested card animations or blur/repaint storms.
    const blocks = target
      ? [target]
      : [...$('#main').children].filter((el) => el.getBoundingClientRect().top < innerHeight).slice(0, 7);
    blocks.forEach((el, i) => {
      const a = el.animate(
        [
          { opacity: 0, transform: 'translateY(18px) scale(.992)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        { duration: 520, delay: i * 45, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' },
      );
      pageAnimations.push(a);
    });
  }
  uiMotion.addEventListener?.('change', () => {
    if (uiMotion.matches) {
      pageAnimations.forEach((a) => a.cancel());
      pageAnimations = [];
      pillAnimation?.cancel();
    }
  });

  function isoDay(d) {
    return (
      d.getFullYear() +
      '-' +
      String(d.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(d.getDate()).padStart(2, '0')
    );
  }
  function eventsForDay(d) {
    return db.events
      .filter(
        (e) =>
          isoDay(new Date(e.starts_at)) === isoDay(d) &&
          (calendarFilter === 'all' || (calendarFilter === 'published' ? e.is_published : !e.is_published)),
      )
      .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  }
  function eventPill(e) {
    return `<button class="calendar-event ${e.is_published ? 'published' : 'draft'}" data-event-detail="${esc(e.id)}" title="${esc(e.title)}"><span>${new Date(e.starts_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span><strong>${esc(e.title)}</strong></button>`;
  }
  function calendarToolbar() {
    return `<div class="calendar-toolbar"><div class="segmented" aria-label="Tampilan kegiatan"><button data-calendar-view="month" class="${calendarMode === 'month' ? 'selected' : ''}" aria-pressed="${calendarMode === 'month'}">Bulan</button><button data-calendar-view="week" class="${calendarMode === 'week' ? 'selected' : ''}" aria-pressed="${calendarMode === 'week'}">Minggu</button><button data-calendar-view="list" class="${calendarMode === 'list' ? 'selected' : ''}" aria-pressed="${calendarMode === 'list'}">Daftar</button></div>${calendarMode !== 'list' ? `<div class="calendar-controls"><button class="round-button" data-calendar-step="-1" aria-label="Periode sebelumnya">‹</button><button class="secondary" id="calendar-today">Hari ini</button><button class="round-button" data-calendar-step="1" aria-label="Periode berikutnya">›</button></div>` : ''}<div class="calendar-legend"><span><i></i>Dipublikasikan</span><span><i></i>Draf</span></div></div>`;
  }
  function calendarMarkup() {
    const y = calendarDate.getFullYear(),
      m = calendarDate.getMonth(),
      start = new Date(y, m, calendarMode === 'week' ? calendarDate.getDate() : 1);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    const count = calendarMode === 'week' ? 7 : 42,
      dates = Array.from({ length: count }, (_, i) => {
        const d = new Date(start);
        d.setDate(d.getDate() + i);
        return d;
      });
    const end = dates[dates.length - 1];
    const heading =
      calendarMode === 'week'
        ? `${date(start)} – ${date(end)}`
        : calendarDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const monthEvents = db.events.filter((e) => {
      const d = new Date(e.starts_at);
      return d.getMonth() === m && d.getFullYear() === y;
    });
    return (
      top(
        'Kalender kegiatan',
        'Satu ruang untuk merencanakan kebaikan bersama.',
        permitted('events') ? '<button class="primary" data-add="events">＋ Kegiatan baru</button>' : '',
      ) +
      `<div class="calendar-summary"><span>${svgIcon('kegiatan')}<strong>${monthEvents.length}</strong> Kegiatan bulan ini</span><span><i class="status-dot"></i><strong>${monthEvents.filter((e) => e.is_published).length}</strong> Dipublikasikan</span><span><i class="status-dot gold"></i><strong>${monthEvents.filter((e) => !e.is_published).length}</strong> Draf</span><span class="calendar-demo">${live ? 'Data masjid aktif' : 'Silakan masuk'}</span></div>` +
      calendarToolbar() +
      `<div class="calendar-layout"><section class="panel calendar-panel"><div class="panel-head"><div><h3>${esc(heading)}</h3><p>Klik agenda untuk melihat detail</p></div><label class="calendar-filter"><select id="calendar-filter" aria-label="Filter status kegiatan"><option value="all">Semua status</option><option value="published" ${calendarFilter === 'published' ? 'selected' : ''}>Dipublikasikan</option><option value="draft" ${calendarFilter === 'draft' ? 'selected' : ''}>Draf</option></select></label></div><div class="calendar-scroll"><div class="calendar-grid ${calendarMode === 'week' ? 'week-view' : ''}">${['SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB', 'MIN'].map((s) => `<div class="weekday">${s}</div>`).join('')}${dates.map((d) => `<div class="calendar-day ${d.getMonth() !== m ? 'outside' : ''} ${isoDay(d) === isoDay(new Date()) ? 'is-today' : ''}"><div class="day-top"><span>${d.getDate()}</span>${permitted('events') ? `<button data-calendar-create="${isoDay(d)}" aria-label="Tambah kegiatan ${isoDay(d)}">＋</button>` : ''}</div>${eventsForDay(d).map(eventPill).join('')}</div>`).join('')}</div></div></section><div class="calendar-side"><section class="panel"><div class="panel-head"><div><h3>Agenda mendatang</h3><p>Langkah kecil, manfaat besar.</p></div></div><div class="upcoming-events">${
        db.events
          .filter((e) => new Date(e.starts_at) >= new Date())
          .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
          .slice(0, 5)
          .map(
            (e) =>
              `<button data-event-detail="${esc(e.id)}"><span class="mini-date"><strong>${new Date(e.starts_at).getDate()}</strong><small>${new Date(e.starts_at).toLocaleDateString('id-ID', { month: 'short' })}</small></span><span><strong>${esc(e.title)}</strong><small>${e.is_published ? 'Dipublikasikan' : 'Draf'} · ${new Date(e.starts_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</small></span><span>↗</span></button>`,
          )
          .join('') || '<div class="empty">Belum ada agenda mendatang.</div>'
      }</div></section><div class="calendar-message"><span>✦</span><h3>Kebaikan dimulai<br>dari kebersamaan.</h3><p>Rencanakan kegiatan yang membuat jamaah semakin dekat.</p></div></div></div>`
    );
  }
  const dataRender = render;
  render = () => {
    const previous = uiPreviousPage,
      previousSection = uiPreviousSection;
    dataRender();
    uiPreviousSection = section;
    if (page === 'kegiatan') {
      if (calendarMode === 'list') {
        $('.page-top').insertAdjacentHTML('afterend', calendarToolbar());
      } else {
        $('#main').innerHTML = calendarMarkup();
        $('#calendar-filter').onchange = (e) => {
          calendarFilter = e.target.value;
          render();
        };
      }
    }
    bindDashboard();
    if (page === 'dashboard') {
      const tag = document.createElement('div');
      tag.className = 'dashboard-greeting';
      tag.textContent = 'RUANG KELOLA MASJID';
      $('.page-top > div').prepend(tag);
    }
    $('#main').dataset.page = page;
    $('#breadcrumb').insertAdjacentHTML(
      'beforeend',
      `<span class="inline-status ${live ? 'connected' : ''}">${live ? '● Terhubung' : '● Belum masuk'}</span>`,
    );
    $('#account-panel').hidden = true;
    $('#profile-toggle').setAttribute('aria-expanded', 'false');
    document.querySelectorAll('[data-page]').forEach((b) => {
      const active = b.dataset.page === page;
      if (b.closest('#nav')) {
        b.classList.toggle('active', active);
        active ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
      }
    });
    movePill();
    if (previous === page && moduleTabs[page] && previousSection !== section)
      enterPage($('#module-list')?.closest('.panel'));
    if (previous !== page) {
      uiPreviousPage = page;
      window.scrollTo({ top: 0, behavior: 'instant' });
      enterPage();
      const active = $('#nav button.active');
      if (active)
        $('#nav').scrollTo?.({
          left: Math.max(0, active.offsetLeft - $('#nav').clientWidth / 2 + active.offsetWidth / 2),
          behavior: uiMotion.matches ? 'instant' : 'smooth',
        });
    }
  };
  function uiDialog(title, body) {
    $('#ui-dialog-title').textContent = title;
    $('#ui-dialog-body').innerHTML = body;
    $('#ui-dialog').showModal();
  }
  function openSearch() {
    uiDialog(
      'Jelajahi SIMAS',
      `<label class="search-label"><input id="menu-search" aria-label="Cari menu SIMAS" placeholder="Cari menu, zakat, kupon…" autocomplete="off"></label><div id="menu-results"></div><p class="dialog-hint">Pilih menu untuk membuka ruang kerja.</p>`,
    );
    const entries = [
      ...menus.map(([p, n]) => ({ p, n, t: 'Menu utama' })),
      { p: 'pengaturan', n: 'Pengaturan', t: 'Akun dan database' },
      ...Object.entries(tableNames).map(([s, n]) => ({
        p: s.startsWith('zakat') ? 'zakat' : 'qurban',
        s,
        n,
        t: 'Data dan transaksi',
      })),
    ];
    const list = () => {
      const q = $('#menu-search').value.toLowerCase();
      $('#menu-results').innerHTML =
        entries
          .filter((x) => (x.n + ' ' + x.t).toLowerCase().includes(q))
          .map(
            (x) =>
              `<button data-ui-go="${x.p}" ${x.s ? `data-ui-section="${x.s}"` : ''}>${svgIcon(x.p)}<span><strong>${esc(x.n)}</strong><small>${x.t}</small></span><span>↗</span></button>`,
          )
          .join('') || '<div class="empty">Menu tidak ditemukan.</div>';
    };
    $('#menu-search').oninput = list;
    list();
    $('#menu-search').focus();
  }
  function openQuick() {
    // [jenis, nama, ikon, halaman, tab, tabel izin] — tab hanya untuk menu bertab.
    const groups = [
      [
        'Masjid & Kegiatan',
        [
          ['events', 'Kegiatan baru', 'kegiatan', 'kegiatan'],
          ['meeting_minutes', 'Notulensi Rapat', 'notulensi', 'notulensi', 'meeting_minutes'],
          ['finance_transactions', 'Transaksi kas', 'keuangan', 'keuangan'],
          ['assets', 'Inventaris', 'inventaris', 'inventaris'],
          ['memberships', 'Pengurus', 'pengurus', 'pengurus'],
        ],
      ],
      [
        'Ramadhan',
        [
          ['ramadhan_records', 'Jadwal & Petugas', 'ramadhan', 'ramadhan', 'ramadhan_jadwal'],
          ['ramadhan_records', 'Takjil & Buka Bersama', 'takjil', 'ramadhan', 'ramadhan_takjil'],
          ['ramadhan_records', 'Infaq Ramadhan', 'infaq', 'ramadhan', 'ramadhan_infaq'],
          ['ramadhan_records', "I'tikaf & Sahur", 'itikaf', 'ramadhan', 'ramadhan_itikaf'],
        ],
      ],
      [
        'Zakat',
        [
          ['zakat_people', 'Muzakki / Mustahik', 'zakat', 'zakat', 'zakat_people'],
          ['zakat_receipts', 'Penerimaan Zakat', 'zakat', 'zakat', 'zakat_receipts', 'zakat_entries'],
          [
            'zakat_distributions',
            'Penyaluran Zakat',
            'zakat',
            'zakat',
            'zakat_distributions',
            'zakat_entries',
          ],
        ],
      ],
      [
        'Qurban',
        [
          ['qurban_people', 'Shohibul Qurban', 'qurban', 'qurban', 'qurban_people'],
          ['qurban_cash', 'Kas Qurban', 'keuangan', 'qurban', 'qurban_cash'],
          ['qurban_distribution', 'Distribusi Qurban', 'qurban', 'qurban', 'qurban_distribution'],
        ],
      ],
    ]
      .map(([name, entries]) => [name, entries.filter(([t, , , , , izin]) => permitted(izin || t))])
      .filter(([, entries]) => entries.length);
    uiDialog(
      'Catat amanah baru',
      `<p class="dialog-hint">Pilih data yang ingin Anda tambahkan.</p>${
        groups
          .map(
            ([name, entries]) =>
              `<section class="quick-group"><h3>${name}</h3><div class="quick-grid">${entries
                .map(
                  ([t, n, icon, p, s]) =>
                    `<button data-quick-type="${t}" data-quick-page="${p}"${s ? ` data-quick-section="${s}"` : ''}>${svgIcon(icon)}<strong>${n}</strong><span>Tambah data ↗</span></button>`,
                )
                .join('')}</div></section>`,
          )
          .join('') || '<p>Peran Anda memiliki akses baca.</p>'
      }`,
    );
  }
  function openEvent(id) {
    const e = db.events.find((r) => r.id === id);
    if (!e) return;
    uiDialog(
      e.title,
      `<span class="badge ${e.is_published ? '' : 'expense'}">${e.is_published ? 'Dipublikasikan' : 'Draf'}</span><div class="event-detail-time">${svgIcon('kegiatan')}<div><strong>${date(e.starts_at)}</strong><p>${new Date(e.starts_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}${e.ends_at ? ' — ' + esc(new Date(e.ends_at).toLocaleString('id-ID')) : ''}</p></div></div><p class="event-description">${esc(e.description || 'Belum ada deskripsi kegiatan.')}</p>${permitted('events') ? `<button class="primary" data-ui-event-edit="${esc(id)}">Edit kegiatan ↗</button>` : ''}`,
    );
  }
  $('#global-search').onclick = openSearch;
  $('#quick-create').onclick = openQuick;
  $('#ui-dialog-close').onclick = () => $('#ui-dialog').close();
  $('#profile-toggle').onclick = () => {
    const panel = $('#account-panel');
    panel.hidden = !panel.hidden;
    $('#profile-toggle').setAttribute('aria-expanded', String(!panel.hidden));
  };
  $('#home-link').onclick = (e) => {
    e.preventDefault();
    page = 'dashboard';
    render();
    window.scrollTo(0, 0);
  };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      $('#account-panel').hidden = true;
      $('#profile-toggle').setAttribute('aria-expanded', 'false');
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !$('#modal').open) {
      e.preventDefault();
      if (!$('#ui-dialog').open) openSearch();
    }
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!e.target.closest('.header-right')) {
      $('#account-panel').hidden = true;
      $('#profile-toggle').setAttribute('aria-expanded', 'false');
    }
    if (!b) return;
    if (b.dataset.calendarView) {
      calendarMode = b.dataset.calendarView;
      render();
      enterPage();
    }
    if (b.dataset.calendarStep) {
      const step = Number(b.dataset.calendarStep);
      if (calendarMode === 'week') calendarDate.setDate(calendarDate.getDate() + step * 7);
      else calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth() + step, 1);
      render();
      enterPage();
    }
    if (b.id === 'calendar-today') {
      calendarDate = new Date();
      render();
      enterPage();
    }
    if (b.dataset.calendarCreate) {
      showForm('events');
      $('#form').elements.starts_at.value = b.dataset.calendarCreate + 'T08:00';
    }
    if (b.dataset.eventDetail) openEvent(b.dataset.eventDetail);
    if (b.dataset.uiEventEdit) {
      $('#ui-dialog').close();
      showForm('events', b.dataset.uiEventEdit);
    }
    if (b.dataset.uiGo) {
      $('#ui-dialog').close();
      page = b.dataset.uiGo;
      if (b.dataset.uiSection) section = b.dataset.uiSection;
      render();
      window.scrollTo(0, 0);
    }
    if (b.dataset.quickType) {
      $('#ui-dialog').close();
      const t = b.dataset.quickType;
      if (b.dataset.quickPage) page = b.dataset.quickPage;
      if (b.dataset.quickSection) section = b.dataset.quickSection;
      render();
      window.scrollTo(0, 0);
      if (t === 'meeting_minutes') minutesForm();
      else if (t === 'memberships') officerForm();
      else if (extraTables.includes(t) || ['zakat_receipts', 'zakat_distributions'].includes(t))
        fillModuleForm(t);
      else showForm(t);
    }
  });

  
