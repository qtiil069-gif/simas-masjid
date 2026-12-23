  // Production authentication; tokens stay in memory.
  let authBusy = false;
  const loginSurface = document.createElement('section');
  loginSurface.id = 'login-screen';
  loginSurface.setAttribute('aria-label', 'Masuk ke SIMAS');
  loginSurface.innerHTML = `<div class="login-layout"><aside class="login-story"><a class="login-brand" href="#login" aria-label="SIMAS"><span>≈</span> simas<i>.</i></a><div class="login-story-copy"><span class="login-kicker">SATU RUANG, BANYAK KEBAIKAN</span><h1>Amanah terjaga.<br>Jamaah berdaya.</h1><p>Kelola keuangan, zakat, dan qurban dengan lebih tertata. Mulai langkah baik hari ini.</p></div><div class="login-art" aria-hidden="true"><div class="login-orbit"></div><div class="login-arch"></div><svg viewBox="0 0 440 260" fill="none"><path d="M28 235h384M100 235V98h22v137M97 98l14-30 14 30M111 68V45M318 235V98h22v137M315 98l14-30 14 30M329 68V45M150 235V148h140v87M148 148c8-37 50-45 72-85 22 40 64 48 72 85Z" stroke="currentColor" stroke-width="1.5"/><path d="M197 235v-44c0-18 23-30 23-30s23 12 23 30v44M167 235v-56m106 56v56M220 63V42" stroke="currentColor" stroke-width="1.5"/><path d="M224 25a11 11 0 1 0 9 15 12 12 0 0 1-9-15Z" fill="currentColor"/></svg><span class="login-art-chip">✦ &nbsp; Terhubung dalam kebaikan</span></div><div class="login-story-footer"><span>RUANG KELOLA MASJID</span><span>SIMAS / 01</span></div></aside><div class="login-content"><div class="login-content-top"><span>Masjid Sabilillah Margomulyo</span><span class="login-security">◈ Akses pengurus</span></div><div class="login-form-wrap"><span class="login-kicker">ASSALAMU’ALAIKUM</span><h2>Selamat datang<br>kembali<span>.</span></h2><p class="login-intro">Ruang pengelolaan Masjid Sabilillah Margomulyo, Kerek, Tuban.</p><form id="auth-form"><label for="auth-email">Alamat email</label><input id="auth-email" name="email" type="email" required autocomplete="username" placeholder="nama@email.com"><div class="password-heading"><label for="auth-password">Kata sandi</label></div><div class="login-password"><input id="auth-password" name="password" type="password" required autocomplete="current-password" placeholder="Masukkan kata sandi"><button type="button" id="auth-show" aria-label="Tampilkan kata sandi" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button></div><p id="auth-caps" class="auth-hint" hidden>Caps Lock aktif.</p><p id="auth-error" class="auth-error" role="alert"></p><button type="submit" class="auth-submit" id="auth-submit"><span>Masuk ke SIMAS</span><span aria-hidden="true">→</span></button><p id="auth-status" class="auth-status" role="status" aria-live="polite"></p></form><p class="auth-help">Belum memiliki akun atau lupa kata sandi?<br>Hubungi administrator masjid untuk bantuan akses.</p></div><div class="login-content-footer">SIMAS <span>Dirancang untuk menjaga amanah.</span></div></div></div>`;
  document.body.append(loginSurface);
  function openLogin() {
    loginSurface.hidden = false;
    loginSurface.classList.remove('auth-leaving');
    document.body.classList.add('auth-locked');
    $('#auth-password').value = '';
    $('#auth-password').type = 'password';
    $('#auth-error').textContent = config ? '' : 'Layanan belum tersedia. Hubungi administrator masjid.';
    $('#auth-status').textContent = '';
    $('#main').replaceChildren();
    $('#account-panel').hidden = true;
    document.querySelectorAll('dialog[open]').forEach((d) => d.close());
    window.scrollTo(0, 0);
  }
  function leaveLogin() {
    loginSurface.hidden = true;
    document.body.classList.remove('auth-locked');
    $('#main').setAttribute('tabindex', '-1');
    $('#main').focus({ preventScroll: true });
  }
  function authLoading(loading) {
    authBusy = loading;
    $('#auth-form').setAttribute('aria-busy', String(loading));
    ['auth-submit', 'auth-show', 'auth-email', 'auth-password'].forEach(
      (id) => ($('#' + id).disabled = loading),
    );
    $('#auth-submit').classList.toggle('is-loading', loading);
    $('#auth-submit span').textContent = loading ? 'Sedang masuk…' : 'Masuk ke SIMAS';
  }
  $('#auth-show').onclick = () => {
    const input = $('#auth-password'),
      show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    $('#auth-show').setAttribute('aria-pressed', String(show));
    $('#auth-show').setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
  };
  $('#auth-password').addEventListener('keyup', (e) => {
    $('#auth-caps').hidden = !e.getModifierState?.('CapsLock');
  });
  function loginError(err) {
    const msg = err.message || '';
    return /invalid.*credentials|invalid login|invalid.*password/i.test(msg)
      ? 'Email atau kata sandi tidak sesuai. Silakan coba lagi.'
      : /email not confirmed/i.test(msg)
        ? 'Email belum dikonfirmasi. Hubungi administrator masjid.'
        : /belum terdaftar sebagai pengurus/i.test(msg)
          ? 'Akun belum memiliki akses pengurus. Hubungi administrator masjid.'
          : /rate|too many/i.test(msg)
            ? 'Terlalu banyak percobaan. Tunggu sebentar sebelum mencoba kembali.'
            : 'Layanan sedang tidak tersedia. Periksa koneksi internet atau hubungi administrator masjid.';
  }
  $('#auth-form').onsubmit = async (e) => {
    e.preventDefault();
    if (authBusy) return;
    if (!config) {
      $('#auth-error').textContent = 'Layanan belum tersedia. Hubungi administrator masjid.';
      return;
    }
    const email = $('#auth-email').value.trim(),
      password = $('#auth-password').value;
    $('#auth-error').textContent = '';
    $('#auth-status').textContent = 'Memeriksa akun dan hak akses…';
    authLoading(true);
    try {
      session = await api('/auth/v1/token?grant_type=password', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      await loadLive();
      page = 'dashboard';
      render();
      $('#auth-password').value = '';
      leaveLogin();
      toast('✓ Berhasil masuk. Selamat datang!');
    } catch (err) {
      resetState();
      ensureModules();
      openLogin();
      $('#auth-error').textContent = loginError(err);
    } finally {
      $('#auth-password').value = '';
      authLoading(false);
    }
  };
  async function logout() {
    const oldSession = session;
    resetState();
    ensureModules();
    openLogin();
    try {
      if (oldSession)
        await fetch(config.url + '/auth/v1/logout', {
          method: 'POST',
          headers: { apikey: config.key, Authorization: 'Bearer ' + oldSession.access_token },
          signal: AbortSignal.timeout(15000),
        });
    } catch {}
  }
  const authenticatedRender = render;
  render = () => {
    if (!session || !live) {
      openLogin();
      return;
    }
    authenticatedRender();
    let entry = $('#account-login');
    if (!entry) {
      entry = document.createElement('button');
      entry.id = 'account-login';
      entry.className = 'secondary';
      $('#account-panel').append(entry);
    }
    entry.textContent = 'Keluar dari akun';
    entry.onclick = logout;
    const button = $('#logout');
    if (button) button.onclick = logout;
  };
  const authenticatedApi = api;
  api = async (path, opts = {}) => {
    if (!config) throw Error('Layanan belum tersedia.');
    if (!path.startsWith('/auth/') && !session) throw Error('Silakan masuk terlebih dahulu.');
    return authenticatedApi(path, { signal: AbortSignal.timeout(20000), ...opts });
  };
  openLogin();
})();
