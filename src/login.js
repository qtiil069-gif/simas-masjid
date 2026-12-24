  // Production authentication; tokens stay in memory.
  let authBusy = false;
  const loginSurface = document.createElement('section');
  loginSurface.id = 'login-screen';
  loginSurface.setAttribute('aria-label', 'Masuk ke SIMAS');
  loginSurface.innerHTML = `<div class="login-layout"><aside class="login-story"><a class="login-brand" href="#login" aria-label="SIMASJID"><span class="login-brand-icon"><svg class="mosque-icon " viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M27.2 2.6a4.2 4.2 0 1 0 2.9 6.4A5.2 5.2 0 0 1 27.2 2.6Z" fill="currentColor" stroke="none"/><path d="M24 9v3"/><path d="M13.5 25c0-6.5 6.2-8.6 10.5-13.5C28.3 16.4 34.5 18.5 34.5 25Z"/><path d="M24 11.5c-3.2 4.2-5 8-5 13.5M24 11.5c3.2 4.2 5 8 5 13.5"/><path d="M12 25h24M14 28.5h20"/><path d="M12 43V28.5h24V43"/><path d="M19.5 43v-7.5a4.5 4.5 0 0 1 9 0V43"/><path d="M24 32.2a1.6 1.6 0 1 0 1.1 2.4A2 2 0 0 1 24 32.2Z" fill="currentColor" stroke="none"/><path d="M15.8 39v-4.2a1.7 1.7 0 0 1 3.4 0V39M28.8 39v-4.2a1.7 1.7 0 0 1 3.4 0V39"/><path d="M5 43V20h5v23M4 20h7M5.2 20c0-3.4 1.6-4.6 2.3-7 .7 2.4 2.3 3.6 2.3 7"/><path d="M7.5 13V9.5M8.6 7.6a1.7 1.7 0 1 0 1.2 2.6A2.1 2.1 0 0 1 8.6 7.6Z" fill="currentColor" stroke="none"/><path d="M6.4 27v-2.6a1.1 1.1 0 0 1 2.2 0V27M4.6 31h5.8"/><path d="M38 43V20h5v23M37 20h7M38.2 20c0-3.4 1.6-4.6 2.3-7 .7 2.4 2.3 3.6 2.3 7"/><path d="M40.5 13V9.5M41.6 7.6a1.7 1.7 0 1 0 1.2 2.6A2.1 2.1 0 0 1 41.6 7.6Z" fill="currentColor" stroke="none"/><path d="M39.4 27v-2.6a1.1 1.1 0 0 1 2.2 0V27M37.6 31h5.8"/><path d="M3 43h42M5.5 46h37"/></svg></span><span class="login-brand-text"><strong>SIMASJID</strong><small>Masjid Sabilillah Margomulyo</small></span></a><div class="login-story-copy"><span class="login-kicker">Satu ruang, banyak kebaikan</span><h1>Amanah terjaga.<br>Jamaah berdaya.</h1><p>Kelola keuangan, zakat, dan qurban dengan lebih tertata. Mulai langkah baik hari ini.</p></div><div class="login-art" aria-hidden="true"><svg viewBox="0 0 440 260" fill="none" aria-hidden="true"><path d="M28 235h384M100 235V98h22v137M97 98l14-30 14 30M111 68V45M318 235V98h22v137M315 98l14-30 14 30M329 68V45M150 235V148h140v87M148 148c8-37 50-45 72-85 22 40 64 48 72 85Z" stroke="currentColor" stroke-width="1.5"/><path d="M197 235v-44c0-18 23-30 23-30s23 12 23 30v44M167 235v-56m106 56v-56M220 63V42" stroke="currentColor" stroke-width="1.5"/><path d="M224 25a11 11 0 1 0 9 15 12 12 0 0 1-9-15Z" fill="currentColor"/></svg></div><div class="login-story-footer"><span>Ruang kelola masjid</span><span>Margomulyo, Kerek, Tuban</span></div></aside><div class="login-content"><div class="login-content-top"><span>Masjid Sabilillah Margomulyo</span><span class="login-security"><svg class="lucide" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg> Akses pengurus</span></div><div class="login-form-wrap"><span class="login-kicker">Assalamu’alaikum</span><h2>Selamat datang kembali</h2><p class="login-intro">Masuk untuk mengelola keuangan, zakat, qurban, dan kegiatan Masjid Sabilillah.</p><form id="auth-form"><label for="auth-email">Alamat email</label><div class="login-field"><span class="login-field-icon" aria-hidden="true"><svg class="lucide" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/></svg></span><input id="auth-email" name="email" type="email" required autocomplete="username" inputmode="email" placeholder="nama@email.com"></div><div class="password-heading"><label for="auth-password">Kata sandi</label></div><div class="login-field login-password"><span class="login-field-icon" aria-hidden="true"><svg class="lucide" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span><input id="auth-password" name="password" type="password" required autocomplete="current-password" placeholder="Masukkan kata sandi"><button type="button" id="auth-show" aria-label="Tampilkan kata sandi" aria-pressed="false"><svg class="lucide" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg></button></div><p id="auth-caps" class="auth-hint" hidden>Caps Lock aktif.</p><p id="auth-error" class="auth-error" role="alert"></p><button type="submit" class="auth-submit" id="auth-submit"><span>Masuk</span><span class="auth-submit-icon" aria-hidden="true"><svg class="lucide" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></span></button><p id="auth-status" class="auth-status" role="status" aria-live="polite"></p></form><p class="auth-help">Belum memiliki akun atau lupa kata sandi?<br>Hubungi administrator masjid untuk bantuan akses.</p></div><div class="login-content-footer"><span>SIMASJID</span><span>Dirancang untuk menjaga amanah.</span></div></div></div>`;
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
    $('#auth-submit span').textContent = loading ? 'Memproses…' : 'Masuk';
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
      toast('Berhasil masuk. Selamat datang!');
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
