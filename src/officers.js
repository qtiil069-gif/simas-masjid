  let officerError = '';
  const loadWithOfficers = loadLive;
  loadLive = async () => {
    await loadWithOfficers();
    await loadOfficers();
  };
  async function loadOfficers() {
    db.mosque_officers = [];
    officerError = '';
    try {
      db.mosque_officers = await allRows('mosque_officers', 'mosque_id=eq.' + mosque.id + '&select=*');
    } catch {
      officerError =
        'Data pengurus belum tersedia. Jalankan pembaruan 20261114_pengurus.sql atau coba muat ulang.';
    }
  }
  function officerRows() {
    const q = ($('#search')?.value || '').toLowerCase();
    return (db.mosque_officers || []).filter((r) =>
      [r.full_name, r.position, r.phone, r.address].join(' ').toLowerCase().includes(q),
    );
  }
  const listWithoutOfficers = renderListing;
  renderListing = () => {
    listWithoutOfficers();
    if (page !== 'pengurus') return;
    const officerList = officerRows(),
      body = officerList
        .slice(0, tableLimit('listing:pengurus:' + ($('#search')?.value || '')))
        .map(
        (r) =>
          '<tr><td>' +
          esc(r.full_name) +
          '</td><td>' +
          esc(r.position) +
          '</td><td>' +
          esc(r.phone || '—') +
          '</td><td>' +
          esc(r.address || '—') +
          '</td><td>' +
          (r.user_id ? 'Terhubung' : 'Belum ada akun') +
          '</td><td>' +
          (role === 'admin'
            ? '<button class="secondary" data-officer-edit="' +
              r.id +
              '">Edit</button> <button class="secondary" data-officer-delete="' +
              r.id +
              '">Hapus</button> ' +
              (!r.user_id
                ? '<button class="primary" data-officer-account="' + r.id + '">Buat akun login</button>'
                : '')
            : '') +
          '</td></tr>',
      )
      .join('');
    $('#listing').insertAdjacentHTML(
      'afterbegin',
      '<h3>Data pengurus masjid</h3>' +
        (officerError
          ? '<p role="alert">' + esc(officerError) + '</p>'
          : '<div class="table-wrap"><table><thead><tr><th scope="col">Nama</th><th scope="col">Jabatan</th><th scope="col">Telepon</th><th scope="col">Alamat</th><th scope="col">Akun login</th><th scope="col">Aksi</th></tr></thead><tbody>' +
            body +
            '</tbody></table></div>' +
            tablePager(
              officerList.length,
              Math.min(officerList.length, tableLimit('listing:pengurus:' + ($('#search')?.value || ''))),
              'listing:pengurus:' + ($('#search')?.value || ''),
            )) +
        '<h3>Akses login yang terdaftar</h3><p>Peran menentukan hak akses aplikasi. Menghapus data pengurus tidak mencabut akses login; kelola akses pada daftar ini.</p>',
    );
  };
  const renderWithoutOfficers = render;
  render = () => {
    renderWithoutOfficers();
    if (page === 'pengurus') {
      const add = $('[data-add="memberships"]');
      if (add) {
        delete add.dataset.add;
        add.dataset.officerAdd = '1';
        add.textContent = '＋ Tambah pengurus';
      }
    }
  };
  const reportWithoutOfficers = coreReport;
  coreReport = () =>
    page === 'pengurus'
      ? [
          ['Nama', 'Jabatan', 'Telepon', 'Alamat', 'Akun login'],
          ...officerRows().map((r) => [
            r.full_name,
            r.position,
            r.phone,
            r.address,
            r.user_id ? 'Terhubung' : 'Belum ada akun',
          ]),
        ]
      : reportWithoutOfficers();
  function officerForm(id) {
    if (role !== 'admin') return;
    const r = (db.mosque_officers || []).find((r) => r.id === id) || {};
    uiDialog(
      id ? 'Edit pengurus' : 'Tambah pengurus',
      '<form id="officer-form">' +
        input(
          'full_name',
          'Nama lengkap',
          r.full_name || '',
          'text',
          'required minlength="2" maxlength="150"',
        ) +
        input(
          'position',
          'Jabatan masjid',
          r.position || '',
          'text',
          'required minlength="2" maxlength="100"',
        ) +
        input('phone', 'Telepon', r.phone || '', 'tel', 'maxlength="40"') +
        input('address', 'Alamat', r.address || '', 'text', 'maxlength="500"') +
        '<p>Akun login dapat dibuat setelah data pengurus disimpan.</p><p class="error-text" role="alert" id="officer-error"></p><button class="primary" type="submit">Simpan pengurus</button></form>',
    );
    $('#officer-form').onsubmit = async (e) => {
      e.preventDefault();
      const b = e.target.querySelector('button');
      b.disabled = true;
      try {
        const data = Object.fromEntries(new FormData(e.target));
        if (!id) data.mosque_id = mosque.id;
        await api('/rest/v1/mosque_officers' + (id ? '?id=eq.' + id + '&mosque_id=eq.' + mosque.id : ''), {
          method: id ? 'PATCH' : 'POST',
          body: JSON.stringify(data),
        });
        await loadOfficers();
        $('#ui-dialog').close();
        render();
        toastSukses('Data pengurus', data.full_name + ' · ' + data.position);
      } catch (err) {
        $('#officer-error').textContent = err.message;
      } finally {
        b.disabled = false;
      }
    };
  }
  function officerAccount(id) {
    if (role !== 'admin') return;
    const r = db.mosque_officers.find((r) => r.id === id);
    if (!r || r.user_id) return;
    uiDialog(
      'Buat akun login · ' + r.full_name,
      '<form id="officer-account-form">' +
        input('email', 'Email login', '', 'email', 'required maxlength="254" autocomplete="off"') +
        input(
          'password',
          'Kata sandi (minimal 12 karakter)',
          '',
          'password',
          'required minlength="12" maxlength="128" autocomplete="new-password"',
        ) +
        select(
          'role',
          'Hak akses',
          ['viewer', 'editor', 'takmir', 'bendahara', 'admin'].map((v) => [v, v]),
          'viewer',
        ) +
        '<p>Viewer: melihat · Editor: kegiatan · Takmir: operasional · Bendahara: keuangan dan zakat · Admin: seluruh pengelolaan.</p><p>Bagikan email dan kata sandi kepada pengurus secara pribadi. Email undangan tidak dikirim otomatis.</p><p id="officer-error" class="error-text" role="alert"></p><button class="primary" type="submit">Buat akun login</button></form>',
    );
    $('#officer-account-form').onsubmit = async (e) => {
      e.preventDefault();
      const button = e.target.querySelector('button');
      button.disabled = true;
      try {
        const data = Object.fromEntries(new FormData(e.target));
        const response = await fetch('/api/create-officer-account', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
          body: JSON.stringify({ ...data, mosque_id: mosque.id, officer_id: id }),
        });
        const result = await response.json();
        if (!response.ok) throw Error(result.error || 'Pembuatan akun gagal.');
        e.target.reset();
        await loadLive();
        $('#ui-dialog').close();
        render();
        toast('✓ Akun login pengurus berhasil dibuat');
      } catch (err) {
        $('#officer-error').textContent = err.message;
      } finally {
        button.disabled = false;
      }
    };
  }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b || page !== 'pengurus' || role !== 'admin') return;
    if (b.dataset.officerAdd) officerForm();
    if (b.dataset.officerEdit) officerForm(b.dataset.officerEdit);
    if (b.dataset.officerAccount) officerAccount(b.dataset.officerAccount);
    if (b.dataset.officerDelete && confirm('Hapus data pengurus ini? Akun dan akses loginnya tetap ada.')) {
      b.disabled = true;
      try {
        await api(
          '/rest/v1/mosque_officers?id=eq.' + b.dataset.officerDelete + '&mosque_id=eq.' + mosque.id,
          { method: 'DELETE' },
        );
        await loadOfficers();
        render();
        toast('✓ Data pengurus dihapus');
      } catch (err) {
        toast(err.message);
        b.disabled = false;
      }
    }
  });

  
