// ============================================================================
// MODUL PENYELARASAN AWAN (GOOGLE SHEETS & GOOGLE DRIVE) — WARKAH NIRMALA
// Menyimpan & menyelaraskan data per ID pengguna secara automatik merentas peranti
// ============================================================================

const CLOUD_URL_STORAGE_KEY = 'erph_bm_2027_gas_webapp_url_v1';
const DEFAULT_GAS_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbyWwzWibN7y11BpaLUd1HB6g4F0zFeZRV9SbvcFnkxPWTyP_rEZMtw8R6ZatIdICRf3/exec';

function getCloudWebAppUrl() {
  try {
    const custom = localStorage.getItem(CLOUD_URL_STORAGE_KEY);
    if (custom && /^https:\/\/script\.google\.com\/macros\/s\//i.test(custom.trim())) {
      return custom.trim();
    }
  } catch {}
  return DEFAULT_GAS_WEBAPP_URL;
}

function setCloudStatusPill(state, text) {
  const pill = document.getElementById('cloud-sync-pill');
  if (!pill) return;
  const styles = {
    idle: 'bg-slate-100 dark:bg-navy-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700',
    syncing: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    ok: 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    err: 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
  };
  pill.className = `hidden xl:inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold border transition ${styles[state] || styles.idle}`;
  pill.textContent = text;
}

async function callGasBackend(payload) {
  const url = getCloudWebAppUrl();
  if (!url) return null;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function cloudSyncBucket(bucket, data) {
  const url = getCloudWebAppUrl();
  const sess = (typeof getCurrentAuthSession === 'function') ? getCurrentAuthSession() : null;
  if (!url || !sess || !sess.id) return false;

  try {
    setCloudStatusPill('syncing', '☁️ Menyimpan...');
    const out = await callGasBackend({
      action: 'saveBucket',
      userId: sess.id,
      teacherName: sess.name,
      bucket,
      data
    });
    if (out && out.ok) {
      setCloudStatusPill('ok', '☁️ Disimpan');
      return true;
    }
    setCloudStatusPill('err', '☁️ Ralat Sync');
    return false;
  } catch {
    setCloudStatusPill('err', '☁️ Luar Talian');
    return false;
  }
}

async function cloudUploadFileToDrive(fileObj) {
  const url = getCloudWebAppUrl();
  const sess = (typeof getCurrentAuthSession === 'function') ? getCurrentAuthSession() : null;
  if (!url || !sess || !fileObj || !fileObj.dataUrl) return null;

  try {
    setCloudStatusPill('syncing', '☁️ Muat Naik Drive...');
    const out = await callGasBackend({
      action: 'uploadFile',
      userId: sess.id,
      teacherName: sess.name,
      fileName: fileObj.name,
      mimeType: fileObj.type,
      base64Data: fileObj.dataUrl
    });
    if (out && out.ok && out.driveUrl) {
      setCloudStatusPill('ok', '☁️ Disimpan');
      return out;
    }
    setCloudStatusPill('err', '☁️ Ralat Drive');
    return null;
  } catch {
    setCloudStatusPill('err', '☁️ Luar Talian');
    return null;
  }
}

async function cloudPullUserData(session) {
  const url = getCloudWebAppUrl();
  if (!url || !session || !session.id) {
    setCloudStatusPill('idle', '☁️ Storan Tempatan');
    return false;
  }

  try {
    setCloudStatusPill('syncing', '☁️ Menyelaras...');
    const out = await callGasBackend({
      action: 'loadUserData',
      userId: session.id,
      teacherName: session.name
    });
    if (!out || !out.ok) {
      setCloudStatusPill('err', '☁️ Ralat Sync');
      return false;
    }

    if (Array.isArray(out.archive) && typeof getArchiveStorageKey === 'function') {
      localStorage.setItem(getArchiveStorageKey(session.id), JSON.stringify(out.archive));
    }
    if (out.schedule && typeof getAllSchedulesStore === 'function' && typeof SCHEDULE_STORAGE_KEY !== 'undefined') {
      const store = getAllSchedulesStore();
      store[session.name] = out.schedule;
      localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(store));
    }
    if (Array.isArray(out.intervensi) && typeof INTERVENSI_STORAGE_KEY !== 'undefined') {
      const map = (typeof getStoreMap === 'function') ? getStoreMap(INTERVENSI_STORAGE_KEY) : {};
      map[session.name] = out.intervensi;
      localStorage.setItem(INTERVENSI_STORAGE_KEY, JSON.stringify(map));
    }
    if (Array.isArray(out.catatan) && typeof CATATAN_STORAGE_KEY !== 'undefined') {
      const map = (typeof getStoreMap === 'function') ? getStoreMap(CATATAN_STORAGE_KEY) : {};
      map[session.name] = out.catatan;
      localStorage.setItem(CATATAN_STORAGE_KEY, JSON.stringify(map));
    }
    if (Array.isArray(out.bahan) && typeof getBahanStorageKey === 'function') {
      localStorage.setItem(getBahanStorageKey(), JSON.stringify(out.bahan));
    }
    if (Array.isArray(out.rpt) && typeof getRptStorageKey === 'function') {
      localStorage.setItem(getRptStorageKey(), JSON.stringify(out.rpt));
    }

    if (typeof updateArchiveBadge === 'function') updateArchiveBadge();
    if (typeof updateScheduleBadges === 'function') updateScheduleBadges();
    if (typeof updateRPMBadge === 'function') updateRPMBadge();
    if (typeof updateIntervensiCatatanBadges === 'function') updateIntervensiCatatanBadges();
    if (typeof updateBahanPdpBadge === 'function') updateBahanPdpBadge();
    if (typeof updateRptBadge === 'function') updateRptBadge();
    if (typeof renderArchive === 'function') renderArchive();
    if (typeof renderBahanPdpView === 'function') renderBahanPdpView();
    if (typeof renderRptView === 'function') renderRptView();

    setCloudStatusPill('ok', '☁️ Diselaraskan');
    return true;
  } catch {
    setCloudStatusPill('err', '☁️ Luar Talian');
    return false;
  }
}

function saveCloudWebAppUrlFromAdmin() {
  const inp = document.getElementById('sa-cloud-url-input');
  if (!inp) return;
  const val = inp.value.trim();
  if (!val) {
    localStorage.removeItem(CLOUD_URL_STORAGE_KEY);
    setCloudStatusPill('idle', '☁️ Storan Tempatan');
    if (typeof showToast === 'function') showToast('URL Storan Awan dikosongkan.');
    return;
  }
  if (!/^https:\/\/script\.google\.com\/macros\/s\//i.test(val)) {
    if (typeof showToast === 'function') showToast('Sila masukkan URL Google Apps Script Web App yang sah (https://script.google.com/macros/s/...).', 'error');
    return;
  }
  localStorage.setItem(CLOUD_URL_STORAGE_KEY, val);
  testCloudWebAppConnection();
}

async function testCloudWebAppConnection() {
  const statusEl = document.getElementById('sa-cloud-status-msg');
  try {
    if (statusEl) statusEl.textContent = '⏳ Menguji sambungan Google Sheets & Drive...';
    const out = await callGasBackend({ action: 'ping' });
    if (out && out.ok) {
      if (statusEl) {
        statusEl.innerHTML = `✅ <strong>Disambungkan!</strong> <a href="${escapeHtml(out.spreadsheetUrl)}" target="_blank" class="underline text-tealbrand">Buka Google Sheet</a> &bull; <a href="${escapeHtml(out.folderUrl)}" target="_blank" class="underline text-tealbrand">Buka Folder Drive</a>`;
      }
      setCloudStatusPill('ok', '☁️ Diselaraskan');
      const sess = (typeof getCurrentAuthSession === 'function') ? getCurrentAuthSession() : null;
      if (sess) cloudPullUserData(sess);
    } else {
      if (statusEl) statusEl.textContent = '❌ Gagal menyambung. Pastikan akses Web App ditetapkan kepada "Anyone".';
    }
  } catch {
    if (statusEl) statusEl.textContent = '❌ Tidak dapat menghubungi URL Web App. Semak pautan atau kebenaran akses.';
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const url = getCloudWebAppUrl();
  setCloudStatusPill(url ? 'ok' : 'idle', url ? '☁️ Awan Aktif' : '☁️ Storan Tempatan');
});
