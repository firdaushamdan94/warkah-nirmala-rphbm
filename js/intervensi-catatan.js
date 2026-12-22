// ============================================================================
// MODUL INTERVENSI MURID & CATATAN MINGGUAN GURU — MRSM BAGAN DATUK 2027
// Menyokong simpanan tempatan per guru, pratonton rasmi (tema Navy & Teal),
// Salin Teks, Eksport Word (.doc), Cetak PDF & Simpanan ke Arkib
// ============================================================================

const INTERVENSI_STORAGE_KEY = 'erph_mrsm_bd_intervensi_v1';
const CATATAN_STORAGE_KEY = 'erph_mrsm_bd_catatan_v1';
const MAX_INT_IMAGES = 3;
const MAX_INT_IMAGE_BYTES = 10 * 1024 * 1024; // 10MB setiap gambar
let pendingIntervensiImages = [];

window.addEventListener('DOMContentLoaded', () => {
  const todayISO = new Date().toISOString().split('T')[0];

  ['int-minggu', 'cat-minggu'].forEach(selId => {
    const sel = document.getElementById(selId);
    if (!sel) return;
    sel.innerHTML = '';
    for (let i = 1; i <= 52; i++) {
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = `Minggu ${i}`;
      if (i === 12) opt.selected = true;
      sel.appendChild(opt);
    }
  });

  const intTarikh = document.getElementById('int-tarikh');
  if (intTarikh) intTarikh.value = todayISO;

  const catTarikh = document.getElementById('cat-tarikh');
  if (catTarikh) {
    catTarikh.value = todayISO;
    autoUpdateCatatanDay();
  }

  const catMonday = document.getElementById('cat-monday-date');
  if (catMonday && typeof getCurrentMondayISO === 'function') {
    catMonday.value = getCurrentMondayISO();
  }

  if (typeof renderKelasDropdown === 'function') {
    renderKelasDropdown('int-kelas', 'Tingkatan 4', '4 Ibnu Sina');
  }

  initIntervensiStudentRows();
  renderPendingIntervensiImages();
  updateIntervensiCatatanBadges();
});

function getStoreMap(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}

function saveStoreMap(key, obj) {
  try {
    localStorage.setItem(key, JSON.stringify(obj));
    return true;
  } catch (err) {
    if (typeof showToast === 'function') {
      showToast('Ruang storan pelayar penuh. Sila padam rekod lama atau kurangkan bilangan gambar.', 'error');
    }
    return false;
  }
}

function getTeacherIntervensiList() {
  const guru = getCurrentTeacher();
  const map = getStoreMap(INTERVENSI_STORAGE_KEY);
  return Array.isArray(map[guru]) ? map[guru] : [];
}

function saveTeacherIntervensiList(list) {
  const guru = getCurrentTeacher();
  const map = getStoreMap(INTERVENSI_STORAGE_KEY);
  map[guru] = list;
  saveStoreMap(INTERVENSI_STORAGE_KEY, map);
  updateIntervensiCatatanBadges();
  if (typeof cloudSyncBucket === 'function') cloudSyncBucket('intervensi', list);
}

function getTeacherCatatanList() {
  const guru = getCurrentTeacher();
  const map = getStoreMap(CATATAN_STORAGE_KEY);
  return Array.isArray(map[guru]) ? map[guru] : [];
}

function saveTeacherCatatanList(list) {
  const guru = getCurrentTeacher();
  const map = getStoreMap(CATATAN_STORAGE_KEY);
  map[guru] = list;
  saveStoreMap(CATATAN_STORAGE_KEY, map);
  updateIntervensiCatatanBadges();
  if (typeof cloudSyncBucket === 'function') cloudSyncBucket('catatan', list);
}

function updateIntervensiCatatanBadges() {
  const intBadge = document.getElementById('intervensi-count-badge');
  const catBadge = document.getElementById('catatan-count-badge');
  if (intBadge) intBadge.textContent = getTeacherIntervensiList().length;
  if (catBadge) {
    const uniqueWeeks = new Set(
      getTeacherCatatanList()
        .map(it => String(it?.minggu ?? '').trim())
        .filter(Boolean)
    );
    catBadge.textContent = uniqueWeeks.size;
  }
}

// ============================================================================
// 1. MODUL REKOD & PELAN INTERVENSI MURID (BERBILANG NAMA + MAKS. 3 GAMBAR <=10MB)
// ============================================================================
function buildIntervensiStudentClassOptions(selectedKelas = '') {
  const activeTing = document.getElementById('int-tingkatan')?.value || 'Tingkatan 4';
  const defaultKelas = selectedKelas || document.getElementById('int-kelas')?.value || '4 Ibnu Sina';
  const forms = ['Tingkatan 1', 'Tingkatan 2', 'Tingkatan 3', 'Tingkatan 4', 'Tingkatan 5'];
  // Letakkan Tingkatan yang dipilih di atas sekali untuk kemudahan guru
  const orderedForms = [activeTing, ...forms.filter(f => f !== activeTing)];

  return orderedForms.map(f => {
    const opts = (typeof getMRSMClassOptionsForTingkatan === 'function')
      ? getMRSMClassOptionsForTingkatan(f)
      : [`${(f.match(/[1-5]/) || ['4'])[0]} Ibnu Sina`];
    const optionsHtml = opts.map(cls => {
      const sel = cls === defaultKelas ? ' selected' : '';
      return `<option value="${escapeHtml(cls)}"${sel}>${escapeHtml(cls)}</option>`;
    }).join('');
    return `<optgroup label="${escapeHtml(f)}">${optionsHtml}</optgroup>`;
  }).join('');
}

function initIntervensiStudentRows() {
  const container = document.getElementById('int-students-list');
  if (!container) return;
  container.innerHTML = '';
  addIntervensiStudentRow('', false);
}

function addIntervensiStudentRow(initialVal = '', autoFocus = true, initialKelas = '') {
  const container = document.getElementById('int-students-list');
  if (!container) return;

  const defaultKelas = initialKelas || document.getElementById('int-kelas')?.value || '4 Ibnu Sina';
  const row = document.createElement('div');
  row.className = 'int-student-row flex flex-wrap sm:flex-nowrap items-center gap-1.5';
  row.innerHTML = `
    <span class="int-student-num w-5 text-center text-[11px] font-bold text-navy dark:text-mintbrand shrink-0">1.</span>
    <input type="text" class="int-student-input flex-1 min-w-[160px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 px-3 py-1.5 text-xs" placeholder="cth: Ahmad Danish bin Roslan" value="${escapeHtml(initialVal)}" oninput="updateIntervensiStudentCount()" />
    <select class="int-student-kelas w-full sm:w-44 shrink-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 px-2.5 py-1.5 text-xs font-semibold text-navy dark:text-slate-100" title="Kelas murid ini">
      ${buildIntervensiStudentClassOptions(defaultKelas)}
    </select>
    <button type="button" onclick="removeIntervensiStudentRow(this)" title="Buang nama ini" class="int-student-remove px-2 py-1.5 rounded-lg text-[11px] font-bold text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition shrink-0">✕</button>
  `;

  const inp = row.querySelector('.int-student-input');
  if (inp) {
    inp.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        addIntervensiStudentRow('', true, row.querySelector('.int-student-kelas')?.value || defaultKelas);
      }
    });
  }

  container.appendChild(row);
  updateIntervensiStudentNumbers();
  if (autoFocus && inp) inp.focus();
}

function removeIntervensiStudentRow(btn) {
  const container = document.getElementById('int-students-list');
  if (!container) return;
  const rows = container.querySelectorAll('.int-student-row');
  if (rows.length <= 1) {
    const inp = rows[0]?.querySelector('.int-student-input');
    if (inp) inp.value = '';
    updateIntervensiStudentCount();
    return;
  }
  btn.closest('.int-student-row')?.remove();
  updateIntervensiStudentNumbers();
}

function updateIntervensiStudentNumbers() {
  const container = document.getElementById('int-students-list');
  if (!container) return;
  const rows = container.querySelectorAll('.int-student-row');
  rows.forEach((row, idx) => {
    const numEl = row.querySelector('.int-student-num');
    if (numEl) numEl.textContent = `${idx + 1}.`;
    const rmBtn = row.querySelector('.int-student-remove');
    if (rmBtn) rmBtn.classList.toggle('invisible', rows.length <= 1);
  });
  updateIntervensiStudentCount();
}

function getIntervensiStudentEntries() {
  return Array.from(document.querySelectorAll('#int-students-list .int-student-row'))
    .map(row => {
      const name = row.querySelector('.int-student-input')?.value.trim() || '';
      const kelas = row.querySelector('.int-student-kelas')?.value.trim() || '';
      return name ? { name, kelas } : null;
    })
    .filter(Boolean);
}

function getIntervensiStudentNames() {
  return getIntervensiStudentEntries().map(s => s.name);
}

function updateIntervensiStudentCount() {
  const badge = document.getElementById('int-students-count');
  if (!badge) return;
  const count = getIntervensiStudentNames().length;
  badge.textContent = `${count} murid`;
}

function formatFileSizeShort(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function compressIntervensiImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca fail gambar.'));
    reader.onload = () => {
      const rawDataUrl = reader.result;
      const img = new Image();
      img.onerror = () => resolve(rawDataUrl);
      img.onload = () => {
        try {
          const maxDim = 960;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxDim || h > maxDim) {
            const scale = maxDim / Math.max(w, h);
            w = Math.max(1, Math.round(w * scale));
            h = Math.max(1, Math.round(h * scale));
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const compressed = canvas.toDataURL('image/jpeg', 0.8);
          resolve(compressed);
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

async function handleIntervensiImageUpload(event) {
  const input = event.target;
  const files = Array.from(input?.files || []);
  if (files.length === 0) return;

  let added = 0;
  for (const file of files) {
    if (pendingIntervensiImages.length >= MAX_INT_IMAGES) {
      showToast(`Maksimum ${MAX_INT_IMAGES} keping gambar sahaja dibenarkan bagi setiap rekod intervensi.`, 'error');
      break;
    }
    if (!file.type || !file.type.startsWith('image/')) {
      showToast(`Fail "${file.name}" bukan format gambar yang sah.`, 'error');
      continue;
    }
    if (file.size > MAX_INT_IMAGE_BYTES) {
      showToast(`Gambar "${file.name}" (${formatFileSizeShort(file.size)}) melebihi had maksimum 10MB!`, 'error');
      continue;
    }

    try {
      const dataUrl = await compressIntervensiImage(file);
      pendingIntervensiImages.push({
        id: 'IMG-' + Date.now() + '-' + Math.floor(Math.random() * 10000),
        name: file.name,
        sizeLabel: formatFileSizeShort(file.size),
        dataUrl
      });
      added++;
    } catch {
      showToast(`Gagal memproses gambar "${file.name}".`, 'error');
    }
  }

  if (input) input.value = '';
  renderPendingIntervensiImages();
  if (added > 0) {
    showToast(`${added} gambar evidens berjaya dimuat naik (${pendingIntervensiImages.length}/${MAX_INT_IMAGES}).`);
  }
}

function removePendingIntervensiImage(imgId) {
  pendingIntervensiImages = pendingIntervensiImages.filter(im => im.id !== imgId);
  renderPendingIntervensiImages();
}

function renderPendingIntervensiImages() {
  const countBadge = document.getElementById('int-images-count');
  const preview = document.getElementById('int-images-preview');
  const uploadBtn = document.getElementById('btn-upload-int-images');

  if (countBadge) {
    countBadge.textContent = `${pendingIntervensiImages.length} / ${MAX_INT_IMAGES} gambar`;
  }
  if (uploadBtn) {
    const isFull = pendingIntervensiImages.length >= MAX_INT_IMAGES;
    uploadBtn.disabled = isFull;
    uploadBtn.classList.toggle('opacity-50', isFull);
    uploadBtn.classList.toggle('cursor-not-allowed', isFull);
    uploadBtn.textContent = isFull ? 'Had 3 Gambar Dicapai' : '+ Pilih Gambar';
  }
  if (!preview) return;

  if (pendingIntervensiImages.length === 0) {
    preview.classList.add('hidden');
    preview.innerHTML = '';
    return;
  }

  preview.classList.remove('hidden');
  preview.innerHTML = pendingIntervensiImages.map((im, idx) => `
    <div class="relative rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-navy-800 overflow-hidden">
      <img src="${im.dataUrl}" alt="${escapeHtml(im.name)}" class="w-full h-24 object-cover" />
      <button type="button" onclick="removePendingIntervensiImage('${im.id}')" title="Buang gambar" class="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold flex items-center justify-center shadow">✕</button>
      <div class="px-2 py-1 text-[10px] flex items-center justify-between gap-1 text-slate-600 dark:text-slate-300">
        <span class="whitespace-normal break-words font-semibold">${idx + 1}. ${escapeHtml(im.name)}</span>
        <span class="shrink-0 text-tealbrand font-bold">${escapeHtml(im.sizeLabel)}</span>
      </div>
    </div>
  `).join('');
}

function addIntervensiItem() {
  const minggu = document.getElementById('int-minggu')?.value || '12';
  const tarikh = document.getElementById('int-tarikh')?.value || new Date().toISOString().split('T')[0];
  const tingkatan = document.getElementById('int-tingkatan')?.value || 'Tingkatan 4';
  const defaultKelas = document.getElementById('int-kelas')?.value || '4 Ibnu Sina';
  const kategori = document.getElementById('int-kategori')?.value || 'Pemulihan / Bimbingan Berfokus';
  const studentEntries = getIntervensiStudentEntries();
  const uniqueClasses = Array.from(new Set(studentEntries.map(s => s.kelas).filter(Boolean)));
  const kelas = uniqueClasses.length > 0 ? uniqueClasses.join(', ') : defaultKelas;
  const sasaran = studentEntries.length > 0
    ? `${studentEntries.length} orang murid (${studentEntries.map(s => s.kelas ? `${s.name} - ${s.kelas}` : s.name).join(', ')})`
    : '';
  const isu = document.getElementById('int-isu')?.value.trim();
  const strategi = document.getElementById('int-strategi')?.value.trim();
  const status = document.getElementById('int-status')?.value || 'Dalam Pemantauan';
  const impak = document.getElementById('int-impak')?.value.trim() || 'Murid menunjukkan peningkatan penguasaan dan akan dipantau pada sesi berikutnya.';

  if (studentEntries.length === 0 || !isu || !strategi) {
    showToast('Sila masukkan sekurang-kurangnya satu Nama Murid, Isu/Kelemahan, dan Strategi Intervensi.', 'error');
    return;
  }

  const list = getTeacherIntervensiList();
  list.unshift({
    id: 'INT-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    minggu,
    tarikh,
    tingkatan,
    kelas,
    kategori,
    students: studentEntries,
    sasaran,
    isu,
    strategi,
    status,
    impak,
    images: pendingIntervensiImages.map(im => ({ ...im }))
  });
  saveTeacherIntervensiList(list);

  // Kosongkan input teks, baris nama murid & senarai gambar untuk entri seterusnya
  ['int-isu', 'int-strategi', 'int-impak'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  initIntervensiStudentRows();
  pendingIntervensiImages = [];
  renderPendingIntervensiImages();

  renderIntervensiView();
  showToast(`Rekod intervensi (${kelas} • ${studentEntries.length} murid • Minggu ${minggu}) berjaya ditambah!`);
}

function deleteIntervensiItem(itemId) {
  const list = getTeacherIntervensiList().filter(it => it.id !== itemId);
  saveTeacherIntervensiList(list);
  renderIntervensiView();
  showToast('Rekod intervensi telah dipadam.');
}

function clearIntervensiScope() {
  const scope = document.getElementById('int-scope')?.value || 'WEEK';
  const minggu = document.getElementById('int-minggu')?.value || '12';
  const list = getTeacherIntervensiList();
  const remaining = scope === 'ALL' ? [] : list.filter(it => String(it.minggu) !== String(minggu));
  saveTeacherIntervensiList(remaining);
  renderIntervensiView();
  showToast(scope === 'ALL' ? 'Semua rekod intervensi guru dikosongkan.' : `Rekod intervensi Minggu ${minggu} dikosongkan.`);
}

function loadDemoIntervensi() {
  const minggu = document.getElementById('int-minggu')?.value || '12';
  const todayISO = new Date().toISOString().split('T')[0];
  const samples = [
    {
      id: 'INT-D1-' + Date.now(),
      minggu,
      tarikh: todayISO,
      tingkatan: 'Tingkatan 1',
      kelas: '1 Ibnu Tufail',
      kategori: 'Pemulihan / Bimbingan Berfokus',
      students: ['Aiman Hakimi bin Roslan', 'Nurul Iman binti Azmi', 'Danish Iskandar bin Hafiz'],
      sasaran: '3 orang murid (Aiman Hakimi bin Roslan, Nurul Iman binti Azmi, Danish Iskandar bin Hafiz)',
      isu: 'Kesilapan ejaan kata pinjaman dan penggunaan imbuhan awalan/akhiran dalam penulisan perenggan.',
      strategi: 'Bimbingan berfokus 15 minit menggunakan kad imbasan tatabahasa dan latihan menyunting ayat mudah secara ansur maju.',
      status: 'Berjaya Menguasai',
      impak: 'Ketiga-tiga murid berjaya menyunting 8 daripada 10 ayat dengan tepat (mencapai TP 3 KP2027).',
      images: []
    },
    {
      id: 'INT-D2-' + (Date.now() + 1),
      minggu,
      tarikh: todayISO,
      tingkatan: 'Tingkatan 5',
      kelas: '5 Ibnu Qayyum / Ibnu Sina / Ibnu Tufail',
      kategori: 'Klinik Karangan & Rumusan',
      students: ['Muhammad Irfan bin Zulkifli', 'Nur Alya Maisarah binti Razak'],
      sasaran: '2 orang murid sasaran lonjakan Gred A+',
      isu: 'Huraian isi karangan kurang matang dan kekurangan ungkapan menarik / peribahasa berimpak tinggi.',
      strategi: 'Klinik penulisan berstruktur (teknik I-H-C-U) serta analisis contoh karangan cemerlang SPM.',
      status: 'Dalam Pemantauan',
      impak: 'Murid berjaya menghasilkan 2 perenggan isi yang kohesif dengan sisipan 2 peribahasa tepat.',
      images: []
    }
  ];

  const existing = getTeacherIntervensiList();
  saveTeacherIntervensiList([...samples, ...existing]);
  renderIntervensiView();
  showToast(`Contoh rekod intervensi Minggu ${minggu} telah dimasukkan!`);
}

function renderIntervensiView() {
  const wrapper = document.getElementById('intervensi-print-wrapper');
  if (!wrapper) return;

  const guru = getCurrentTeacher();
  const filtered = getTeacherIntervensiList();

  updateIntervensiCatatanBadges();

  if (filtered.length === 0) {
    wrapper.innerHTML = `
      <div class="bg-white dark:bg-navy-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-3">
        <div class="text-3xl">🛡️</div>
        <h3 class="font-display font-bold text-base text-navy dark:text-white">Tiada Rekod Intervensi untuk ${escapeHtml(guru)}</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">Isi borang di atas untuk menambah rekod intervensi murid atau klik <strong>⚡ Isi Contoh Pantas</strong> untuk melihat templat rasmi MRSM Bagan Datuk.</p>
      </div>
    `;
    return;
  }

  const statusBadge = (st) => {
    if (st === 'Berjaya Menguasai') return `<span class="inline-block px-1.5 py-0.5 rounded bg-tealbrand/15 text-tealbrand font-bold text-[10px]">✓ ${escapeHtml(st)}</span>`;
    if (st === 'Perlu Sesi Susulan') return `<span class="inline-block px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 font-bold text-[10px]">! ${escapeHtml(st)}</span>`;
    return `<span class="inline-block px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">• ${escapeHtml(st)}</span>`;
  };

  const rowsHtml = filtered.map((it, idx) => {
    const studentsHtml = (Array.isArray(it.students) && it.students.length > 0)
      ? `<div class="text-[10px] font-bold text-slate-600 mb-0.5">${it.students.length} orang murid:</div>
         <ol class="list-decimal pl-4 space-y-0.5">${it.students.map(s => {
           const sName = (s && typeof s === 'object') ? s.name : String(s || '');
           const sKelas = (s && typeof s === 'object') ? s.kelas : '';
           const kelasTag = sKelas
             ? ` <span class="inline-block px-1.5 py-0.2 rounded bg-slate-100 text-navy text-[10px] font-semibold border border-slate-200">${escapeHtml(sKelas)}</span>`
             : '';
           return `<li>${escapeHtml(sName)}${kelasTag}</li>`;
         }).join('')}</ol>`
      : `<div>${escapeHtml(it.sasaran)}</div>`;

    const imgCountTag = (Array.isArray(it.images) && it.images.length > 0)
      ? `<div class="mt-1 inline-block px-1.5 py-0.5 rounded bg-navy/10 text-navy text-[10px] font-bold">📷 ${it.images.length} gambar evidens</div>`
      : '';

    return `
    <tr>
      <td class="px-2 py-2 border border-slate-400 text-center font-bold align-top">${idx + 1}</td>
      <td class="px-2 py-2 border border-slate-400 align-top leading-snug" contenteditable="true">
        <div class="font-bold text-navy">Minggu ${escapeHtml(it.minggu)}</div>
        <div class="text-[11px] text-slate-600">${escapeHtml(formatMalayDate(it.tarikh))}</div>
      </td>
      <td class="px-2 py-2 border border-slate-400 align-top leading-snug" contenteditable="true">
        <div class="font-bold text-navy">${escapeHtml(it.kelas)}</div>
        <div class="text-[10px] font-semibold text-tealbrand mb-1">${escapeHtml(it.tingkatan)}</div>
        ${studentsHtml}
      </td>
      <td class="px-2 py-2 border border-slate-400 align-top leading-snug" contenteditable="true">
        <div class="font-bold text-navy mb-0.5">${escapeHtml(it.kategori)}</div>
        <div>${escapeHtml(it.isu)}</div>
      </td>
      <td class="px-2 py-2 border border-slate-400 align-top leading-snug" contenteditable="true">${escapeHtml(it.strategi)}</td>
      <td class="px-2 py-2 border border-slate-400 align-top leading-snug" contenteditable="true">
        <div class="mb-1">${statusBadge(it.status)}</div>
        <div>${escapeHtml(it.impak)}</div>
        ${imgCountTag}
      </td>
      <td class="no-print px-1.5 py-2 border border-slate-400 text-center align-top">
        <button type="button" onclick="deleteIntervensiItem('${it.id}')" title="Padam Rekod" class="text-slate-400 hover:text-rose-600 font-bold text-xs px-1">✕</button>
      </td>
    </tr>
    `;
  }).join('');

  const sessionsWithImages = filtered
    .map((it, idx) => ({ it, num: idx + 1 }))
    .filter(x => Array.isArray(x.it.images) && x.it.images.length > 0);

  const evidenceSectionHtml = sessionsWithImages.length > 0 ? `
      <div class="mb-4">
        <div class="bg-navy text-white text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-t-lg">
          Lampiran Gambar Evidens Intervensi
        </div>
        <div class="border border-t-0 border-slate-400 p-3 space-y-3 bg-slate-50/40">
          ${sessionsWithImages.map(({ it, num }) => `
            <div class="space-y-1.5">
              <div class="text-[11px] font-bold text-navy">
                Sesi #${num} &bull; ${escapeHtml(it.kelas)} (${escapeHtml(formatMalayDate(it.tarikh))}) &mdash; <span class="text-tealbrand-700">${escapeHtml(it.kategori)}</span>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                ${it.images.slice(0, MAX_INT_IMAGES).map((im, iIdx) => `
                  <figure class="rounded-lg border border-slate-300 bg-white overflow-hidden">
                    <img src="${im.dataUrl}" alt="${escapeHtml(im.name)}" width="240" class="w-full h-36 object-cover" />
                    <figcaption class="px-2 py-1 text-[10px] text-slate-600 font-medium border-t border-slate-200 whitespace-normal break-words" contenteditable="true">
                      Gambar ${iIdx + 1}: ${escapeHtml(im.name)}
                    </figcaption>
                  </figure>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
  ` : '';

  const uniqueForms = Array.from(new Set(filtered.map(i => i.tingkatan))).sort().join(', ');

  wrapper.innerHTML = `
    <article class="rph-paper bg-white text-slate-900 rounded-2xl border border-slate-300 p-5 sm:p-7">
      <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-3 border-b-2 border-navy">
        <div>
          <div class="text-[11px] font-bold uppercase tracking-widest text-tealbrand-700">MRSM BAGAN DATUK</div>
          <h2 class="font-display text-base sm:text-lg font-extrabold text-navy">REKOD &amp; PELAN INTERVENSI MURID — BAHASA MELAYU</h2>
        </div>
        <div class="text-xs text-slate-600 font-semibold text-right">
          <div>Guru: <span contenteditable="true" class="text-navy">${escapeHtml(guru)}</span></div>
          <div>Liputan: <span class="text-tealbrand-700">Semua Rekod</span></div>
        </div>
      </div>

      <table class="rph-table w-full border-collapse border border-slate-400 text-xs mb-3">
        <tbody>
          <tr>
            <th class="w-[18%] bg-navy text-white text-left px-2.5 py-1.5 font-bold border border-slate-400">JABATAN / SUBJEK</th>
            <td class="w-[32%] px-2.5 py-1.5 border border-slate-400 font-semibold" contenteditable="true">BAHASA — BAHASA MELAYU</td>
            <th class="w-[18%] bg-navy text-white text-left px-2.5 py-1.5 font-bold border border-slate-400">MINGGU</th>
            <td class="w-[32%] px-2.5 py-1.5 border border-slate-400 font-bold" contenteditable="true">Semua Rekod</td>
          </tr>
          <tr>
            <th class="bg-navy text-white text-left px-2.5 py-1.5 font-bold border border-slate-400">TINGKATAN TERLIBAT</th>
            <td class="px-2.5 py-1.5 border border-slate-400 font-semibold" contenteditable="true">${escapeHtml(uniqueForms)}</td>
            <th class="bg-navy text-white text-left px-2.5 py-1.5 font-bold border border-slate-400">JUMLAH SESI</th>
            <td class="px-2.5 py-1.5 border border-slate-400 font-bold" contenteditable="true">${filtered.length} sesi intervensi</td>
          </tr>
        </tbody>
      </table>

      <table class="rph-table w-full border-collapse border border-slate-400 text-xs mb-3">
        <thead>
          <tr class="bg-navy text-white text-center font-bold">
            <th class="w-[5%] px-2 py-2 border border-slate-400">BIL</th>
            <th class="w-[12%] px-2 py-2 border border-slate-400">TARIKH / MINGGU</th>
            <th class="w-[18%] px-2 py-2 border border-slate-400">KELAS &amp; SASARAN MURID</th>
            <th class="w-[21%] px-2 py-2 border border-slate-400">KATEGORI &amp; ISU / KELEMAHAN</th>
            <th class="w-[23%] px-2 py-2 border border-slate-400">STRATEGI / TINDAKAN INTERVENSI</th>
            <th class="w-[21%] px-2 py-2 border border-slate-400">STATUS &amp; IMPAK KEMAJUAN</th>
            <th class="no-print w-[4%] px-1 py-2 border border-slate-400">PADAM</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>

      ${evidenceSectionHtml}

      <div class="mt-6 pt-2 flex justify-between items-end text-[11px] text-slate-600">
        <div>
          <div class="text-[10px] text-slate-500 mb-6">Disediakan oleh,</div>
          <div class="border-b border-slate-400 w-56 mb-1"></div>
          <div class="font-bold text-navy uppercase" contenteditable="true">(${escapeHtml(guru)})</div>
          <div class="text-[10px] text-slate-500">Guru Mata Pelajaran Bahasa Melayu</div>
        </div>
        <div class="text-right">
          <div class="text-[10px] text-slate-500 mb-6">Disemak oleh,</div>
          <div class="border-b border-slate-400 w-56 ml-auto mb-1"></div>
          <div class="font-semibold text-slate-600">Semakan Ketua Jabatan / Pentadbir</div>
          <div class="text-[10px] text-slate-500">MRSM Bagan Datuk</div>
        </div>
      </div>
    </article>
  `;
}

async function copyIntervensiText() {
  const art = document.querySelector('#intervensi-print-wrapper article');
  if (!art) {
    showToast('Tiada rekod intervensi untuk disalin.', 'error');
    return;
  }
  const text = art.innerText.trim();
  try {
    if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(text);
    else {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
    }
    showToast('Teks Rekod Intervensi berjaya disalin!');
  } catch {
    showToast('Gagal menyalin teks intervensi.', 'error');
  }
}

function exportIntervensiWord() {
  const art = document.querySelector('#intervensi-print-wrapper article');
  if (!art) {
    showToast('Tiada rekod intervensi untuk dieksport.', 'error');
    return;
  }
  const clone = art.cloneNode(true);
  clone.querySelectorAll('.no-print').forEach(el => el.remove());
  const minggu = document.getElementById('int-minggu')?.value || '12';
  const guruShort = getCurrentTeacher().split(' ').slice(0, 2).join('_').replace(/[^a-zA-Z0-9_-]+/g, '');
  const blob = buildWordDocumentBlob(clone.innerHTML, true);
  triggerFileDownload(blob, `Intervensi_BM_MRSM_BD_M${minggu}_${guruShort}.doc`);
  showToast('Fail Word Rekod Intervensi (.doc) berjaya dimuat turun!');
}

function saveIntervensiToArchive() {
  const wrapper = document.getElementById('intervensi-print-wrapper');
  const art = wrapper ? wrapper.querySelector('article') : null;
  if (!art) {
    showToast('Tiada rekod intervensi untuk disimpan ke Arkib.', 'error');
    return;
  }

  const guru = getCurrentTeacher();
  const minggu = document.getElementById('int-minggu')?.value || '12';
  const items = getTeacherIntervensiList();
  const uniqueForms = Array.from(new Set(items.map(i => i.tingkatan).filter(Boolean))).sort();
  const uniqueClasses = Array.from(new Set(items.map(i => i.kelas).filter(Boolean)));

  const rec = {
    id: 'INTV-' + Date.now(),
    docType: 'INTERVENSI',
    savedAt: new Date().toLocaleString('ms-MY'),
    intervensiHtml: wrapper.innerHTML,
    meta: {
      guru,
      minggu,
      system: 'MRSM Bagan Datuk',
      tingkatan: uniqueForms.join(', ') || 'Pelbagai Tingkatan',
      kelas: `${items.length} Sesi Intervensi`,
      tajuk: `Rekod Intervensi Bahasa Melayu — Minggu ${minggu} (${items.length} sesi)`,
      tema: uniqueClasses.length > 0 ? `Kelas: ${uniqueClasses.join(', ')}` : 'Bimbingan & Intervensi Murid',
      tarikhHari: new Date().toLocaleDateString('ms-MY'),
      kemahiranShort: 'Intervensi BM',
      format: 'A4 Lanskap',
      category: 'INTERVENSI'
    }
  };

  const existing = getArchiveRecords();
  existing.unshift(rec);
  saveArchiveRecords(existing);
  showToast(`Rekod Intervensi Minggu ${minggu} (${items.length} sesi) berjaya disimpan ke Arkib!`);
}

// ============================================================================
// 2. MODUL CATATAN MINGGUAN GURU
// ============================================================================
function autoUpdateCatatanDay() {
  const val = document.getElementById('cat-tarikh')?.value;
  if (!val) return;
  const days = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
  const d = new Date(val + 'T00:00:00');
  const hariSel = document.getElementById('cat-hari');
  if (hariSel && !isNaN(d.getTime())) hariSel.value = days[d.getDay()];
}

function addCatatanItem() {
  const minggu = document.getElementById('cat-minggu')?.value || '12';
  const tarikh = document.getElementById('cat-tarikh')?.value || new Date().toISOString().split('T')[0];
  const hari = document.getElementById('cat-hari')?.value || 'Isnin';
  const masa = document.getElementById('cat-masa')?.value.trim() || '08:00 – 09:00';
  const perkara = document.getElementById('cat-perkara')?.value.trim();

  if (!perkara) {
    showToast('Sila masukkan Perkara / Aktiviti untuk Catatan Mingguan.', 'error');
    return;
  }

  const list = getTeacherCatatanList();
  list.push({
    id: 'CAT-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    minggu,
    tarikh,
    hari,
    masa,
    perkara
  });
  saveTeacherCatatanList(list);

  const perkaraEl = document.getElementById('cat-perkara');
  if (perkaraEl) perkaraEl.value = '';

  renderCatatanView();
  showToast(`Catatan mingguan (${hari} • Minggu ${minggu}) berjaya ditambah!`);
}

function deleteCatatanItem(itemId) {
  const list = getTeacherCatatanList().filter(it => it.id !== itemId);
  saveTeacherCatatanList(list);
  renderCatatanView();
  showToast('Entri catatan mingguan telah dipadam.');
}

function clearCatatanWeek() {
  const minggu = document.getElementById('cat-minggu')?.value || '12';
  const remaining = getTeacherCatatanList().filter(it => String(it.minggu) !== String(minggu));
  saveTeacherCatatanList(remaining);
  renderCatatanView();
  showToast(`Catatan Mingguan bagi Minggu ${minggu} telah dikosongkan.`);
}

function loadDemoCatatan() {
  const minggu = document.getElementById('cat-minggu')?.value || '12';
  const mondayISO = document.getElementById('cat-monday-date')?.value || getCurrentMondayISO();
  const samples = [
    {
      id: 'CAT-D1-' + Date.now(),
      minggu,
      tarikh: addDaysToISO(mondayISO, 1),
      hari: 'Selasa',
      masa: '15:45 – 16:45',
      perkara: 'Perhimpunan Rasmi Maktab & Sesi Homeroom'
    },
    {
      id: 'CAT-D2-' + (Date.now() + 1),
      minggu,
      tarikh: addDaysToISO(mondayISO, 2),
      hari: 'Rabu',
      masa: '10:15 – 13:15',
      perkara: 'Mesyuarat Pelaksana MRSM Bagan Datuk & Penyelarasan Jabatan Bahasa'
    },
    {
      id: 'CAT-D3-' + (Date.now() + 2),
      minggu,
      tarikh: addDaysToISO(mondayISO, 3),
      hari: 'Khamis',
      masa: '15:45 – 17:45',
      perkara: 'Aktiviti Kelab & Persatuan (Persatuan Bahasa Melayu)'
    }
  ];

  const existing = getTeacherCatatanList();
  saveTeacherCatatanList([...existing, ...samples]);
  renderCatatanView();
  showToast(`Contoh Catatan Mingguan (Minggu ${minggu}) berjaya dimasukkan!`);
}

function renderCatatanView() {
  const wrapper = document.getElementById('catatan-print-wrapper');
  if (!wrapper) return;

  const guru = getCurrentTeacher();
  const minggu = document.getElementById('cat-minggu')?.value || '12';
  const mondayISO = document.getElementById('cat-monday-date')?.value || getCurrentMondayISO();
  const fridayISO = addDaysToISO(mondayISO, 4);
  const items = getTeacherCatatanList()
    .filter(it => String(it.minggu) === String(minggu))
    .sort((a, b) => (a.tarikh || '').localeCompare(b.tarikh || ''));

  updateIntervensiCatatanBadges();

  if (items.length === 0) {
    wrapper.innerHTML = `
      <div class="bg-white dark:bg-navy-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-3">
        <div class="text-3xl">📝</div>
        <h3 class="font-display font-bold text-base text-navy dark:text-white">Tiada Catatan Mingguan untuk Minggu ${escapeHtml(minggu)}</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">Tambahkan catatan mesyuarat, homeroom, program maktab, kelas ganti, atau cuti peristiwa di atas — atau klik <strong>⚡ Isi Contoh Pantas</strong>.</p>
      </div>
    `;
    return;
  }

  const rowsHtml = items.map((it, idx) => `
    <tr>
      <td class="px-2 py-2 border border-slate-400 text-center font-bold align-top">${idx + 1}</td>
      <td class="px-2 py-2 border border-slate-400 align-top leading-snug" contenteditable="true">
        <div class="font-bold text-navy">${escapeHtml(it.hari)}</div>
        <div class="text-[11px] text-slate-600">${escapeHtml(formatMalayDate(it.tarikh))}</div>
      </td>
      <td class="px-2 py-2 border border-slate-400 align-top font-semibold text-tealbrand-700" contenteditable="true">${escapeHtml(it.masa)}</td>
      <td class="px-2 py-2 border border-slate-400 align-top leading-snug font-medium" contenteditable="true">${escapeHtml(it.perkara)}</td>
      <td class="no-print px-1.5 py-2 border border-slate-400 text-center align-top">
        <button type="button" onclick="deleteCatatanItem('${it.id}')" title="Padam Catatan" class="text-slate-400 hover:text-rose-600 font-bold text-xs px-1">✕</button>
      </td>
    </tr>
  `).join('');

  wrapper.innerHTML = `
    <article class="rph-paper bg-white text-slate-900 rounded-2xl border border-slate-300 p-5 sm:p-7">
      <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-3 border-b-2 border-navy">
        <div>
          <div class="text-[11px] font-bold uppercase tracking-widest text-tealbrand-700">MRSM BAGAN DATUK</div>
          <h2 class="font-display text-base sm:text-lg font-extrabold text-navy">REKOD CATATAN MINGGUAN GURU — BAHASA MELAYU</h2>
        </div>
        <div class="text-xs text-slate-600 font-semibold text-right">
          <div>Minggu: <strong class="text-navy">${escapeHtml(minggu)}</strong></div>
          <div>Tempoh: <span class="text-tealbrand-700">${escapeHtml(formatMalayDate(mondayISO))} – ${escapeHtml(formatMalayDate(fridayISO))}</span></div>
        </div>
      </div>

      <table class="rph-table w-full border-collapse border border-slate-400 text-xs mb-3">
        <tbody>
          <tr>
            <th class="w-[18%] bg-navy text-white text-left px-2.5 py-1.5 font-bold border border-slate-400">NAMA GURU</th>
            <td class="w-[32%] px-2.5 py-1.5 border border-slate-400 font-bold" contenteditable="true" oninput="const sig=document.getElementById('catatan-sign-guru'); if(sig) sig.textContent='(' + (this.textContent || '').trim().toUpperCase() + ')';">${escapeHtml(guru)}</td>
            <th class="w-[18%] bg-navy text-white text-left px-2.5 py-1.5 font-bold border border-slate-400">JABATAN / SUBJEK</th>
            <td class="w-[32%] px-2.5 py-1.5 border border-slate-400 font-semibold" contenteditable="true">JABATAN BAHASA (BAHASA MELAYU)</td>
          </tr>
        </tbody>
      </table>

      <table class="rph-table w-full border-collapse border border-slate-400 text-xs mb-3">
        <thead>
          <tr class="bg-navy text-white text-center font-bold">
            <th class="w-[7%] px-2 py-2 border border-slate-400">BIL</th>
            <th class="w-[20%] px-2 py-2 border border-slate-400">HARI / TARIKH</th>
            <th class="w-[18%] px-2 py-2 border border-slate-400">MASA</th>
            <th class="w-[51%] px-2 py-2 border border-slate-400">PERKARA / AKTIVITI</th>
            <th class="no-print w-[4%] px-1 py-2 border border-slate-400">PADAM</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>

      <div class="mt-8 pt-2 flex justify-between items-end text-[11px] text-slate-600">
        <div>
          <div class="text-[10px] text-slate-500 mb-6">Disediakan oleh,</div>
          <div class="border-b border-slate-400 w-56 mb-1"></div>
          <div id="catatan-sign-guru" class="font-bold text-navy uppercase" contenteditable="true">(${escapeHtml(guru)})</div>
          <div class="text-[10px] text-slate-500">Guru Mata Pelajaran Bahasa Melayu</div>
        </div>
        <div class="text-right">
          <div class="text-[10px] text-slate-500 mb-6">Disemak oleh,</div>
          <div class="border-b border-slate-400 w-56 ml-auto mb-1"></div>
          <div class="font-semibold text-slate-600">Tandatangan / Semakan Pentadbir</div>
          <div class="text-[10px] text-slate-500">MRSM Bagan Datuk</div>
        </div>
      </div>
    </article>
  `;
}

async function copyCatatanText() {
  const art = document.querySelector('#catatan-print-wrapper article');
  if (!art) {
    showToast('Tiada catatan mingguan untuk disalin.', 'error');
    return;
  }
  const text = art.innerText.trim();
  try {
    if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(text);
    else {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
    }
    showToast('Teks Catatan Mingguan berjaya disalin!');
  } catch {
    showToast('Gagal menyalin teks catatan mingguan.', 'error');
  }
}

function exportCatatanWord() {
  const art = document.querySelector('#catatan-print-wrapper article');
  if (!art) {
    showToast('Tiada catatan mingguan untuk dieksport.', 'error');
    return;
  }
  const clone = art.cloneNode(true);
  clone.querySelectorAll('.no-print').forEach(el => el.remove());
  const minggu = document.getElementById('cat-minggu')?.value || '12';
  const guruShort = getCurrentTeacher().split(' ').slice(0, 2).join('_').replace(/[^a-zA-Z0-9_-]+/g, '');
  const blob = buildWordDocumentBlob(clone.innerHTML, false);
  triggerFileDownload(blob, `Catatan_Mingguan_MRSM_BD_M${minggu}_${guruShort}.doc`);
  showToast('Fail Word Catatan Mingguan (.doc) berjaya dimuat turun!');
}

function saveCatatanToArchive() {
  const wrapper = document.getElementById('catatan-print-wrapper');
  const art = wrapper ? wrapper.querySelector('article') : null;
  if (!art) {
    showToast('Tiada catatan mingguan untuk disimpan ke Arkib.', 'error');
    return;
  }

  const guru = getCurrentTeacher();
  const minggu = document.getElementById('cat-minggu')?.value || '12';
  const mondayISO = document.getElementById('cat-monday-date')?.value || getCurrentMondayISO();
  const items = getTeacherCatatanList().filter(it => String(it.minggu) === String(minggu));
  const summaryItems = items.map(i => i.perkara).filter(Boolean).slice(0, 3).join(' • ');

  const rec = {
    id: 'CATM-' + Date.now(),
    docType: 'CATATAN',
    savedAt: new Date().toLocaleString('ms-MY'),
    catatanHtml: wrapper.innerHTML,
    meta: {
      guru,
      minggu,
      mondayISO,
      system: 'MRSM Bagan Datuk',
      tingkatan: 'Semua Tingkatan',
      kelas: `${items.length} Catatan Mingguan`,
      tajuk: `Catatan Mingguan Guru — Minggu ${minggu} (${items.length} entri)`,
      tema: summaryItems || 'Aktiviti & Urusan Rasmi Mingguan',
      tarikhHari: `Bermula ${formatMalayDate(mondayISO)}`,
      kemahiranShort: 'Catatan Mingguan',
      format: 'A4 Potret',
      category: 'CATATAN'
    }
  };

  const existing = getArchiveRecords();
  existing.unshift(rec);
  saveArchiveRecords(existing);
  showToast(`Catatan Mingguan (Minggu ${minggu} • ${items.length} entri) berjaya disimpan ke Arkib!`);
}
