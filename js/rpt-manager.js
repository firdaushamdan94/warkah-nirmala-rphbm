// ============================================================================
// MODUL RPT (RANCANGAN PENGAJARAN TAHUNAN) MENGIKUT TINGKATAN — WARKAH NIRMALA
// Terasing mengikut ID pengguna & menyokong Google Sheets / Google Drive
// ============================================================================

const RPT_STORAGE_PREFIX = 'erph_bm_2027_rpt_v1';
const MAX_RPT_FILE_BYTES = 2 * 1024 * 1024; // 2MB had selamat localStorage
const RPT_TINGKATAN_LIST = [
  'Tingkatan 1',
  'Tingkatan 2',
  'Tingkatan 3',
  'Tingkatan 4',
  'Tingkatan 5'
];
const RPT_TINGKATAN_LABELS = {
  'Tingkatan 1': 'Tingkatan 1 (KP2027)',
  'Tingkatan 2': 'Tingkatan 2 (KSSM)',
  'Tingkatan 3': 'Tingkatan 3 (KSSM)',
  'Tingkatan 4': 'Tingkatan 4 (KSSM)',
  'Tingkatan 5': 'Tingkatan 5 (KSSM)'
};

let pendingRptFile = null;
let activeRptTingkatanFilter = 'ALL';

function getRptStorageKey() {
  const sess = (typeof getCurrentAuthSession === 'function') ? getCurrentAuthSession() : null;
  if (sess && sess.id) return `${RPT_STORAGE_PREFIX}__${sess.id}`;
  const guru = (typeof getCurrentTeacher === 'function') ? getCurrentTeacher() : 'default';
  return `${RPT_STORAGE_PREFIX}__${String(guru).replace(/\s+/g, '_')}`;
}

function getRptList() {
  try {
    const raw = localStorage.getItem(getRptStorageKey());
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRptList(list) {
  try {
    localStorage.setItem(getRptStorageKey(), JSON.stringify(list));
    updateRptBadge();
    if (typeof cloudSyncBucket === 'function') cloudSyncBucket('rpt', list);
    return true;
  } catch {
    if (typeof showToast === 'function') {
      showToast('Ruang storan pelayar penuh. Sila guna pautan Google Drive / padam fail lama.', 'error');
    }
    return false;
  }
}

function updateRptBadge() {
  const badge = document.getElementById('rpt-count-badge');
  if (!badge) return;
  const sess = (typeof getCurrentAuthSession === 'function') ? getCurrentAuthSession() : null;
  badge.textContent = sess ? getRptList().length : 0;
}

function selectRptTingkatan(tingkatan) {
  activeRptTingkatanFilter = tingkatan || 'ALL';
  if (tingkatan && tingkatan !== 'ALL') {
    const formSelect = document.getElementById('rpt-tingkatan');
    if (formSelect) formSelect.value = tingkatan;
  }
  renderRptView();
}

function onRptFileSelected(input) {
  const file = input?.files?.[0];
  const infoEl = document.getElementById('rpt-file-info');
  if (!file) {
    pendingRptFile = null;
    if (infoEl) infoEl.textContent = 'Tiada fail dipilih (maks. 2MB).';
    return;
  }
  if (file.size > MAX_RPT_FILE_BYTES) {
    pendingRptFile = null;
    input.value = '';
    if (infoEl) infoEl.textContent = 'Fail melebihi had 2MB. Sila guna Pautan URL Google Drive.';
    if (typeof showToast === 'function') {
      showToast('Saiz fail melebihi 2MB. Guna Pautan URL untuk fail besar.', 'error');
    }
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    pendingRptFile = {
      name: file.name,
      type: file.type || 'application/octet-stream',
      size: file.size,
      dataUrl: reader.result
    };
    const kb = Math.max(1, Math.round(file.size / 1024));
    if (infoEl) infoEl.textContent = `Dipilih: ${file.name} (${kb} KB)`;
    const tajukEl = document.getElementById('rpt-tajuk');
    if (tajukEl && !tajukEl.value.trim()) {
      tajukEl.value = file.name.replace(/\.[^.]+$/, '');
    }
  };
  reader.onerror = () => {
    pendingRptFile = null;
    if (typeof showToast === 'function') showToast('Gagal membaca fail.', 'error');
  };
  reader.readAsDataURL(file);
}

async function addRptItem() {
  const tingkatan = document.getElementById('rpt-tingkatan')?.value || 'Tingkatan 1';
  const minggu = document.getElementById('rpt-minggu')?.value.trim() || '';
  const tajuk = document.getElementById('rpt-tajuk')?.value.trim() || '';
  const sksp = document.getElementById('rpt-sksp')?.value.trim() || '';
  const urlRaw = document.getElementById('rpt-url')?.value.trim() || '';
  const catatan = document.getElementById('rpt-catatan')?.value.trim() || '';

  if (!tajuk) {
    if (typeof showToast === 'function') showToast('Sila masukkan Tajuk / Unit RPT.', 'error');
    return;
  }

  let normalizedUrl = urlRaw;
  if (normalizedUrl && !/^https?:\/\//i.test(normalizedUrl)) {
    normalizedUrl = 'https://' + normalizedUrl;
  }

  let savedFileMeta = pendingRptFile ? { ...pendingRptFile } : null;
  if (pendingRptFile && typeof cloudUploadFileToDrive === 'function' && typeof getCloudWebAppUrl === 'function' && getCloudWebAppUrl()) {
    const driveRes = await cloudUploadFileToDrive(pendingRptFile);
    if (driveRes && driveRes.driveUrl) {
      normalizedUrl = normalizedUrl || driveRes.driveUrl;
      savedFileMeta = {
        name: pendingRptFile.name,
        type: pendingRptFile.type,
        size: pendingRptFile.size,
        driveUrl: driveRes.driveUrl,
        downloadUrl: driveRes.downloadUrl
      };
    }
  }

  const item = {
    id: 'RPT-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    tingkatan,
    minggu: minggu || 'Sepanjang Tahun',
    tajuk,
    sksp,
    url: normalizedUrl,
    file: savedFileMeta,
    catatan,
    savedAt: new Date().toLocaleString('ms-MY')
  };

  const list = getRptList();
  list.unshift(item);
  if (!saveRptList(list)) return;

  ['rpt-minggu', 'rpt-tajuk', 'rpt-sksp', 'rpt-url', 'rpt-catatan'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const fileInp = document.getElementById('rpt-file');
  if (fileInp) fileInp.value = '';
  pendingRptFile = null;
  const infoEl = document.getElementById('rpt-file-info');
  if (infoEl) infoEl.textContent = 'Tiada fail dipilih (maks. 2MB).';

  renderRptView();
  if (typeof showToast === 'function') showToast(`RPT "${tajuk}" (${tingkatan}) berjaya disimpan!`);
}

function deleteRptItem(id) {
  const list = getRptList().filter(r => r.id !== id);
  saveRptList(list);
  renderRptView();
  if (typeof showToast === 'function') showToast('Item RPT telah dipadam.');
}

function useRptInRph(id) {
  const item = getRptList().find(r => r.id === id);
  if (!item) return;

  const formEl = document.getElementById('select-form');
  if (formEl) {
    const numMatch = String(item.tingkatan || '').match(/(\d)/);
    if (numMatch) {
      const targetVal = Array.from(formEl.options).find(opt => opt.value.includes(numMatch[1]) || opt.textContent.includes(numMatch[1]));
      if (targetVal) {
        formEl.value = targetVal.value;
        formEl.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
  }

  const tajukEl = document.getElementById('input-tajuk');
  if (tajukEl) {
    tajukEl.value = item.tajuk;
    tajukEl.dispatchEvent(new Event('input', { bubbles: true }));
  }

  if (typeof switchView === 'function') switchView('builder');
  if (typeof generateRPH === 'function') generateRPH(true);
  if (typeof showToast === 'function') showToast(`Item RPT "${item.tajuk}" dibawa ke RPH Harian!`);
}

function renderRptCardHtml(it) {
  const actionLink = (it.file && it.file.dataUrl)
    ? `<a href="${it.file.dataUrl}" download="${escapeHtml(it.file.name)}" class="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-tealbrand hover:bg-tealbrand-600 text-white transition">⬇ Muat Turun</a>`
    : (it.url ? `<a href="${escapeHtml(it.url)}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-tealbrand hover:bg-tealbrand-600 text-white transition">↗ Buka Fail / Pautan RPT</a>` : '');

  return `
    <article class="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col justify-between gap-3">
      <div class="space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-navy/10 dark:bg-navy-800 text-navy dark:text-slate-200">📘 ${escapeHtml(RPT_TINGKATAN_LABELS[it.tingkatan] || it.tingkatan)}</span>
          <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-tealbrand/15 text-tealbrand dark:text-mintbrand">🗓 ${escapeHtml(it.minggu || 'Sepanjang Tahun')}</span>
        </div>
        <h4 class="font-display font-bold text-sm text-navy dark:text-white leading-snug">${escapeHtml(it.tajuk)}</h4>
        ${it.sksp ? `<div class="text-[11px] font-semibold text-tealbrand dark:text-mintbrand bg-tealbrand/5 dark:bg-tealbrand/10 px-2.5 py-1 rounded-lg border border-tealbrand/15">SK / SP: ${escapeHtml(it.sksp)}</div>` : ''}
        ${it.catatan ? `<p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">${escapeHtml(it.catatan)}</p>` : ''}
        ${it.url ? `<div class="text-[10.5px] font-mono text-tealbrand dark:text-mintbrand whitespace-normal break-all">${escapeHtml(it.url)}</div>` : ''}
        ${it.file ? `<div class="text-[10.5px] text-slate-500">Fail: ${escapeHtml(it.file.name)} (${Math.max(1, Math.round((it.file.size || 0) / 1024))} KB)</div>` : ''}
        <div class="text-[10px] text-slate-400">Disimpan: ${escapeHtml(it.savedAt || '-')}</div>
      </div>
      <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
        ${actionLink}
        <button type="button" onclick="useRptInRph('${escapeHtml(it.id)}')" class="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-navy hover:bg-navy-700 text-white transition">⚡ Guna dalam RPH</button>
        <button type="button" onclick="deleteRptItem('${escapeHtml(it.id)}')" title="Padam item RPT ini" class="ml-auto px-2 py-1.5 rounded-lg text-[11px] font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition">✕</button>
      </div>
    </article>
  `;
}

function renderRptView() {
  updateRptBadge();
  const allList = getRptList();

  // Kemas kini butang penapis tingkatan
  const pillsWrap = document.getElementById('rpt-tingkatan-pills');
  if (pillsWrap) {
    const counts = { ALL: allList.length };
    RPT_TINGKATAN_LIST.forEach(t => {
      counts[t] = allList.filter(r => r.tingkatan === t).length;
    });

    const pillBtn = (val, label) => {
      const active = activeRptTingkatanFilter === val;
      const cls = active
        ? 'bg-navy text-white dark:bg-tealbrand shadow-sm border-navy dark:border-tealbrand'
        : 'bg-slate-50 dark:bg-navy-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-tealbrand';
      return `<button type="button" onclick="selectRptTingkatan('${val}')" class="px-3 py-1.5 rounded-xl border text-xs font-semibold transition flex items-center gap-1.5 ${cls}">
        <span>${label}</span>
        <span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold ${active ? 'bg-white/20 text-white' : 'bg-navy/10 dark:bg-white/10'}">${counts[val] || 0}</span>
      </button>`;
    };

    pillsWrap.innerHTML = [
      pillBtn('ALL', 'Semua Tingkatan'),
      ...RPT_TINGKATAN_LIST.map(t => pillBtn(t, t))
    ].join('');
  }

  const container = document.getElementById('rpt-list-container');
  if (!container) return;

  const q = (document.getElementById('rpt-search')?.value || '').toLowerCase().trim();
  const filtered = allList.filter(it => {
    const okTing = activeRptTingkatanFilter === 'ALL' || it.tingkatan === activeRptTingkatanFilter;
    const hay = `${it.tingkatan} ${it.minggu || ''} ${it.tajuk} ${it.sksp || ''} ${it.catatan || ''} ${it.url || ''}`.toLowerCase();
    return okTing && (!q || hay.includes(q));
  });

  if (filtered.length === 0) {
    const label = activeRptTingkatanFilter === 'ALL'
      ? 'Semua Tingkatan'
      : (RPT_TINGKATAN_LABELS[activeRptTingkatanFilter] || activeRptTingkatanFilter);
    container.innerHTML = `
      <div class="bg-white dark:bg-navy-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-2">
        <div class="text-3xl">🗓️</div>
        <h3 class="font-display font-bold text-base text-navy dark:text-white">Tiada Item RPT (${escapeHtml(label)})</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">Tambah dokumen RPT tahunan, unit/minggu pengajaran, atau pautan Google Drive mengikut tingkatan menggunakan borang di atas.</p>
      </div>
    `;
    return;
  }

  if (activeRptTingkatanFilter !== 'ALL') {
    const heading = RPT_TINGKATAN_LABELS[activeRptTingkatanFilter] || activeRptTingkatanFilter;
    container.innerHTML = `
      <section class="space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="font-display font-bold text-sm sm:text-base text-navy dark:text-white">📘 ${escapeHtml(heading)}</h3>
          <span class="text-xs font-semibold text-slate-500 dark:text-slate-400">${filtered.length} item</span>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          ${filtered.map(renderRptCardHtml).join('')}
        </div>
      </section>
    `;
    return;
  }

  // Paparan berkumpulan mengikut Tingkatan 1 - Tingkatan 5
  const sections = RPT_TINGKATAN_LIST.map(ting => {
    const groupItems = filtered.filter(it => it.tingkatan === ting);
    if (groupItems.length === 0) return '';
    return `
      <section class="space-y-3">
        <div class="flex items-center justify-between border-b border-slate-200/70 dark:border-slate-800 pb-2">
          <h3 class="font-display font-bold text-sm sm:text-base text-navy dark:text-white">📘 ${escapeHtml(RPT_TINGKATAN_LABELS[ting] || ting)}</h3>
          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-tealbrand/15 text-tealbrand dark:text-mintbrand">${groupItems.length} item</span>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          ${groupItems.map(renderRptCardHtml).join('')}
        </div>
      </section>
    `;
  }).filter(Boolean);

  container.innerHTML = `<div class="space-y-6">${sections.join('')}</div>`;
}

window.addEventListener('DOMContentLoaded', () => {
  updateRptBadge();
});
