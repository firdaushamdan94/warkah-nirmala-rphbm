// ============================================================================
// MODUL ANALISIS JADUAL WAKTU AUTOMATIK (EXCEL / CSV / PDF / GAMBAR),
// PENJANAAN RPH SEMINGGU, PENJANAAN RPM RASMI MRSM & EKSPORT WORD
// Unit Bahasa Melayu — MRSM Bagan Datuk (KP2027 T1 & DSKP KSSM T2–T5)
// ============================================================================

const SCHEDULE_STORAGE_KEY = 'erph_mrsm_bd_schedules_v1';
const HARI_ORDER = ['Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat'];
const DAY_ALIASES = [
  { hari: 'Isnin',  regex: /\b(isnin|isn|monday|mon)\b/i },
  { hari: 'Selasa', regex: /\b(selasa|sel|tuesday|tue|tues)\b/i },
  { hari: 'Rabu',   regex: /\b(rabu|rab|wednesday|wed)\b/i },
  { hari: 'Khamis', regex: /\b(khamis|kha|khm|thursday|thu|thur|thurs)\b/i },
  { hari: 'Jumaat', regex: /\b(jumaat|jum|friday|fri)\b/i }
];

let activeScheduleWeek = 'A';
let lastGeneratedWeeklyRecords = [];

// Inisialisasi apabila DOM sedia
window.addEventListener('DOMContentLoaded', () => {
  ['weekly-minggu', 'rpm-minggu'].forEach(selId => {
    const sel = document.getElementById(selId);
    if (!sel) return;
    sel.innerHTML = '';
    for (let i = 1; i <= 52; i++) {
      const opt = document.createElement('option');
      opt.value = i;
      opt.textContent = `Minggu ${i}`;
      if (i === 12) opt.selected = true;
      sel.appendChild(opt);
    }
  });

  const mondayInput = document.getElementById('weekly-monday-date');
  if (mondayInput) {
    mondayInput.value = getCurrentMondayISO();
  }

  // Konfigurasi pekerja PDF.js jika tersedia
  if (typeof pdfjsLib !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  }

  const initialTeacher = document.getElementById('input-guru')?.value || 'DR. AHMAD AFINDIY BIN ZAINI';
  syncTeacherSelectors(initialTeacher);
  updateScheduleBadges();
  updateRPMBadge();
  renderDailySlotPicker();
});

// ============================================================================
// 1. PENYELARASAN NAMA GURU & UTILITI TARIKH / MASA
// ============================================================================
function getCurrentTeacher() {
  return document.getElementById('input-guru')?.value || 'DR. AHMAD AFINDIY BIN ZAINI';
}

function syncTeacherSelectors(teacherName) {
  ['input-guru', 'sched-guru', 'weekly-guru', 'rpm-guru', 'int-guru', 'cat-guru'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = teacherName;
  });
}

function onTeacherChanged(teacherName) {
  syncTeacherSelectors(teacherName);
  const docGuru = document.getElementById('doc-guru');
  if (docGuru) docGuru.textContent = teacherName;

  updateScheduleBadges();
  updateRPMBadge();
  renderDailySlotPicker();
  if (typeof updateIntervensiCatatanBadges === 'function') updateIntervensiCatatanBadges();

  if (!document.getElementById('view-schedule')?.classList.contains('hidden')) {
    renderScheduleView();
  }
  if (!document.getElementById('view-weekly')?.classList.contains('hidden')) {
    renderWeeklyPlanner();
  }
  if (!document.getElementById('view-rpm')?.classList.contains('hidden')) {
    renderRPMView();
  }
  if (!document.getElementById('view-intervensi')?.classList.contains('hidden') && typeof renderIntervensiView === 'function') {
    renderIntervensiView();
  }
  if (!document.getElementById('view-catatan')?.classList.contains('hidden') && typeof renderCatatanView === 'function') {
    renderCatatanView();
  }
}

function getCurrentMondayISO() {
  const now = new Date();
  const day = now.getDay();
  const diff = day === 0 ? 1 : (1 - day);
  const monday = new Date(now);
  monday.setDate(now.getDate() + diff);
  return monday.toISOString().split('T')[0];
}

function addDaysToISO(isoDate, daysToAdd) {
  if (!isoDate) return '';
  const d = new Date(isoDate + 'T00:00:00');
  d.setDate(d.getDate() + daysToAdd);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

function timeToMinutes(t) {
  if (!t || !t.includes(':')) return 480;
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function minutesToTime(total) {
  const safe = ((total % 1440) + 1440) % 1440;
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
}

// ============================================================================
// 2. SIMPANAN JADUAL WAKTU MENGIKUT GURU (MINGGU A & MINGGU B)
// ============================================================================
function getAllSchedulesStore() {
  try {
    return JSON.parse(localStorage.getItem(SCHEDULE_STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function getTeacherSchedule(teacherName = null) {
  const guru = teacherName || getCurrentTeacher();
  const store = getAllSchedulesStore();
  if (!store[guru]) return { A: [], B: [] };
  return {
    A: Array.isArray(store[guru].A) ? store[guru].A : [],
    B: Array.isArray(store[guru].B) ? store[guru].B : []
  };
}

function saveTeacherSchedule(scheduleObj, teacherName = null) {
  const guru = teacherName || getCurrentTeacher();
  const store = getAllSchedulesStore();
  store[guru] = {
    A: sortSlots(scheduleObj.A || []),
    B: sortSlots(scheduleObj.B || [])
  };
  localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(store));
  updateScheduleBadges();
  renderDailySlotPicker();
  if (typeof cloudSyncBucket === 'function') cloudSyncBucket('schedule', store[guru]);
}

function sortSlots(slots) {
  return [...slots].sort((a, b) => {
    const dayDiff = HARI_ORDER.indexOf(a.hari) - HARI_ORDER.indexOf(b.hari);
    if (dayDiff !== 0) return dayDiff;
    return (a.masaMula || '').localeCompare(b.masaMula || '');
  });
}

function updateScheduleBadges() {
  const sched = getTeacherSchedule();
  const total = sched.A.length + sched.B.length;
  const navBadge = document.getElementById('schedule-count-badge');
  const countA = document.getElementById('sched-count-A');
  const countB = document.getElementById('sched-count-B');
  if (navBadge) navBadge.textContent = total;
  if (countA) countA.textContent = sched.A.length;
  if (countB) countB.textContent = sched.B.length;
}

// ============================================================================
// 3. PAPARAN JADUAL VISUAL & PELARASAN
// ============================================================================
function switchScheduleWeek(weekKey) {
  activeScheduleWeek = weekKey;
  const tabA = document.getElementById('sched-tab-A');
  const tabB = document.getElementById('sched-tab-B');
  const activeCls = "px-4 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-tealbrand text-navy dark:text-white shadow-sm";
  const idleCls = "px-4 py-1.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300";

  if (tabA) tabA.className = weekKey === 'A' ? activeCls : idleCls;
  if (tabB) tabB.className = weekKey === 'B' ? activeCls : idleCls;

  const lbl = document.getElementById('sched-form-week-label');
  if (lbl) lbl.textContent = weekKey === 'A' ? 'Minggu A' : 'Minggu B';

  renderScheduleView();
}

function renderScheduleView() {
  updateScheduleBadges();
  const sched = getTeacherSchedule();
  const slots = sched[activeScheduleWeek] || [];
  const container = document.getElementById('schedule-grid-container');
  if (!container) return;

  container.innerHTML = HARI_ORDER.map(hari => {
    const daySlots = slots.filter(s => s.hari === hari);
    const cardsHtml = daySlots.length === 0
      ? `<div class="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-center text-[11px] text-slate-400">Tiada slot kelas</div>`
      : daySlots.map(slot => {
          const isT1 = slot.tingkatan === 'Tingkatan 1';
          const badge = isT1
            ? `<span class="px-1.5 py-0.5 rounded bg-tealbrand/15 text-tealbrand dark:text-mintbrand text-[10px] font-bold">KP2027</span>`
            : `<span class="px-1.5 py-0.5 rounded bg-navy/10 dark:bg-white/10 text-navy dark:text-slate-200 text-[10px] font-bold">KSSM</span>`;
          const expandedKelas = typeof expandMRSMClassName === 'function' ? expandMRSMClassName(slot.kelas, slot.tingkatan) : slot.kelas;
          const editClassOpts = (typeof getMRSMClassOptionsForTingkatan === 'function' ? getMRSMClassOptionsForTingkatan(slot.tingkatan) : [expandedKelas]);
          if (!editClassOpts.includes(expandedKelas)) editClassOpts.push(expandedKelas);
          const editClassOptionsHtml = editClassOpts.map(opt => `<option value="${escapeHtml(opt)}" ${opt === expandedKelas ? 'selected' : ''}>${escapeHtml(opt)}</option>`).join('');
          return `
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-200 dark:border-slate-700 space-y-1.5">
              <div class="flex items-center justify-between gap-1">
                <span class="text-[11px] font-bold text-tealbrand dark:text-mintbrand">${escapeHtml(slot.masaMula)} – ${escapeHtml(slot.masaTamat)}</span>
                <div class="flex items-center gap-0.5">
                  <button type="button" onclick="toggleEditScheduleSlot('${slot.id}')" title="Ubah Masa / Kelas" class="text-slate-400 hover:text-tealbrand text-[11px] font-bold px-1">✎</button>
                  <button type="button" onclick="deleteScheduleSlot('${slot.id}')" title="Padam Slot" class="text-slate-400 hover:text-rose-600 text-xs font-bold px-1">✕</button>
                </div>
              </div>
              <div class="font-display font-bold text-xs text-navy dark:text-white">${escapeHtml(expandedKelas)}</div>
              <div class="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                <span>${escapeHtml(slot.tingkatan)} • ${slot.tempoh}m</span>
                ${badge}
              </div>
              <div class="text-[10px] text-slate-500 dark:text-slate-400">Bil. Murid: ${slot.murid} orang</div>
              <div id="edit-slot-${slot.id}" class="hidden pt-2 mt-1 border-t border-slate-200 dark:border-slate-700 space-y-1.5">
                <div class="grid grid-cols-2 gap-1">
                  <div>
                    <label class="block text-[9px] font-semibold text-slate-500">Mula</label>
                    <input type="time" id="edit-mula-${slot.id}" value="${escapeHtml(slot.masaMula)}" class="w-full rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-navy-900 px-1 py-0.5 text-[11px]" />
                  </div>
                  <div>
                    <label class="block text-[9px] font-semibold text-slate-500">Tamat</label>
                    <input type="time" id="edit-tamat-${slot.id}" value="${escapeHtml(slot.masaTamat)}" class="w-full rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-navy-900 px-1 py-0.5 text-[11px]" />
                  </div>
                </div>
                <select id="edit-kelas-${slot.id}" class="w-full rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-navy-900 px-1.5 py-1 text-[11px]">${editClassOptionsHtml}</select>
                <div class="flex gap-1">
                  <button type="button" onclick="saveEditedScheduleSlot('${slot.id}')" class="flex-1 py-1 rounded bg-tealbrand text-white text-[10px] font-bold">Simpan</button>
                  <button type="button" onclick="toggleEditScheduleSlot('${slot.id}')" class="px-2 py-1 rounded bg-slate-200 dark:bg-navy-700 text-[10px] font-semibold">Batal</button>
                </div>
              </div>
            </div>
          `;
        }).join('');

    return `
      <div class="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 shadow-sm flex flex-col gap-2.5">
        <div class="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <h4 class="font-display font-bold text-sm text-navy dark:text-white">${hari}</h4>
          <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300">${daySlots.length} slot</span>
        </div>
        <div class="space-y-2 flex-1">${cardsHtml}</div>
      </div>
    `;
  }).join('');
}

function addScheduleSlot() {
  const hari = document.getElementById('slot-hari').value;
  const masaMula = document.getElementById('slot-masa-mula').value || '08:00';
  const tempoh = parseInt(document.getElementById('slot-tempoh').value, 10) || 60;
  const masaTamat = addMinutesToTime(masaMula, tempoh);
  const tingkatan = document.getElementById('slot-tingkatan').value;
  const kelas = document.getElementById('slot-kelas').value.trim() || '4 Ibnu Sina';
  const murid = parseInt(document.getElementById('slot-murid').value, 10) || 30;

  const sched = getTeacherSchedule();
  sched[activeScheduleWeek].push({
    id: 'SLOT-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    hari, masaMula, masaTamat, tempoh, tingkatan, kelas, murid
  });

  saveTeacherSchedule(sched);
  renderScheduleView();
  showToast(`Slot ${hari} (${kelas}) ditambah ke Minggu ${activeScheduleWeek}.`);
}

function toggleEditScheduleSlot(slotId) {
  const box = document.getElementById(`edit-slot-${slotId}`);
  if (box) box.classList.toggle('hidden');
}

function saveEditedScheduleSlot(slotId) {
  const sched = getTeacherSchedule();
  const list = sched[activeScheduleWeek] || [];
  const slot = list.find(s => s.id === slotId);
  if (!slot) return;

  const newMula = document.getElementById(`edit-mula-${slotId}`)?.value || slot.masaMula;
  const newTamat = document.getElementById(`edit-tamat-${slotId}`)?.value || slot.masaTamat;
  const newKelas = document.getElementById(`edit-kelas-${slotId}`)?.value.trim() || slot.kelas;

  const diff = timeToMinutes(newTamat) - timeToMinutes(newMula);
  slot.masaMula = newMula;
  slot.masaTamat = diff > 0 ? newTamat : addMinutesToTime(newMula, 60);
  slot.tempoh = diff >= 75 ? 90 : (diff > 0 ? (diff <= 45 ? diff : 60) : 60);
  slot.kelas = newKelas;
  slot.tingkatan = normalizeTingkatan(newKelas);

  saveTeacherSchedule(sched);
  renderScheduleView();
  showToast(`Slot ${slot.hari} (${slot.kelas} • ${slot.masaMula}–${slot.masaTamat}) telah dikemas kini!`);
}

function deleteScheduleSlot(slotId) {
  const sched = getTeacherSchedule();
  sched[activeScheduleWeek] = sched[activeScheduleWeek].filter(s => s.id !== slotId);
  saveTeacherSchedule(sched);
  renderScheduleView();
  showToast('Slot kelas telah dipadam.');
}

function clearActiveScheduleWeek() {
  const sched = getTeacherSchedule();
  sched[activeScheduleWeek] = [];
  saveTeacherSchedule(sched);
  renderScheduleView();
  showToast(`Jadual Minggu ${activeScheduleWeek} telah dikosongkan.`);
}

function copyWeekAToB() {
  const sched = getTeacherSchedule();
  if (sched.A.length === 0) {
    showToast('Jadual Minggu A masih kosong.', 'error');
    return;
  }
  sched.B = sched.A.map((s, idx) => ({
    ...s,
    id: 'SLOT-B-' + Date.now() + '-' + idx
  }));
  saveTeacherSchedule(sched);
  renderScheduleView();
  showToast('Jadual Minggu A berjaya disalin ke Minggu B!');
}

function loadDemoSchedule() {
  const demoA = [
    { id: 'DA1', hari: 'Isnin',  masaMula: '08:15', masaTamat: '09:15', tempoh: 60, tingkatan: 'Tingkatan 1', kelas: '1 Ibnu Tufail', murid: 28 },
    { id: 'DA2', hari: 'Isnin',  masaMula: '10:15', masaTamat: '11:45', tempoh: 90, tingkatan: 'Tingkatan 4', kelas: '4 Ibnu Sina',   murid: 30 },
    { id: 'DA3', hari: 'Selasa', masaMula: '07:45', masaTamat: '09:15', tempoh: 90, tingkatan: 'Tingkatan 5', kelas: '5 Ibnu Qayyum / Ibnu Sina / Ibnu Tufail', murid: 29 },
    { id: 'DA4', hari: 'Rabu',   masaMula: '08:45', masaTamat: '09:45', tempoh: 60, tingkatan: 'Tingkatan 1', kelas: '1 Ibnu Battuta', murid: 28 },
    { id: 'DA5', hari: 'Khamis', masaMula: '11:15', masaTamat: '12:15', tempoh: 60, tingkatan: 'Tingkatan 3', kelas: '3 Ibnu Khaldun', murid: 30 },
    { id: 'DA6', hari: 'Jumaat', masaMula: '08:15', masaTamat: '09:15', tempoh: 60, tingkatan: 'Tingkatan 2', kelas: '2 Ibnu Nafis',  murid: 29 }
  ];

  const demoB = [
    { id: 'DB1', hari: 'Isnin',  masaMula: '07:45', masaTamat: '09:15', tempoh: 90, tingkatan: 'Tingkatan 1', kelas: '1 Ibnu Tufail', murid: 28 },
    { id: 'DB2', hari: 'Selasa', masaMula: '10:15', masaTamat: '11:15', tempoh: 60, tingkatan: 'Tingkatan 4', kelas: '4 Ibnu Sina',   murid: 30 },
    { id: 'DB3', hari: 'Rabu',   masaMula: '07:45', masaTamat: '09:15', tempoh: 90, tingkatan: 'Tingkatan 5', kelas: '5 Ibnu Battuta / Ibnu Khaldun / Ibnu Nafis', murid: 29 },
    { id: 'DB4', hari: 'Khamis', masaMula: '11:15', masaTamat: '12:15', tempoh: 60, tingkatan: 'Tingkatan 3', kelas: '3 Ibnu Khaldun', murid: 28 },
    { id: 'DB5', hari: 'Jumaat', masaMula: '09:15', masaTamat: '10:15', tempoh: 60, tingkatan: 'Tingkatan 2', kelas: '2 Ibnu Nafis',  murid: 30 }
  ];

  saveTeacherSchedule({ A: demoA, B: demoB });
  renderScheduleView();
  showAnalysisBox(`Contoh Jadual MRSM Bagan Datuk dimuatkan (Minggu A: ${demoA.length} slot, Minggu B: ${demoB.length} slot).`, 'DEMO', null);
  showToast(`Contoh Jadual Minggu A (${demoA.length} slot) & Minggu B (${demoB.length} slot) dimuatkan!`);
}

// ============================================================================
// 4. ENJIN ANALISIS JADUAL AUTOMATIK (EXCEL 2D/FLAT, CSV, PDF & OCR GAMBAR)
// ============================================================================
function showAnalysisBox(statusMsg, badgeText, rawText = null, progressPct = null) {
  const box = document.getElementById('schedule-analysis-box');
  const statusEl = document.getElementById('schedule-analysis-status');
  const badgeEl = document.getElementById('schedule-analysis-badge');
  const progWrap = document.getElementById('schedule-analysis-progress-wrap');
  const progBar = document.getElementById('schedule-analysis-progress');
  const rawWrap = document.getElementById('schedule-raw-preview-wrap');
  const rawEl = document.getElementById('schedule-raw-preview');

  if (!box) return;
  box.classList.remove('hidden');
  if (statusEl) statusEl.textContent = statusMsg;
  if (badgeEl) badgeEl.textContent = badgeText;

  if (progWrap && progBar) {
    if (typeof progressPct === 'number') {
      progWrap.classList.remove('hidden');
      progBar.style.width = `${Math.min(100, Math.max(0, progressPct))}%`;
    } else {
      progWrap.classList.add('hidden');
    }
  }

  if (rawWrap && rawEl) {
    if (rawText) {
      rawWrap.classList.remove('hidden');
      rawEl.textContent = rawText;
    } else {
      rawWrap.classList.add('hidden');
    }
  }
}

function handleScheduleDrop(event) {
  event.preventDefault();
  const dz = document.getElementById('schedule-dropzone');
  if (dz) dz.classList.remove('border-tealbrand', 'bg-tealbrand/5');
  const file = event.dataTransfer?.files?.[0];
  if (file) analyzeUploadedScheduleFile(file);
}

function handleScheduleFileUpload(event) {
  const file = event.target.files?.[0];
  if (file) analyzeUploadedScheduleFile(file);
  event.target.value = '';
}

async function analyzeUploadedScheduleFile(file) {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const targetMode = document.getElementById('upload-target-week')?.value || 'AUTO';

  showAnalysisBox(`Menganalisis fail "${file.name}" secara automatik...`, ext.toUpperCase(), null, 15);

  try {
    let result = { A: [], B: [] };
    let multiTeacherSchedules = null;
    let rawPreview = '';
    let detectedTimeInfo = '';

    if (ext === 'csv') {
      const text = await file.text();
      rawPreview = text.slice(0, 3000);
      const parsed = analyzeCSVText(text, targetMode);
      result = parsed.schedule;
      detectedTimeInfo = parsed.timeSummary || '';
    } else if (ext === 'xlsx' || ext === 'xls') {
      if (typeof XLSX === 'undefined') {
        showToast('Pustaka Excel tidak tersedia dalam mod luar talian. Sila guna fail .CSV.', 'error');
        return;
      }
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
      const parsed = analyzeExcelWorkbook(wb, targetMode);
      result = parsed.schedule;
      rawPreview = parsed.preview;
      detectedTimeInfo = parsed.timeSummary || '';
    } else if (ext === 'pdf') {
      if (typeof pdfjsLib === 'undefined') {
        showToast('Pustaka PDF.js memerlukan capaian Internet. Sila guna Excel/CSV jika luar talian.', 'error');
        return;
      }
      const parsed = await analyzePDFTimetable(file, targetMode);
      result = parsed.schedule;
      multiTeacherSchedules = parsed.perTeacherSchedules || null;
      rawPreview = parsed.preview;
      detectedTimeInfo = parsed.timeSummary || '';
    } else if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
      if (typeof Tesseract === 'undefined') {
        showToast('Pustaka OCR gambar memerlukan capaian Internet.', 'error');
        return;
      }
      const parsed = await analyzeImageTimetableOCR(file, targetMode);
      result = parsed.schedule;
      rawPreview = parsed.preview;
      detectedTimeInfo = parsed.timeSummary || '';
    } else {
      showToast('Format fail tidak disokong. Sila muat naik .xlsx, .csv, .pdf, .png atau .jpg.', 'error');
      return;
    }

    // Kes Khas Hebat: Fail PDF mengandungi jadual berbilang guru BM MRSM (cth J. BAHASA V1 S2 2026.pdf)
    if (multiTeacherSchedules && Object.keys(multiTeacherSchedules).length > 0) {
      const store = getAllSchedulesStore();
      const importedNames = [];

      Object.entries(multiTeacherSchedules).forEach(([teacherName, tSched]) => {
        const cleanA = mergeConsecutiveSlots(tSched.A || []);
        const cleanB = mergeConsecutiveSlots(tSched.B || []);
        if (cleanA.length + cleanB.length === 0) return;

        const prev = store[teacherName] || { A: [], B: [] };
        if (targetMode === 'A') {
          prev.A = cleanA.length > 0 ? cleanA : cleanB;
        } else if (targetMode === 'B') {
          prev.B = cleanB.length > 0 ? cleanB : cleanA;
        } else {
          if (cleanA.length > 0) prev.A = cleanA;
          if (cleanB.length > 0) prev.B = cleanB;
        }
        store[teacherName] = { A: sortSlots(prev.A), B: sortSlots(prev.B) };
        importedNames.push(teacherName);
      });

      if (importedNames.length > 0) {
        localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(store));
        // Jika guru semasa tiada dalam senarai import, kekalkan atau pilih guru pertama yang diimport
        let activeTeacher = getCurrentTeacher();
        if (!importedNames.includes(activeTeacher)) {
          activeTeacher = importedNames[0];
          syncTeacherSelectors(activeTeacher);
        }
        const activeSched = store[activeTeacher] || { A: [], B: [] };
        updateScheduleBadges();
        renderDailySlotPicker();
        if (activeSched.A.length > 0) switchScheduleWeek('A');
        else if (activeSched.B.length > 0) switchScheduleWeek('B');
        else renderScheduleView();

        const summaryList = importedNames.map(n => `${n} (A:${store[n].A.length}, B:${store[n].B.length})`).join('; ');
        showAnalysisBox(
          `Analisis selesai untuk "${file.name}": Jadual Minggu A & B berjaya diimport untuk ${importedNames.length} guru Bahasa Melayu! Dipaparkan: ${activeTeacher} (Minggu A: ${activeSched.A.length} slot, Minggu B: ${activeSched.B.length} slot).`,
          'BERJAYA',
          `[Guru BM Diimport] ${summaryList}\n` + (detectedTimeInfo ? `[Kolum Masa] ${detectedTimeInfo}\n\n` : '\n') + rawPreview,
          null
        );
        showToast(`Berjaya! Jadual ${importedNames.length} guru Bahasa Melayu (Minggu A & B) diimport secara automatik!`);
        return;
      }
    }

    // Gabungkan waktu berturutan untuk kelas sama (cth: 30m + 30m = 60m, 30m x 3 = 90m)
    result.A = mergeConsecutiveSlots(result.A);
    result.B = mergeConsecutiveSlots(result.B);

    const totalDetected = result.A.length + result.B.length;
    if (totalDetected === 0) {
      showAnalysisBox(
        `Fail "${file.name}" dibaca, tetapi tiada slot kelas Bahasa Melayu (Hari + Masa + Tingkatan/Kelas) dapat dikesan. Semak teks mentah di bawah atau gunakan Templat Excel.`,
        'TIADA SLOT',
        (detectedTimeInfo ? `[Diagnostik Masa] ${detectedTimeInfo}\n\n` : '') + rawPreview,
        null
      );
      showToast('Tiada slot jadual sah dikesan daripada fail ini.', 'error');
      return;
    }

    const existing = getTeacherSchedule();
    if (targetMode === 'A') {
      existing.A = result.A.length > 0 ? result.A : result.B;
    } else if (targetMode === 'B') {
      existing.B = result.B.length > 0 ? result.B : result.A;
    } else {
      if (result.A.length > 0) existing.A = result.A;
      if (result.B.length > 0) existing.B = result.B;
    }

    saveTeacherSchedule(existing);
    if (existing.A.length > 0 && existing.B.length === 0) switchScheduleWeek('A');
    else if (existing.B.length > 0 && existing.A.length === 0) switchScheduleWeek('B');
    else renderScheduleView();

    const timeNote = detectedTimeInfo ? ` • ${detectedTimeInfo}` : '';
    showAnalysisBox(
      `Analisis selesai untuk "${file.name}": ${totalDetected} slot dijana (Minggu A: ${result.A.length}, Minggu B: ${result.B.length})${timeNote}. Klik ikon ✎ pada mana-mana kad jika mahu laras masa.`,
      'BERJAYA',
      (detectedTimeInfo ? `[Kolum Masa Dikesan] ${detectedTimeInfo}\n\n` : '') + rawPreview,
      null
    );
    showToast(`Jadual berjaya dianalisis! ${totalDetected} slot waktu diwujudkan dengan pemetaan masa tepat.`);
  } catch (err) {
    console.error(err);
    showAnalysisBox(`Ralat semasa menganalisis "${file.name}": ${err.message || err}`, 'RALAT', null, null);
    showToast('Gagal menganalisis fail jadual. Sila cuba fail lain atau Templat Excel.', 'error');
  }
}

// --- A. Analisis Excel (Kembangkan Sel Gabung + Flat Table + Grid 2D Pintar) ---
function expandExcelMerges(ws, aoa) {
  const merges = ws['!merges'] || [];
  const grid = aoa.map(row => (Array.isArray(row) ? [...row] : []));
  merges.forEach(m => {
    const srcVal = grid[m.s.r]?.[m.s.c];
    if (srcVal === undefined || srcVal === null || String(srcVal).trim() === '') return;
    for (let r = m.s.r; r <= m.e.r; r++) {
      if (!grid[r]) grid[r] = [];
      for (let c = m.s.c; c <= m.e.c; c++) {
        if (grid[r][c] === undefined || grid[r][c] === null || String(grid[r][c]).trim() === '') {
          grid[r][c] = srcVal;
        }
      }
    }
  });
  return grid;
}

function analyzeExcelWorkbook(wb, targetMode) {
  const schedule = { A: [], B: [] };
  const previewParts = [];
  const timeSummaries = [];

  wb.SheetNames.forEach(sheetName => {
    const ws = wb.Sheets[sheetName];
    const rawAoa = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
    if (!rawAoa || rawAoa.length === 0) return;

    // Kembangkan sel gabung (merged cells) supaya kelas 2-3 masa & hari berbilang baris dibaca tepat!
    const aoa = expandExcelMerges(ws, rawAoa);

    previewParts.push(`--- Sheet: ${sheetName} ---\n` + aoa.slice(0, 18).map(r => r.join(' | ')).join('\n'));

    const sheetDefaultWeek = targetMode !== 'AUTO'
      ? targetMode
      : (/\b(b|minggu\s*b|week\s*b)\b/i.test(sheetName) ? 'B' : 'A');

    const flatSlots = tryParseFlatMatrix(aoa, targetMode, sheetDefaultWeek);
    if (flatSlots.A.length + flatSlots.B.length > 0) {
      schedule.A.push(...flatSlots.A);
      schedule.B.push(...flatSlots.B);
      timeSummaries.push(`Format senarai (${sheetName})`);
      return;
    }

    const gridRes = parse2DTimetableMatrix(aoa, targetMode, sheetDefaultWeek);
    schedule.A.push(...gridRes.schedule.A);
    schedule.B.push(...gridRes.schedule.B);
    if (gridRes.timeSummary) timeSummaries.push(gridRes.timeSummary);
  });

  return { schedule, preview: previewParts.join('\n\n'), timeSummary: timeSummaries.join(' | ') };
}

function analyzeCSVText(text, targetMode) {
  const matrix = parseCSVToMatrix(text);
  const defaultWeek = targetMode === 'B' ? 'B' : 'A';
  const flat = tryParseFlatMatrix(matrix, targetMode, defaultWeek);
  if (flat.A.length + flat.B.length > 0) {
    return { schedule: flat, timeSummary: 'Format senarai CSV' };
  }

  const gridRes = parse2DTimetableMatrix(matrix, targetMode, defaultWeek);
  if (gridRes.schedule.A.length + gridRes.schedule.B.length > 0) return gridRes;

  return {
    schedule: parseFreeformTimetableLines(text.split(/\r?\n/), targetMode),
    timeSummary: 'Teks bebas CSV'
  };
}

function tryParseFlatMatrix(aoa, targetMode, defaultWeek) {
  const out = { A: [], B: [] };
  if (!aoa || aoa.length < 2) return out;

  let headerRowIdx = -1;
  let colMap = {};
  for (let r = 0; r < Math.min(6, aoa.length); r++) {
    const row = aoa[r].map(c => String(c ?? '').trim().toLowerCase().replace(/[\s_-]+/g, ''));
    const hariIdx = row.findIndex(c => ['hari', 'day'].includes(c));
    const masaIdx = row.findIndex(c => ['masamula', 'mula', 'masa', 'starttime', 'waktu'].includes(c));
    if (hariIdx >= 0 && masaIdx >= 0) {
      headerRowIdx = r;
      colMap = {
        minggu: row.findIndex(c => ['minggu', 'week', 'jadual'].includes(c)),
        hari: hariIdx,
        masaMula: masaIdx,
        masaTamat: row.findIndex(c => ['masatamat', 'tamat', 'endtime'].includes(c)),
        tempoh: row.findIndex(c => ['tempohminit', 'tempoh', 'duration'].includes(c)),
        tingkatan: row.findIndex(c => ['tingkatan', 'form', 'ting'].includes(c)),
        kelas: row.findIndex(c => ['kelas', 'namakelas', 'class'].includes(c)),
        murid: row.findIndex(c => ['jumlahmurid', 'bilmurid', 'murid', 'students'].includes(c))
      };
      break;
    }
  }
  if (headerRowIdx < 0) return out;

  for (let r = headerRowIdx + 1; r < aoa.length; r++) {
    const row = aoa[r];
    const hari = detectDayInText(String(row[colMap.hari] ?? ''));
    if (!hari) continue;

    const weekCell = colMap.minggu >= 0 ? String(row[colMap.minggu] ?? '').toUpperCase() : '';
    const weekKey = targetMode !== 'AUTO' ? targetMode : (weekCell.includes('B') ? 'B' : (weekCell.includes('A') ? 'A' : defaultWeek));

    const timeCell = String(row[colMap.masaMula] ?? '');
    const range = extractTimeRange(timeCell);
    const masaMula = range ? range.start : (parseSingleTime(timeCell) || normalizeTimeCell(timeCell));
    let masaTamat = '';
    let realMins = 60;

    if (range && range.end) {
      masaTamat = range.end;
      realMins = timeToMinutes(masaTamat) - timeToMinutes(masaMula);
    } else if (colMap.masaTamat >= 0 && String(row[colMap.masaTamat] ?? '').trim() !== '') {
      const endT = parseSingleTime(row[colMap.masaTamat]) || normalizeTimeCell(String(row[colMap.masaTamat]));
      const d = timeToMinutes(endT) - timeToMinutes(masaMula);
      if (d > 0 && d <= 240) {
        masaTamat = endT;
        realMins = d;
      }
    }

    if (!masaTamat) {
      const tVal = colMap.tempoh >= 0 ? parseInt(row[colMap.tempoh], 10) : 60;
      realMins = (tVal > 0 && tVal <= 240) ? tVal : 60;
      masaTamat = addMinutesToTime(masaMula, realMins);
    }

    const tempoh = realMins >= 75 ? 90 : (realMins <= 45 ? realMins : 60);
    const kelasRaw = colMap.kelas >= 0 ? String(row[colMap.kelas] ?? '').trim() : '';
    const tingRaw = colMap.tingkatan >= 0 ? String(row[colMap.tingkatan] ?? '').trim() : kelasRaw;
    const tingkatan = normalizeTingkatan(tingRaw || kelasRaw);
    const kelas = kelasRaw || `${tingkatan.replace('Tingkatan ', '')} Bestari`;
    const murid = colMap.murid >= 0 ? (parseInt(row[colMap.murid], 10) || 30) : 30;

    out[weekKey].push({
      id: `FLAT-${weekKey}-${Date.now()}-${r}`,
      hari, masaMula, masaTamat, tempoh, tingkatan, kelas, murid
    });
  }
  return out;
}

function detectHorizontalTimeHeader(aoa, r) {
  const row = aoa[r] || [];
  const nextRow = aoa[r + 1] || [];

  // Kes 1: Julat penuh dalam sel sama (cth "08:00-08:30" atau "8.00\n8.30")
  const ranges = {};
  let rangeCount = 0;
  row.forEach((cell, cIdx) => {
    const tr = extractTimeRange(cell);
    if (tr) {
      ranges[cIdx] = tr;
      rangeCount++;
    }
  });
  if (rangeCount >= 2) {
    return { timeCols: ranges, rowsConsumed: 1 };
  }

  // Kes 2: Masa tunggal pada baris r (mula) & baris r+1 (tamat) atau masa mula sahaja
  const starts = [];
  row.forEach((cell, cIdx) => {
    const t = parseSingleTime(cell);
    if (t) starts.push({ cIdx, t, mins: timeToMinutes(t) });
  });
  if (starts.length >= 2) {
    // Semak jika baris r+1 ada masa tamat yang sejajar pada kolum sama
    const nextEnds = {};
    let pairedCount = 0;
    starts.forEach(s => {
      const nt = parseSingleTime(nextRow[s.cIdx]);
      if (nt && timeToMinutes(nt) > s.mins && timeToMinutes(nt) - s.mins <= 180) {
        nextEnds[s.cIdx] = nt;
        pairedCount++;
      }
    });

    if (pairedCount >= 2) {
      const pairedCols = {};
      starts.forEach((s, i) => {
        const endT = nextEnds[s.cIdx] || (starts[i + 1] ? starts[i + 1].t : addMinutesToTime(s.t, 30));
        const diff = timeToMinutes(endT) - s.mins;
        if (diff > 0 && diff <= 180) {
          pairedCols[s.cIdx] = { start: s.t, end: endT, duration: diff };
        }
      });
      return { timeCols: pairedCols, rowsConsumed: 2 };
    }

    // Kes 3: Masa mula sahaja pada setiap kolum (infer masa tamat daripada kolum berikutnya)
    const diffs = [];
    for (let i = 0; i < starts.length - 1; i++) {
      const d = starts[i + 1].mins - starts[i].mins;
      if (d >= 15 && d <= 120) diffs.push(d);
    }
    const medianStep = computeMedian(diffs, 30);
    const inferredCols = {};
    starts.forEach((s, i) => {
      let endT = addMinutesToTime(s.t, medianStep);
      if (starts[i + 1]) {
        const gap = starts[i + 1].mins - s.mins;
        if (gap >= 15 && gap <= 120) endT = starts[i + 1].t;
      }
      const dur = timeToMinutes(endT) - s.mins;
      if (dur > 0 && dur <= 180) {
        inferredCols[s.cIdx] = { start: s.t, end: endT, duration: dur };
      }
    });
    if (Object.keys(inferredCols).length >= 2) {
      return { timeCols: inferredCols, rowsConsumed: 1 };
    }
  }

  return null;
}

function parse2DTimetableMatrix(aoa, targetMode, defaultWeek) {
  const out = { A: [], B: [] };
  if (!aoa || aoa.length < 2) return { schedule: out, timeSummary: '' };

  // Susun atur 1: Hari pada baris (row), Masa pada kolum (column)
  let currentWeek = defaultWeek;
  let timeCols = {};
  let activeDay = null;
  let lastTimeColsList = [];

  for (let r = 0; r < aoa.length; r++) {
    const rowText = (aoa[r] || []).map(c => String(c ?? '').trim()).join(' ');
    if (targetMode === 'AUTO') {
      if (/\b(minggu|week|jadual)\s*b\b/i.test(rowText)) { currentWeek = 'B'; activeDay = null; }
      else if (/\b(minggu|week|jadual)\s*a\b/i.test(rowText)) { currentWeek = 'A'; activeDay = null; }
    }

    const headerRes = detectHorizontalTimeHeader(aoa, r);
    if (headerRes) {
      timeCols = headerRes.timeCols;
      lastTimeColsList = Object.values(timeCols);
      activeDay = null;
      if (headerRes.rowsConsumed === 2) r++;
      continue;
    }

    if (Object.keys(timeCols).length === 0) continue;

    // Kesan Hari pada 2 kolum pertama; jika kosong tetapi baris mempunyai kelas (sub-baris hari sama), kekalkan activeDay
    const firstCells = (aoa[r] || []).slice(0, 2).map(c => String(c ?? '')).join(' ');
    const foundDay = detectDayInText(firstCells);
    if (foundDay) {
      activeDay = foundDay;
    } else if (rowText.trim() === '') {
      activeDay = null;
      continue;
    }

    if (activeDay) {
      Object.entries(timeCols).forEach(([cIdxStr, tObj]) => {
        const cIdx = parseInt(cIdxStr, 10);
        const cellVal = String(aoa[r]?.[cIdx] ?? '').trim();
        const parsedClass = extractClassFromCell(cellVal);
        if (parsedClass) {
          out[currentWeek].push({
            id: `G2D-${currentWeek}-${r}-${cIdx}-${Date.now()}`,
            hari: activeDay,
            masaMula: tObj.start,
            masaTamat: tObj.end,
            tempoh: tObj.duration,
            tingkatan: parsedClass.tingkatan,
            kelas: parsedClass.kelas,
            murid: 30
          });
        }
      });
    }
  }

  if (out.A.length + out.B.length > 0) {
    const summary = formatTimeColsSummary(lastTimeColsList);
    return { schedule: out, timeSummary: summary };
  }

  // Susun atur 2: Hari pada kolum (Isnin..Jumaat), Masa pada baris
  let dayCols = {};
  currentWeek = defaultWeek;
  const verticalTimes = [];
  const rowStarts = [];

  for (let r = 0; r < aoa.length; r++) {
    const rowText = (aoa[r] || []).map(c => String(c ?? '').trim()).join(' ');
    if (targetMode === 'AUTO') {
      if (/\b(minggu|week|jadual)\s*b\b/i.test(rowText)) currentWeek = 'B';
      else if (/\b(minggu|week|jadual)\s*a\b/i.test(rowText)) currentWeek = 'A';
    }

    const foundDays = {};
    let dCount = 0;
    (aoa[r] || []).forEach((cell, cIdx) => {
      const d = detectDayInText(String(cell ?? ''));
      if (d) { foundDays[cIdx] = d; dCount++; }
    });
    if (dCount >= 3) {
      dayCols = foundDays;
      continue;
    }

    if (Object.keys(dayCols).length === 0) continue;

    const leftText = (aoa[r] || []).slice(0, 2).map(c => String(c ?? '')).join(' ');
    let timeRange = extractTimeRange(leftText);
    if (!timeRange) {
      const singleStart = parseSingleTime(aoa[r]?.[0]) || parseSingleTime(aoa[r]?.[1]);
      if (singleStart) {
        // Cuba lihat baris seterusnya untuk masa tamat
        const nextSingle = parseSingleTime(aoa[r + 1]?.[0]) || parseSingleTime(aoa[r + 1]?.[1]);
        const step = (nextSingle && timeToMinutes(nextSingle) > timeToMinutes(singleStart) && timeToMinutes(nextSingle) - timeToMinutes(singleStart) <= 120)
          ? (timeToMinutes(nextSingle) - timeToMinutes(singleStart))
          : 30;
        timeRange = { start: singleStart, end: addMinutesToTime(singleStart, step), duration: step };
        rowStarts.push(singleStart);
      }
    }

    if (timeRange) {
      verticalTimes.push(timeRange);
      Object.entries(dayCols).forEach(([cIdxStr, hari]) => {
        const cIdx = parseInt(cIdxStr, 10);
        const cellVal = String(aoa[r]?.[cIdx] ?? '').trim();
        const parsedClass = extractClassFromCell(cellVal);
        if (parsedClass) {
          out[currentWeek].push({
            id: `G2DV-${currentWeek}-${r}-${cIdx}-${Date.now()}`,
            hari,
            masaMula: timeRange.start,
            masaTamat: timeRange.end,
            tempoh: timeRange.duration,
            tingkatan: parsedClass.tingkatan,
            kelas: parsedClass.kelas,
            murid: 30
          });
        }
      });
    }
  }

  return { schedule: out, timeSummary: formatTimeColsSummary(verticalTimes) };
}

// --- B. Enjin Geometri Koordinat (X0, X1, Y0, Y1) untuk PDF & OCR Gambar ---
function buildSpatialLinesPreview(tokens) {
  const buckets = [];
  tokens.forEach(tk => {
    let b = buckets.find(row => Math.abs(row.cy - tk.cy) <= Math.max(8, tk.h * 0.7));
    if (!b) {
      b = { cy: tk.cy, items: [] };
      buckets.push(b);
    }
    b.items.push(tk);
  });
  buckets.sort((a, b) => a.cy - b.cy);
  return buckets.map(b => b.items.sort((a, c) => a.x0 - c.x0).map(i => i.txt).join(' '));
}

function mergeSplitTimeTokens(tokens) {
  // Cantumkan serpihan masa mendatar pada baris sama: cth ["8:00", "-", "8:30"] atau ["8:00", "am"]
  const sorted = [...tokens].sort((a, b) => (Math.abs(a.cy - b.cy) <= 10 ? a.x0 - b.x0 : a.cy - b.cy));
  const out = [];
  for (let i = 0; i < sorted.length; i++) {
    const cur = { ...sorted[i] };
    while (i + 1 < sorted.length) {
      const nxt = sorted[i + 1];
      const sameLine = Math.abs(nxt.cy - cur.cy) <= Math.max(8, cur.h * 0.75);
      const gap = nxt.x0 - cur.x1;
      if (!sameLine || gap < -5 || gap > Math.max(22, cur.h * 2.2)) break;

      const curClean = sanitizeOcrTimeText(cur.txt);
      const nxtClean = sanitizeOcrTimeText(nxt.txt);
      const isJoiner = /^[-–—~\/]$|^(to|hingga|ke|am|pm|pagi|ptg|tgh)$/i.test(nxtClean);
      const curEndsDash = /[-–—~\/]$|\b(to|hingga|ke)$/i.test(curClean);
      const curHasTime = Boolean(parseSingleTime(curClean));
      const nxtHasTime = Boolean(parseSingleTime(nxtClean));

      // Hanya cantumkan serpihan julat yang BERPEMISAH (cth "8:00" + "-" + "8:30" atau "8:00" + "am"),
      // JANGAN cantumkan 2 kolum masa bersebelahan tanpa pemisah (cth kolum "9:45" dan kolum "10:15"!)
      if ((curHasTime && isJoiner) || (curEndsDash && nxtHasTime)) {
        cur.txt = `${cur.txt} ${nxt.txt}`;
        cur.x1 = Math.max(cur.x1, nxt.x1);
        cur.y0 = Math.min(cur.y0, nxt.y0);
        cur.y1 = Math.max(cur.y1, nxt.y1);
        cur.cx = (cur.x0 + cur.x1) / 2;
        cur.cy = (cur.y0 + cur.y1) / 2;
        i++;
      } else {
        break;
      }
    }
    out.push(cur);
  }
  return out;
}

function parseSpatialTimetableBoxes(rawTokens, targetMode, defaultWeek, pageRects = []) {
  const out = { A: [], B: [] };
  if (!rawTokens || rawTokens.length === 0) return { schedule: out, timeSummary: '' };

  const tokens = mergeSplitTimeTokens(rawTokens);

  // Semak jika terdapat pemisah Minggu A & Minggu B secara menegak (cth: WEEK A di atas, WEEK B di bawah dalam 1 halaman aSc)
  const rawMarkers = [];
  const lineBuckets = [];
  tokens.forEach(tk => {
    let b = lineBuckets.find(row => Math.abs(row.cy - tk.cy) <= Math.max(6, tk.h * 0.7));
    if (!b) { b = { cy: tk.cy, items: [] }; lineBuckets.push(b); }
    b.items.push(tk);
  });
  lineBuckets.sort((a, b) => a.cy - b.cy);

  lineBuckets.forEach(b => {
    const txt = b.items.sort((a, c) => a.x0 - c.x0).map(i => i.txt).join(' ');
    const m = txt.match(/\b(?:minggu|week|jadual)\s*([ab])\b/i);
    if (m) {
      const wk = m[1].toUpperCase();
      // Deduplikasi penanda yang terlalu dekat secara menegak
      if (!rawMarkers.some(rm => Math.abs(rm.y - b.cy) < 60 && rm.week === wk)) {
        rawMarkers.push({ y: b.cy, week: wk });
      }
    }
  });
  rawMarkers.sort((a, b) => a.y - b.y);

  // Pecahkan kepada seksyen menegak jika terdapat >= 2 jadual (cth WEEK A di separuh atas, WEEK B di separuh bawah)
  const sections = [];
  if (rawMarkers.length >= 2) {
    for (let i = 0; i < rawMarkers.length; i++) {
      const yMin = i === 0 ? 0 : (rawMarkers[i].y - 25);
      const yMax = i + 1 < rawMarkers.length ? (rawMarkers[i + 1].y - 25) : Infinity;
      const wk = targetMode !== 'AUTO' ? targetMode : rawMarkers[i].week;
      // Jika pengguna memilih targetMode khusus ('A' atau 'B'), hanya ambil seksyen yang sepadan!
      if (targetMode !== 'AUTO' && rawMarkers[i].week !== targetMode) continue;
      sections.push({
        week: wk,
        tokens: tokens.filter(t => t.cy >= yMin && t.cy < yMax),
        rects: (pageRects || []).filter(r => r.cy >= yMin && r.cy < yMax)
      });
    }
  } else {
    const inferredWeek = (targetMode === 'AUTO' && rawMarkers.length === 1) ? rawMarkers[0].week : defaultWeek;
    sections.push({ week: inferredWeek, tokens, rects: pageRects || [] });
  }

  const summaries = [];
  sections.forEach(sec => {
    const parsedSec = parseSingleSpatialGrid(sec.tokens, sec.rects);
    if (parsedSec.slots.length > 0) {
      out[sec.week].push(...parsedSec.slots.map((s, idx) => ({
        ...s,
        id: `SPAT-${sec.week}-${Date.now()}-${Math.floor(Math.random() * 1000)}-${idx}`
      })));
      if (parsedSec.timeSummary) summaries.push(`M.${sec.week}: ${parsedSec.timeSummary}`);
    }
  });

  return { schedule: out, timeSummary: summaries.join(' | ') };
}

function parseSingleSpatialGrid(tokens, sectionRects = []) {
  if (!tokens || tokens.length === 0) return { slots: [], timeSummary: '' };

  // Ekstrak semua token masa (julat penuh atau masa tunggal)
  const timeTokens = [];
  tokens.forEach(tk => {
    const tr = extractTimeRange(tk.txt);
    if (tr) {
      timeTokens.push({ ...tk, isRange: true, start: tr.start, end: tr.end, duration: tr.duration });
      return;
    }
    const st = parseSingleTime(tk.txt);
    if (st) {
      timeTokens.push({ ...tk, isRange: false, start: st, end: null, duration: 0 });
    }
  });

  if (timeTokens.length < 2) return { slots: [], timeSummary: '' };

  // Kelompokkan token masa secara melintang dengan toleransi KETAT supaya baris atas (7:45) & baris bawah (8:15) aSc TIDAK bercampur!
  const yGroups = [];
  timeTokens.forEach(tt => {
    const tol = Math.max(3.5, Math.min(9, tt.h * 0.55));
    let g = yGroups.find(gr => Math.abs(gr.cy - tt.cy) <= tol);
    if (!g) { g = { cy: tt.cy, items: [] }; yGroups.push(g); }
    g.items.push(tt);
  });
  yGroups.sort((a, b) => a.cy - b.cy);

  const xGroups = [];
  timeTokens.forEach(tt => {
    const tol = Math.max(24, (tt.x1 - tt.x0) * 0.85);
    let g = xGroups.find(gr => Math.abs(gr.cx - tt.cx) <= tol);
    if (!g) { g = { cx: tt.cx, items: [] }; xGroups.push(g); }
    g.items.push(tt);
  });

  const bestHGroup = [...yGroups].sort((a, b) => b.items.length - a.items.length)[0];
  const bestVGroup = [...xGroups].sort((a, b) => b.items.length - a.items.length)[0];

  const dayTokens = tokens
    .map(tk => ({ ...tk, hari: detectDayInText(tk.txt) }))
    .filter(tk => tk.hari && tk.txt.length <= 24);

  // Orientasi Melintang (Masa di atas, Hari di kiri — format rasmi MRSM / aSc TimeTables)
  if (bestHGroup && bestHGroup.items.length >= 2 && (!bestVGroup || bestHGroup.items.length >= bestVGroup.items.length - 1)) {
    const resH = parseHorizontalSpatialGrid(tokens, yGroups, dayTokens, sectionRects);
    if (resH.slots.length > 0) return resH;
  }

  // Orientasi Menegak (Masa di kiri, Hari di atas)
  if (bestVGroup && bestVGroup.items.length >= 2) {
    const resV = parseVerticalSpatialGrid(tokens, bestVGroup.items, dayTokens);
    if (resV.slots.length > 0) return resV;
  }

  return { slots: [], timeSummary: '' };
}

function parseHorizontalSpatialGrid(tokens, yGroups, dayTokens, sectionRects = []) {
  const candidateRows = yGroups.filter(g => g.items.length >= 2).sort((a, b) => a.cy - b.cy);
  if (candidateRows.length === 0) return { slots: [], timeSummary: '' };

  // Pilih baris masa paling atas yang mempunyai >= 2 token masa (atau yang terbanyak jika di bahagian atas jadual)
  const maxItems = Math.max(...candidateRows.map(g => g.items.length));
  const primaryRow = candidateRows.find(g => g.items.length >= Math.max(2, Math.floor(maxItems * 0.6))) || candidateRows[0];
  const sortedPrimary = [...primaryRow.items].sort((a, b) => a.cx - b.cx);

  let headerBottomY = Math.max(...sortedPrimary.map(i => i.y1));
  let timeCols = [];

  // Kes 1: Baris utama sudah mempunyai julat penuh (cth 08:00-08:30)
  const rangeItems = sortedPrimary.filter(i => i.isRange);
  if (rangeItems.length >= 2) {
    timeCols = rangeItems.map(i => ({
      cx: i.cx, x0: i.x0, x1: i.x1, start: i.start, end: i.end, duration: i.duration
    }));
  } else {
    // Kes 2: Baris masa kedua tepat di bawah baris pertama (aSc TimeTables: baris atas = 7:45..6:15, baris bawah = 8:15..6:45)
    const secondaryRow = candidateRows.find(g => g !== primaryRow && g.cy > primaryRow.cy && (g.cy - primaryRow.cy) <= Math.max(45, sortedPrimary[0].h * 4.5));
    if (secondaryRow) {
      const secItems = [...secondaryRow.items].sort((a, b) => a.cx - b.cx);
      const colStepsEst = [];
      for (let i = 0; i < sortedPrimary.length - 1; i++) colStepsEst.push(sortedPrimary[i + 1].cx - sortedPrimary[i].cx);
      const colSpanEst = computeMedian(colStepsEst, 45);
      const paired = [];
      sortedPrimary.forEach(topIt => {
        // Cari padanan terdekat pada baris bawah dalam toleransi separuh lebar kolum
        let matchBot = null;
        let bestDx = Infinity;
        secItems.forEach(botIt => {
          const dx = Math.abs(botIt.cx - topIt.cx);
          const diffMin = timeToMinutes(botIt.start) - timeToMinutes(topIt.start);
          if (dx <= colSpanEst * 0.48 && diffMin > 0 && diffMin <= 180 && dx < bestDx) {
            bestDx = dx;
            matchBot = botIt;
          }
        });
        if (matchBot) {
          paired.push({
            cx: (topIt.cx + matchBot.cx) / 2,
            x0: Math.min(topIt.x0, matchBot.x0),
            x1: Math.max(topIt.x1, matchBot.x1),
            start: topIt.start,
            end: matchBot.start,
            duration: timeToMinutes(matchBot.start) - timeToMinutes(topIt.start)
          });
        }
      });
      if (paired.length >= 2) {
        timeCols = paired;
        headerBottomY = Math.max(headerBottomY, ...secItems.map(i => i.y1));
      }
    }

    // Kes 3: 1 baris masa mula sahaja -> infer end daripada kolum sebelah
    if (timeCols.length < 2) {
      const diffs = [];
      for (let i = 0; i < sortedPrimary.length - 1; i++) {
        const d = timeToMinutes(sortedPrimary[i + 1].start) - timeToMinutes(sortedPrimary[i].start);
        if (d >= 15 && d <= 120) diffs.push(d);
      }
      const medianStep = computeMedian(diffs, 30);
      timeCols = sortedPrimary.map((it, i) => {
        let endT = addMinutesToTime(it.start, medianStep);
        if (sortedPrimary[i + 1]) {
          const gap = timeToMinutes(sortedPrimary[i + 1].start) - timeToMinutes(it.start);
          if (gap >= 15 && gap <= 120) endT = sortedPrimary[i + 1].start;
        }
        return {
          cx: it.cx, x0: it.x0, x1: it.x1,
          start: it.start, end: endT,
          duration: timeToMinutes(endT) - timeToMinutes(it.start)
        };
      });
    }
  }

  if (timeCols.length < 2) return { slots: [], timeSummary: '' };
  timeCols.sort((a, b) => a.cx - b.cx);

  // Bina sempadan Voronoi (titik tengah) bagi setiap kolum masa
  const steps = [];
  for (let i = 0; i < timeCols.length - 1; i++) {
    steps.push(timeCols[i + 1].cx - timeCols[i].cx);
  }
  const medColW = computeMedian(steps, 40);
  timeCols.forEach((col, i) => {
    col.left = i === 0 ? (col.cx - medColW * 0.52) : ((timeCols[i - 1].cx + col.cx) / 2);
    col.right = i === timeCols.length - 1 ? (col.cx + medColW * 0.52) : ((col.cx + timeCols[i + 1].cx) / 2);
    col.width = col.right - col.left;
  });

  // Cari jalur Hari di bahagian kiri (di bawah header masa)
  const minTimeLeft = timeCols[0].left;
  const leftDayTokens = dayTokens
    .filter(d => d.cy > headerBottomY - 6 && d.cx <= minTimeLeft + medColW * 0.45)
    .sort((a, b) => a.cy - b.cy);

  const uniqueDays = [];
  leftDayTokens.forEach(d => {
    if (!uniqueDays.some(u => u.hari === d.hari)) uniqueDays.push(d);
  });
  if (uniqueDays.length === 0) return { slots: [], timeSummary: '' };

  const daySteps = [];
  for (let i = 0; i < uniqueDays.length - 1; i++) daySteps.push(uniqueDays[i + 1].cy - uniqueDays[i].cy);
  const medDayH = computeMedian(daySteps, 45);
  const dayBands = uniqueDays.map((d, i) => ({
    hari: d.hari,
    cy: d.cy,
    top: i === 0 ? Math.max(headerBottomY, d.cy - medDayH * 0.52) : ((uniqueDays[i - 1].cy + d.cy) / 2),
    bottom: i === uniqueDays.length - 1 ? (d.cy + medDayH * 0.55) : ((d.cy + uniqueDays[i + 1].cy) / 2)
  }));

  const bodyTokens = tokens.filter(tk => tk.cy >= headerBottomY - 2 && tk.x1 >= minTimeLeft - 5);
  const slots = [];

  // === LALUAN UTAMA PALING TEPAT: GUNA KOTAK SEGI EMPAT VEKTOR PDF (aSc TimeTables) ===
  const validRects = (sectionRects || []).filter(r =>
    r.x0 >= minTimeLeft - 8 &&
    r.y0 >= headerBottomY - 6 &&
    r.w >= medColW * 0.75 &&
    r.w <= medColW * 5.5 &&
    r.h >= medDayH * 0.45 &&
    r.h <= medDayH * 1.25
  );

  if (validRects.length >= 2) {
    // Nyah-duplikasi kotak yang hampir sama (aSc melukis isian warna + garis sempadan pada koordinat sama)
    const dedupRects = [];
    validRects.forEach(r => {
      const dup = dedupRects.find(d =>
        Math.abs(d.x0 - r.x0) <= 3 && Math.abs(d.x1 - r.x1) <= 3 &&
        Math.abs(d.y0 - r.y0) <= 3 && Math.abs(d.y1 - r.y1) <= 3
      );
      if (!dup) dedupRects.push(r);
    });

    const rectSlots = [];
    dayBands.forEach(band => {
      const rowRects = dedupRects
        .filter(r => r.cy >= band.top && r.cy < band.bottom)
        .sort((a, b) => a.x0 - b.x0);

      rowRects.forEach(r => {
        const inside = bodyTokens.filter(tk =>
          tk.cx >= r.x0 - 2 && tk.cx <= r.x1 + 2 &&
          tk.cy >= r.y0 - 2 && tk.cy <= r.y1 + 2 &&
          !detectDayInText(tk.txt)
        );
        if (inside.length === 0) return;

        inside.sort((a, b) => (Math.abs(a.cy - b.cy) <= 5 ? a.x0 - b.x0 : a.cy - b.cy));
        const boxText = inside.map(i => i.txt).join(' ');
        const parsedClass = extractClassFromCell(boxText);
        if (!parsedClass) return;

        // Pilih semua kolum masa yang pusatnya (col.cx) terkandung dalam lebar kotak [r.x0, r.x1]!
        const coveredCols = timeCols.filter(col => col.cx >= r.x0 + 1 && col.cx <= r.x1 - 1);
        if (coveredCols.length === 0) return;

        const firstCol = coveredCols[0];
        const lastCol = coveredCols[coveredCols.length - 1];
        const dur = timeToMinutes(lastCol.end) - timeToMinutes(firstCol.start);
        if (dur <= 0 || dur > 240) return;

        rectSlots.push({
          hari: band.hari,
          masaMula: firstCol.start,
          masaTamat: lastCol.end,
          tempoh: dur,
          tingkatan: parsedClass.tingkatan,
          kelas: parsedClass.kelas,
          murid: 30
        });
      });
    });

    if (rectSlots.length > 0) {
      return { slots: rectSlots, timeSummary: formatTimeColsSummary(timeCols) };
    }
  }

  // === LALUAN SANDARAN GEOMETRI (PDF TANPA KOTAK / GAMBAR OCR) ===
  dayBands.forEach(band => {
    const rowTokens = bodyTokens.filter(tk => tk.cy >= band.top && tk.cy < band.bottom && !detectDayInText(tk.txt));
    if (rowTokens.length === 0) return;

    // Semak jika gaya aSc TimeTables (ada label bucu atas kiri seperti "1-IT", "5-IB", "3-IK" bersama "BAHASA MELAYU" di tengah)
    const ascAnchors = rowTokens.filter(tk => /^[1-5]-[A-Za-z]{1,4}$/i.test(tk.txt.trim()));
    const subjCenters = rowTokens.filter(tk => /BAHASA\s*MELAYU/i.test(tk.txt) || /^MELAYU$/i.test(tk.txt.trim()));

    if (ascAnchors.length > 0 && subjCenters.length > 0) {
      const usedTokens = new Set();
      ascAnchors.sort((a, b) => a.x0 - b.x0);
      ascAnchors.forEach((anc, aIdx) => {
        const nextAncX = aIdx + 1 < ascAnchors.length ? ascAnchors[aIdx + 1].x0 : Infinity;
        const centerCandidates = rowTokens.filter(tk =>
          tk.x0 >= anc.x0 - 4 && tk.cx < nextAncX - 4 &&
          tk.cx - anc.x0 <= medColW * 2.2 &&
          (/BAHASA|MELAYU/i.test(tk.txt))
        );
        if (centerCandidates.length === 0) return;
        const subjX0 = Math.min(...centerCandidates.map(c => c.x0));
        const subjX1 = Math.max(...centerCandidates.map(c => c.x1));
        const centerX = (subjX0 + subjX1) / 2;
        const halfW = Math.max(medColW * 0.45, centerX - anc.x0);
        const boxX0 = anc.x0 - 2;
        const boxX1 = anc.x0 + halfW * 2 + 2;

        const boxItems = rowTokens.filter(tk => tk.cx >= boxX0 && tk.cx <= boxX1 && !usedTokens.has(tk));
        boxItems.forEach(i => usedTokens.add(i));
        boxItems.sort((a, b) => (Math.abs(a.cy - b.cy) <= 5 ? a.x0 - b.x0 : a.cy - b.cy));
        const parsedClass = extractClassFromCell(boxItems.map(i => i.txt).join(' '));
        if (!parsedClass) return;

        const coveredCols = timeCols.filter(col => col.cx >= boxX0 && col.cx <= boxX1);
        if (coveredCols.length === 0) return;
        const firstCol = coveredCols[0];
        const lastCol = coveredCols[coveredCols.length - 1];
        const dur = timeToMinutes(lastCol.end) - timeToMinutes(firstCol.start);
        if (dur <= 0 || dur > 240) return;

        slots.push({
          hari: band.hari,
          masaMula: firstCol.start,
          masaTamat: lastCol.end,
          tempoh: dur,
          tingkatan: parsedClass.tingkatan,
          kelas: parsedClass.kelas,
          murid: 30
        });
      });
      return;
    }

    const clusters = clusterTokensIntoCells(rowTokens, medColW);
    clusters.forEach(cl => {
      const parsedClass = extractClassFromCell(cl.text);
      if (!parsedClass) return;

      const matchedCols = findMatchedTimeColumns(cl, timeCols, clusters);
      if (matchedCols.length === 0) return;

      const firstCol = matchedCols[0];
      const lastCol = matchedCols[matchedCols.length - 1];
      const dur = timeToMinutes(lastCol.end) - timeToMinutes(firstCol.start);
      if (dur <= 0 || dur > 240) return;

      slots.push({
        hari: band.hari,
        masaMula: firstCol.start,
        masaTamat: lastCol.end,
        tempoh: dur,
        tingkatan: parsedClass.tingkatan,
        kelas: parsedClass.kelas,
        murid: 30
      });
    });
  });

  return { slots, timeSummary: formatTimeColsSummary(timeCols) };
}

function clusterTokensIntoCells(rowTokens, medColW) {
  // Susun dari kiri ke kanan, kemudian gabungkan token yang tergolong dalam sel yang sama
  const sorted = [...rowTokens].sort((a, b) => a.x0 - b.x0);
  const clusters = [];

  sorted.forEach(tk => {
    // Cari kluster sedia ada yang bertindih secara X (baris atas/bawah dalam kotak sama) atau sangat rapat mendatar
    let target = null;
    for (const cl of clusters) {
      const xOverlap = Math.min(cl.x1, tk.x1) - Math.max(cl.x0, tk.x0);
      const horizGap = tk.x0 - cl.x1;
      const sameLine = Math.abs(tk.cy - cl.lastCy) <= Math.max(10, tk.h * 0.9);
      const stackedSameCell = xOverlap > -6 && (Math.max(cl.x1, tk.x1) - Math.min(cl.x0, tk.x0)) <= medColW * 1.15;
      const adjacentWordSameCell = sameLine && horizGap >= -4 && horizGap <= Math.max(16, tk.h * 1.4) && (tk.x1 - cl.x0) <= medColW * 1.25;

      if (stackedSameCell || adjacentWordSameCell) {
        target = cl;
        break;
      }
    }

    if (target) {
      target.items.push(tk);
      target.x0 = Math.min(target.x0, tk.x0);
      target.x1 = Math.max(target.x1, tk.x1);
      target.y0 = Math.min(target.y0, tk.y0);
      target.y1 = Math.max(target.y1, tk.y1);
      target.cx = (target.x0 + target.x1) / 2;
      target.lastCy = tk.cy;
    } else {
      clusters.push({
        items: [tk],
        x0: tk.x0, x1: tk.x1, y0: tk.y0, y1: tk.y1,
        cx: tk.cx, lastCy: tk.cy
      });
    }
  });

  clusters.forEach(cl => {
    cl.items.sort((a, b) => (Math.abs(a.cy - b.cy) <= 8 ? a.x0 - b.x0 : a.cy - b.cy));
    cl.text = cl.items.map(i => i.txt).join(' ');
  });

  return clusters;
}

function findMatchedTimeColumns(cluster, timeCols, allRowClusters) {
  // 1. Cari semua kolum yang bertindih signifikan dengan [cluster.x0, cluster.x1]
  const overlapped = [];
  timeCols.forEach((col, idx) => {
    const ov = Math.min(cluster.x1, col.right) - Math.max(cluster.x0, col.left);
    const clusterW = Math.max(1, cluster.x1 - cluster.x0);
    if (ov > Math.min(col.width * 0.22, clusterW * 0.35)) {
      overlapped.push({ col, idx, ov });
    }
  });

  // 2. Kes khas aSc TimeTables: teks kelas berpusat tepat pada garisan sempadan antara kolum i dan i+1 (blok 2 masa / 60m)
  if (overlapped.length === 1) {
    const curIdx = overlapped[0].idx;
    const col = timeCols[curIdx];
    // Semak jika pusat cluster sangat hampir dengan sempadan kanan (antara curIdx dan curIdx+1)
    if (curIdx + 1 < timeCols.length && Math.abs(cluster.cx - col.right) <= col.width * 0.16) {
      const nextCol = timeCols[curIdx + 1];
      const nextHasOther = allRowClusters.some(other =>
        other !== cluster && other.cx >= nextCol.left + nextCol.width * 0.15 && other.cx <= nextCol.right
      );
      if (!nextHasOther) return [col, nextCol];
    }
    // Atau sangat hampir dengan sempadan kiri (antara curIdx-1 dan curIdx)
    if (curIdx - 1 >= 0 && Math.abs(cluster.cx - col.left) <= col.width * 0.16) {
      const prevCol = timeCols[curIdx - 1];
      const prevHasOther = allRowClusters.some(other =>
        other !== cluster && other.cx >= prevCol.left && other.cx <= prevCol.right - prevCol.width * 0.15
      );
      if (!prevHasOther) return [prevCol, col];
    }
  }

  if (overlapped.length > 0) {
    return overlapped.map(o => o.col);
  }

  // 3. Sandaran: kolum terdekat dengan pusat cluster.cx
  let bestCol = null;
  let bestDist = Infinity;
  timeCols.forEach(col => {
    const d = Math.abs(cluster.cx - col.cx);
    if (d < bestDist) { bestDist = d; bestCol = col; }
  });
  return (bestCol && bestDist <= bestCol.width * 0.85) ? [bestCol] : [];
}

function parseVerticalSpatialGrid(tokens, verticalTimeItems, dayTokens) {
  const sortedTimes = [...verticalTimeItems].sort((a, b) => a.cy - b.cy);
  const diffs = [];
  for (let i = 0; i < sortedTimes.length - 1; i++) {
    const d = timeToMinutes(sortedTimes[i + 1].start) - timeToMinutes(sortedTimes[i].start);
    if (d >= 15 && d <= 120) diffs.push(d);
  }
  const medMinStep = computeMedian(diffs, 30);

  const timeRows = sortedTimes.map((it, i) => {
    let endT = it.end;
    if (!endT) {
      endT = addMinutesToTime(it.start, medMinStep);
      if (sortedTimes[i + 1]) {
        const g = timeToMinutes(sortedTimes[i + 1].start) - timeToMinutes(it.start);
        if (g >= 15 && g <= 120) endT = sortedTimes[i + 1].start;
      }
    }
    return {
      cy: it.cy, y0: it.y0, y1: it.y1, x1: it.x1,
      start: it.start, end: endT,
      duration: timeToMinutes(endT) - timeToMinutes(it.start)
    };
  });

  const ySteps = [];
  for (let i = 0; i < timeRows.length - 1; i++) ySteps.push(timeRows[i + 1].cy - timeRows[i].cy);
  const medRowH = computeMedian(ySteps, 35);
  timeRows.forEach((tr, i) => {
    tr.top = i === 0 ? (tr.cy - medRowH * 0.5) : ((timeRows[i - 1].cy + tr.cy) / 2);
    tr.bottom = i === timeRows.length - 1 ? (tr.cy + medRowH * 0.6) : ((tr.cy + timeRows[i + 1].cy) / 2);
  });

  const maxTimeX = Math.max(...timeRows.map(t => t.x1));
  const topDays = dayTokens
    .filter(d => d.cx > maxTimeX - 10)
    .sort((a, b) => a.cx - b.cx);

  const uniqueDays = [];
  topDays.forEach(d => {
    if (!uniqueDays.some(u => u.hari === d.hari)) uniqueDays.push(d);
  });
  if (uniqueDays.length < 2) return { slots: [], timeSummary: '' };

  const xSteps = [];
  for (let i = 0; i < uniqueDays.length - 1; i++) xSteps.push(uniqueDays[i + 1].cx - uniqueDays[i].cx);
  const medDayW = computeMedian(xSteps, 90);
  const dayCols = uniqueDays.map((d, i) => ({
    hari: d.hari,
    cx: d.cx,
    left: i === 0 ? (d.cx - medDayW * 0.5) : ((uniqueDays[i - 1].cx + d.cx) / 2),
    right: i === uniqueDays.length - 1 ? (d.cx + medDayW * 0.5) : ((d.cx + uniqueDays[i + 1].cx) / 2)
  }));

  const headerY = Math.max(...uniqueDays.map(d => d.y1));
  const bodyTokens = tokens.filter(tk => tk.cy > headerY && tk.cx > maxTimeX - 5);
  const slots = [];

  timeRows.forEach(tr => {
    dayCols.forEach(dc => {
      const cellTokens = bodyTokens.filter(tk => tk.cy >= tr.top && tk.cy < tr.bottom && tk.cx >= dc.left && tk.cx < dc.right);
      if (cellTokens.length === 0) return;
      cellTokens.sort((a, b) => (Math.abs(a.cy - b.cy) <= 8 ? a.x0 - b.x0 : a.cy - b.cy));
      const text = cellTokens.map(i => i.txt).join(' ');
      const parsedClass = extractClassFromCell(text);
      if (parsedClass) {
        slots.push({
          hari: dc.hari,
          masaMula: tr.start,
          masaTamat: tr.end,
          tempoh: tr.duration,
          tingkatan: parsedClass.tingkatan,
          kelas: parsedClass.kelas,
          murid: 30
        });
      }
    });
  });

  return { slots, timeSummary: formatTimeColsSummary(timeRows) };
}

// --- C. Analisis PDF Menggunakan PDF.js + Kotak Segi Empat Vektor & Auto-Padanan 7 Guru BM ---
function multiplyPdfMatrix(m1, m2) {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5]
  ];
}

function applyPdfMatrix(m, x, y) {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

async function extractPdfRectangles(page, pageH) {
  const rects = [];
  try {
    const opList = await page.getOperatorList();
    const OPS = pdfjsLib.OPS || {};
    let ctm = [1, 0, 0, 1, 0, 0];
    const stack = [];

    const pushRect = (x, y, w, h) => {
      const p1 = applyPdfMatrix(ctm, x, y);
      const p2 = applyPdfMatrix(ctm, x + w, y + h);
      const x0 = Math.min(p1[0], p2[0]);
      const x1 = Math.max(p1[0], p2[0]);
      const yTop = pageH - Math.max(p1[1], p2[1]);
      const yBottom = pageH - Math.min(p1[1], p2[1]);
      const rw = x1 - x0;
      const rh = yBottom - yTop;
      if (rw >= 14 && rw <= 320 && rh >= 16 && rh <= 130) {
        rects.push({ x0, x1, y0: yTop, y1: yBottom, w: rw, h: rh, cx: (x0 + x1) / 2, cy: (yTop + yBottom) / 2 });
      }
    };

    for (let i = 0; i < opList.fnArray.length; i++) {
      const fn = opList.fnArray[i];
      const args = opList.argsArray[i];
      if (fn === OPS.save) {
        stack.push([...ctm]);
      } else if (fn === OPS.restore) {
        if (stack.length > 0) ctm = stack.pop();
      } else if (fn === OPS.transform && Array.isArray(args) && args.length >= 6) {
        ctm = multiplyPdfMatrix(ctm, args);
      } else if (fn === OPS.rectangle && Array.isArray(args) && args.length >= 4) {
        pushRect(args[0], args[1], args[2], args[3]);
      } else if (fn === OPS.constructPath && Array.isArray(args) && args.length >= 2) {
        const subOps = args[0] || [];
        const coords = args[1] || [];
        let ci = 0;
        for (let k = 0; k < subOps.length; k++) {
          const sop = subOps[k];
          if (sop === OPS.rectangle) {
            pushRect(coords[ci], coords[ci + 1], coords[ci + 2], coords[ci + 3]);
            ci += 4;
          } else if (sop === OPS.moveTo || sop === OPS.lineTo) {
            ci += 2;
          } else if (sop === OPS.curveTo) {
            ci += 6;
          } else if (sop === OPS.curveTo2 || sop === OPS.curveTo3) {
            ci += 4;
          }
        }
      }
    }
  } catch (e) {
    console.warn('extractPdfRectangles fallback:', e);
  }
  return rects;
}

function getKnownTeachersList() {
  const sel = document.getElementById('input-guru');
  if (!sel) return [];
  return Array.from(sel.options).map(o => o.value).filter(Boolean);
}

function normalizeTeacherNameKey(str) {
  return String(str || '')
    .toUpperCase()
    .replace(/\b(DR|HJ|HJH|PN|EN|CIK|USTAZ|USTAZAH)\.?\b/g, ' ')
    .replace(/\b(BT|BTE)\.?\b/g, 'BINTI')
    .replace(/\bB\.?\b/g, 'BIN')
    .replace(/[^A-Z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchTeacherFromText(pageText) {
  const normPage = normalizeTeacherNameKey(pageText);
  if (!normPage) return null;
  const teachers = getKnownTeachersList();
  for (const tName of teachers) {
    const normT = normalizeTeacherNameKey(tName);
    if (normT && normPage.includes(normT)) return tName;
    // Cuba padanan tanpa BIN/BINTI sekiranya singkatan berbeza
    const coreWords = normT.split(' ').filter(w => w.length > 2 && w !== 'BIN' && w !== 'BINTI');
    if (coreWords.length >= 2 && coreWords.every(w => normPage.includes(w))) {
      return tName;
    }
  }
  return null;
}

async function analyzePDFTimetable(file, targetMode) {
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  const schedule = { A: [], B: [] };
  const perTeacherSchedules = {};
  const allPreviewLines = [];
  const timeSummaries = [];
  const defaultWeek = targetMode === 'B' ? 'B' : 'A';
  let multiTeacherPagesDetected = 0;

  for (let p = 1; p <= pdf.numPages; p++) {
    showAnalysisBox(`Membaca jadual PDF halaman ${p}/${pdf.numPages}...`, 'PDF', null, Math.round((p / pdf.numPages) * 80));
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 1.0 });
    const pageH = viewport.height;
    const content = await page.getTextContent();

    const pageTokens = [];
    content.items.forEach(item => {
      const txt = (item.str || '').trim();
      if (!txt) return;
      const x0 = item.transform[4];
      const h = Math.max(6, Math.abs(item.height || item.transform[3] || 9));
      const w = Math.max(6, item.width || txt.length * 4.8);
      const yBottom = pageH - item.transform[5];
      const yTop = yBottom - h;
      pageTokens.push({
        x0, x1: x0 + w, y0: yTop, y1: yBottom,
        cx: x0 + w / 2, cy: (yTop + yBottom) / 2,
        h, txt
      });
    });

    const pageLines = buildSpatialLinesPreview(pageTokens);
    const fullPageText = pageLines.join(' ');
    const matchedTeacher = matchTeacherFromText(fullPageText);

    // Dalam fail jadual Jabatan Bahasa berbilang halaman (cth J. BAHASA V1 S2 2026.pdf), langkau halaman subjek bukan BM (cth BAHASA INGGERIS sahaja)
    const hasBM = /BAHASA\s+MELAYU/i.test(fullPageText);
    const hasBI = /BAHASA\s+INGGERIS/i.test(fullPageText);
    if (pdf.numPages > 2 && hasBI && !hasBM) {
      continue;
    }

    if (matchedTeacher) multiTeacherPagesDetected++;
    if (allPreviewLines.length < 3) {
      allPreviewLines.push(`--- Halaman ${p}${matchedTeacher ? ' (' + matchedTeacher + ')' : ''} ---\n` + pageLines.slice(0, 22).join('\n'));
    }

    // Ekstrak kotak segi empat vektor PDF supaya lebar 2-kolum (60m) & 3-kolum (90m) aSc tepat 100%!
    const pageRects = await extractPdfRectangles(page, pageH);

    // Tentukan defaultWeek halaman hanya jika halaman tidak mengandungi kedua-dua WEEK A & WEEK B
    const hasWeekA = /\b(minggu|week|jadual)\s*a\b/i.test(fullPageText);
    const hasWeekB = /\b(minggu|week|jadual)\s*b\b/i.test(fullPageText);
    let pageWeek = defaultWeek;
    if (targetMode === 'AUTO' && !(hasWeekA && hasWeekB)) {
      if (hasWeekB && !hasWeekA) pageWeek = 'B';
      else if (hasWeekA && !hasWeekB) pageWeek = 'A';
      else if (pdf.numPages === 2 && p === 2) pageWeek = 'B';
    }

    const spatialRes = parseSpatialTimetableBoxes(pageTokens, targetMode, pageWeek, pageRects);
    const parsedPage = (spatialRes.schedule.A.length + spatialRes.schedule.B.length > 0)
      ? spatialRes.schedule
      : parseFreeformTimetableLines(pageLines, targetMode);

    if (spatialRes.timeSummary && timeSummaries.length < 2) {
      timeSummaries.push(spatialRes.timeSummary);
    }

    if (matchedTeacher) {
      if (!perTeacherSchedules[matchedTeacher]) perTeacherSchedules[matchedTeacher] = { A: [], B: [] };
      perTeacherSchedules[matchedTeacher].A.push(...parsedPage.A);
      perTeacherSchedules[matchedTeacher].B.push(...parsedPage.B);
    } else if (pdf.numPages <= 2 || !multiTeacherPagesDetected) {
      schedule.A.push(...parsedPage.A);
      schedule.B.push(...parsedPage.B);
    }
  }

  // Jika berjaya padankan guru BM, pulangkan peta mengikut guru (supaya tidak bercampur aduk antara guru!)
  const matchedTeacherKeys = Object.keys(perTeacherSchedules);
  if (matchedTeacherKeys.length > 0) {
    const activeT = getCurrentTeacher();
    const chosen = perTeacherSchedules[activeT] || perTeacherSchedules[matchedTeacherKeys[0]];
    return {
      schedule: chosen,
      perTeacherSchedules,
      preview: allPreviewLines.join('\n\n').slice(0, 4000),
      timeSummary: timeSummaries.join(' | ')
    };
  }

  return {
    schedule,
    perTeacherSchedules: null,
    preview: allPreviewLines.join('\n\n').slice(0, 4000),
    timeSummary: timeSummaries.join(' | ')
  };
}

// --- D. Pra-Pemprosesan Imej (Buang Garisan Grid) + OCR Berkoordinat (Tesseract v4/v5) ---
async function preprocessImageForOCR(file) {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const minTargetW = 1600;
        const scale = img.width < minTargetW ? Math.min(2.2, minTargetW / img.width) : 1;
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, w, h);

        // 1. Tukar kepada grayscale berkontras tinggi
        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;
        const bin = new Uint8Array(w * h); // 1 = gelap, 0 = cerah
        for (let i = 0, p = 0; i < d.length; i += 4, p++) {
          const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          const contrasted = Math.max(0, Math.min(255, (gray - 128) * 1.5 + 128));
          d[i] = d[i + 1] = d[i + 2] = contrasted;
          bin[p] = contrasted < 150 ? 1 : 0;
        }

        // 2. Padam garisan grid jadual melintang & menegak panjang (> 35% dimensi) supaya Tesseract membaca teks dalam sel!
        const minHRun = Math.max(120, Math.round(w * 0.35));
        for (let y = 0; y < h; y++) {
          let runStart = -1;
          for (let x = 0; x <= w; x++) {
            const dark = x < w && bin[y * w + x] === 1;
            if (dark && runStart < 0) {
              runStart = x;
            } else if (!dark && runStart >= 0) {
              if (x - runStart >= minHRun) {
                for (let rx = runStart; rx < x; rx++) {
                  const idx = (y * w + rx) * 4;
                  d[idx] = d[idx + 1] = d[idx + 2] = 255;
                }
              }
              runStart = -1;
            }
          }
        }

        const minVRun = Math.max(80, Math.round(h * 0.35));
        for (let x = 0; x < w; x++) {
          let runStart = -1;
          for (let y = 0; y <= h; y++) {
            const dark = y < h && bin[y * w + x] === 1;
            if (dark && runStart < 0) {
              runStart = y;
            } else if (!dark && runStart >= 0) {
              if (y - runStart >= minVRun) {
                for (let ry = runStart; ry < y; ry++) {
                  const idx = (ry * w + x) * 4;
                  d[idx] = d[idx + 1] = d[idx + 2] = 255;
                }
              }
              runStart = -1;
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
        URL.revokeObjectURL(url);
        resolve(canvas);
      } catch {
        URL.revokeObjectURL(url);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

function extractOcrWordTokens(data) {
  const rawWords = [];
  if (Array.isArray(data?.words) && data.words.length > 0) {
    rawWords.push(...data.words);
  } else if (Array.isArray(data?.blocks)) {
    data.blocks.forEach(bl => {
      (bl.paragraphs || []).forEach(pa => {
        (pa.lines || []).forEach(ln => {
          (ln.words || []).forEach(wd => rawWords.push(wd));
        });
      });
    });
  } else if (Array.isArray(data?.lines)) {
    data.lines.forEach(ln => {
      (ln.words || []).forEach(wd => rawWords.push(wd));
    });
  }

  return rawWords
    .filter(w => w && w.text && w.text.trim() && w.bbox)
    .map(w => {
      const { x0, y0, x1, y1 } = w.bbox;
      return {
        x0, x1, y0, y1,
        cx: (x0 + x1) / 2,
        cy: (y0 + y1) / 2,
        h: Math.max(8, y1 - y0),
        txt: w.text.trim()
      };
    });
}

async function analyzeImageTimetableOCR(file, targetMode) {
  showAnalysisBox('Menajamkan imej & membuang garisan grid sebelum OCR...', 'OCR', null, 12);
  const processedSource = await preprocessImageForOCR(file);

  let data = {};
  if (typeof Tesseract.createWorker === 'function') {
    const worker = await Tesseract.createWorker('eng+msa', 1, {
      logger: m => {
        if (m.status === 'recognizing text' && typeof m.progress === 'number') {
          const pct = 15 + Math.round(m.progress * 75);
          showAnalysisBox(`Mengimbas koordinat & masa jadual (OCR)... ${pct}%`, 'OCR', null, pct);
        }
      }
    });
    try {
      // PSM 11 (Sparse Text) mengimbas semua teks sel jadual walaupun banyak kotak kosong!
      await worker.setParameters({ tessedit_pageseg_mode: '11' });
      const res = await worker.recognize(processedSource, {}, { text: true, blocks: true });
      data = res?.data || {};
    } finally {
      await worker.terminate();
    }
  } else {
    const res = await Tesseract.recognize(processedSource, 'eng+msa', {
      logger: m => {
        if (m.status === 'recognizing text' && typeof m.progress === 'number') {
          const pct = 15 + Math.round(m.progress * 75);
          showAnalysisBox(`Mengimbas koordinat & masa jadual (OCR)... ${pct}%`, 'OCR', null, pct);
        }
      }
    });
    data = res?.data || {};
  }

  const text = data.text || '';
  const ocrTokens = extractOcrWordTokens(data);

  const defaultWeek = targetMode === 'B' ? 'B' : 'A';
  let parsed = parseSpatialTimetableBoxes(ocrTokens, targetMode, defaultWeek);

  if (parsed.schedule.A.length + parsed.schedule.B.length === 0) {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    parsed = {
      schedule: parseFreeformTimetableLines(lines, targetMode),
      timeSummary: 'Mod teks sandaran OCR'
    };
  }

  return {
    schedule: parsed.schedule,
    preview: (ocrTokens.length > 0 ? buildSpatialLinesPreview(ocrTokens).join('\n') : text).slice(0, 4000),
    timeSummary: parsed.timeSummary
  };
}

// --- E. Penghurai Teks Bebas (Sandaran Akhir) ---
function parseFreeformTimetableLines(lines, targetMode) {
  const out = { A: [], B: [] };
  let currentWeek = targetMode === 'B' ? 'B' : 'A';
  let currentDay = null;
  let lastKnownTime = null;

  lines.forEach((line, idx) => {
    if (targetMode === 'AUTO') {
      if (/\b(minggu|week|jadual)\s*b\b/i.test(line)) currentWeek = 'B';
      else if (/\b(minggu|week|jadual)\s*a\b/i.test(line)) currentWeek = 'A';
    }

    const detectedDay = detectDayInText(line);
    if (detectedDay) currentDay = detectedDay;

    const timeRange = extractTimeRange(line);
    if (timeRange) lastKnownTime = timeRange;

    const parsedClass = extractClassFromCell(line);
    if (currentDay && parsedClass && (timeRange || lastKnownTime)) {
      const tr = timeRange || lastKnownTime;
      out[currentWeek].push({
        id: `TXT-${currentWeek}-${idx}-${Date.now()}`,
        hari: currentDay,
        masaMula: tr.start,
        masaTamat: tr.end,
        tempoh: tr.duration,
        tingkatan: parsedClass.tingkatan,
        kelas: parsedClass.kelas,
        murid: 30
      });
    }
  });

  return out;
}

// --- Utiliti Pengesanan Hari, Masa Pelbagai Format, Kelas & Penggabungan Waktu ---
function detectDayInText(text) {
  if (!text) return null;
  for (const d of DAY_ALIASES) {
    if (d.regex.test(text)) return d.hari;
  }
  return null;
}

function computeMedian(arr, fallback = 30) {
  if (!arr || arr.length === 0) return fallback;
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 0 ? (s[mid - 1] + s[mid]) / 2 : s[mid];
}

function formatTimeColsSummary(timeCols) {
  if (!timeCols || timeCols.length === 0) return '';
  const uniq = [];
  timeCols.forEach(c => {
    const label = `${c.start}–${c.end}`;
    if (!uniq.includes(label)) uniq.push(label);
  });
  return `${uniq.length} kolum masa (${uniq.slice(0, 6).join(', ')}${uniq.length > 6 ? ', ...' : ''})`;
}

function sanitizeOcrTimeText(raw) {
  if (raw === null || raw === undefined) return '';
  let s = String(raw).trim();
  // Betulkan kekeliruan digit OCR hanya pada pola masa (cth: "O8:00", "08;30", "1O.3O", "8:O0")
  s = s.replace(/\b([0-2OolI])?([0-9OolI])\s*[:.;,]\s*([0-5OolI])([0-9OolI])\b/g, (_, d1, d2, m1, m2) => {
    const fix = ch => (!ch ? '' : ch.replace(/[Oo]/g, '0').replace(/[lI]/g, '1'));
    return `${fix(d1)}${fix(d2)}:${fix(m1)}${fix(m2)}`;
  });
  return s;
}

function parseSingleTime(raw) {
  if (raw === null || raw === undefined) return null;

  // Kes 1: Nombor pecahan siri masa Excel (cth 0.333333 = 08:00)
  if (typeof raw === 'number' && raw > 0.25 && raw < 0.85) {
    const totalMins = Math.round(raw * 24 * 60);
    return minutesToTime(totalMins);
  }

  const strNum = String(raw).trim();
  if (/^0\.\d{3,}$/.test(strNum)) {
    const num = parseFloat(strNum);
    if (num > 0.25 && num < 0.85) return minutesToTime(Math.round(num * 24 * 60));
  }

  const s = sanitizeOcrTimeText(strNum);

  // Kes 2: Format piawai HH:MM atau H.MM (dengan pilihan am/pm/pagi/ptg/tgh)
  const m = s.match(/(?:^|\s|[\(\[])([0-2]?\d)[:.](\d{2})\s*(am|pm|a\.m\.?|p\.m\.?|pagi|ptg|petang|tgh)?(?=$|\s|[\)\],\-–—\/])/i);
  if (m) {
    let h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    const mer = (m[3] || '').toLowerCase();
    if (min < 0 || min > 59 || h > 23) return null;

    if (/^(pm|p\.m|ptg|petang)/.test(mer)) {
      if (h < 12) h += 12;
    } else if (/^(am|a\.m|pagi)/.test(mer)) {
      if (h === 12) h = 0;
    } else {
      // Waktu sekolah Malaysia: 1:00–6:59 ialah 13:00–18:59 (petang)
      if (h >= 1 && h <= 6) h += 12;
    }
    const total = h * 60 + min;
    if (total < 390 || total > 1170) return null; // Julat sah 06:30 – 19:30
    return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
  }

  // Kes 3: Format 4-digit ketenteraan/MRSM tanpa pemisah (cth 0730, 0800, 1430)
  const m4 = s.match(/^(0[7-9]|1[0-8])([0-5]\d)$/);
  if (m4) {
    return `${m4[1]}:${m4[2]}`;
  }

  return null;
}

function buildNormalizedRange(rawStart, rawEnd) {
  const start = parseSingleTime(rawStart);
  const end = parseSingleTime(rawEnd);
  if (!start || !end) return null;
  const diff = timeToMinutes(end) - timeToMinutes(start);
  if (diff <= 0 || diff > 240) return null;
  return { start, end, duration: diff };
}

function extractTimeRange(text) {
  if (text === null || text === undefined) return null;
  const s = sanitizeOcrTimeText(text);

  // Corak 1: Dua masa dengan tanda pemisah (-, –, —, ~, to, hingga, ke, /, atau baris baharu)
  const m = s.match(/([0-2]?\d[:.]\d{2}\s*(?:am|pm|pagi|ptg|petang|tgh)?)\s*(?:[-–—~\/]|\bto\b|\bhingga\b|\bke\b|\r?\n)+\s*([0-2]?\d[:.]\d{2}\s*(?:am|pm|pagi|ptg|petang|tgh)?)/i);
  if (m) return buildNormalizedRange(m[1], m[2]);

  // Corak 2: Format 4-digit (cth 0800-0900 atau 0800 - 0830)
  const m4 = s.match(/\b((?:0[7-9]|1[0-8])[0-5]\d)\s*[-–—~\/]\s*((?:0[7-9]|1[0-8])[0-5]\d)\b/);
  if (m4) return buildNormalizedRange(m4[1], m4[2]);

  return null;
}

function extractClassFromCell(rawCell) {
  if (!rawCell) return null;
  const upperRaw = String(rawCell).toUpperCase();

  // Tolak kotak aktiviti bukan PdPc Bahasa Melayu (cth Bahasa Inggeris, Ko-K, Perhimpunan, Mesyuarat)
  if (/\b(BAHASA\s+INGGERIS|PERHIMPUNAN|HOMEROOM|BADAN\s+BERUNIFORM|KELAB\s+PERSATUAN|SUKAN\s+PERMAINAN|MESYUARAT\s+PELAKSANA)\b/i.test(upperRaw)) {
    return null;
  }

  let cleaned = sanitizeOcrTimeText(rawCell)
    // Buang label bucu atas kiri gaya aSc (cth "1-IT", "5-IQ", "3-IK", "4-IS") supaya tidak bertindih dengan nama kelas utama
    .replace(/\b[1-5]-[A-Za-z]{1,4}\b/g, ' ')
    .replace(/\b(BAHASA\s+MELAYU|BM)\b/gi, ' ')
    .replace(/\b(isnin|selasa|rabu|khamis|jumaat|isn|sel|rab|kha|jum|monday|tuesday|wednesday|thursday|friday|mon|tue|wed|thu|fri)\b/gi, ' ')
    .replace(/\b[0-2]?\d[:.]\d{2}\s*(?:am|pm|pagi|ptg|petang|tgh)?/gi, ' ')
    .replace(/\b(0[7-9]|1[0-8])[0-5]\d\b/g, ' ')
    .replace(/\b(rehat|break|kokurikulum|ko-k|solat|masa|hari|waktu|minggu\s*[ab]|week\s*[ab]|bilik|makmal|dewan|blok)\b/gi, ' ')
    .replace(/[|•()\[\],;]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Jika setelah buang "1-IT" teks jadi kosong (kotak cuma ada "1-IT"), pulangkan nilai daripada rawCell asal
  if (!cleaned) {
    const fallbackHyphen = upperRaw.match(/\b([1-5])-([A-Z]{1,4})\b/);
    if (fallbackHyphen) {
      const ting = `Tingkatan ${fallbackHyphen[1]}`;
      const rawK = `${fallbackHyphen[1]} ${fallbackHyphen[2]}`;
      return { tingkatan: ting, kelas: typeof expandMRSMClassName === 'function' ? expandMRSMClassName(rawK, ting) : rawK };
    }
    return null;
  }

  // Corak 0: Kelas gabungan rasmi MRSM (cth "5 IQ/5 IS 5 IT", "5 IB/5 IK/5 IN", "3 IB/3 IK")
  const multiClassMatches = [...cleaned.matchAll(/\b([1-5])\s*([A-Za-z]{2,4})\b/g)]
    .filter(m => !['AM', 'PM', 'ST', 'ND', 'RD', 'TH', 'PTG', 'TGH', 'MIN', 'JAM'].includes(m[2].toUpperCase()));
  if (multiClassMatches.length >= 2 && (cleaned.includes('/') || multiClassMatches.every(m => m[1] === multiClassMatches[0][1]))) {
    const formNum = multiClassMatches[0][1];
    const uniqClasses = [];
    multiClassMatches.forEach(m => {
      const label = `${m[1]} ${m[2].toUpperCase()}`;
      if (!uniqClasses.includes(label)) uniqClasses.push(label);
    });
    if (uniqClasses.length >= 2) {
      const ting = `Tingkatan ${formNum}`;
      const rawJoined = uniqClasses.join('/');
      return { tingkatan: ting, kelas: typeof expandMRSMClassName === 'function' ? expandMRSMClassName(rawJoined, ting) : rawJoined };
    }
  }

  // Corak 1: Nama kelas penuh MRSM / SMK (cth: "4 Ibnu Sina", "1 IT" -> "1 Ibnu Tufail", "3 IK" -> "3 Ibnu Khaldun")
  const fullMatch = cleaned.match(/\b([1-5])\s+([A-Za-z][A-Za-z\-]+(?:\s+[A-Za-z\-]+)?)\b/i);
  if (fullMatch) {
    const formNum = fullMatch[1];
    const word = fullMatch[2].trim();
    if (!/^(minit|jam|am|pm|pagi|petang|tgh|to|hingga|waktu|masa|slot)$/i.test(word)) {
      const formatted = word.length <= 3 ? word.toUpperCase() : word;
      const ting = `Tingkatan ${formNum}`;
      const rawK = `${formNum} ${formatted}`;
      return { tingkatan: ting, kelas: typeof expandMRSMClassName === 'function' ? expandMRSMClassName(rawK, ting) : rawK };
    }
  }

  // Corak 2: Kod ringkas kelas (cth: "4IS" -> "4 Ibnu Sina", "1IT" -> "1 Ibnu Tufail")
  const shortMatch = cleaned.match(/\b(?:T|F)?([1-5])([A-Za-z]{1,4}\d?)\b/);
  if (shortMatch) {
    const formNum = shortMatch[1];
    const code = shortMatch[2].toUpperCase();
    if (!['AM', 'PM', 'ST', 'ND', 'RD', 'TH', 'M', 'H', 'PTG', 'TGH'].includes(code)) {
      const ting = `Tingkatan ${formNum}`;
      const rawK = `${formNum}${code}`;
      return { tingkatan: ting, kelas: typeof expandMRSMClassName === 'function' ? expandMRSMClassName(rawK, ting) : rawK };
    }
  }

  // Corak 3: "Tingkatan 4" atau "T4"
  const formOnly = cleaned.match(/\b(?:Tingkatan|Ting\.?|T|F)\s*([1-5])\b/i);
  if (formOnly) {
    return { tingkatan: `Tingkatan ${formOnly[1]}`, kelas: `Tingkatan ${formOnly[1]}` };
  }

  return null;
}

function mergeConsecutiveSlots(slots) {
  if (!slots || slots.length === 0) return [];
  const sorted = sortSlots(slots);
  const merged = [];

  sorted.forEach(slot => {
    const prev = merged[merged.length - 1];
    // Elakkan duplikat tepat (cth daripada sel gabung berbilang baris pada hari sama)
    if (
      prev &&
      prev.hari === slot.hari &&
      prev.kelas.toLowerCase() === slot.kelas.toLowerCase() &&
      prev.masaMula === slot.masaMula &&
      prev.masaTamat === slot.masaTamat
    ) {
      return;
    }

    // Gabungkan slot berturutan atau bertindih untuk kelas yang sama pada hari yang sama
    if (
      prev &&
      prev.hari === slot.hari &&
      prev.kelas.toLowerCase() === slot.kelas.toLowerCase() &&
      timeToMinutes(slot.masaMula) <= timeToMinutes(prev.masaTamat) + 5 &&
      timeToMinutes(slot.masaTamat) >= timeToMinutes(prev.masaTamat)
    ) {
      prev.masaTamat = slot.masaTamat;
      const totalMins = timeToMinutes(prev.masaTamat) - timeToMinutes(prev.masaMula);
      prev.tempoh = totalMins >= 75 ? 90 : (totalMins <= 45 ? totalMins : 60);
    } else {
      const realMins = timeToMinutes(slot.masaTamat) - timeToMinutes(slot.masaMula);
      const dur = realMins > 0 ? (realMins >= 75 ? 90 : (realMins <= 45 ? realMins : 60)) : 60;
      merged.push({ ...slot, tempoh: dur });
    }
  });

  return merged;
}

function normalizeTimeCell(val) {
  if (!val) return '08:00';
  const num = parseFloat(val);
  if (!isNaN(num) && num > 0 && num < 1 && !val.includes(':')) {
    const totalMins = Math.round(num * 24 * 60);
    return minutesToTime(totalMins);
  }
  const match = val.match(/(\d{1,2})[:.](\d{2})/);
  if (match) {
    let h = parseInt(match[1], 10);
    if (h >= 1 && h <= 6) h += 12;
    return `${String(h).padStart(2, '0')}:${match[2]}`;
  }
  return '08:00';
}

function normalizeTingkatan(val) {
  const m = String(val).match(/[1-5]/);
  return m ? `Tingkatan ${m[0]}` : 'Tingkatan 4';
}

function parseCSVToMatrix(text) {
  const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
  return lines.map(line => {
    const out = [];
    let cur = '';
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
        else inQ = !inQ;
      } else if (ch === ',' && !inQ) {
        out.push(cur.trim()); cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  });
}

function downloadScheduleTemplate() {
  const rows = [
    ['Minggu', 'Hari', 'Masa_Mula', 'Tempoh_Minit', 'Tingkatan', 'Kelas', 'Jumlah_Murid'],
    ['A', 'Isnin',  '08:00', 60, 'Tingkatan 1', '1 Al-Khawarizmi', 28],
    ['A', 'Isnin',  '10:30', 90, 'Tingkatan 4', '4 Ibnu Sina',     30],
    ['A', 'Selasa', '08:00', 90, 'Tingkatan 5', '5 Al-Farabi',     29],
    ['A', 'Rabu',   '09:00', 60, 'Tingkatan 1', '1 Al-Khawarizmi', 28],
    ['A', 'Khamis', '08:00', 60, 'Tingkatan 4', '4 Ibnu Sina',     30],
    ['B', 'Isnin',  '08:00', 90, 'Tingkatan 1', '1 Al-Khawarizmi', 28],
    ['B', 'Selasa', '10:30', 60, 'Tingkatan 4', '4 Ibnu Sina',     30],
    ['B', 'Rabu',   '08:00', 90, 'Tingkatan 5', '5 Al-Farabi',     29]
  ];

  if (typeof XLSX !== 'undefined') {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Jadual_A_B');
    XLSX.writeFile(wb, 'Templat_Jadual_Minggu_A_B_MRSM_Bagan_Datuk.xlsx');
    showToast('Templat Excel (.xlsx) berjaya dimuat turun!');
  } else {
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    triggerFileDownload(blob, 'Templat_Jadual_Minggu_A_B_MRSM_Bagan_Datuk.csv');
    showToast('Templat CSV berjaya dimuat turun!');
  }
}

// ============================================================================
// 5. TARIK SLOT PANTAS DALAM MOD HARIAN
// ============================================================================
function renderDailySlotPicker() {
  const weekSel = document.getElementById('daily-sched-week');
  const slotSel = document.getElementById('daily-sched-slot');
  if (!weekSel || !slotSel) return;

  const sched = getTeacherSchedule();
  const slots = sched[weekSel.value] || [];

  slotSel.innerHTML = '';
  const def = document.createElement('option');
  def.value = '';
  def.textContent = slots.length > 0
    ? `-- Pilih slot Minggu ${weekSel.value} (${slots.length} slot) --`
    : `-- Muat naik jadual di tab Jadual A/B dahulu --`;
  slotSel.appendChild(def);

  slots.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = `${s.hari} ${s.masaMula}–${s.masaTamat} • ${s.kelas} (${s.tingkatan}, ${s.tempoh}m)`;
    slotSel.appendChild(opt);
  });
}

function applyDailyScheduleSlot(slotId) {
  if (!slotId) return;
  const weekKey = document.getElementById('daily-sched-week')?.value || 'A';
  const slot = (getTeacherSchedule()[weekKey] || []).find(s => s.id === slotId);
  if (!slot) return;

  document.getElementById('input-hari').value = slot.hari;
  document.getElementById('input-tingkatan').value = slot.tingkatan;
  document.getElementById('input-masa-mula').value = slot.masaMula;
  document.getElementById('input-masa-tamat').value = slot.masaTamat;
  document.getElementById('input-jumlah').value = slot.murid;
  document.getElementById('input-hadir').value = slot.murid;

  document.querySelectorAll('input[name="tempoh-kelas"]').forEach(r => {
    r.checked = (r.value === String(slot.tempoh));
  });

  onTingkatanChange();
  if (typeof renderKelasDropdown === 'function') {
    renderKelasDropdown('input-kelas', slot.tingkatan, slot.kelas);
  }
  generateRPH(true);
  showToast(`Slot ${slot.hari} (${slot.kelas}) dimasukkan ke borang harian!`);
}

// ============================================================================
// 6. PERANCANG & PENJANA RPH SEMINGGU TERUS (1-KLIK)
// ============================================================================
function renderWeeklyPlanner() {
  const container = document.getElementById('weekly-planner-container');
  if (!container) return;

  const weekKey = document.getElementById('weekly-schedule-type')?.value || 'A';
  const mondayISO = document.getElementById('weekly-monday-date')?.value || getCurrentMondayISO();
  const slots = getTeacherSchedule()[weekKey] || [];

  if (slots.length === 0) {
    container.innerHTML = `
      <div class="p-8 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3 bg-slate-50/70 dark:bg-navy-800/40">
        <div class="text-2xl">📅</div>
        <h3 class="font-display font-bold text-sm text-navy dark:text-white">Tiada Slot Jadual Minggu ${weekKey} untuk ${escapeHtml(getCurrentTeacher())}</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">Muat naik jadual waktu anda (Gambar / PDF / Excel / CSV) di tab <strong>Jadual A/B</strong> supaya slot mingguan diwujudkan secara automatik.</p>
        <div class="flex justify-center gap-2">
          <button type="button" onclick="switchView('schedule')" class="px-4 py-2 rounded-xl text-xs font-bold bg-tealbrand text-white shadow-sm">⬆ Muat Naik Jadual di Tab Jadual A/B</button>
          <button type="button" onclick="loadDemoSchedule(); renderWeeklyPlanner();" class="px-4 py-2 rounded-xl text-xs font-semibold bg-navy text-white">⚡ Muat Contoh Jadual</button>
        </div>
      </div>
    `;
    return;
  }

  window._weeklySlotBukuTeks = {};

  container.innerHTML = slots.map((slot, idx) => {
    const dayIdx = HARI_ORDER.indexOf(slot.hari);
    const slotDateISO = addDaysToISO(mondayISO, dayIdx >= 0 ? dayIdx : 0);
    const slotDateMalay = formatMalayDate(slotDateISO);
    const formData = CURRICULUM_DB[slot.tingkatan];
    const isKP2027 = formData.system === 'KP2027';
    const temaList = isKP2027 ? TEMA_KP2027_LIST : TEMA_KSSM_LIST;
    const skillKeys = Object.keys(formData.skills).filter(k => !k.startsWith('KHAS_'));
    const defaultSkillKey = isKP2027 ? 'KP4' : '3.0';

    const temaOpts = temaList.map((tm, i) => `<option value="${escapeHtml(tm)}">${i + 1}. ${escapeHtml(tm)}</option>`).join('');
    const skillOpts = skillKeys.map(k => `<option value="${k}" ${k === defaultSkillKey ? 'selected' : ''}>${escapeHtml(formData.skills[k].label)}</option>`).join('');
    const skill2Opts = `<option value="">— Tiada (1 SK &amp; 1 SP sahaja) —</option>` + skillKeys.map(k => `<option value="${k}">${escapeHtml(formData.skills[k].label)}</option>`).join('');
    const spOpts = buildWeeklySPOptionsHtml(slot.tingkatan, defaultSkillKey);

    const btDb = (typeof window.BUKU_TEKS_DB === 'object' && window.BUKU_TEKS_DB) ? window.BUKU_TEKS_DB[slot.tingkatan] : null;
    const komsasData = (typeof KOMSAS_SENI_BAHASA_DB === 'object' && KOMSAS_SENI_BAHASA_DB) ? KOMSAS_SENI_BAHASA_DB[slot.tingkatan] : null;

    let btBoxHtml = '';
    if (btDb) {
      const btNums = Object.keys(btDb).map(Number).sort((a, b) => a - b);
      const btOpts = `<option value="">-- Pilih Halaman Buku Teks ${escapeHtml(slot.tingkatan)} (m/s 1–${btNums.length}) --</option>` + btNums.map(ms => {
        const entry = btDb[ms];
        const labelTajuk = entry.tajuk ? ` — ${entry.tajuk}` : (entry.tema ? ` — ${entry.tema}` : '');
        const spHint = (entry.sp && entry.sp.length) ? ` [SP ${entry.sp.join(', ')}]` : '';
        return `<option value="${ms}">m/s ${ms}${escapeHtml(labelTajuk)}${escapeHtml(spHint)}</option>`;
      }).join('');
      btBoxHtml = `
        <div class="p-2.5 rounded-xl bg-tealbrand/5 dark:bg-navy-900/60 border border-tealbrand/25 dark:border-slate-700 space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <label class="text-[11px] font-bold text-navy dark:text-mintbrand">📖 Rujukan Halaman Buku Teks</label>
            <button type="button" id="w-bt-clear-${slot.id}" onclick="clearWeeklyBukuTeks('${slot.id}')" class="hidden text-[10px] font-semibold text-slate-500 hover:text-rose-600">Reset Halaman</button>
          </div>
          <div class="flex items-center gap-1.5">
            <input type="number" id="w-bt-start-${slot.id}" min="1" max="265" placeholder="Dari m/s" oninput="onWeeklyBukuTeksRangeInput('${slot.id}', '${escapeHtml(slot.tingkatan)}')" class="w-1/2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 px-2 py-1 text-xs font-semibold" />
            <span class="text-[10px] font-bold text-slate-500 shrink-0">hingga</span>
            <input type="number" id="w-bt-end-${slot.id}" min="1" max="265" placeholder="Hingga m/s" oninput="onWeeklyBukuTeksRangeInput('${slot.id}', '${escapeHtml(slot.tingkatan)}')" class="w-1/2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 px-2 py-1 text-xs font-semibold" />
          </div>
          <select id="w-bt-select-${slot.id}" onchange="onWeeklyBukuTeksSelectChange('${slot.id}', '${escapeHtml(slot.tingkatan)}', this.value)" class="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 px-2 py-1 text-xs">${btOpts}</select>
          <div id="w-bt-preview-${slot.id}" class="hidden text-[10.5px] leading-snug text-slate-600 dark:text-slate-300 bg-white/85 dark:bg-navy-900/70 rounded-lg px-2 py-1 border border-slate-200/80 dark:border-slate-700"></div>
        </div>
      `;
    }

    let komsasBoxHtml = '';
    if (komsasData) {
      const kOpts = `<option value="">-- Pilih Karya Novel / Antologi ${escapeHtml(komsasData.antologi)} --</option>` + komsasData.groups.map((grp, gIdx) => {
        const itemsHtml = grp.items.map((title, iIdx) => `<option value="${gIdx}:${iIdx}">${escapeHtml(title)}</option>`).join('');
        return `<optgroup label="${escapeHtml(grp.label)}">${itemsHtml}</optgroup>`;
      }).join('');
      komsasBoxHtml = `
        <div class="p-2.5 rounded-xl bg-amber-50/70 dark:bg-navy-900/60 border border-amber-200/90 dark:border-slate-700 space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <label class="text-[11px] font-bold text-navy dark:text-mintbrand">🎭 Bahan Seni Bahasa &amp; KOMSAS (${escapeHtml(slot.tingkatan)})</label>
            <button type="button" id="w-komsas-clear-${slot.id}" onclick="clearWeeklyKomsas('${slot.id}')" class="hidden text-[10px] font-semibold text-slate-500 hover:text-rose-600">Reset Karya</button>
          </div>
          <select id="w-komsas-select-${slot.id}" onchange="onWeeklyKomsasSelectChange('${slot.id}', '${escapeHtml(slot.tingkatan)}', this.value)" class="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 px-2 py-1.5 text-xs">${kOpts}</select>
          <div id="w-komsas-preview-${slot.id}" class="hidden text-[10.5px] leading-snug text-slate-600 dark:text-slate-300 bg-white/85 dark:bg-navy-900/70 rounded-lg px-2 py-1 border border-amber-200/80 dark:border-slate-700"></div>
        </div>
      `;
    }

    const extraRefRowHtml = (btBoxHtml || komsasBoxHtml)
      ? `<div class="grid grid-cols-1 ${btBoxHtml && komsasBoxHtml ? 'lg:grid-cols-2' : ''} gap-2">${btBoxHtml}${komsasBoxHtml}</div>`
      : '';

    return `
      <div class="weekly-slot-card p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-navy-800/70 space-y-2.5" data-slot-id="${slot.id}" data-date-iso="${slotDateISO}">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2 py-0.5 rounded-lg bg-navy text-white text-[11px] font-bold">#${idx + 1} • ${slot.hari} (${slotDateMalay})</span>
            <span class="text-xs font-bold text-tealbrand dark:text-mintbrand">${slot.masaMula}–${slot.masaTamat} (${slot.tempoh}m)</span>
            <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${isKP2027 ? 'bg-tealbrand/15 text-tealbrand dark:text-mintbrand' : 'bg-navy/10 text-navy dark:text-slate-200'}">${escapeHtml(slot.kelas)} • ${slot.tingkatan} (${formData.system})</span>
          </div>
          <select id="w-status-${slot.id}" onchange="toggleWeeklySlotStatus('${slot.id}')" class="rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-navy-900 px-2.5 py-1 text-[11px] font-semibold">
            <option value="PDPC">PdPc Biasa</option>
            <option value="CUTI">Cuti Umum / Cuti Peristiwa</option>
            <option value="AKTIVITI">Aktiviti Sekolah / Taklimat</option>
          </select>
        </div>

        <div id="w-pdpc-fields-${slot.id}" class="space-y-2">
          ${extraRefRowHtml}
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2">
            <div>
              <label class="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-0.5">Tema (${isKP2027 ? '10 Tema KP2027' : '18 Tema KSSM'})</label>
              <select id="w-tema-${slot.id}" class="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 px-2 py-1.5 text-xs">${temaOpts}</select>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-0.5">Tajuk / Fokus Pelajaran</label>
              <input type="text" id="w-tajuk-${slot.id}" value="" placeholder="Masukkan tajuk pelajaran..." class="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 px-2 py-1.5 text-xs" />
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-0.5">Kemahiran / Bidang 1 (Utama)</label>
              <select id="w-skill-${slot.id}" onchange="onWeeklySkillChange('${slot.id}', '${slot.tingkatan}')" class="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 px-2 py-1.5 text-xs">${skillOpts}</select>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-0.5">SK &amp; SP 1 (Utama)</label>
              <select id="w-sp-${slot.id}" class="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 px-2 py-1.5 text-xs">${spOpts}</select>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1.5 border-t border-slate-200/70 dark:border-slate-700/70">
            <div>
              <label class="block text-[10px] font-semibold text-tealbrand dark:text-mintbrand mb-0.5">Kemahiran / Aspek 2 (Pilihan — Tambah SK &amp; SP Ke-2)</label>
              <select id="w-skill2-${slot.id}" onchange="onWeeklySkill2Change('${slot.id}', '${slot.tingkatan}')" class="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 px-2 py-1.5 text-xs">${skill2Opts}</select>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-tealbrand dark:text-mintbrand mb-0.5">SK &amp; SP 2 (Pilihan — Maks. 2 SK &amp; 2 SP)</label>
              <select id="w-sp2-${slot.id}" disabled class="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-navy-900/50 px-2 py-1.5 text-xs text-slate-500">
                <option value="">— Pilih Kemahiran 2 dahulu jika mahu 2 SK &amp; 2 SP —</option>
              </select>
            </div>
          </div>
        </div>

        <div id="w-note-field-${slot.id}" class="hidden">
          <input type="text" id="w-note-${slot.id}" placeholder="Nyatakan catatan (cth: Cuti Hari Pekerja / Kejohanan Sukan MRSM Bagan Datuk)..." class="w-full rounded-lg border border-amber-300 bg-amber-50 dark:bg-navy-900 px-3 py-1.5 text-xs" />
        </div>
      </div>
    `;
  }).join('');
}

function buildWeeklySPOptionsHtml(tingkatan, skillKey) {
  const skillObj = CURRICULUM_DB[tingkatan]?.skills[skillKey];
  if (!skillObj) return '';
  let html = '';
  skillObj.groups.forEach(g => {
    g.sp.forEach(item => {
      const shortDesc = item.desc.length > 72 ? item.desc.slice(0, 72) + '...' : item.desc;
      html += `<option value="${escapeHtml(item.code)}" data-skcode="${escapeHtml(g.skCode)}" data-skdesc="${escapeHtml(g.skDesc)}" data-spdesc="${escapeHtml(item.desc)}">SK ${escapeHtml(g.skCode)} | SP ${escapeHtml(item.code)} — ${escapeHtml(shortDesc)}</option>`;
    });
  });
  return html;
}

function onWeeklySkillChange(slotId, tingkatan) {
  const skillKey = document.getElementById(`w-skill-${slotId}`).value;
  document.getElementById(`w-sp-${slotId}`).innerHTML = buildWeeklySPOptionsHtml(tingkatan, skillKey);
}

function applyWeeklyBukuTeksRange(slotId, tingkatan, msStartRaw, msEndRaw = '', fromInput = false) {
  const db = (typeof window.BUKU_TEKS_DB === 'object' && window.BUKU_TEKS_DB) ? window.BUKU_TEKS_DB[tingkatan] : null;
  const sel = document.getElementById(`w-bt-select-${slotId}`);
  const inpStart = document.getElementById(`w-bt-start-${slotId}`);
  const inpEnd = document.getElementById(`w-bt-end-${slotId}`);
  const preview = document.getElementById(`w-bt-preview-${slotId}`);
  const clearBtn = document.getElementById(`w-bt-clear-${slotId}`);
  const msStart = parseInt(msStartRaw, 10);
  let msEnd = parseInt(msEndRaw, 10);

  if (!window._weeklySlotBukuTeks) window._weeklySlotBukuTeks = {};

  if (!db || !msStart || !db[msStart]) {
    delete window._weeklySlotBukuTeks[slotId];
    if (preview) { preview.classList.add('hidden'); preview.textContent = ''; }
    if (clearBtn) clearBtn.classList.add('hidden');
    if (!fromInput && inpStart) inpStart.value = '';
    return;
  }

  if (!msEnd || msEnd < msStart) msEnd = msStart;
  if (msEnd - msStart > 10) msEnd = msStart + 10;

  const entries = [];
  for (let p = msStart; p <= msEnd; p++) {
    if (db[p]) entries.push(db[p]);
  }

  const msLabel = msEnd > msStart ? `${msStart} hingga ${msEnd}` : `${msStart}`;
  const tajukFound = (entries.find(e => e.tajuk)?.tajuk || '').trim();
  const temaFound = (entries.find(e => e.tema)?.tema || '').trim();
  const uniqueSPs = Array.from(new Set(entries.flatMap(e => Array.isArray(e.sp) ? e.sp : [])));
  const combinedIsi = entries.map(e => e.isi || '').filter(Boolean).join(' | ');

  window._weeklySlotBukuTeks[slotId] = {
    ms: msStart,
    msEnd,
    msLabel,
    tingkatan,
    tajuk: tajukFound,
    tema: temaFound,
    sp: uniqueSPs,
    isi: combinedIsi
  };

  if (inpStart && !fromInput) inpStart.value = String(msStart);
  if (inpEnd && !fromInput && msEnd === msStart) inpEnd.value = '';
  if (sel) sel.value = String(msStart);
  if (clearBtn) clearBtn.classList.remove('hidden');

  const tajukEl = document.getElementById(`w-tajuk-${slotId}`);
  if (tajukEl) {
    tajukEl.value = tajukFound
      ? `${tajukFound} (Buku Teks m/s ${msLabel})`
      : `Aktiviti Buku Teks ${tingkatan} (m/s ${msLabel})`;
  }

  const temaSel = document.getElementById(`w-tema-${slotId}`);
  if (temaSel && temaFound) {
    const temaClean = temaFound.replace(/^TEMA\s+\d+\s*:\s*/i, '').trim().toLowerCase();
    const matchOpt = Array.from(temaSel.options).find(o => o.value.toLowerCase().includes(temaClean) || temaClean.includes(o.value.toLowerCase()));
    if (matchOpt) temaSel.value = matchOpt.value;
  }

  const matchedSPs = (typeof findSkillAndSKForSP === 'function')
    ? uniqueSPs.map(code => findSkillAndSKForSP(tingkatan, code)).filter(Boolean)
    : [];
  if (matchedSPs.length > 0) {
    const sp1 = matchedSPs[0];
    const skill1Sel = document.getElementById(`w-skill-${slotId}`);
    const sp1Sel = document.getElementById(`w-sp-${slotId}`);
    if (skill1Sel) {
      skill1Sel.value = sp1.skillKey;
      onWeeklySkillChange(slotId, tingkatan);
    }
    if (sp1Sel) sp1Sel.value = sp1.spCode;

    const skill2Sel = document.getElementById(`w-skill2-${slotId}`);
    const sp2Sel = document.getElementById(`w-sp2-${slotId}`);
    if (matchedSPs.length > 1 && skill2Sel && sp2Sel) {
      const sp2 = matchedSPs[1];
      skill2Sel.value = sp2.skillKey;
      onWeeklySkill2Change(slotId, tingkatan);
      sp2Sel.value = sp2.spCode;
    } else if (skill2Sel) {
      skill2Sel.value = '';
      onWeeklySkill2Change(slotId, tingkatan);
    }
  }

  if (preview) {
    const spText = matchedSPs.length > 0
      ? `✨ <strong>SP Dikesan &amp; Dipilih:</strong> ${matchedSPs.map(m => escapeHtml(m.spCode)).join(', ')}`
      : 'Tiada kod SP bercetak dikesan pada halaman ini.';
    preview.innerHTML = `<span class="font-bold text-tealbrand dark:text-mintbrand">m/s ${escapeHtml(msLabel)}</span>${tajukFound ? ` &bull; <strong>${escapeHtml(tajukFound)}</strong>` : ''}<br><span class="text-[10px]">${spText}</span>`;
    preview.classList.remove('hidden');
  }
}

function onWeeklyBukuTeksSelectChange(slotId, tingkatan, val) {
  const inpEnd = document.getElementById(`w-bt-end-${slotId}`);
  if (inpEnd) inpEnd.value = '';
  applyWeeklyBukuTeksRange(slotId, tingkatan, val, '', false);
}

function onWeeklyBukuTeksRangeInput(slotId, tingkatan) {
  const s = document.getElementById(`w-bt-start-${slotId}`)?.value || '';
  const e = document.getElementById(`w-bt-end-${slotId}`)?.value || '';
  applyWeeklyBukuTeksRange(slotId, tingkatan, s, e, true);
}

function clearWeeklyBukuTeks(slotId) {
  if (window._weeklySlotBukuTeks) delete window._weeklySlotBukuTeks[slotId];
  const sel = document.getElementById(`w-bt-select-${slotId}`);
  const inpStart = document.getElementById(`w-bt-start-${slotId}`);
  const inpEnd = document.getElementById(`w-bt-end-${slotId}`);
  const preview = document.getElementById(`w-bt-preview-${slotId}`);
  const clearBtn = document.getElementById(`w-bt-clear-${slotId}`);
  if (sel) sel.value = '';
  if (inpStart) inpStart.value = '';
  if (inpEnd) inpEnd.value = '';
  if (preview) { preview.classList.add('hidden'); preview.textContent = ''; }
  if (clearBtn) clearBtn.classList.add('hidden');
}

function onWeeklyKomsasSelectChange(slotId, tingkatan, val) {
  const data = (typeof KOMSAS_SENI_BAHASA_DB === 'object' && KOMSAS_SENI_BAHASA_DB) ? KOMSAS_SENI_BAHASA_DB[tingkatan] : null;
  const preview = document.getElementById(`w-komsas-preview-${slotId}`);
  const clearBtn = document.getElementById(`w-komsas-clear-${slotId}`);
  if (!data || !val || !val.includes(':')) {
    if (preview) { preview.classList.add('hidden'); preview.textContent = ''; }
    if (clearBtn) clearBtn.classList.add('hidden');
    return;
  }

  const [gIdx, iIdx] = val.split(':').map(Number);
  const grp = data.groups[gIdx];
  const itemTitle = grp?.items?.[iIdx];
  if (!grp || !itemTitle) return;

  const shortGenre = grp.label.split(' (')[0].replace(` ${tingkatan}`, '');
  const tajukEl = document.getElementById(`w-tajuk-${slotId}`);
  if (tajukEl) tajukEl.value = `Aspek Seni Bahasa (${shortGenre}): ${itemTitle}`;

  const matched = (typeof findSkillAndSKForSP === 'function') ? findSkillAndSKForSP(tingkatan, grp.spCode) : null;
  if (matched) {
    const skill1Sel = document.getElementById(`w-skill-${slotId}`);
    const sp1Sel = document.getElementById(`w-sp-${slotId}`);
    if (skill1Sel) {
      skill1Sel.value = matched.skillKey;
      onWeeklySkillChange(slotId, tingkatan);
    }
    if (sp1Sel) sp1Sel.value = matched.spCode;
  }

  if (clearBtn) clearBtn.classList.remove('hidden');
  if (preview) {
    preview.innerHTML = `<span class="font-bold text-amber-800 dark:text-amber-300">🎭 ${escapeHtml(shortGenre)}:</span> <strong>${escapeHtml(itemTitle)}</strong> &bull; <span class="text-tealbrand dark:text-mintbrand font-semibold">SP ${escapeHtml(grp.spCode)}</span>`;
    preview.classList.remove('hidden');
  }
}

function clearWeeklyKomsas(slotId) {
  const sel = document.getElementById(`w-komsas-select-${slotId}`);
  const preview = document.getElementById(`w-komsas-preview-${slotId}`);
  const clearBtn = document.getElementById(`w-komsas-clear-${slotId}`);
  if (sel) sel.value = '';
  if (preview) { preview.classList.add('hidden'); preview.textContent = ''; }
  if (clearBtn) clearBtn.classList.add('hidden');
}

function onWeeklySkill2Change(slotId, tingkatan) {
  const skill2Key = document.getElementById(`w-skill2-${slotId}`).value;
  const sp2Sel = document.getElementById(`w-sp2-${slotId}`);
  if (!sp2Sel) return;

  if (!skill2Key) {
    sp2Sel.disabled = true;
    sp2Sel.className = 'w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-navy-900/50 px-2 py-1.5 text-xs text-slate-500';
    sp2Sel.innerHTML = '<option value="">— Pilih Kemahiran 2 dahulu jika mahu 2 SK &amp; 2 SP —</option>';
    return;
  }

  sp2Sel.disabled = false;
  sp2Sel.className = 'w-full rounded-lg border border-tealbrand/40 dark:border-tealbrand/50 bg-white dark:bg-navy-900 px-2 py-1.5 text-xs';
  sp2Sel.innerHTML = buildWeeklySPOptionsHtml(tingkatan, skill2Key);

  // Jika Kemahiran 2 sama dengan Kemahiran 1, pilih SP lain secara automatik jika wujud
  const sp1Val = document.getElementById(`w-sp-${slotId}`)?.value;
  if (sp2Sel.value === sp1Val && sp2Sel.options.length > 1) {
    sp2Sel.selectedIndex = 1;
  }
}

function toggleWeeklySlotStatus(slotId) {
  const status = document.getElementById(`w-status-${slotId}`).value;
  document.getElementById(`w-pdpc-fields-${slotId}`).classList.toggle('hidden', status !== 'PDPC');
  document.getElementById(`w-note-field-${slotId}`).classList.toggle('hidden', status === 'PDPC');
}

function autoFillWeeklySuggestions() {
  const weekKey = document.getElementById('weekly-schedule-type')?.value || 'A';
  const slots = getTeacherSchedule()[weekKey] || [];
  if (slots.length === 0) {
    showToast('Tiada slot jadual untuk diisi.', 'error');
    return;
  }

  const kpTopics = [
    { tema: 'Kelestarian Alam', tajuk: 'Amalan Kitar Semula dan Penjagaan Alam Sekitar', skill: 'KP3' },
    { tema: 'Sains, Teknologi, Inovasi dan Pendigitalan', tajuk: 'Etika Penggunaan Media Digital dalam Kalangan Remaja', skill: 'KP4' },
    { tema: 'Kesihatan', tajuk: 'Gaya Hidup Sihat dan Pemakanan Seimbang', skill: 'KP2' },
    { tema: 'Perpaduan', tajuk: 'Semangat Muhibah dalam Masyarakat Majmuk', skill: 'KP1' }
  ];

  const kssmTopics = [
    { tema: 'Sains, Teknologi dan Inovasi', tajuk: 'Kecerdasan Buatan (AI) dalam Pendidikan Abad Ke-21', skill: '3.0' },
    { tema: 'Pertanian, Penternakan dan Perikanan', tajuk: 'Pertanian Pintar Pemangkin Keterjaminan Makanan Negara', skill: '2.0' },
    { tema: 'Integriti', tajuk: 'Amalan Integriti Membentuk Pemimpin Muda Berwibawa', skill: '1.0' },
    { tema: 'Perindustrian', tajuk: 'Perkembangan Industri Hijau dan Ekonomi Mampan', skill: '5.0' },
    { tema: 'Bahasa dan Kesusasteraan', tajuk: 'Keindahan Bahasa dan Nilai Murni dalam Karya Sastera', skill: '4.0' }
  ];

  slots.forEach((slot, i) => {
    const isKP2027 = slot.tingkatan === 'Tingkatan 1';
    const sample = isKP2027 ? kpTopics[i % kpTopics.length] : kssmTopics[i % kssmTopics.length];

    const temaEl = document.getElementById(`w-tema-${slot.id}`);
    const tajukEl = document.getElementById(`w-tajuk-${slot.id}`);
    const skillEl = document.getElementById(`w-skill-${slot.id}`);
    const skill2El = document.getElementById(`w-skill2-${slot.id}`);
    if (temaEl) temaEl.value = sample.tema;
    if (tajukEl) tajukEl.value = sample.tajuk;
    if (skillEl) {
      skillEl.value = sample.skill;
      onWeeklySkillChange(slot.id, slot.tingkatan);
    }
    // Bagi slot 90 minit, cadangkan penggabungjalinan SK & SP Ke-2 secara automatik (boleh ubah/padam)
    if (skill2El) {
      if (slot.tempoh >= 90) {
        skill2El.value = isKP2027 ? (sample.skill === 'KP4' ? 'KP_TATA' : 'KP4') : (sample.skill === '5.0' ? '3.0' : '5.0');
      } else {
        skill2El.value = '';
      }
      onWeeklySkill2Change(slot.id, slot.tingkatan);
    }
  });

  showToast(`Cadangan tema, tajuk & SP telah diisi untuk semua ${slots.length} slot!`);
}

function buildFourColumnTableHtmlSnapshot(bbmSel, emkSel, kbatSel, pentSel, bbmLain = '', pentLain = '', isRPMGreen = false, emkLain = '', kbatLain = '') {
  const bSel = bbmSel || getCheckedValues('bbm-checkbox');
  const eSel = emkSel || getCheckedValues('emk-checkbox');
  const kSel = kbatSel || getCheckedValues('kbat-checkbox');
  const pSel = pentSel || getCheckedValues('pentaksiran-checkbox');
  const bLain = bbmLain || document.getElementById('input-bbm-lain')?.value.trim() || '';
  const eLain = emkLain || document.getElementById('input-emk-lain')?.value.trim() || '';
  const kLain = kbatLain || document.getElementById('input-kbat-lain')?.value.trim() || '';
  const pLain = pentLain || document.getElementById('input-pentaksiran-lain')?.value.trim() || '';

  const line = (label, checked, extra = null) => {
    const box = checked ? '☒' : '☐';
    if (label === 'Lain-lain') {
      return `<div><strong>${box}</strong> Lain-lain:<div class="pl-3">${extra ? escapeHtml(extra) : '........................'}</div></div>`;
    }
    return `<div><strong>${box}</strong> ${escapeHtml(label)}</div>`;
  };

  const bbmHtml = BBM_ITEMS.map(it => line(it, bSel.includes(it), it === 'Lain-lain' ? bLain : null)).join('');
  const emkHtml = EMK_ITEMS.map(it => line(it, eSel.includes(it), it === 'Lain-lain' ? eLain : null)).join('');
  const kbatHtml = KBAT_ITEMS.map(it => line(it, kSel.includes(it), it === 'Lain-lain' ? kLain : null)).join('');

  const pentRows = [];
  let inlineDone = false;
  PENTAKSIRAN_ITEMS.forEach(it => {
    if (PENTAKSIRAN_INLINE_ITEMS.includes(it)) {
      if (!inlineDone) {
        inlineDone = true;
        pentRows.push('<div>' + PENTAKSIRAN_INLINE_ITEMS.map(sub =>
          `<span class="mr-1.5 inline-block"><strong>${pSel.includes(sub) ? '☒' : '☐'}</strong>${escapeHtml(sub)}</span>`
        ).join('') + '</div>');
      }
    } else {
      pentRows.push(line(it, pSel.includes(it), it === 'Lain-lain' ? pLain : null));
    }
  });

  const headClass = isRPMGreen
    ? 'rpm-green text-center font-bold uppercase tracking-wide'
    : 'bg-navy text-white text-center font-bold uppercase tracking-wide';

  return `
    <div class="mb-3">
      <table class="rph-table w-full border-collapse border border-slate-400 text-[11px]">
        <thead>
          <tr class="${headClass}">
            <th class="w-[18%] px-2 py-1.5 border border-slate-400 ${isRPMGreen ? 'rpm-green' : ''}">BBM</th>
            <th class="w-[29%] px-2 py-1.5 border border-slate-400 ${isRPMGreen ? 'rpm-green' : ''}">EMK</th>
            <th class="w-[25%] px-2 py-1.5 border border-slate-400 ${isRPMGreen ? 'rpm-green' : ''}">ELEMEN KBAT</th>
            <th class="w-[28%] px-2 py-1.5 border border-slate-400 ${isRPMGreen ? 'rpm-green' : ''}">PENTAKSIRAN FORMATIF</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="px-2 py-2 border border-slate-400 align-top leading-snug" contenteditable="true">${bbmHtml}</td>
            <td class="px-2 py-2 border border-slate-400 align-top leading-snug" contenteditable="true">${emkHtml}</td>
            <td class="px-2 py-2 border border-slate-400 align-top leading-snug" contenteditable="true">${kbatHtml}</td>
            <td class="px-2 py-2 border border-slate-400 align-top leading-snug" contenteditable="true">${pentRows.join('')}</td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
}

function generateWeeklyRPHs() {
  const guru = getCurrentTeacher();
  const weekKey = document.getElementById('weekly-schedule-type')?.value || 'A';
  const mingguNum = document.getElementById('weekly-minggu')?.value || '12';
  const mondayISO = document.getElementById('weekly-monday-date')?.value || getCurrentMondayISO();
  const format = document.getElementById('weekly-format')?.value || 'HIKMAH';
  const slots = getTeacherSchedule()[weekKey] || [];

  if (slots.length === 0) {
    showToast(`Tiada slot jadual Minggu ${weekKey}. Sila muat naik jadual di tab Jadual A/B dahulu.`, 'error');
    return;
  }

  const ithink = document.getElementById('input-ithink')?.value || 'Peta Pelbagai Alir';
  const ithinkShort = ithink.split('—')[0].trim();
  const nilai = document.getElementById('input-nilai')?.value.trim() || 'Rasional, Kerjasama, Hemah Tinggi';
  const curBbm = getCheckedValues('bbm-checkbox');
  const curEmk = getCheckedValues('emk-checkbox');
  const curKbat = getCheckedValues('kbat-checkbox');
  const curPent = getCheckedValues('pentaksiran-checkbox');
  const curBbmLain = document.getElementById('input-bbm-lain')?.value.trim() || '';
  const curEmkLain = document.getElementById('input-emk-lain')?.value.trim() || '';
  const curKbatLain = document.getElementById('input-kbat-lain')?.value.trim() || '';
  const curPentLain = document.getElementById('input-pentaksiran-lain')?.value.trim() || '';

  const formatLabels = {
    KPM: 'Standard KPM',
    HIKMAH: '5E HIKMAH MRSM',
    RINGKAS_5P: 'Versi Ringkas 5P',
    COMPACT: 'Compact 1-Muka'
  };

  lastGeneratedWeeklyRecords = [];
  const articlesHtml = [];

  slots.forEach((slot, idx) => {
    const dayIdx = HARI_ORDER.indexOf(slot.hari);
    const slotDateISO = addDaysToISO(mondayISO, dayIdx >= 0 ? dayIdx : 0);
    const tarikhMalay = formatMalayDate(slotDateISO);
    const status = document.getElementById(`w-status-${slot.id}`)?.value || 'PDPC';
    const formData = CURRICULUM_DB[slot.tingkatan];
    const isKP2027 = formData.system === 'KP2027';

    if (status !== 'PDPC') {
      const note = document.getElementById(`w-note-${slot.id}`)?.value.trim() || (status === 'CUTI' ? 'Cuti Umum / Cuti Peristiwa' : 'Aktiviti Rasmi Maktab');
      const labelStatus = status === 'CUTI' ? 'CUTI UMUM / CUTI PERISTIWA' : 'AKTIVITI RASMI SEKOLAH / MAKTAB';

      articlesHtml.push(`
        <article class="rph-paper rph-page-break bg-white text-slate-900 rounded-2xl border border-slate-200 p-5 sm:p-8">
          <div class="mb-3.5 space-y-2">
            <div class="rph-hero-banner px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4">
              <svg class="absolute inset-y-0 right-0 h-full w-64 sm:w-80 pointer-events-none" viewBox="0 0 320 120" preserveAspectRatio="none" aria-hidden="true">
                <polygon points="85,120 165,0 235,0 155,120" fill="#169E92" fill-opacity="0.32" />
                <polygon points="120,120 198,0 245,0 175,120" fill="#22C7B3" fill-opacity="0.55" />
                <polygon points="168,120 242,0 320,0 320,120" fill="#0B5F63" fill-opacity="0.72" />
                <polygon points="225,120 292,0 320,0 320,120" fill="#084152" fill-opacity="0.55" />
              </svg>
              <div class="relative z-10 flex items-stretch gap-3 min-w-0">
                <div class="rph-hero-accent-bar"></div>
                <div class="min-w-0">
                  <div class="text-[11px] sm:text-xs font-bold uppercase tracking-[0.2em] text-[#4EE0D0] leading-tight">MRSM BAGAN DATUK</div>
                  <h2 class="font-display text-lg sm:text-2xl font-extrabold text-white tracking-tight leading-snug mt-0.5">RANCANGAN PENGAJARAN HARIAN</h2>
                  <div class="text-xs sm:text-[13px] font-semibold uppercase tracking-wide text-slate-100/95 mt-0.5">BAHASA MELAYU &bull; ${slot.tingkatan.toUpperCase()}</div>
                </div>
              </div>
              <div class="relative z-10 rph-week-box px-3.5 py-2 text-center shrink-0">
                <div class="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.14em] text-white/95 leading-none">MINGGU</div>
                <div class="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight mt-0.5">${mingguNum}</div>
              </div>
            </div>
            <div class="rph-teacher-bar px-3.5 py-2 flex items-center gap-3">
              <div class="w-8 h-8 rounded-lg bg-tealbrand/15 flex items-center justify-center text-navy shrink-0">
                <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <div class="w-[2.5px] h-7 bg-tealbrand rounded-full shrink-0"></div>
              <div class="min-w-0">
                <div class="text-[9px] font-bold uppercase tracking-wider text-slate-500 leading-none">NAMA GURU</div>
                <div class="text-xs sm:text-sm font-extrabold text-navy uppercase tracking-tight leading-snug mt-0.5">${escapeHtml(guru)}</div>
              </div>
            </div>
          </div>
          <table class="rph-table w-full border-collapse border border-slate-300 text-xs">
            <tbody>
              <tr>
                <th class="w-1/4 bg-navy text-white text-left px-3 py-2 border border-slate-300">Tarikh / Hari</th>
                <td class="px-3 py-2 border border-slate-300">${tarikhMalay} (${slot.hari})</td>
                <th class="w-1/4 bg-navy text-white text-left px-3 py-2 border border-slate-300">Kelas / Masa</th>
                <td class="px-3 py-2 border border-slate-300">${escapeHtml(slot.kelas)} (${slot.masaMula} – ${slot.masaTamat})</td>
              </tr>
              <tr>
                <th class="bg-slate-100 text-navy text-left px-3 py-3 border border-slate-300">Status PdPc</th>
                <td colspan="3" class="px-3 py-3 border border-slate-300 font-bold text-amber-800" contenteditable="true">${labelStatus}: ${escapeHtml(note)}</td>
              </tr>
              <tr>
                <th class="bg-slate-100 text-navy text-left px-3 py-3 border border-slate-300">Tindakan Susulan</th>
                <td colspan="3" class="px-3 py-3 border border-slate-300" contenteditable="true">PdPc bagi slot ini akan dibawa ke sesi pertemuan seterusnya.</td>
              </tr>
            </tbody>
          </table>
        </article>
      `);
      return;
    }

    const tema = document.getElementById(`w-tema-${slot.id}`)?.value || (isKP2027 ? TEMA_KP2027_LIST[0] : TEMA_KSSM_LIST[0]);
    const tajuk = document.getElementById(`w-tajuk-${slot.id}`)?.value.trim() || `Fokus ${tema}`;
    const skillKey = document.getElementById(`w-skill-${slot.id}`)?.value || (isKP2027 ? 'KP4' : '3.0');
    const skillInfo = formData.skills[skillKey];
    const spSelect = document.getElementById(`w-sp-${slot.id}`);
    const spOpt = spSelect?.options[spSelect.selectedIndex];
    const spCode = spOpt?.value || '';
    const spDesc = spOpt?.getAttribute('data-spdesc') || '';
    const skCode = spOpt?.getAttribute('data-skcode') || '';
    const skDesc = spOpt?.getAttribute('data-skdesc') || '';

    // Semak SK & SP Ke-2 (Pilihan — Maksimum 2 SK & 2 SP)
    const skill2Key = document.getElementById(`w-skill2-${slot.id}`)?.value || '';
    const skill2Info = skill2Key ? formData.skills[skill2Key] : null;
    const sp2Select = document.getElementById(`w-sp2-${slot.id}`);
    const sp2Opt = (skill2Key && sp2Select && !sp2Select.disabled) ? sp2Select.options[sp2Select.selectedIndex] : null;
    const sp2Code = sp2Opt?.value || '';
    const sp2Desc = sp2Opt?.getAttribute('data-spdesc') || '';
    const sk2Code = sp2Opt?.getAttribute('data-skcode') || '';
    const sk2Desc = sp2Opt?.getAttribute('data-skdesc') || '';

    const hasSecond = Boolean(skill2Info && sp2Code && (sp2Code !== spCode || sk2Code !== skCode));
    const skMap = new Map();
    if (skCode || skDesc) skMap.set(skCode, skDesc);
    if (hasSecond && (sk2Code || sk2Desc) && !skMap.has(sk2Code)) skMap.set(sk2Code, sk2Desc);
    const skList = Array.from(skMap.entries()).map(([code, desc]) => ({ code, desc }));

    const spList = [{ code: spCode, desc: spDesc }];
    if (hasSecond) spList.push({ code: sp2Code, desc: sp2Desc });

    const combinedSkillLabel = (hasSecond && skill2Info.label !== skillInfo.label)
      ? `${skillInfo.label} + ${skill2Info.label}`
      : skillInfo.label;
    const combinedSkillShort = (hasSecond && skill2Info.short !== skillInfo.short)
      ? `${skillInfo.short} + ${skill2Info.short}`
      : skillInfo.short;

    const slotVarIdx = (typeof weeklySlotVariationMap !== 'undefined' && Number.isFinite(weeklySlotVariationMap[slot.id]))
      ? weeklySlotVariationMap[slot.id]
      : idx;
    const slotBukuTeks = (window._weeklySlotBukuTeks && window._weeklySlotBukuTeks[slot.id]) || null;
    const { objektifHtml, kriteriaHtml } = buildObjectivesAndCriteria(skillInfo.objType, tajuk, tema, ithinkShort);
    const aktivitiRows = buildActivitiesRows(
      format, skillInfo.objType, tajuk, tema, ithinkShort, nilai, slot.tempoh,
      { skList, spList, tingkatan: slot.tingkatan, isKP2027, variationIdx: slotVarIdx, bukuTeks: slotBukuTeks }
    );
    const tempohLabel = slot.tempoh === 90 ? 'Kelas 1 Jam 30 Minit (90 Minit)' : 'Kelas 1 Jam (60 Minit)';
    const pedLabel = format === 'HIKMAH'
      ? `5E HIKMAH MRSM + Rumusan • ${tempohLabel}`
      : (format === 'RINGKAS_5P'
        ? `Versi Ringkas 5P (Pelibatan–Penilaian) • ${tempohLabel}`
        : (format === 'COMPACT' ? `6 Fasa Ringkas • ${tempohLabel}` : `Model 5E + Rumusan • ${tempohLabel}`));

    const kompList = Array.from(new Set([skillInfo.kompetensi, hasSecond ? skill2Info.kompetensi : ''].filter(Boolean)));
    const kompRowHtml = isKP2027 && kompList.length > 0
      ? `<tr><th class="bg-tealbrand/10 text-navy text-left px-3 py-1.5 font-bold border border-slate-300">Kompetensi (KP2027)</th><td colspan="3" class="px-3 py-1.5 border border-slate-300" contenteditable="true">${escapeHtml(kompList.join(' | '))}</td></tr>`
      : '';

    const anyNoSP = Boolean(skillInfo.noStandardPrestasi || (hasSecond && skill2Info.noStandardPrestasi));
    let pbdText = `<strong>${formData.tpRange}</strong>`;
    if (isKP2027) pbdText += ' • Elemen Nilai Tambah KP2027: PKJR, Pendidikan Kewangan, ESD &amp; Pembentukan Karakter';
    if (anyNoSP) pbdText += ' <em>(Nota rasmi KPM: Aspek Seni Bahasa &amp; Tatabahasa ditaksir melalui kemahiran mendengar, bertutur, membaca atau menulis).</em>';

    const defaultMastered = Math.max(1, slot.murid - 2);
    const refleksiHtml = '';

    const skHtml = `<ul class="list-disc pl-4 space-y-0.5">${skList.map(k => `<li><strong>${escapeHtml(k.code)}</strong> ${escapeHtml(k.desc)}</li>`).join('')}</ul>`;
    const spHtml = `<ul class="list-disc pl-4 space-y-0.5">${spList.map(p => `<li><strong>${escapeHtml(p.code)}</strong> ${escapeHtml(p.desc)}</li>`).join('')}</ul>`;
    const allNoCode = (skillKey === 'KP_SENI' || skillKey === 'KP_TATA') && (!hasSecond || skill2Key === 'KP_SENI' || skill2Key === 'KP_TATA');

    articlesHtml.push(`
      <article class="rph-paper rph-page-break bg-white text-slate-900 rounded-2xl border border-slate-200 p-5 sm:p-7">
        <div class="mb-3.5 space-y-2">
          <div class="rph-hero-banner px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4">
            <svg class="absolute inset-y-0 right-0 h-full w-64 sm:w-80 pointer-events-none" viewBox="0 0 320 120" preserveAspectRatio="none" aria-hidden="true">
              <polygon points="85,120 165,0 235,0 155,120" fill="#169E92" fill-opacity="0.32" />
              <polygon points="120,120 198,0 245,0 175,120" fill="#22C7B3" fill-opacity="0.55" />
              <polygon points="168,120 242,0 320,0 320,120" fill="#0B5F63" fill-opacity="0.72" />
              <polygon points="225,120 292,0 320,0 320,120" fill="#084152" fill-opacity="0.55" />
            </svg>
            <div class="relative z-10 flex items-stretch gap-3 min-w-0">
              <div class="rph-hero-accent-bar"></div>
              <div class="min-w-0">
                <div class="text-[11px] sm:text-xs font-bold uppercase tracking-[0.2em] text-[#4EE0D0] leading-tight">MRSM BAGAN DATUK</div>
                <h2 class="font-display text-lg sm:text-2xl font-extrabold text-white tracking-tight leading-snug mt-0.5">RANCANGAN PENGAJARAN HARIAN</h2>
                <div class="text-xs sm:text-[13px] font-semibold uppercase tracking-wide text-slate-100/95 mt-0.5">BAHASA MELAYU &bull; ${slot.tingkatan.toUpperCase()}</div>
              </div>
            </div>
            <div class="relative z-10 rph-week-box px-3.5 py-2 text-center shrink-0">
              <div class="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.14em] text-white/95 leading-none">MINGGU</div>
              <div class="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight mt-0.5" contenteditable="true">${mingguNum}</div>
            </div>
          </div>
          <div class="rph-teacher-bar px-3.5 py-2 flex items-center gap-3">
            <div class="w-8 h-8 rounded-lg bg-tealbrand/15 flex items-center justify-center text-navy shrink-0">
              <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <div class="w-[2.5px] h-7 bg-tealbrand rounded-full shrink-0"></div>
            <div class="min-w-0">
              <div class="text-[9px] font-bold uppercase tracking-wider text-slate-500 leading-none">NAMA GURU</div>
              <div class="text-xs sm:text-sm font-extrabold text-navy uppercase tracking-tight leading-snug mt-0.5" contenteditable="true">${escapeHtml(guru)}</div>
            </div>
          </div>
        </div>

        <table class="rph-table w-full border-collapse border border-slate-300 text-xs mb-3">
          <tbody>
            <tr>
              <th class="w-1/5 bg-navy text-white text-left px-3 py-1.5 font-semibold border border-slate-300">Tarikh / Hari</th>
              <td class="w-3/10 px-3 py-1.5 border border-slate-300" contenteditable="true">${tarikhMalay} (${slot.hari})</td>
              <th class="w-1/5 bg-navy text-white text-left px-3 py-1.5 font-semibold border border-slate-300">Kelas / Masa</th>
              <td class="w-3/10 px-3 py-1.5 border border-slate-300" contenteditable="true">${escapeHtml(slot.kelas)} (${slot.masaMula} – ${slot.masaTamat})</td>
            </tr>
            <tr>
              <th class="bg-slate-100 text-navy text-left px-3 py-1.5 font-bold border border-slate-300">Tema</th>
              <td class="px-3 py-1.5 border border-slate-300 font-medium" contenteditable="true">${escapeHtml(tema)}</td>
              <th class="bg-slate-100 text-navy text-left px-3 py-1.5 font-bold border border-slate-300">Kehadiran</th>
              <td class="px-3 py-1.5 border border-slate-300" contenteditable="true">${slot.murid} / ${slot.murid} orang murid</td>
            </tr>
            <tr>
              <th class="bg-slate-100 text-navy text-left px-3 py-1.5 font-bold border border-slate-300">Tajuk / Fokus</th>
              <td colspan="3" class="px-3 py-1.5 border border-slate-300 font-semibold text-navy" contenteditable="true">${escapeHtml(tajuk)}</td>
            </tr>
            <tr>
              <th class="bg-slate-100 text-navy text-left px-3 py-1.5 font-bold border border-slate-300">Kemahiran / Bidang</th>
              <td colspan="3" class="px-3 py-1.5 border border-slate-300 font-medium" contenteditable="true">${escapeHtml(combinedSkillLabel)}</td>
            </tr>
            <tr>
              <th class="bg-slate-100 text-navy text-left px-3 py-1.5 font-bold border border-slate-300 align-top">Standard Kandungan</th>
              <td colspan="3" class="px-3 py-1.5 border border-slate-300" contenteditable="true">${skHtml}</td>
            </tr>
            <tr>
              <th class="bg-slate-100 text-navy text-left px-3 py-1.5 font-bold border border-slate-300 align-top">${allNoCode ? 'Perincian Fokus (KP2027)' : 'Standard Pembelajaran'}</th>
              <td colspan="3" class="px-3 py-1.5 border border-slate-300" contenteditable="true">${spHtml}</td>
            </tr>
            ${kompRowHtml}
            <tr>
              <th class="bg-slate-100 text-navy text-left px-3 py-1.5 font-bold border border-slate-300 align-top">Objektif Pembelajaran</th>
              <td colspan="3" class="px-3 py-1.5 border border-slate-300 leading-relaxed" contenteditable="true">${objektifHtml}</td>
            </tr>
          </tbody>
        </table>

        <div class="mb-3">
          <div class="bg-navy text-white text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-t-lg flex items-center justify-between gap-2">
            <span>Aktiviti Pengajaran dan Pemudahcaraan (PdPc)</span>
            <button type="button" onclick="cycleWeeklySlot5P1R('${slot.id}')" title="Tukar variasi cadangan aktiviti 5P1R bagi slot ini" class="no-print px-2 py-0.5 rounded-md text-[10px] font-bold normal-case tracking-normal bg-tealbrand/85 hover:bg-tealbrand text-white border border-white/25 transition shrink-0">
              🎲 Tukar Variasi 5P1R
            </button>
          </div>
          <table class="rph-table w-full border-collapse border border-slate-300 text-xs">
            <thead>
              <tr class="bg-slate-100 text-navy">
                <th class="w-1/4 text-left px-3 py-1 border border-slate-300">Fasa / Masa</th>
                <th class="w-3/4 text-left px-3 py-1 border border-slate-300">Aktiviti Pembelajaran &amp; Pemudahcaraan</th>
              </tr>
            </thead>
            <tbody id="weekly-aktiviti-body-${slot.id}">${aktivitiRows}</tbody>
          </table>
        </div>

        <table class="rph-table w-full border-collapse border border-slate-300 text-xs">
          <tbody>
            <tr>
              <th class="w-1/4 bg-tealbrand/15 text-navy text-left px-3 py-2 font-bold border border-slate-300 align-top">Refleksi</th>
              <td colspan="3" class="px-3 py-2 border border-slate-300 leading-relaxed align-top h-16" contenteditable="true">${refleksiHtml}</td>
            </tr>
          </tbody>
        </table>
      </article>
    `);

    lastGeneratedWeeklyRecords.push({
      id: `RPH-W-${Date.now()}-${idx}`,
      slotId: slot.id,
      formatCode: format,
      objType: skillInfo.objType,
      tajuk,
      tema,
      tempoh: slot.tempoh,
      skList,
      spList,
      tingkatan: slot.tingkatan,
      kelas: slot.kelas,
      system: formData.system,
      variationIdx: slotVarIdx,
      bukuTeks: slotBukuTeks,
      savedAt: new Date().toLocaleString('ms-MY'),
      rpmData: {
        hari: slot.hari,
        tarikhMalay,
        kelas: slot.kelas,
        tingkatan: slot.tingkatan,
        minggu: mingguNum,
        tema,
        tajuk,
        skCode,
        skDesc,
        spCode,
        spDesc,
        skList,
        spList,
        objektifHtml,
        bbms: [...curBbm],
        bbmLain: curBbmLain,
        emks: [...curEmk],
        emkLain: curEmkLain,
        kbats: [...curKbat],
        kbatLain: curKbatLain,
        pentaksiran: [...curPent],
        pentaksiranLain: curPentLain
      },
      formState: {
        guru,
        sekolah: 'MRSM Bagan Datuk',
        tarikh: slotDateISO,
        hari: slot.hari,
        minggu: mingguNum,
        tingkatan: slot.tingkatan,
        kelas: slot.kelas,
        masaMula: slot.masaMula,
        masaTamat: slot.masaTamat,
        tempoh: String(slot.tempoh),
        hadir: String(slot.murid),
        jumlah: String(slot.murid),
        tema,
        tajuk,
        kemahiran: skillKey,
        spCodes: spList.map(p => p.code),
        secondConfig: hasSecond ? {
          enabled: true,
          skillKey: skill2Key,
          skCode: sk2Code,
          spCode: sp2Code
        } : { enabled: false },
        bbms: [...curBbm],
        bbmLain: curBbmLain,
        emks: [...curEmk],
        emkLain: curEmkLain,
        kbats: [...curKbat],
        kbatLain: curKbatLain,
        pentaksiran: [...curPent],
        pentaksiranLain: curPentLain,
        format,
        ithink,
        nilai,
        menguasai: String(defaultMastered)
      },
      meta: {
        system: formData.system,
        tingkatan: slot.tingkatan,
        kelas: slot.kelas,
        minggu: mingguNum,
        tarikhHari: `${tarikhMalay} (${slot.hari})`,
        tema,
        tajuk,
        category: skillInfo.category,
        kemahiranShort: combinedSkillShort,
        format: formatLabels[format]
      },
      documentHtml: {
        sekolah: 'MRSM BAGAN DATUK',
        kurikulumHeader: formData.system,
        tingkatanHeader: slot.tingkatan.toUpperCase(),
        minggu: mingguNum,
        guru,
        tarikhHari: `${tarikhMalay} (${slot.hari})`,
        kelasMasa: `${slot.kelas} (${slot.masaMula} – ${slot.masaTamat})`,
        tema,
        kehadiran: `${slot.murid} / ${slot.murid} orang murid`,
        tajuk,
        kemahiran: combinedSkillLabel,
        sk: skHtml,
        spLabel: allNoCode ? 'Perincian Fokus (KP2027)' : 'Standard Pembelajaran',
        sp: spHtml,
        kompetensiVisible: Boolean(isKP2027 && kompList.length > 0),
        kompetensi: kompList.join(' | '),
        objektif: objektifHtml,
        kriteria: kriteriaHtml,
        formatBadge: formatLabels[format],
        pedagogyLabel: pedLabel,
        aktivitiBody: aktivitiRows,
        pbd: pbdText,
        refleksi: refleksiHtml
      }
    });
  });

  document.getElementById('weekly-print-wrapper').innerHTML = articlesHtml.join('');
  document.getElementById('weekly-export-bar').classList.remove('hidden');
  document.getElementById('weekly-generated-summary').textContent = `${articlesHtml.length} RPH Seminggu (Minggu ${mingguNum} • Jadual ${weekKey}) dijana — RPM turut siap secara automatik!`;

  // Segerakkan Minggu RPM & kemas kini lencana RPM secara automatik selepas RPH dibina!
  const rpmMinggu = document.getElementById('rpm-minggu');
  if (rpmMinggu) rpmMinggu.value = mingguNum;
  updateRPMBadge();

  showToast(`Berjaya menjana ${articlesHtml.length} RPH Seminggu & RPM automatik mengikut Tingkatan!`);
  document.getElementById('weekly-export-bar').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ============================================================================
// 7. PENJANA RPM RASMI MRSM (AUTO-DIJANA SELEPAS RPH DIBINA)
// ============================================================================
function collectRPMRecords() {
  const guru = getCurrentTeacher();
  const sourceMode = document.getElementById('rpm-source')?.value || 'AUTO';
  const targetMinggu = String(document.getElementById('rpm-minggu')?.value || '12');

  const weeklyFiltered = lastGeneratedWeeklyRecords.filter(r => r.formState?.guru === guru && r.rpmData);
  const archiveFiltered = getArchiveRecords().filter(r =>
    (!r.docType || r.docType === 'RPH_DAILY') &&
    r.formState?.guru === guru &&
    String(r.meta?.minggu) === targetMinggu
  );

  let chosen = [];
  if (sourceMode === 'WEEKLY') {
    chosen = weeklyFiltered;
  } else if (sourceMode === 'ARCHIVE') {
    chosen = archiveFiltered;
  } else {
    chosen = weeklyFiltered.length > 0 ? weeklyFiltered : archiveFiltered;
  }

  return chosen.map(rec => {
    if (rec.rpmData) return rec.rpmData;
    // Bina data RPM daripada rekod Arkib RPH Harian
    const f = rec.formState || {};
    const d = rec.documentHtml || {};
    const stripTags = (h) => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    return {
      hari: f.hari || '',
      tarikhMalay: rec.meta?.tarikhHari || '',
      kelas: f.kelas || '',
      tingkatan: f.tingkatan || 'Tingkatan 4',
      minggu: f.minggu || targetMinggu,
      tema: f.tema || '',
      tajuk: f.tajuk || '',
      skCode: '',
      skDesc: stripTags(d.sk),
      spCode: '',
      spDesc: stripTags(d.sp),
      objektifHtml: d.objektif || '',
      bbms: f.bbms || BBM_DEFAULTS,
      bbmLain: f.bbmLain || '',
      emks: f.emks || EMK_DEFAULTS,
      emkLain: f.emkLain || '',
      kbats: f.kbats || KBAT_DEFAULTS,
      kbatLain: f.kbatLain || '',
      pentaksiran: f.pentaksiran || PENTAKSIRAN_DEFAULTS,
      pentaksiranLain: f.pentaksiranLain || ''
    };
  });
}

function updateRPMBadge() {
  const badge = document.getElementById('rpm-count-badge');
  if (!badge) return;
  const rows = collectRPMRecords();
  const uniqueForms = new Set(rows.map(r => r.tingkatan));
  badge.textContent = uniqueForms.size;
}

function renderRPMView() {
  const wrapper = document.getElementById('rpm-print-wrapper');
  if (!wrapper) return;

  const guru = getCurrentTeacher();
  const rows = collectRPMRecords();
  updateRPMBadge();

  if (rows.length === 0) {
    wrapper.innerHTML = `
      <div class="bg-white dark:bg-navy-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-3">
        <div class="text-3xl">📋</div>
        <h3 class="font-display font-bold text-base text-navy dark:text-white">RPM Wujud Selepas RPH Dibina</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 max-w-lg mx-auto leading-relaxed">
          Belum ada RPH ditemui untuk <strong>${escapeHtml(guru)}</strong>. Bina RPH melalui tab <strong>RPH Seminggu</strong> (atau simpan RPH Harian ke <strong>Arkib</strong>) dan sistem akan menghimpunkan <strong>Rancangan Pengajaran Minggu (RPM)</strong> rasmi MRSM secara automatik mengikut Tingkatan.
        </p>
        <div class="flex justify-center gap-2 pt-1">
          <button type="button" onclick="switchView('weekly')" class="px-4 py-2 rounded-xl text-xs font-bold bg-tealbrand text-white shadow-sm">✨ Pergi ke RPH Seminggu</button>
          <button type="button" onclick="switchView('builder')" class="px-4 py-2 rounded-xl text-xs font-semibold bg-navy text-white">Bina RPH Harian</button>
        </div>
      </div>
    `;
    return;
  }

  // Kumpulkan mengikut Tingkatan (1 Dokumen RPM Rasmi bagi setiap Tingkatan)
  const grouped = new Map();
  rows.forEach(item => {
    const key = item.tingkatan || 'Tingkatan 4';
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(item);
  });

  const sortedForms = Array.from(grouped.keys()).sort();
  wrapper.innerHTML = sortedForms.map(tingkatan => {
    const items = grouped.get(tingkatan);
    const tingNum = (tingkatan.match(/\d/) || ['4'])[0];
    const mingguVal = items[0].minggu || document.getElementById('rpm-minggu')?.value || '12';
    const isKP2027 = tingkatan === 'Tingkatan 1';

    // Gabungkan semua pilihan BBM, EMK, KBAT, Pentaksiran Formatif untuk Tingkatan ini
    const aggBbm = new Set();
    const aggEmk = new Set();
    const aggKbat = new Set();
    const aggPent = new Set();
    let aggBbmLain = '';
    let aggEmkLain = '';
    let aggKbatLain = '';
    let aggPentLain = '';

    items.forEach(it => {
      (it.bbms || []).forEach(v => aggBbm.add(v));
      (it.emks || []).forEach(v => aggEmk.add(v));
      (it.kbats || []).forEach(v => aggKbat.add(v));
      (it.pentaksiran || []).forEach(v => aggPent.add(v));
      if (it.bbmLain) aggBbmLain = it.bbmLain;
      if (it.emkLain) aggEmkLain = it.emkLain;
      if (it.kbatLain) aggKbatLain = it.kbatLain;
      if (it.pentaksiranLain) aggPentLain = it.pentaksiranLain;
    });

    const bodyRowsHtml = items.map((it, idx) => {
      const temaList = isKP2027 ? TEMA_KP2027_LIST : TEMA_KSSM_LIST;
      const temaIdx = temaList.indexOf(it.tema);
      const temaNumLabel = temaIdx >= 0 ? `Tema ${temaIdx + 1}:` : 'Tema:';
      const skText = Array.isArray(it.skList) && it.skList.length > 0
        ? it.skList.map(k => `<div class="mb-1.5 last:mb-0"><strong>${escapeHtml(k.code)}</strong><br>${escapeHtml(k.desc)}</div>`).join('')
        : (it.skCode ? `<strong>${escapeHtml(it.skCode)}</strong><br>${escapeHtml(it.skDesc)}` : escapeHtml(it.skDesc));
      const spText = Array.isArray(it.spList) && it.spList.length > 0
        ? it.spList.map(p => `<div class="mb-1.5 last:mb-0"><strong>${escapeHtml(p.code)}</strong><br>${escapeHtml(p.desc)}</div>`).join('')
        : (it.spCode ? `<strong>${escapeHtml(it.spCode)}</strong><br>${escapeHtml(it.spDesc)}` : escapeHtml(it.spDesc));
      const bbmSummary = (it.bbms || []).filter(b => b !== 'Lain-lain').slice(0, 3).join(', ') || 'Buku teks, Bahan cetak';

      return `
        <tr>
          <td class="px-2.5 py-2 border border-slate-400 align-top leading-snug" contenteditable="true">
            <div class="font-bold">${temaNumLabel}</div>
            <div class="mb-1.5">${escapeHtml(it.tema)}</div>
            <div class="font-bold">Tajuk:</div>
            <div>${escapeHtml(it.tajuk)}</div>
            <div class="mt-1 text-[10px] text-slate-500">(${escapeHtml(it.hari)} • ${escapeHtml(it.kelas)})</div>
          </td>
          <td class="px-2.5 py-2 border border-slate-400 align-top leading-snug" contenteditable="true">${skText}</td>
          <td class="px-2.5 py-2 border border-slate-400 align-top leading-snug" contenteditable="true">${spText}</td>
          <td class="px-2.5 py-2 border border-slate-400 align-top leading-snug" contenteditable="true">${it.objektifHtml}</td>
          <td class="px-2.5 py-2 border border-slate-400 align-top leading-snug" contenteditable="true">
            <div class="font-bold mb-1">Buku Teks / Buku Kerja</div>
            <div><strong>BBM:</strong><br>${escapeHtml(bbmSummary)}</div>
          </td>
        </tr>
      `;
    }).join('');

    const rpmFourColHtml = buildFourColumnTableHtmlSnapshot(
      Array.from(aggBbm),
      Array.from(aggEmk),
      Array.from(aggKbat),
      Array.from(aggPent),
      aggBbmLain,
      aggPentLain,
      true,
      aggEmkLain,
      aggKbatLain
    );

    return `
      <article class="rph-paper rph-page-break bg-white text-slate-900 rounded-2xl border border-slate-300 p-5 sm:p-7">
        <!-- Tajuk Atas Ringkas MRSM Bagan Datuk -->
        <div class="flex flex-wrap items-center justify-between gap-2 pb-2 mb-3 border-b-2 border-navy">
          <div>
            <div class="text-[11px] font-bold uppercase tracking-widest text-tealbrand-700">MRSM BAGAN DATUK</div>
            <h2 class="font-display text-base sm:text-lg font-extrabold text-navy">RANCANGAN PENGAJARAN MINGGU (RPM) — ${isKP2027 ? 'KP2027' : 'KSSM'}</h2>
          </div>
          <div class="text-xs text-slate-600 font-semibold">Guru: <span contenteditable="true" class="text-navy">${escapeHtml(guru)}</span></div>
        </div>

        <!-- Jadual Metadata Rasmi MRSM (Warna Hijau #8CC63F) -->
        <table class="rph-table w-full border-collapse border border-slate-400 text-xs mb-3">
          <tbody>
            <tr>
              <th class="w-[18%] rpm-green text-left px-2.5 py-1.5 font-bold border border-slate-400">JABATAN</th>
              <td class="w-[3%] text-center px-1 py-1.5 border border-slate-400 font-bold">:</td>
              <td class="w-[29%] px-2.5 py-1.5 border border-slate-400 font-semibold" contenteditable="true">BAHASA</td>
              <th class="w-[18%] rpm-green text-left px-2.5 py-1.5 font-bold border border-slate-400">TINGKATAN</th>
              <td class="w-[3%] text-center px-1 py-1.5 border border-slate-400 font-bold">:</td>
              <td class="w-[29%] px-2.5 py-1.5 border border-slate-400 font-bold" contenteditable="true">${escapeHtml(tingNum)} (${isKP2027 ? 'KP2027' : 'KSSM'})</td>
            </tr>
            <tr>
              <th class="rpm-green text-left px-2.5 py-1.5 font-bold border border-slate-400">SUBJEK</th>
              <td class="text-center px-1 py-1.5 border border-slate-400 font-bold">:</td>
              <td class="px-2.5 py-1.5 border border-slate-400 font-semibold" contenteditable="true">BAHASA MELAYU</td>
              <th class="rpm-green text-left px-2.5 py-1.5 font-bold border border-slate-400">MINGGU</th>
              <td class="text-center px-1 py-1.5 border border-slate-400 font-bold">:</td>
              <td class="px-2.5 py-1.5 border border-slate-400 font-bold" contenteditable="true">${escapeHtml(mingguVal)}</td>
            </tr>
          </tbody>
        </table>

        <!-- Jadual Utama 5 Lajur RPM MRSM -->
        <table class="rph-table w-full border-collapse border border-slate-400 text-xs mb-3">
          <thead>
            <tr class="rpm-green text-center font-bold">
              <th class="w-[16%] px-2 py-2 border border-slate-400 rpm-green">BIDANG/ TEMA/ UNIT/ TAJUK</th>
              <th class="w-[18%] px-2 py-2 border border-slate-400 rpm-green">STANDARD KANDUNGAN</th>
              <th class="w-[20%] px-2 py-2 border border-slate-400 rpm-green">STANDARD PEMBELAJARAN</th>
              <th class="w-[31%] px-2 py-2 border border-slate-400 rpm-green">OBJEKTIF</th>
              <th class="w-[15%] px-2 py-2 border border-slate-400 rpm-green">NOTA/ CATATAN</th>
            </tr>
          </thead>
          <tbody>
            ${bodyRowsHtml}
          </tbody>
        </table>

        <!-- Jadual 4 Lajur Bawah (BBM, EMK, ELEMEN KBAT, PENTAKSIRAN FORMATIF) -->
        ${rpmFourColHtml}

        <div class="mt-2 pt-1.5 flex justify-between items-end text-[11px] text-slate-500">
          <div>Dijana secara automatik daripada RPH • <strong>MRSM Bagan Datuk</strong></div>
          <div class="text-right">
            <div class="border-b border-slate-400 w-44 mb-1"></div>
            <div>Tandatangan Ketua Jabatan / Pentadbir</div>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

async function copyRPMText() {
  const articles = document.querySelectorAll('#rpm-print-wrapper article');
  if (articles.length === 0) {
    showToast('Tiada RPM untuk disalin. Sila jana RPH dahulu.', 'error');
    return;
  }
  const text = Array.from(articles).map((art, i) => `==================== RPM #${i + 1} ====================\n${art.innerText.trim()}`).join('\n\n');
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    showToast(`Kesemua ${articles.length} dokumen RPM berjaya disalin!`);
  } catch {
    showToast('Gagal menyalin teks RPM.', 'error');
  }
}

// ============================================================================
// 8. SIMPAN ARKIB PUKAL & EKSPORT WORD (.doc — RPH POTRET & RPM LANSKAP)
// ============================================================================
function restoreWeeklyRecordsFromArchive(recs) {
  if (Array.isArray(recs)) {
    lastGeneratedWeeklyRecords = recs;
    updateRPMBadge();
  }
}

function saveAllWeeklyToArchive() {
  const wrapper = document.getElementById('weekly-print-wrapper');
  const articles = wrapper ? wrapper.querySelectorAll('article') : [];
  if (articles.length === 0) {
    showToast('Sila jana RPH Seminggu terlebih dahulu sebelum simpan ke Arkib.', 'error');
    return;
  }

  const guru = getCurrentTeacher();
  const weekKey = document.getElementById('weekly-schedule-type')?.value || 'A';
  const mingguNum = document.getElementById('weekly-minggu')?.value || '12';
  const mondayISO = document.getElementById('weekly-monday-date')?.value || getCurrentMondayISO();
  const format = document.getElementById('weekly-format')?.value || 'HIKMAH';

  const uniqueForms = Array.from(new Set(lastGeneratedWeeklyRecords.map(r => r.meta?.tingkatan).filter(Boolean))).sort();
  const uniqueClasses = Array.from(new Set(lastGeneratedWeeklyRecords.map(r => r.meta?.kelas).filter(Boolean)));

  const weeklyArchiveRecord = {
    id: 'RPHW-' + Date.now(),
    docType: 'RPH_WEEKLY',
    savedAt: new Date().toLocaleString('ms-MY'),
    weeklyHtml: wrapper.innerHTML,
    weeklyRecords: lastGeneratedWeeklyRecords,
    meta: {
      guru,
      minggu: mingguNum,
      weekKey,
      mondayISO,
      format,
      system: 'KP2027 & KSSM',
      tingkatan: uniqueForms.join(', ') || 'Pelbagai Tingkatan',
      kelas: `${articles.length} Slot (Jadual Minggu ${weekKey})`,
      tajuk: `RPH Seminggu — Minggu ${mingguNum} (Jadual ${weekKey}) • ${articles.length} RPH`,
      tema: uniqueClasses.length > 0 ? `Kelas: ${uniqueClasses.join(', ')}` : `${articles.length} sesi PdPc mingguan`,
      tarikhHari: `Bermula ${formatMalayDate(mondayISO)}`,
      kemahiranShort: 'RPH Seminggu',
      category: 'WEEKLY'
    }
  };

  const existing = getArchiveRecords();
  existing.unshift(weeklyArchiveRecord);
  saveArchiveRecords(existing);
  updateRPMBadge();
  showToast(`RPH Seminggu (Minggu ${mingguNum} • Jadual ${weekKey} • ${articles.length} RPH) berjaya disimpan ke Arkib!`);
}

function saveRPMToArchive() {
  const wrapper = document.getElementById('rpm-print-wrapper');
  const articles = wrapper ? wrapper.querySelectorAll('article') : [];
  if (articles.length === 0) {
    showToast('Tiada dokumen RPM untuk disimpan. Sila jana RPH dahulu supaya RPM terbentuk.', 'error');
    return;
  }

  const guru = getCurrentTeacher();
  const mingguNum = document.getElementById('rpm-minggu')?.value || '12';
  const rows = collectRPMRecords();
  const uniqueForms = Array.from(new Set(rows.map(r => r.tingkatan).filter(Boolean))).sort();
  const formLabel = uniqueForms.length > 0 ? uniqueForms.join(', ') : `${articles.length} Tingkatan`;

  const rpmArchiveRecord = {
    id: 'RPM-' + Date.now(),
    docType: 'RPM',
    savedAt: new Date().toLocaleString('ms-MY'),
    rpmHtml: wrapper.innerHTML,
    meta: {
      guru,
      minggu: mingguNum,
      system: 'MRSM Bagan Datuk',
      tingkatan: formLabel,
      kelas: `${articles.length} Dokumen RPM`,
      tajuk: `RPM Bahasa Melayu — Minggu ${mingguNum} (${formLabel})`,
      tema: `${rows.length || articles.length} sesi PdPc dihimpunkan mengikut Tingkatan`,
      tarikhHari: new Date().toLocaleDateString('ms-MY'),
      kemahiranShort: 'RPM MRSM',
      format: 'A4 Lanskap',
      category: 'RPM'
    }
  };

  const existing = getArchiveRecords();
  existing.unshift(rpmArchiveRecord);
  saveArchiveRecords(existing);
  showToast(`RPM Minggu ${mingguNum} (${articles.length} Tingkatan) berjaya disimpan ke Arkib!`);
}

async function copyAllWeeklyText() {
  const articles = document.querySelectorAll('#weekly-print-wrapper article');
  if (articles.length === 0) {
    showToast('Tiada RPH mingguan untuk disalin.', 'error');
    return;
  }
  const text = Array.from(articles).map((art, i) => `==================== RPH #${i + 1} ====================\n${art.innerText.trim()}`).join('\n\n');
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    showToast(`Kesemua ${articles.length} teks RPH mingguan berjaya disalin!`);
  } catch {
    showToast('Gagal menyalin teks mingguan.', 'error');
  }
}

function buildWordDocumentBlob(innerBodyHtml, landscape = false) {
  const pageRule = landscape
    ? 'size: 29.7cm 21cm; mso-page-orientation: landscape; margin: 1.0cm 1.2cm;'
    : 'size: 21cm 29.7cm; margin: 1.2cm 1.4cm;';

  const wordHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:w="urn:schemas-microsoft-com:office:word"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8" />
      <style>
        @page Section1 { ${pageRule} }
        div.Section1 { page: Section1; }
        body { font-family: Calibri, Arial, sans-serif; font-size: 9pt; color: #111827; line-height: 1.28; }
        h2 { font-size: 12.5pt; color: #102D49; margin: 2pt 0; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 8pt; }
        th, td { border: 1px solid #334155; padding: 4pt 5pt; vertical-align: top; font-size: 8.8pt; }
        th { background-color: #E2E8F0; color: #102D49; font-weight: bold; text-align: left; }
        .bg-navy, thead tr.bg-navy th { background-color: #102D49; color: #FFFFFF; }
        .rpm-green, th.rpm-green, tr.rpm-green th { background-color: #102D49; color: #FFFFFF; font-weight: bold; }
        .no-print { display: none; }
        ul { margin: 0; padding-left: 14pt; }
      </style>
    </head>
    <body>
      <div class="Section1">${innerBodyHtml}</div>
    </body>
    </html>
  `;
  return new Blob(['\ufeff', wordHtml], { type: 'application/msword;charset=utf-8' });
}

function triggerFileDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportSingleRPHWord() {
  const docEl = document.getElementById('rph-document');
  if (!docEl) return;
  const clone = docEl.cloneNode(true);
  clone.querySelectorAll('.no-print').forEach(el => el.remove());

  const kelas = (document.getElementById('input-kelas')?.value || 'RPH').replace(/[^a-zA-Z0-9_-]+/g, '_');
  const minggu = document.getElementById('input-minggu')?.value || '1';
  const blob = buildWordDocumentBlob(clone.innerHTML, false);
  triggerFileDownload(blob, `eRPH_MRSM_BaganDatuk_M${minggu}_${kelas}.doc`);
  showToast('Fail Word (.doc) RPH harian berjaya dimuat turun!');
}

function exportWeeklyRPHWord() {
  const articles = document.querySelectorAll('#weekly-print-wrapper article');
  if (articles.length === 0) {
    showToast('Tiada RPH mingguan untuk dieksport.', 'error');
    return;
  }
  const combined = Array.from(articles).map((art, i) => {
    const clone = art.cloneNode(true);
    clone.querySelectorAll('.no-print').forEach(el => el.remove());
    const br = i < articles.length - 1 ? '<br clear="all" style="page-break-before:always" />' : '';
    return `<div>${clone.innerHTML}</div>${br}`;
  }).join('');

  const weekKey = document.getElementById('weekly-schedule-type')?.value || 'A';
  const minggu = document.getElementById('weekly-minggu')?.value || '12';
  const guruShort = getCurrentTeacher().split(' ').slice(0, 2).join('_').replace(/[^a-zA-Z0-9_-]+/g, '');
  const blob = buildWordDocumentBlob(combined, false);
  triggerFileDownload(blob, `eRPH_Seminggu_MRSM_BD_M${minggu}_Jadual${weekKey}_${guruShort}.doc`);
  showToast(`Fail Word (.doc) bagi ${articles.length} RPH seminggu berjaya dimuat turun!`);
}

function exportRPMWord() {
  const articles = document.querySelectorAll('#rpm-print-wrapper article');
  if (articles.length === 0) {
    showToast('Tiada RPM untuk dieksport. Sila jana RPH dahulu.', 'error');
    return;
  }
  const combined = Array.from(articles).map((art, i) => {
    const clone = art.cloneNode(true);
    clone.querySelectorAll('.no-print').forEach(el => el.remove());
    const br = i < articles.length - 1 ? '<br clear="all" style="page-break-before:always" />' : '';
    return `<div>${clone.innerHTML}</div>${br}`;
  }).join('');

  const minggu = document.getElementById('rpm-minggu')?.value || '12';
  const guruShort = getCurrentTeacher().split(' ').slice(0, 2).join('_').replace(/[^a-zA-Z0-9_-]+/g, '');
  const blob = buildWordDocumentBlob(combined, true); // A4 Lanskap untuk RPM MRSM!
  triggerFileDownload(blob, `RPM_MRSM_BaganDatuk_M${minggu}_${guruShort}.doc`);
  showToast(`Fail Word RPM A4 Lanskap (.doc) bagi ${articles.length} Tingkatan berjaya dimuat turun!`);
}
