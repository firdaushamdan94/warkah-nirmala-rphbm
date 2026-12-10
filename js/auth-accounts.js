// ============================================================================
// MODUL AKAUN PENGGUNA, PENGESAHAN & KAWALAN AKSES (RBAC)
// WARKAH NIRMALA | e-RPH Bahasa Melayu — MRSM Bagan Datuk
// 6 Pegawai (Guru BM) + 1 Super Admin (MUHAMMAD FIRDAUS BIN HAMDAN)
// ID Pengguna: Emel MARA | Kata Laluan Lalai: No. Gaji
// ============================================================================

const AUTH_ACCOUNTS_KEY = 'warkah_nirmala_accounts_v1';
const AUTH_SESSION_KEY = 'warkah_nirmala_session_v1';
const AUTH_AUDIT_KEY = 'warkah_nirmala_login_audit_v1';

// Fungsi hash deterministik ringan (serasi HTTP localhost, HTTPS & file://)
function hashCredential(emailNorm, rawPassword) {
  const input = `WN_MRSM_BD_2027::${String(emailNorm || '').trim().toLowerCase()}::${String(rawPassword || '').trim()}`;
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
}

const DEFAULT_MRSM_ACCOUNTS_SEED = [
  {
    name: 'DR. AHMAD AFINDIY BIN ZAINI',
    email: 'afindiy.zaini@mara.gov.my',
    defaultCode: '280862',
    role: 'PEGAWAI'
  },
  {
    name: 'MOHD ZAMRI BIN MOHD RAMLI',
    email: 'zamri.ramli@mara.gov.my',
    defaultCode: '265227',
    role: 'PEGAWAI'
  },
  {
    name: 'IRNI BINTI MOHAMAD',
    email: 'irni@mara.gov.my',
    defaultCode: '268839',
    role: 'PEGAWAI'
  },
  {
    name: 'KARTINA BINTI KHALID',
    email: 'kartina.khalid@mara.gov.my',
    defaultCode: '280260',
    role: 'PEGAWAI'
  },
  {
    name: 'MUHAMMAD FIRDAUS BIN HAMDAN',
    email: 'm.firdaus@mara.gov.my',
    defaultCode: 'Mu@313690mara',
    role: 'SUPER_ADMIN'
  },
  {
    name: 'SITI ZUHAIDAH BINTI ZAKERIA',
    email: 'szuhaidah@mara.gov.my',
    defaultCode: '296186',
    role: 'PEGAWAI'
  },
  {
    name: 'IZZAH EZUREEN BINTI MOHAMED YUSOFF',
    email: 'izzah.yusoff@mara.gov.my',
    defaultCode: '332147',
    role: 'PEGAWAI'
  }
];

function buildInitialAccounts() {
  return DEFAULT_MRSM_ACCOUNTS_SEED.map((s, idx) => ({
    id: `USR-${idx + 1}`,
    name: s.name,
    email: s.email.toLowerCase(),
    passwordHash: hashCredential(s.email, s.defaultCode),
    defaultHash: hashCredential(s.email, s.defaultCode),
    role: s.role, // 'SUPER_ADMIN' | 'PEGAWAI'
    active: true,
    lastLogin: null,
    createdAt: '2026-12-02'
  }));
}

function getAuthAccounts() {
  try {
    const raw = localStorage.getItem(AUTH_ACCOUNTS_KEY);
    if (!raw) {
      const init = buildInitialAccounts();
      localStorage.setItem(AUTH_ACCOUNTS_KEY, JSON.stringify(init));
      return init;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const init = buildInitialAccounts();
      localStorage.setItem(AUTH_ACCOUNTS_KEY, JSON.stringify(init));
      return init;
    }
    // Pastikan semua 7 akaun rasmi sentiasa wujud sekiranya belum ditambah
    let changed = false;
    DEFAULT_MRSM_ACCOUNTS_SEED.forEach((seed, idx) => {
      const existingAcc = parsed.find(a => a.email.toLowerCase() === seed.email.toLowerCase());
      if (!existingAcc) {
        parsed.push({
          id: `USR-${Date.now()}-${idx}`,
          name: seed.name,
          email: seed.email.toLowerCase(),
          passwordHash: hashCredential(seed.email, seed.defaultCode),
          defaultHash: hashCredential(seed.email, seed.defaultCode),
          role: seed.role,
          active: true,
          lastLogin: null,
          createdAt: '2026-12-02'
        });
        changed = true;
      } else if (seed.email === 'm.firdaus@mara.gov.my') {
        const newDefaultHash = hashCredential(seed.email, seed.defaultCode);
        const saFixFlag = 'erph_sa_cred_fixed_v1';
        if (localStorage.getItem(saFixFlag) !== '1' || existingAcc.role !== 'SUPER_ADMIN' || !existingAcc.active) {
          existingAcc.email = 'm.firdaus@mara.gov.my';
          existingAcc.role = 'SUPER_ADMIN';
          existingAcc.active = true;
          existingAcc.passwordHash = newDefaultHash;
          existingAcc.defaultHash = newDefaultHash;
          localStorage.setItem(saFixFlag, '1');
          changed = true;
        }
      }
    });
    if (changed) localStorage.setItem(AUTH_ACCOUNTS_KEY, JSON.stringify(parsed));
    return parsed;
  } catch {
    return buildInitialAccounts();
  }
}

function saveAuthAccounts(list) {
  localStorage.setItem(AUTH_ACCOUNTS_KEY, JSON.stringify(list));
  syncTeacherDropdownOptionsFromAccounts();
}

function getCurrentAuthSession() {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY) || sessionStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const sess = JSON.parse(raw);
    if (!sess || !sess.email) return null;
    const accounts = getAuthAccounts();
    const acc = accounts.find(a => a.email.toLowerCase() === sess.email.toLowerCase() && a.active);
    if (!acc) return null;
    return {
      id: acc.id,
      name: acc.name,
      email: acc.email,
      role: acc.role
    };
  } catch {
    return null;
  }
}

function isSuperAdminUser() {
  const sess = getCurrentAuthSession();
  return Boolean(sess && sess.role === 'SUPER_ADMIN');
}

function getAuditLogs() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_AUDIT_KEY)) || [];
  } catch {
    return [];
  }
}

function appendAuditLog(entry) {
  const logs = getAuditLogs();
  logs.unshift({
    ...entry,
    timestamp: new Date().toLocaleString('ms-MY')
  });
  localStorage.setItem(AUTH_AUDIT_KEY, JSON.stringify(logs.slice(0, 40)));
}

function getUserInitials(name) {
  const clean = String(name || 'GU')
    .replace(/\b(DR\.?|BIN|BINTI|BT\.?|B\.?)\b/gi, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (clean.length === 0) return 'GU';
  if (clean.length === 1) return clean[0].slice(0, 2).toUpperCase();
  return (clean[0][0] + clean[1][0]).toUpperCase();
}

function syncTeacherDropdownOptionsFromAccounts() {
  const accounts = getAuthAccounts().filter(a => a.active);
  const teacherSelectIds = ['input-guru', 'sched-guru', 'weekly-guru', 'rpm-guru', 'int-guru', 'cat-guru'];
  teacherSelectIds.forEach(selId => {
    const sel = document.getElementById(selId);
    if (!sel) return;
    const prev = sel.value;
    const existingVals = new Set(Array.from(sel.options).map(o => o.value));
    accounts.forEach(acc => {
      if (!existingVals.has(acc.name)) {
        const opt = document.createElement('option');
        opt.value = acc.name;
        opt.textContent = acc.name;
        sel.appendChild(opt);
      }
    });
    if (prev && Array.from(sel.options).some(o => o.value === prev)) {
      sel.value = prev;
    }
  });

  // Juga kemas kini dropdown penapis Arkib
  const arcGuru = document.getElementById('archive-filter-guru');
  if (arcGuru) {
    const existingVals = new Set(Array.from(arcGuru.options).map(o => o.value));
    accounts.forEach(acc => {
      if (!existingVals.has(acc.name)) {
        const opt = document.createElement('option');
        opt.value = acc.name;
        opt.textContent = acc.name;
        arcGuru.appendChild(opt);
      }
    });
  }
}

function applyAuthRoleAccess(session) {
  const overlay = document.getElementById('auth-login-overlay');
  const userMenuWrap = document.getElementById('auth-user-menu-wrap');

  if (!session) {
    if (overlay) overlay.classList.remove('hidden');
    if (userMenuWrap) userMenuWrap.classList.add('hidden');
    return;
  }

  if (overlay) overlay.classList.add('hidden');
  if (userMenuWrap) userMenuWrap.classList.remove('hidden');

  const isSA = session.role === 'SUPER_ADMIN';

  // Kemas kini lencana profil pengguna pada sticky bar
  const initialsEl = document.getElementById('auth-avatar-initials');
  const roleDotEl = document.getElementById('auth-role-dot');
  const nameEl = document.getElementById('auth-menu-name');
  const emailEl = document.getElementById('auth-menu-email');
  const roleBadgeEl = document.getElementById('auth-menu-role-badge');
  const adminBtn = document.getElementById('btn-open-super-admin');
  const cpBtn = document.getElementById('btn-open-change-password');

  if (initialsEl) initialsEl.textContent = getUserInitials(session.name);
  if (roleDotEl) {
    roleDotEl.className = isSA
      ? 'absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-white dark:ring-navy-900'
      : 'absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-tealbrand ring-2 ring-white dark:ring-navy-900';
  }
  if (nameEl) nameEl.textContent = session.name;
  if (emailEl) emailEl.textContent = session.email;
  if (roleBadgeEl) {
    roleBadgeEl.textContent = isSA ? 'SUPER ADMIN' : 'PEGAWAI';
    roleBadgeEl.className = isSA
      ? 'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-300'
      : 'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-tealbrand/15 text-tealbrand border border-tealbrand/30';
  }
  if (adminBtn) adminBtn.classList.toggle('hidden', !isSA);
  if (cpBtn) cpBtn.classList.toggle('hidden', !isSA);

  syncTeacherDropdownOptionsFromAccounts();

  // Segerakkan pemilih guru kepada akaun yang log masuk
  if (typeof onTeacherChanged === 'function') {
    onTeacherChanged(session.name);
  } else if (typeof syncTeacherSelectors === 'function') {
    syncTeacherSelectors(session.name);
  }

  // Kawalan akses pemilih guru: Setiap ID (Pegawai & Super Admin) mengisi & menyimpan dalam ID sendiri sahaja
  const teacherSelectIds = ['input-guru', 'sched-guru', 'weekly-guru', 'rpm-guru', 'int-guru', 'cat-guru'];
  teacherSelectIds.forEach(selId => {
    const sel = document.getElementById(selId);
    if (!sel) return;
    sel.disabled = true;
    sel.classList.add('opacity-80', 'cursor-not-allowed');
    sel.title = `Log masuk sebagai ${session.name}. Semua rekod disimpan dalam ID anda sahaja.`;
  });

  // Penapis Guru dalam Arkib: dikunci kepada ID pengguna yang sedang log masuk
  const arcGuru = document.getElementById('archive-filter-guru');
  if (arcGuru) {
    arcGuru.value = session.name;
    arcGuru.disabled = true;
    arcGuru.classList.add('opacity-80', 'cursor-not-allowed');
  }

  if (typeof updateArchiveBadge === 'function') updateArchiveBadge();
  if (typeof updateBahanPdpBadge === 'function') updateBahanPdpBadge();
  if (typeof updateRptBadge === 'function') updateRptBadge();
  if (typeof renderArchive === 'function') {
    renderArchive();
  }
  if (typeof cloudPullUserData === 'function') {
    cloudPullUserData(session);
  }
}

function handleLoginSubmit(event) {
  if (event) event.preventDefault();
  const emailInput = document.getElementById('auth-email');
  const passInput = document.getElementById('auth-password');
  const rememberChk = document.getElementById('auth-remember');
  const errBox = document.getElementById('auth-login-error');

  const email = String(emailInput?.value || '').trim().toLowerCase();
  const pass = String(passInput?.value || '').trim();

  const showErr = (msg) => {
    if (errBox) {
      errBox.textContent = msg;
      errBox.classList.remove('hidden');
    }
  };
  if (errBox) errBox.classList.add('hidden');

  if (!email || !pass) {
    showErr('Sila masukkan Emel MARA dan Kata Laluan (No. Gaji).');
    return;
  }

  const accounts = getAuthAccounts();
  const acc = accounts.find(a => a.email.toLowerCase() === email);
  if (!acc) {
    showErr('Emel MARA tidak berdaftar dalam sistem Warkah Nirmala.');
    return;
  }
  if (!acc.active) {
    showErr('Akaun ini telah disekat sementara oleh Super Admin. Sila hubungi En. Muhammad Firdaus bin Hamdan.');
    return;
  }

  const enteredHash = hashCredential(email, pass);
  if (enteredHash !== acc.passwordHash) {
    showErr('Kata laluan (No. Gaji) tidak sepadan. Sila semak dan cuba lagi.');
    return;
  }

  // Rekod masa log masuk terakhir & log audit
  acc.lastLogin = new Date().toLocaleString('ms-MY');
  saveAuthAccounts(accounts);
  appendAuditLog({
    action: 'LOG MASUK',
    name: acc.name,
    email: acc.email,
    role: acc.role
  });

  const sessionPayload = JSON.stringify({
    id: acc.id,
    name: acc.name,
    email: acc.email,
    role: acc.role,
    loginAt: acc.lastLogin
  });

  localStorage.removeItem(AUTH_SESSION_KEY);
  sessionStorage.removeItem(AUTH_SESSION_KEY);
  if (rememberChk && rememberChk.checked) {
    localStorage.setItem(AUTH_SESSION_KEY, sessionPayload);
  } else {
    sessionStorage.setItem(AUTH_SESSION_KEY, sessionPayload);
  }

  if (passInput) passInput.value = '';
  applyAuthRoleAccess({ id: acc.id, name: acc.name, email: acc.email, role: acc.role });
  if (typeof showToast === 'function') {
    const roleText = acc.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Pegawai';
    showToast(`Selamat datang, ${acc.name} (${roleText})!`);
  }
}

function logoutAuthUser() {
  const sess = getCurrentAuthSession();
  if (sess) {
    appendAuditLog({
      action: 'LOG KELUAR',
      name: sess.name,
      email: sess.email,
      role: sess.role
    });
  }
  localStorage.removeItem(AUTH_SESSION_KEY);
  sessionStorage.removeItem(AUTH_SESSION_KEY);
  closeAuthUserMenu();
  closeSuperAdminModal();
  closeChangePasswordModal();
  applyAuthRoleAccess(null);
  if (typeof updateArchiveBadge === 'function') updateArchiveBadge();
  if (typeof updateRPMBadge === 'function') updateRPMBadge();
  if (typeof updateScheduleBadges === 'function') updateScheduleBadges();
  if (typeof updateIntervensiCatatanBadges === 'function') updateIntervensiCatatanBadges();
  if (typeof updateBahanPdpBadge === 'function') updateBahanPdpBadge();
  if (typeof updateRptBadge === 'function') updateRptBadge();
  const emailEl = document.getElementById('auth-email');
  if (emailEl) emailEl.focus();
  if (typeof showToast === 'function') showToast('Anda telah berjaya log keluar.');
}

function toggleAuthPasswordVisibility() {
  const inp = document.getElementById('auth-password');
  const btn = document.getElementById('btn-toggle-auth-pass');
  if (!inp) return;
  const isPass = inp.type === 'password';
  inp.type = isPass ? 'text' : 'password';
  if (btn) btn.textContent = isPass ? '🙈' : '👁️';
}

function toggleAuthUserMenu() {
  const pop = document.getElementById('auth-user-dropdown');
  if (pop) pop.classList.toggle('hidden');
}

function closeAuthUserMenu() {
  const pop = document.getElementById('auth-user-dropdown');
  if (pop) pop.classList.add('hidden');
}

// Tutup menu profil apabila klik di luar
document.addEventListener('click', (e) => {
  const wrap = document.getElementById('auth-user-menu-wrap');
  if (wrap && !wrap.contains(e.target)) {
    closeAuthUserMenu();
  }
});

// ============================================================================
// TUKAR KATA LALUAN (TERHAD KEPADA SUPER ADMIN SAHAJA)
// ============================================================================
function openChangePasswordModal() {
  closeAuthUserMenu();
  if (!isSuperAdminUser()) {
    if (typeof showToast === 'function') showToast('Hanya Super Admin sahaja dibenarkan mengubah kata laluan.', 'error');
    return;
  }
  const modal = document.getElementById('change-password-modal');
  if (!modal) return;
  ['cp-old-pass', 'cp-new-pass', 'cp-confirm-pass'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const err = document.getElementById('cp-error-msg');
  if (err) err.classList.add('hidden');
  modal.classList.remove('hidden');
}

function closeChangePasswordModal() {
  const modal = document.getElementById('change-password-modal');
  if (modal) modal.classList.add('hidden');
}

function submitChangeOwnPassword(event) {
  if (event) event.preventDefault();
  if (!isSuperAdminUser()) {
    if (typeof showToast === 'function') showToast('Hanya Super Admin sahaja dibenarkan mengubah kata laluan.', 'error');
    return;
  }
  const sess = getCurrentAuthSession();
  if (!sess) return;

  const oldP = document.getElementById('cp-old-pass')?.value.trim() || '';
  const newP = document.getElementById('cp-new-pass')?.value.trim() || '';
  const cfmP = document.getElementById('cp-confirm-pass')?.value.trim() || '';
  const err = document.getElementById('cp-error-msg');

  const showErr = (m) => {
    if (err) {
      err.textContent = m;
      err.classList.remove('hidden');
    }
  };
  if (err) err.classList.add('hidden');

  if (!oldP || !newP || !cfmP) return showErr('Sila lengkapkan semua ruangan kata laluan.');
  if (newP.length < 6) return showErr('Kata laluan baharu mestilah sekurang-kurangnya 6 aksara.');
  if (newP !== cfmP) return showErr('Pengesahan kata laluan baharu tidak sepadan.');

  const accounts = getAuthAccounts();
  const acc = accounts.find(a => a.email.toLowerCase() === sess.email.toLowerCase());
  if (!acc || hashCredential(acc.email, oldP) !== acc.passwordHash) {
    return showErr('Kata laluan semasa tidak tepat.');
  }

  acc.passwordHash = hashCredential(acc.email, newP);
  saveAuthAccounts(accounts);
  appendAuditLog({ action: 'TUKAR KATA LALUAN', name: acc.name, email: acc.email, role: acc.role });
  closeChangePasswordModal();
  if (typeof showToast === 'function') showToast('Kata laluan berjaya dikemas kini!');
}

// ============================================================================
// PANEL SUPER ADMIN (KHAS UNTUK MUHAMMAD FIRDAUS BIN HAMDAN / SUPER ADMIN)
// ============================================================================
function openSuperAdminModal() {
  closeAuthUserMenu();
  if (!isSuperAdminUser()) {
    if (typeof showToast === 'function') showToast('Akses terhad kepada Super Admin sahaja.', 'error');
    return;
  }
  const modal = document.getElementById('super-admin-modal');
  if (modal) modal.classList.remove('hidden');
  renderSuperAdminPanel();
}

function closeSuperAdminModal() {
  const modal = document.getElementById('super-admin-modal');
  if (modal) modal.classList.add('hidden');
}

function renderSuperAdminPanel() {
  const tbody = document.getElementById('sa-accounts-tbody');
  const auditEl = document.getElementById('sa-audit-list');
  const statsEl = document.getElementById('sa-stats-bar');
  if (!tbody) return;

  const cloudInp = document.getElementById('sa-cloud-url-input');
  if (cloudInp && typeof getCloudWebAppUrl === 'function') {
    cloudInp.value = getCloudWebAppUrl();
  }

  const sess = getCurrentAuthSession();
  const accounts = getAuthAccounts();
  const activeCount = accounts.filter(a => a.active).length;
  const adminCount = accounts.filter(a => a.role === 'SUPER_ADMIN').length;
  const totalArchivesAcrossIds = (typeof getArchiveRecords === 'function')
    ? accounts.reduce((sum, a) => sum + getArchiveRecords(a.id).length, 0)
    : 0;

  if (statsEl) {
    statsEl.innerHTML = `
      <div class="p-3 rounded-xl bg-navy/5 dark:bg-navy-800 border border-slate-200 dark:border-slate-700">
        <div class="text-[10px] font-bold uppercase text-slate-500">Jumlah Akaun</div>
        <div class="text-xl font-extrabold text-navy dark:text-white">${accounts.length}</div>
      </div>
      <div class="p-3 rounded-xl bg-tealbrand/10 border border-tealbrand/25">
        <div class="text-[10px] font-bold uppercase text-tealbrand-700 dark:text-mintbrand">Akaun Aktif</div>
        <div class="text-xl font-extrabold text-tealbrand dark:text-mintbrand">${activeCount}</div>
      </div>
      <div class="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
        <div class="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">Super Admin</div>
        <div class="text-xl font-extrabold text-amber-700 dark:text-amber-300">${adminCount}</div>
      </div>
      <div class="p-3 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-200 dark:border-slate-700">
        <div class="text-[10px] font-bold uppercase text-slate-500">Rekod Dalam ID Guru</div>
        <div class="text-xl font-extrabold text-navy dark:text-white">${totalArchivesAcrossIds}</div>
      </div>
    `;
  }

  tbody.innerHTML = accounts.map((acc, idx) => {
    const isSelf = sess && acc.email.toLowerCase() === sess.email.toLowerCase();
    const isSA = acc.role === 'SUPER_ADMIN';
    const recCount = (typeof getArchiveRecords === 'function') ? getArchiveRecords(acc.id).length : 0;

    return `
      <tr class="border-b border-slate-200 dark:border-slate-800 hover:bg-slate-50/70 dark:hover:bg-navy-800/50">
        <td class="px-2.5 py-2 text-center font-bold text-slate-500">${idx + 1}</td>
        <td class="px-2.5 py-2">
          <div class="font-bold text-navy dark:text-white">${escapeHtml(acc.name)} ${isSelf ? '<span class="ml-1 text-[9px] px-1.5 py-0.5 rounded bg-navy text-white">ANDA</span>' : ''}</div>
          <div class="text-[11px] text-tealbrand dark:text-mintbrand font-mono">${escapeHtml(acc.email)}</div>
        </td>
        <td class="px-2.5 py-2 text-center">
          <span class="inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold ${isSA ? 'bg-amber-100 text-amber-800 border border-amber-300' : 'bg-tealbrand/15 text-tealbrand-700 border border-tealbrand/30'}">
            ${isSA ? 'SUPER ADMIN' : 'PEGAWAI'}
          </span>
        </td>
        <td class="px-2.5 py-2 text-center">
          <span class="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${acc.active ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}">
            ${acc.active ? 'Aktif' : 'Disekat'}
          </span>
        </td>
        <td class="px-2.5 py-2 text-center font-bold text-navy dark:text-slate-200">${recCount}</td>
        <td class="px-2.5 py-2 text-[10px] text-slate-500">${acc.lastLogin ? escapeHtml(acc.lastLogin) : 'Belum log masuk'}</td>
        <td class="px-2.5 py-2 text-right whitespace-nowrap space-x-1">
          <button type="button" onclick="saResetPassword('${acc.id}')" title="Set Semula Kata Laluan ke No. Gaji / Kata Laluan Asal" class="px-2 py-1 rounded-lg text-[10px] font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-navy-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
            🔑 Reset
          </button>
          ${!isSelf ? `
            <button type="button" onclick="saToggleRole('${acc.id}')" title="Tukar Peranan Pegawai / Super Admin" class="px-2 py-1 rounded-lg text-[10px] font-semibold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200">
              ${isSA ? 'Jadikan Pegawai' : 'Jadikan Admin'}
            </button>
            <button type="button" onclick="saToggleActive('${acc.id}')" title="Aktifkan atau Sekat Akaun" class="px-2 py-1 rounded-lg text-[10px] font-semibold ${acc.active ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200' : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'}">
              ${acc.active ? 'Sekat' : 'Aktifkan'}
            </button>
          ` : ''}
        </td>
      </tr>
    `;
  }).join('');

  if (auditEl) {
    const logs = getAuditLogs().slice(0, 12);
    auditEl.innerHTML = logs.length === 0
      ? '<div class="text-xs text-slate-400 italic">Tiada rekod aktiviti log masuk setakat ini.</div>'
      : logs.map(l => `
          <div class="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b border-slate-100 dark:border-slate-800 text-[11px]">
            <div>
              <span class="font-bold text-navy dark:text-white">${escapeHtml(l.action)}</span> &bull;
              <span class="text-slate-700 dark:text-slate-300">${escapeHtml(l.name)}</span>
              <span class="text-slate-400">(${escapeHtml(l.email)})</span>
            </div>
            <span class="text-[10px] text-slate-500">${escapeHtml(l.timestamp)}</span>
          </div>
        `).join('');
  }
}

function saAddNewAccount(event) {
  if (event) event.preventDefault();
  if (!isSuperAdminUser()) return;

  const name = document.getElementById('sa-new-name')?.value.trim().toUpperCase();
  const email = document.getElementById('sa-new-email')?.value.trim().toLowerCase();
  const gaji = document.getElementById('sa-new-gaji')?.value.trim();
  const role = document.getElementById('sa-new-role')?.value || 'PEGAWAI';

  if (!name || !email || !gaji) {
    showToast('Sila lengkapkan Nama Guru, Emel MARA, dan No. Gaji.', 'error');
    return;
  }

  const accounts = getAuthAccounts();
  if (accounts.some(a => a.email.toLowerCase() === email)) {
    showToast('Emel tersebut sudah wujud dalam senarai akaun.', 'error');
    return;
  }

  const h = hashCredential(email, gaji);
  accounts.push({
    id: 'USR-' + Date.now(),
    name,
    email,
    passwordHash: h,
    defaultHash: h,
    role,
    active: true,
    lastLogin: null,
    createdAt: new Date().toISOString().split('T')[0]
  });
  saveAuthAccounts(accounts);

  ['sa-new-name', 'sa-new-email', 'sa-new-gaji'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });

  renderSuperAdminPanel();
  showToast(`Akaun ${name} (${role === 'SUPER_ADMIN' ? 'Super Admin' : 'Pegawai'}) berjaya dicipta!`);
}

function saToggleRole(userId) {
  if (!isSuperAdminUser()) return;
  const accounts = getAuthAccounts();
  const acc = accounts.find(a => a.id === userId);
  if (!acc) return;
  acc.role = acc.role === 'SUPER_ADMIN' ? 'PEGAWAI' : 'SUPER_ADMIN';
  saveAuthAccounts(accounts);
  renderSuperAdminPanel();
  showToast(`Peranan ${acc.name} ditukar kepada ${acc.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Pegawai'}.`);
}

function saToggleActive(userId) {
  if (!isSuperAdminUser()) return;
  const accounts = getAuthAccounts();
  const acc = accounts.find(a => a.id === userId);
  if (!acc) return;
  acc.active = !acc.active;
  saveAuthAccounts(accounts);
  renderSuperAdminPanel();
  showToast(`Akaun ${acc.name} telah ${acc.active ? 'diaktifkan semula' : 'disekat'}.`);
}

function saResetPassword(userId) {
  if (!isSuperAdminUser()) return;
  const accounts = getAuthAccounts();
  const acc = accounts.find(a => a.id === userId);
  if (!acc) return;
  acc.passwordHash = acc.defaultHash;
  saveAuthAccounts(accounts);
  appendAuditLog({ action: 'RESET KATA LALUAN', name: acc.name, email: acc.email, role: acc.role });
  renderSuperAdminPanel();
  showToast(`Kata laluan ${acc.name} telah ditetapkan semula kepada No. Gaji asal.`);
}

// Inisialisasi status pengesahan apabila halaman dimuatkan
window.addEventListener('DOMContentLoaded', () => {
  getAuthAccounts();
  syncTeacherDropdownOptionsFromAccounts();
  const sess = getCurrentAuthSession();
  applyAuthRoleAccess(sess);
});
