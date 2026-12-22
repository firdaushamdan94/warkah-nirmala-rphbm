// ============================================================================
// MODUL BAHAN PdP GURU — WARKAH NIRMALA (TERASING MENGIKUT ID PENGGUNA)
// Menyokong Pautan Digital (Drive/YouTube/Canva/Quizizz) & Fail Tempatan
// ============================================================================

const BAHAN_PDP_STORAGE_PREFIX = 'erph_bm_2027_bahan_pdp_v1';
const MAX_BAHAN_FILE_BYTES = 2 * 1024 * 1024; // 2MB had selamat localStorage
let pendingBahanFile = null;

function getBahanStorageKey() {
  const sess = (typeof getCurrentAuthSession === 'function') ? getCurrentAuthSession() : null;
  if (sess && sess.id) return `${BAHAN_PDP_STORAGE_PREFIX}__${sess.id}`;
  const guru = (typeof getCurrentTeacher === 'function') ? getCurrentTeacher() : 'default';
  return `${BAHAN_PDP_STORAGE_PREFIX}__${String(guru).replace(/\s+/g, '_')}`;
}

function getBahanPdpList() {
  try {
    const raw = localStorage.getItem(getBahanStorageKey());
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveBahanPdpList(list) {
  try {
    localStorage.setItem(getBahanStorageKey(), JSON.stringify(list));
    updateBahanPdpBadge();
    if (typeof cloudSyncBucket === 'function') cloudSyncBucket('bahan', list);
    return true;
  } catch {
    if (typeof showToast === 'function') {
      showToast('Ruang storan pelayar penuh. Sila guna pautan Google Drive / padam fail lama.', 'error');
    }
    return false;
  }
}

function updateBahanPdpBadge() {
  const badge = document.getElementById('bahan-count-badge');
  if (!badge) return;
  const sess = (typeof getCurrentAuthSession === 'function') ? getCurrentAuthSession() : null;
  badge.textContent = sess ? getBahanPdpList().length : 0;
}

function onBahanFileSelected(input) {
  const file = input?.files?.[0];
  const infoEl = document.getElementById('bahan-file-info');
  if (!file) {
    pendingBahanFile = null;
    if (infoEl) infoEl.textContent = 'Tiada fail dipilih (maks. 2MB).';
    return;
  }
  if (file.size > MAX_BAHAN_FILE_BYTES) {
    pendingBahanFile = null;
    input.value = '';
    if (infoEl) infoEl.textContent = 'Fail melebihi had 2MB. Sila guna Pautan URL (Google Drive / Canva).';
    if (typeof showToast === 'function') {
      showToast('Saiz fail melebihi 2MB. Guna Pautan URL untuk fail besar.', 'error');
    }
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    pendingBahanFile = {
      name: file.name,
      type: file.type || 'application/octet-stream',
      size: file.size,
      dataUrl: reader.result
    };
    const kb = Math.max(1, Math.round(file.size / 1024));
    if (infoEl) infoEl.textContent = `Dipilih: ${file.name} (${kb} KB)`;
    const tajukEl = document.getElementById('bahan-tajuk');
    if (tajukEl && !tajukEl.value.trim()) {
      tajukEl.value = file.name.replace(/\.[^.]+$/, '');
    }
  };
  reader.onerror = () => {
    pendingBahanFile = null;
    if (typeof showToast === 'function') showToast('Gagal membaca fail.', 'error');
  };
  reader.readAsDataURL(file);
}

async function addBahanPdpItem() {
  const tajuk = document.getElementById('bahan-tajuk')?.value.trim() || '';
  const tingkatan = document.getElementById('bahan-tingkatan')?.value || 'Semua Tingkatan';
  const kategori = document.getElementById('bahan-kategori')?.value || 'Lembaran Kerja';
  const urlRaw = document.getElementById('bahan-url')?.value.trim() || '';
  const catatan = document.getElementById('bahan-catatan')?.value.trim() || '';

  if (!tajuk) {
    if (typeof showToast === 'function') showToast('Sila masukkan Tajuk Bahan PdP.', 'error');
    return;
  }
  if (!urlRaw && !pendingBahanFile) {
    if (typeof showToast === 'function') showToast('Sila masukkan Pautan URL atau pilih Fail untuk dimuat naik.', 'error');
    return;
  }

  let normalizedUrl = urlRaw;
  if (normalizedUrl && !/^https?:\/\//i.test(normalizedUrl)) {
    normalizedUrl = 'https://' + normalizedUrl;
  }

  let savedFileMeta = pendingBahanFile ? { ...pendingBahanFile } : null;
  if (pendingBahanFile && typeof cloudUploadFileToDrive === 'function' && typeof getCloudWebAppUrl === 'function' && getCloudWebAppUrl()) {
    const driveRes = await cloudUploadFileToDrive(pendingBahanFile);
    if (driveRes && driveRes.driveUrl) {
      normalizedUrl = normalizedUrl || driveRes.driveUrl;
      savedFileMeta = {
        name: pendingBahanFile.name,
        type: pendingBahanFile.type,
        size: pendingBahanFile.size,
        driveUrl: driveRes.driveUrl,
        downloadUrl: driveRes.downloadUrl
      };
    }
  }

  const item = {
    id: 'BHN-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    tajuk,
    tingkatan,
    kategori,
    url: normalizedUrl,
    file: savedFileMeta,
    catatan,
    savedAt: new Date().toLocaleString('ms-MY')
  };

  const list = getBahanPdpList();
  list.unshift(item);
  if (!saveBahanPdpList(list)) return;

  ['bahan-tajuk', 'bahan-url', 'bahan-catatan'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const fileInp = document.getElementById('bahan-file');
  if (fileInp) fileInp.value = '';
  pendingBahanFile = null;
  const infoEl = document.getElementById('bahan-file-info');
  if (infoEl) infoEl.textContent = 'Tiada fail dipilih (maks. 2MB).';

  renderBahanPdpView();
  if (typeof showToast === 'function') showToast(`Bahan PdP "${tajuk}" berjaya disimpan!`);
}

function deleteBahanPdpItem(id) {
  const list = getBahanPdpList().filter(b => b.id !== id);
  saveBahanPdpList(list);
  renderBahanPdpView();
  if (typeof showToast === 'function') showToast('Bahan PdP telah dipadam.');
}

function useBahanInRph(id) {
  const item = getBahanPdpList().find(b => b.id === id);
  if (!item) return;

  const lainChk = document.querySelector('#bbm-checkbox-list input.bbm-checkbox[value="Lain-lain"]');
  if (lainChk && !lainChk.checked) {
    lainChk.checked = true;
    lainChk.dispatchEvent(new Event('change', { bubbles: true }));
  }
  const lainWrap = document.getElementById('lain-wrap-bbm');
  if (lainWrap) lainWrap.classList.remove('hidden');

  const bbmLain = document.getElementById('input-bbm-lain');
  if (bbmLain) {
    const prev = bbmLain.value.trim();
    const parts = prev ? prev.split(/\s*,\s*/).filter(Boolean) : [];
    if (!parts.includes(item.tajuk)) parts.push(item.tajuk);
    bbmLain.value = parts.join(', ');
    if (typeof onLainInput === 'function') onLainInput('bbm');
  }
  if (typeof switchView === 'function') switchView('builder');
  if (typeof generateRPH === 'function') generateRPH(true);
  if (typeof showToast === 'function') showToast(`"${item.tajuk}" dimasukkan ke BBM Tambahan RPH Harian!`);
}

function renderBahanPdpView() {
  updateBahanPdpBadge();
  const container = document.getElementById('bahan-list-container');
  if (!container) return;

  const q = (document.getElementById('bahan-search')?.value || '').toLowerCase().trim();
  const fTing = document.getElementById('bahan-filter-tingkatan')?.value || 'ALL';
  const fKat = document.getElementById('bahan-filter-kategori')?.value || 'ALL';

  const list = getBahanPdpList().filter(it => {
    const okTing = fTing === 'ALL' || it.tingkatan === fTing;
    const okKat = fKat === 'ALL' || it.kategori === fKat;
    const hay = `${it.tajuk} ${it.tingkatan} ${it.kategori} ${it.catatan || ''} ${it.url || ''}`.toLowerCase();
    return okTing && okKat && (!q || hay.includes(q));
  });

  if (list.length === 0) {
    container.innerHTML = `
      <div class="bg-white dark:bg-navy-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-2">
        <div class="text-3xl">📚</div>
        <h3 class="font-display font-bold text-base text-navy dark:text-white">Tiada Bahan PdP Disimpan</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">Simpan pautan Google Drive, Canva, Quizizz, YouTube atau muat naik lembaran kerja/slaid anda di atas untuk akses pantas semasa PdPc.</p>
      </div>
    `;
    return;
  }

  const katIcon = {
    'Slaid / Pembentangan': '🖥️',
    'Lembaran Kerja': '📄',
    'Nota / Modul': '📘',
    'Video / Audio': '🎬',
    'Kuiz Interaktif': '🎯',
    'Bahan KOMSAS / Seni Bahasa': '🎭',
    'Lain-lain': '📎'
  };

  container.innerHTML = `
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
      ${list.map(it => {
        const icon = katIcon[it.kategori] || '📎';
        const isImg = it.file && it.file.dataUrl && /^image\//i.test(it.file.type || '');
        const actionLink = (it.file && it.file.dataUrl)
          ? `<a href="${it.file.dataUrl}" download="${escapeHtml(it.file.name)}" class="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-tealbrand hover:bg-tealbrand-600 text-white transition">⬇ Muat Turun</a>`
          : (it.url ? `<a href="${escapeHtml(it.url)}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-tealbrand hover:bg-tealbrand-600 text-white transition">↗ Buka di Google Drive / Pautan</a>` : '');
        return `
          <article class="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col justify-between gap-3">
            <div class="space-y-2">
              <div class="flex items-start justify-between gap-2">
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-tealbrand/15 text-tealbrand dark:text-mintbrand">${icon} ${escapeHtml(it.kategori)}</span>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-navy/10 dark:bg-navy-800 text-navy dark:text-slate-200">${escapeHtml(it.tingkatan)}</span>
              </div>
              <h4 class="font-display font-bold text-sm text-navy dark:text-white leading-snug">${escapeHtml(it.tajuk)}</h4>
              ${isImg ? `<img src="${it.file.dataUrl}" alt="${escapeHtml(it.tajuk)}" class="w-full h-28 object-cover rounded-xl border border-slate-200 dark:border-slate-700" />` : ''}
              ${it.catatan ? `<p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">${escapeHtml(it.catatan)}</p>` : ''}
              ${it.url ? `<div class="text-[10.5px] font-mono text-tealbrand dark:text-mintbrand whitespace-normal break-all">${escapeHtml(it.url)}</div>` : ''}
              ${it.file ? `<div class="text-[10.5px] text-slate-500">Fail: ${escapeHtml(it.file.name)} (${Math.max(1, Math.round((it.file.size || 0) / 1024))} KB)</div>` : ''}
              <div class="text-[10px] text-slate-400">Disimpan: ${escapeHtml(it.savedAt || '-')}</div>
            </div>
            <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              ${actionLink}
              <button type="button" onclick="useBahanInRph('${escapeHtml(it.id)}')" class="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-navy hover:bg-navy-700 text-white transition">⚡ Guna dalam RPH</button>
              <button type="button" onclick="deleteBahanPdpItem('${escapeHtml(it.id)}')" title="Padam bahan ini" class="ml-auto px-2 py-1.5 rounded-lg text-[11px] font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition">✕</button>
            </div>
          </article>
        `;
      }).join('')}
    </div>
  `;
}

window.addEventListener('DOMContentLoaded', () => {
  updateBahanPdpBadge();
});
