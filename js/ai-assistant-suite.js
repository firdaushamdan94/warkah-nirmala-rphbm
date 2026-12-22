// ============================================================================
// SUITE PEMBANTU AI WARKAH NIRMALA (10-DALAM-1) — MRSM BAGAN DATUK 2027
// 1. AI Pedagogical Advisor      6. AI Reflection
// 2. AI RPH Auditor              7. AI Intervention
// 3. AI Differentiation          8. AI Language Checker
// 4. AI Time Optimizer           9. AI Resource Generator
// 5. AI Assessment Generator    10. AI Curriculum Assistant
// ============================================================================

const AI_SUITE_TOOLS = [
  { id: 'advisor',      icon: '🎓', name: 'AI Pedagogical Advisor',   sub: 'Cadangan strategi & PAK21 terbaik' },
  { id: 'auditor',      icon: '✅', name: 'AI RPH Auditor',           sub: 'Semak kualiti & skor keselarasan RPH' },
  { id: 'diff',         icon: '🧩', name: 'AI Differentiation',       sub: 'Tugasan terbeza 3 aras murid' },
  { id: 'time',         icon: '⏱️', name: 'AI Time Optimizer',        sub: 'Susun atur minit 5P1R (60m / 90m)' },
  { id: 'assessment',   icon: '📝', name: 'AI Assessment Generator',  sub: 'Jana soalan kuiz, PBD & Exit Ticket' },
  { id: 'reflection',   icon: '🪞', name: 'AI Reflection',            sub: 'Jana draf refleksi PdPc profesional' },
  { id: 'intervention', icon: '🛡️', name: 'AI Intervention',          sub: 'Pelan intervensi murid ke modul khas' },
  { id: 'language',     icon: '✍️', name: 'AI Language Checker',      sub: 'Semak ejaan DBP, tatabahasa & gaya' },
  { id: 'resource',     icon: '📄', name: 'AI Resource Generator',    sub: 'Jana nota ringkas & lembaran kerja' },
  { id: 'curriculum',   icon: '📚', name: 'AI Curriculum Assistant',  sub: 'Carian pantas DSKP, KP2027 & Buku Teks' }
];

let activeAISuiteTool = 'advisor';

function getCurrentRPHContextForAI() {
  const tingkatan = document.getElementById('input-tingkatan')?.value || 'Tingkatan 4';
  const formData = (typeof CURRICULUM_DB !== 'undefined') ? CURRICULUM_DB[tingkatan] : null;
  const isKP2027 = formData?.system === 'KP2027';
  const tema = document.getElementById('input-tema')?.value || 'Tema Kurikulum';
  const tajuk = document.getElementById('input-tajuk')?.value.trim() || 'Tajuk Pembelajaran';
  const pairs = (typeof getSelectedSKSPPairs === 'function') ? getSelectedSKSPPairs() : [];
  const primary = pairs[0] || { skillKey: '3.0', skillLabel: 'Kemahiran Menulis', skCode: '3.4', skDesc: '', spCode: '3.4.3', spDesc: '' };
  const tempoh = (typeof getSelectedTempoh === 'function') ? getSelectedTempoh() : 60;
  const hadir = parseInt(document.getElementById('input-hadir')?.value, 10) || 28;
  const jumlah = parseInt(document.getElementById('input-jumlah')?.value, 10) || 30;
  const bukuTeks = (typeof getActiveBukuTeksContext === 'function') ? getActiveBukuTeksContext() : null;
  const objektifText = document.getElementById('doc-objektif')?.innerText.trim() || '';
  const aktivitiText = document.getElementById('doc-aktiviti-body')?.innerText.trim() || '';
  const refleksiText = document.getElementById('doc-refleksi')?.innerText.trim() || '';

  return {
    tingkatan,
    system: formData?.system || 'KSSM',
    isKP2027,
    tema,
    tajuk,
    pairs,
    primary,
    tempoh,
    hadir,
    jumlah,
    bukuTeks,
    objektifText,
    aktivitiText,
    refleksiText
  };
}

function openAISuiteModal(toolId = null) {
  const modal = document.getElementById('ai-suite-modal');
  if (!modal) return;
  if (toolId && AI_SUITE_TOOLS.some(t => t.id === toolId)) {
    activeAISuiteTool = toolId;
  }
  modal.classList.remove('hidden');
  renderAISuiteSidebar();
  renderAISuiteWorkspace();
}

function closeAISuiteModal() {
  const modal = document.getElementById('ai-suite-modal');
  if (modal) modal.classList.add('hidden');
}

function selectAISuiteTool(toolId) {
  activeAISuiteTool = toolId;
  renderAISuiteSidebar();
  renderAISuiteWorkspace();
}

function renderAISuiteSidebar() {
  const nav = document.getElementById('ai-suite-sidebar');
  if (!nav) return;
  nav.innerHTML = AI_SUITE_TOOLS.map(t => {
    const active = t.id === activeAISuiteTool;
    return `
      <button type="button" data-ai-tool="${t.id}" onclick="selectAISuiteTool('${t.id}')" class="w-full text-left px-3 py-2 rounded-xl transition flex items-start gap-2.5 border ${
        active
          ? 'bg-gradient-to-r from-navy to-tealbrand-700 text-white border-tealbrand shadow-sm'
          : 'bg-white/80 dark:bg-navy-900/60 hover:bg-tealbrand/10 dark:hover:bg-navy-800 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700/70'
      }">
        <span class="text-base leading-none mt-0.5 shrink-0">${t.icon}</span>
        <span class="min-w-0">
          <span class="block text-xs font-bold leading-tight whitespace-normal break-words">${escapeHtml(t.name)}</span>
          <span class="block text-[10px] ${active ? 'text-mintbrand-100' : 'text-slate-500 dark:text-slate-400'} whitespace-normal break-words mt-0.5">${escapeHtml(t.sub)}</span>
        </span>
      </button>
    `;
  }).join('');
}

function renderAISuiteWorkspace() {
  const body = document.getElementById('ai-suite-workspace');
  const ctxBar = document.getElementById('ai-suite-context-bar');
  if (!body) return;

  const ctx = getCurrentRPHContextForAI();
  if (ctxBar) {
    const spBadge = ctx.pairs.map(p => p.spCode).filter(Boolean).join(', ') || '-';
    ctxBar.innerHTML = `
      <span class="px-2 py-0.5 rounded-full bg-navy text-white text-[10px] font-bold">${escapeHtml(ctx.tingkatan)} (${escapeHtml(ctx.system)})</span>
      <span class="px-2 py-0.5 rounded-full bg-tealbrand/15 text-tealbrand dark:text-mintbrand text-[10px] font-bold">SP ${escapeHtml(spBadge)}</span>
      <span class="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-200 text-[10px] font-semibold">${ctx.tempoh} Minit</span>
      <span class="text-[11px] font-semibold text-navy dark:text-slate-200 whitespace-normal break-words">${escapeHtml(ctx.tajuk)}</span>
    `;
  }

  switch (activeAISuiteTool) {
    case 'advisor':      body.innerHTML = buildAIAdvisorView(ctx); break;
    case 'auditor':      body.innerHTML = buildAIAuditorView(ctx); break;
    case 'diff':         body.innerHTML = buildAIDifferentiationView(ctx); break;
    case 'time':         body.innerHTML = buildAITimeOptimizerView(ctx); break;
    case 'assessment':   body.innerHTML = buildAIAssessmentView(ctx); break;
    case 'reflection':   body.innerHTML = buildAIReflectionView(ctx); break;
    case 'intervention': body.innerHTML = buildAIInterventionView(ctx); break;
    case 'language':     body.innerHTML = buildAILanguageCheckerView(ctx); break;
    case 'resource':     body.innerHTML = buildAIResourceGeneratorView(ctx); break;
    case 'curriculum':   body.innerHTML = buildAICurriculumAssistantView(ctx); break;
    default:             body.innerHTML = buildAIAdvisorView(ctx);
  }
}

async function copyAITextToClipboard(text, successMsg = 'Teks AI berjaya disalin!') {
  try {
    if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(text);
    else {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
    }
    if (typeof showToast === 'function') showToast(successMsg);
  } catch {
    if (typeof showToast === 'function') showToast('Gagal menyalin teks.', 'error');
  }
}

// ----------------------------------------------------------------------------
// 1. AI PEDAGOGICAL ADVISOR
// ----------------------------------------------------------------------------
function buildAIAdvisorView(ctx) {
  const sp = ctx.primary.spCode || '';
  let pak21List = ['Think-Pair-Share', 'Gallery Walk', 'Hot Seat'];
  let methodTitle = 'Inkuiri Penemuan & Pembelajaran Kolaboratif (5E HIKMAH)';
  let tips = [
    `Gunakan teknik soal jawab terbuka dalam Fasa Pelibatan untuk mengaitkan tajuk "${ctx.tajuk}" dengan pengalaman sebenar murid.`,
    `Terapkan bimbingan berperingkat (scaffolding) semasa Fasa Penerangan supaya murid menguasai kehendak SP ${sp} sebelum tugasan kumpulan.`
  ];

  if (/^1\./.test(sp) || /^2\./.test(sp) && ctx.isKP2027) {
    pak21List = ['Think-Pair-Share', 'Role Play / Simulasi', 'Hot Seat'];
    methodTitle = 'Pendekatan Komunikatif & Mendengar-Bertutur Autentik';
    tips = [
      `Berikan kerangka ayat penanda wacana lisan kepada murid sebelum sesi perbincangan supaya hujah lebih tersusun.`,
      `Gunakan penilaian rakan sebaya (Peer Feedback) menggunakan senarai semak sebutan baku dan intonasi.`
    ];
  } else if (/^2\./.test(sp)) {
    pak21List = ['Teknik Bacaan QUACK / ACID', 'Jigsaw Reading', 'Peta Pemikiran i-THINK'];
    methodTitle = 'Strategi Bacaan Kritis & Pemprosesan Maklumat';
    tips = [
      `Minta murid menanda kata kunci, isi tersurat, dan isi tersirat menggunakan teknik QUACK secara berpasangan.`,
      `Galakkan murid memindahkan maklumat petikan ke dalam Peta Buih atau Peta Pokok untuk mengukuhkan kefahaman.`
    ];
  } else if (/^4\./.test(sp)) {
    pak21List = ['Deklamasi / Teater Pembaca', 'Kotak KOMSAS / Kerusi Panas', 'Gallery Walk'];
    methodTitle = 'Apresiasi Sastera & Ekspresi Kreatif';
    tips = [
      `Hubungkan tema karya sastera dengan nilai murni dan isu semasa remaja agar murid mudah memberikan respons peribadi.`,
      `Beri kebebasan pilihan persembahan (sketsa ringkas, deklamasi berirama, atau papan cerita visual).`
    ];
  } else if (/^5\./.test(sp)) {
    pak21List = ['Round Table', 'Permainan Bahasa / Stesen Tatabahasa', 'Editor Bahasa'];
    methodTitle = 'Pendekatan Induktif Tatabahasa Kontekstual';
    tips = [
      `Bimbing murid menemui rumus tatabahasa melalui perbandingan contoh ayat betul vs salah sebelum latihan pengukuhan.`,
      `Pastikan murid mengaplikasikan struktur tatabahasa tersebut dalam ayat atau perenggan bertulis bertemakan ${ctx.tema}.`
    ];
  }

  return `
    <div class="space-y-4">
      <div class="p-4 rounded-xl bg-gradient-to-r from-navy/5 to-tealbrand/10 border border-tealbrand/25">
        <div class="text-[11px] font-bold uppercase tracking-wider text-tealbrand dark:text-mintbrand">Syor Strategi Pedagogi Terbaik</div>
        <h4 class="font-display font-extrabold text-base text-navy dark:text-white mt-0.5">${escapeHtml(methodTitle)}</h4>
        <p class="text-xs text-slate-600 dark:text-slate-300 mt-1">Disesuaikan untuk <strong>${escapeHtml(ctx.tingkatan)}</strong> • <strong>${escapeHtml(ctx.primary.skillLabel)}</strong> (SP ${escapeHtml(sp || '-')}) • Tempoh ${ctx.tempoh} minit.</p>
      </div>

      <div class="space-y-2">
        <div class="text-xs font-bold text-navy dark:text-white">Cadangan Aktiviti PAK21 Paling Sesuai:</div>
        <div class="flex flex-wrap gap-2">
          ${pak21List.map(p => `<span class="px-3 py-1 rounded-full text-xs font-bold bg-tealbrand/15 text-tealbrand dark:text-mintbrand border border-tealbrand/30">✨ ${escapeHtml(p)}</span>`).join('')}
        </div>
      </div>

      <div class="p-3.5 rounded-xl bg-white dark:bg-navy-800 border border-slate-200 dark:border-slate-700 space-y-2">
        <div class="text-xs font-bold text-navy dark:text-white">Panduan Pelaksanaan Berimpak Tinggi:</div>
        <ul class="list-disc pl-5 text-xs text-slate-700 dark:text-slate-200 space-y-1.5">
          ${tips.map(t => `<li>${escapeHtml(t)}</li>`).join('')}
        </ul>
      </div>

      <div class="flex flex-wrap gap-2">
        <button type="button" onclick="if(typeof cycleDaily5P1RVariation==='function') cycleDaily5P1RVariation(); renderAISuiteWorkspace();" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-tealbrand hover:bg-tealbrand-600 text-white shadow-sm">
          🔄 Tukar Variasi Aktiviti 5P1R RPH
        </button>
        <button type="button" onclick="closeAISuiteModal(); if(typeof togglePAK21PickerModal==='function') togglePAK21PickerModal(true);" class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-navy hover:bg-navy-700 text-white shadow-sm">
          ✨ Buka Bank Aktiviti PAK21
        </button>
      </div>
    </div>
  `;
}

// ----------------------------------------------------------------------------
// 2. AI RPH AUDITOR
// ----------------------------------------------------------------------------
function buildAIAuditorView(ctx) {
  const bbmCount = (typeof getCheckedValues === 'function') ? getCheckedValues('bbm-checkbox').length : 0;
  const emkCount = (typeof getCheckedValues === 'function') ? getCheckedValues('emk-checkbox').length : 0;
  const kbatCount = (typeof getCheckedValues === 'function') ? getCheckedValues('kbat-checkbox').length : 0;
  const pentCount = (typeof getCheckedValues === 'function') ? getCheckedValues('pentaksiran-checkbox').length : 0;

  const hasPelajarWord = /\bpelajar\b/i.test(ctx.aktivitiText + ' ' + ctx.objektifText);
  const hasGuruLead = /^guru\s/im.test(ctx.aktivitiText);

  const checks = [
    { ok: ctx.pairs.length >= 1, pts: 20, label: 'SK & SP dipilih dan selaras dengan kurikulum', fix: 'Pilih sekurang-kurangnya 1 SK & SP pada panel kiri.' },
    { ok: ctx.tajuk.length >= 4 && !/masukkan tajuk/i.test(ctx.tajuk), pts: 15, label: 'Tajuk / Fokus Pelajaran jelas & spesifik', fix: 'Isi Tajuk pelajaran atau pilih halaman Buku Teks/KOMSAS.' },
    { ok: ctx.objektifText.length > 20, pts: 15, label: 'Objektif Pembelajaran (SMART) terisi', fix: 'Tekan "Jana RPH Pintar" untuk menjana objektif.' },
    { ok: ctx.aktivitiText.includes('Pelibatan') && ctx.aktivitiText.includes('Rumusan'), pts: 20, label: '6 Fasa Pedagogi 5P1R (5E HIKMAH + Rumusan) lengkap', fix: 'Tekan "Jana RPH Pintar" untuk melengkapkan 6 fasa PdPc.' },
    { ok: bbmCount > 0 && emkCount > 0 && kbatCount > 0 && pentCount > 0, pts: 15, label: 'Elemen BBM, EMK, KBAT & Pentaksiran Formatif lengkap', fix: 'Tanda sekurang-kurangnya 1 item bagi setiap senarai semak.' },
    { ok: !hasPelajarWord && !hasGuruLead, pts: 15, label: 'Gaya bahasa berpusatkan murid ("Murid...", bukan "pelajar" / "Guru...")', fix: 'Gunakan AI Language Checker untuk memurnikan ayat secara automatik.' }
  ];

  const score = checks.reduce((s, c) => s + (c.ok ? c.pts : 0), 0);
  const badgeCls = score >= 85 ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : (score >= 60 ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-rose-100 text-rose-800 border-rose-300');

  return `
    <div class="space-y-4">
      <div class="p-4 rounded-xl bg-white dark:bg-navy-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-4">
        <div>
          <div class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Skor Audit Kualiti RPH</div>
          <div class="text-xs text-slate-600 dark:text-slate-300 mt-0.5">Semakan automatik piawaian DSKP / KP2027 &amp; 5E HIKMAH MRSM</div>
        </div>
        <div class="px-4 py-2 rounded-2xl border text-2xl font-display font-extrabold ${badgeCls}">${score}%</div>
      </div>

      <div class="space-y-2">
        ${checks.map(c => `
          <div class="p-3 rounded-xl border ${c.ok ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800' : 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800'} flex items-start gap-2.5">
            <span class="text-sm leading-none mt-0.5">${c.ok ? '✅' : '⚠️'}</span>
            <div class="text-xs">
              <div class="font-bold text-navy dark:text-white">${escapeHtml(c.label)} <span class="text-[10px] font-semibold text-slate-500">(${c.pts} markah)</span></div>
              ${!c.ok ? `<div class="text-[11px] text-amber-800 dark:text-amber-300 mt-0.5">Cadangan: ${escapeHtml(c.fix)}</div>` : ''}
            </div>
          </div>
        `).join('')}
      </div>

      <div class="text-[11px] text-slate-500 dark:text-slate-400">
        Status Refleksi: ${ctx.refleksiText.trim() ? '<strong class="text-emerald-700">Sudah diisi</strong>' : '<strong class="text-amber-700">Kosong (diisi selepas PdPc tamat — boleh guna AI Reflection)</strong>'}.
      </div>
    </div>
  `;
}

// ----------------------------------------------------------------------------
// 3. AI DIFFERENTIATION
// ----------------------------------------------------------------------------
function buildAIDifferentiationData(ctx) {
  const tpLow = ctx.isKP2027 ? 'TP 1–2 (Aras Sokongan)' : 'TP 1–3 (Aras Pemulihan / Sokongan)';
  const tpMid = ctx.isKP2027 ? 'TP 3 (Aras Sederhana)' : 'TP 4 (Aras Sederhana)';
  const tpHigh = ctx.isKP2027 ? 'TP 3–4 (Aras Pengayaan)' : 'TP 5–6 (Aras Cemerlang / Pengayaan)';
  return [
    { tier: tpLow, text: `Murid dalam kumpulan sokongan melengkapkan tugasan berpandu berkaitan "${ctx.tajuk}" menggunakan templat rangka isi dan senarai kosa kata bantuan yang disediakan.` },
    { tier: tpMid, text: `Murid dalam kumpulan sederhana menganalisis sekurang-kurangnya 2–3 isi utama berkaitan "${ctx.tajuk}" serta membina huraian ringkas menggunakan penanda wacana yang tepat.` },
    { tier: tpHigh, text: `Murid dalam kumpulan pengayaan menghasilkan huraian matang berunsur KBAT, menyisipkan ungkapan menarik/peribahasa tepat, dan membentangkan rumusan kritis kepada kelas.` }
  ];
}

function buildAIDifferentiationView(ctx) {
  const tiers = buildAIDifferentiationData(ctx);
  return `
    <div class="space-y-4">
      <div class="p-3.5 rounded-xl bg-tealbrand/10 border border-tealbrand/25 text-xs text-navy dark:text-slate-200">
        <strong>Pembezaan Terbeza (Differentiated Instruction)</strong> untuk tajuk <strong>${escapeHtml(ctx.tajuk)}</strong> (${escapeHtml(ctx.tingkatan)}):
      </div>
      <div class="space-y-2.5">
        ${tiers.map(t => `
          <div class="p-3 rounded-xl bg-white dark:bg-navy-800 border border-slate-200 dark:border-slate-700">
            <div class="text-[11px] font-extrabold text-tealbrand dark:text-mintbrand uppercase tracking-wide">${escapeHtml(t.tier)}</div>
            <p class="text-xs text-slate-700 dark:text-slate-200 mt-1 leading-relaxed">${escapeHtml(t.text)}</p>
          </div>
        `).join('')}
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" onclick="applyAIDifferentiationToRPH()" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-tealbrand hover:bg-tealbrand-600 text-white shadow-sm">
          ➕ Sisip ke Fasa 4 (Pengembangan) RPH
        </button>
        <button type="button" onclick="copyAITextToClipboard(buildAIDifferentiationData(getCurrentRPHContextForAI()).map(x=>x.tier+': '+x.text).join('\\n'))" class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-navy-800 border border-slate-200 dark:border-slate-700">
          📋 Salin Semua Aras
        </button>
      </div>
    </div>
  `;
}

function applyAIDifferentiationToRPH() {
  const tbody = document.getElementById('doc-aktiviti-body');
  if (!tbody) return;
  const rows = tbody.querySelectorAll('tr');
  const row4 = rows[3];
  const cell = row4?.querySelectorAll('td')[1];
  if (!cell) {
    if (typeof showToast === 'function') showToast('Sila jana RPH terlebih dahulu.', 'error');
    return;
  }
  const ctx = getCurrentRPHContextForAI();
  const tiers = buildAIDifferentiationData(ctx);
  const addHtml = tiers.map(t => `<br>• <strong>Pembezaan (${escapeHtml(t.tier)}):</strong> ${escapeHtml(t.text)}`).join('');
  cell.innerHTML += addHtml;
  if (typeof showToast === 'function') showToast('Tugasan pembezaan 3 aras berjaya disisip ke Fasa 4 (Pengembangan)!');
}

// ----------------------------------------------------------------------------
// 4. AI TIME OPTIMIZER
// ----------------------------------------------------------------------------
function buildAITimeOptimizerView(ctx) {
  const t = ctx.tempoh;
  const presets = t === 90
    ? [
        { id: 'balanced', name: 'Seimbang 5P1R (90m)', mins: [10, 20, 15, 25, 15, 5] },
        { id: 'explore',  name: 'Fokus Penerokaan & PAK21 (90m)', mins: [10, 25, 15, 25, 10, 5] },
        { id: 'writing',  name: 'Fokus Penulisan / Latihan Berfokus (90m)', mins: [5, 15, 15, 35, 15, 5] }
      ]
    : [
        { id: 'balanced', name: 'Seimbang 5P1R (60m)', mins: [5, 15, 10, 15, 10, 5] },
        { id: 'explore',  name: 'Fokus Penerokaan & PAK21 (60m)', mins: [5, 20, 10, 15, 5, 5] },
        { id: 'writing',  name: 'Fokus Penulisan / Latihan Berfokus (60m)', mins: [5, 10, 10, 20, 10, 5] }
      ];
  const phaseNames = ['1. Pelibatan', '2. Penerokaan', '3. Penerangan', '4. Pengembangan', '5. Penilaian', '6. Rumusan'];

  return `
    <div class="space-y-4">
      <div class="p-3.5 rounded-xl bg-navy/5 dark:bg-navy-800 border border-slate-200 dark:border-slate-700 text-xs">
        Tempoh kelas semasa: <strong>${t} Minit</strong>. Pilih pelan agihan masa paling optimum mengikut objektif PdPc hari ini:
      </div>
      <div class="space-y-2.5">
        ${presets.map(p => `
          <div class="p-3 rounded-xl bg-white dark:bg-navy-800 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <div class="text-xs font-bold text-navy dark:text-white">${escapeHtml(p.name)}</div>
              <div class="text-[11px] text-slate-600 dark:text-slate-300 mt-1 flex flex-wrap gap-1.5">
                ${p.mins.map((m, i) => `<span class="px-2 py-0.5 rounded bg-slate-100 dark:bg-navy-900 font-semibold">${phaseNames[i]}: <strong>${m}m</strong></span>`).join('')}
              </div>
            </div>
            <button type="button" onclick="applyAITimePreset([${p.mins.join(',')}])" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-tealbrand hover:bg-tealbrand-600 text-white shrink-0">
              ⚡ Terap Masa
            </button>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function applyAITimePreset(minsArr) {
  const tbody = document.getElementById('doc-aktiviti-body');
  if (!tbody) return;
  const rows = tbody.querySelectorAll('tr');
  if (rows.length < 6) {
    if (typeof showToast === 'function') showToast('Sila jana RPH 6 Fasa terlebih dahulu.', 'error');
    return;
  }
  const names = ['1. Pelibatan', '2. Penerokaan', '3. Penerangan', '4. Pengembangan', '5. Penilaian', '6. Rumusan'];
  rows.forEach((tr, i) => {
    const firstTd = tr.querySelector('td');
    if (firstTd && minsArr[i]) {
      firstTd.innerHTML = `${names[i]}<br><span class="font-normal text-slate-500">(${minsArr[i]} Minit)</span>`;
    }
  });
  if (typeof showToast === 'function') showToast(`Agihan masa (${minsArr.reduce((a, b) => a + b, 0)} minit) dikemas kini dalam RPH!`);
}

// ----------------------------------------------------------------------------
// 5. AI ASSESSMENT GENERATOR
// ----------------------------------------------------------------------------
function buildAIAssessmentItems(ctx) {
  const sp = ctx.primary.spCode || 'SP';
  return [
    `Soalan 1 (Pemahaman/Konsep — ${sp}): Nyatakan dua idea atau konsep utama yang berkaitan dengan "${ctx.tajuk}".`,
    `Soalan 2 (Aplikasi/Analisis KBAT): Jelaskan kesan atau kepentingan "${ctx.tajuk}" terhadap masyarakat dengan mengemukakan contoh yang relevan.`,
    `Tiket Keluar (Exit Ticket — 3 Minit): Tulis satu perkara baharu yang dikuasai hari ini dan satu persoalan yang masih memerlukan bimbingan guru.`
  ];
}

function buildAIAssessmentView(ctx) {
  const items = buildAIAssessmentItems(ctx);
  return `
    <div class="space-y-4">
      <div class="p-3.5 rounded-xl bg-tealbrand/10 border border-tealbrand/25 text-xs text-navy dark:text-slate-200">
        Cadangan item <strong>Pentaksiran Formatif / PBD &amp; Exit Ticket</strong> untuk <strong>${escapeHtml(ctx.tajuk)}</strong> (SP ${escapeHtml(ctx.primary.spCode || '-')}):
      </div>
      <ol class="list-decimal pl-5 space-y-2 text-xs text-slate-700 dark:text-slate-200 bg-white dark:bg-navy-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
        ${items.map(it => `<li>${escapeHtml(it)}</li>`).join('')}
      </ol>
      <div class="flex flex-wrap gap-2">
        <button type="button" onclick="applyAIAssessmentToRPH()" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-tealbrand hover:bg-tealbrand-600 text-white shadow-sm">
          ➕ Sisip ke Fasa 5 (Penilaian) RPH
        </button>
        <button type="button" onclick="copyAITextToClipboard(buildAIAssessmentItems(getCurrentRPHContextForAI()).join('\\n'))" class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-navy-800 border border-slate-200 dark:border-slate-700">
          📋 Salin Soalan
        </button>
      </div>
    </div>
  `;
}

function applyAIAssessmentToRPH() {
  const tbody = document.getElementById('doc-aktiviti-body');
  if (!tbody) return;
  const rows = tbody.querySelectorAll('tr');
  const row5 = rows[4];
  const cell = row5?.querySelectorAll('td')[1];
  if (!cell) {
    if (typeof showToast === 'function') showToast('Sila jana RPH terlebih dahulu.', 'error');
    return;
  }
  const items = buildAIAssessmentItems(getCurrentRPHContextForAI());
  cell.innerHTML += items.map(it => `<br>• <strong>Pentaksiran AI:</strong> ${escapeHtml(it)}`).join('');
  if (typeof showToast === 'function') showToast('Item pentaksiran formatif berjaya disisip ke Fasa 5 (Penilaian)!');
}

// ----------------------------------------------------------------------------
// 6. AI REFLECTION
// ----------------------------------------------------------------------------
function buildAIReflectionView(ctx) {
  const master = Math.max(0, ctx.hadir - 2);
  const notMaster = Math.max(0, ctx.hadir - master);
  return `
    <div class="space-y-4">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div>
          <label class="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Murid Hadir</label>
          <input type="number" id="ai-ref-hadir" value="${ctx.hadir}" min="1" max="60" oninput="previewAIReflection()" class="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-800 px-3 py-1.5 text-xs font-bold" />
        </div>
        <div>
          <label class="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Bil. Menguasai</label>
          <input type="number" id="ai-ref-ok" value="${master}" min="0" max="60" oninput="previewAIReflection()" class="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-800 px-3 py-1.5 text-xs font-bold" />
        </div>
        <div>
          <label class="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Belum Menguasai</label>
          <input type="number" id="ai-ref-fail" value="${notMaster}" min="0" max="60" oninput="previewAIReflection()" class="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-800 px-3 py-1.5 text-xs font-bold" />
        </div>
      </div>
      <div>
        <label class="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Draf Refleksi PdPc (Boleh Disunting)</label>
        <textarea id="ai-ref-output" rows="4" class="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-800 p-3 text-xs leading-relaxed">${escapeHtml(generateAIReflectionText(ctx.hadir, master, notMaster, ctx))}</textarea>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" onclick="applyAIReflectionToRPH()" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-tealbrand hover:bg-tealbrand-600 text-white shadow-sm">
          ✍️ Sisip ke Ruangan Refleksi RPH
        </button>
        <button type="button" onclick="copyAITextToClipboard(document.getElementById('ai-ref-output')?.value || '')" class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-navy-800 border border-slate-200 dark:border-slate-700">
          📋 Salin Refleksi
        </button>
      </div>
    </div>
  `;
}

function generateAIReflectionText(hadir, ok, fail, ctx) {
  const sp = ctx.primary.spCode ? `SP ${ctx.primary.spCode}` : 'objektif pembelajaran';
  if (fail <= 0) {
    return `${ok}/${hadir} orang murid berjaya menguasai ${sp} bagi tajuk "${ctx.tajuk}" dan telah mencapai tahap penguasaan yang ditetapkan. Aktiviti pengayaan lanjutan diberikan sebagai pengukuhan kendiri.`;
  }
  return `${ok}/${hadir} orang murid berjaya menguasai ${sp} bagi tajuk "${ctx.tajuk}" dengan baik. Seramai ${fail} orang murid belum menguasai sepenuhnya dan akan diberikan bimbingan berfokus serta latihan pemulihan terancang pada sesi PdPc berikutnya.`;
}

function previewAIReflection() {
  const hadir = parseInt(document.getElementById('ai-ref-hadir')?.value, 10) || 1;
  const ok = parseInt(document.getElementById('ai-ref-ok')?.value, 10) || 0;
  const fail = parseInt(document.getElementById('ai-ref-fail')?.value, 10) || 0;
  const out = document.getElementById('ai-ref-output');
  if (out) out.value = generateAIReflectionText(hadir, ok, fail, getCurrentRPHContextForAI());
}

function applyAIReflectionToRPH() {
  const text = document.getElementById('ai-ref-output')?.value.trim();
  const target = document.getElementById('doc-refleksi');
  if (!text || !target) return;
  target.textContent = text;
  if (typeof showToast === 'function') showToast('Refleksi PdPc berjaya disisip ke dokumen RPH!');
}

// ----------------------------------------------------------------------------
// 7. AI INTERVENTION
// ----------------------------------------------------------------------------
function buildAIInterventionPayload(ctx) {
  const sp = ctx.primary.spCode || '';
  let kategori = 'Pemulihan / Bimbingan Berfokus';
  let isu = `Murid masih keliru mengaplikasikan kehendak SP ${sp} bagi tajuk "${ctx.tajuk}".`;
  let strategi = `Sesi bimbingan berfokus 15 minit menggunakan contoh berpandu langkah demi langkah, peta pemikiran ringkas, dan semakan rakan sebaya.`;

  if (/^3\./.test(sp)) {
    kategori = 'Klinik Karangan & Rumusan';
    isu = `Huraian isi bagi tajuk "${ctx.tajuk}" kurang matang dan terdapat kesilapan struktur ayat.`;
    strategi = `Klinik penulisan berstruktur (teknik I-H-C-U) berserta senarai penanda wacana dan kosa kata berimpak tinggi.`;
  } else if (/^5\./.test(sp)) {
    kategori = 'Pemulihan / Bimbingan Berfokus';
    isu = `Murid melakukan kesilapan penggunaan imbuhan, kata tugas, atau struktur ayat dalam latihan tatabahasa.`;
    strategi = `Latih tubi berfokus 10 soalan penyuntingan ayat secara ansur maju dengan kad rumus tatabahasa DBP.`;
  }
  return { kategori, isu, strategi };
}

function buildAIInterventionView(ctx) {
  const p = buildAIInterventionPayload(ctx);
  return `
    <div class="space-y-4">
      <div class="p-3.5 rounded-xl bg-amber-50/80 dark:bg-navy-800 border border-amber-200 dark:border-slate-700 space-y-2 text-xs">
        <div><span class="font-bold text-navy dark:text-mintbrand">Kategori Disyorkan:</span> ${escapeHtml(p.kategori)}</div>
        <div><span class="font-bold text-navy dark:text-mintbrand">Diagnosis Isu Murid:</span> ${escapeHtml(p.isu)}</div>
        <div><span class="font-bold text-navy dark:text-mintbrand">Strategi Intervensi:</span> ${escapeHtml(p.strategi)}</div>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" onclick="sendAIInterventionToModule()" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-navy hover:bg-navy-700 text-white shadow-sm">
          🛡️ Hantar Terus ke Tab Intervensi
        </button>
        <button type="button" onclick="copyAITextToClipboard('Isu: ${escapeHtml(p.isu)}\\nStrategi: ${escapeHtml(p.strategi)}')" class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-navy-800 border border-slate-200 dark:border-slate-700">
          📋 Salin Pelan Intervensi
        </button>
      </div>
    </div>
  `;
}

function sendAIInterventionToModule() {
  const ctx = getCurrentRPHContextForAI();
  const p = buildAIInterventionPayload(ctx);
  const katEl = document.getElementById('int-kategori');
  const isuEl = document.getElementById('int-isu');
  const stratEl = document.getElementById('int-strategi');
  if (katEl) katEl.value = p.kategori;
  if (isuEl) isuEl.value = p.isu;
  if (stratEl) stratEl.value = p.strategi;
  closeAISuiteModal();
  if (typeof switchView === 'function') switchView('intervensi');
  if (typeof showToast === 'function') showToast('Cadangan AI dimasukkan ke borang Intervensi — sila tambah nama murid.');
}

// ----------------------------------------------------------------------------
// 8. AI LANGUAGE CHECKER
// ----------------------------------------------------------------------------
const AI_MALAY_CHECKS = [
  { re: /\bpelajar\b/gi, wrong: 'pelajar', right: 'murid', note: 'Gunakan istilah "murid" mengikut ketetapan PdPc.' },
  { re: /\bmengenalpasti\b/gi, wrong: 'mengenalpasti', right: 'mengenal pasti', note: 'Kata majmuk mantap/terpisah: ejaan DBP ialah "mengenal pasti".' },
  { re: /\bdi kalangan\b/gi, wrong: 'di kalangan', right: 'dalam kalangan', note: 'Kata sendi nama tepat ialah "dalam kalangan".' },
  { re: /\bkerjasama\b/gi, wrong: null, right: null, note: '' },
  { re: /\badalah merupakan\b/gi, wrong: 'adalah merupakan', right: 'merupakan', note: 'Elakkan lewah bahasa "adalah merupakan".' },
  { re: /\bdi antara\b(?=\s+(?:faktor|punca|langkah|kesan|cara))/gi, wrong: 'di antara', right: 'antara', note: 'Gunakan "antara" bagi bukan tempat/arah.' }
].filter(r => r.wrong);

function buildAILanguageCheckerView(ctx) {
  const combined = `${ctx.tajuk}\n${ctx.objektifText}\n${ctx.aktivitiText}\n${ctx.refleksiText}`;
  const findings = [];
  AI_MALAY_CHECKS.forEach(rule => {
    const m = combined.match(rule.re);
    if (m && m.length) findings.push({ ...rule, count: m.length });
  });
  const guruLines = (ctx.aktivitiText.match(/^•?\s*Guru\s+[^\n]+/gm) || []).length;

  return `
    <div class="space-y-4">
      <div class="p-3.5 rounded-xl ${findings.length === 0 && guruLines === 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'} border text-xs">
        ${findings.length === 0 && guruLines === 0
          ? '✅ <strong>Cemerlang!</strong> Tiada kesilapan ejaan lazim DBP, kata "pelajar", atau ayat bermula dengan "Guru..." dikesan dalam dokumen RPH anda.'
          : `⚠️ Dikesan <strong>${findings.length + (guruLines > 0 ? 1 : 0)}</strong> perkara bahasa untuk dimurnikan.`
        }
      </div>
      ${findings.length > 0 ? `
        <div class="space-y-2">
          ${findings.map(f => `
            <div class="p-2.5 rounded-xl bg-white dark:bg-navy-800 border border-slate-200 dark:border-slate-700 text-xs">
              <span class="font-bold text-rose-600">"${escapeHtml(f.wrong)}"</span> → <span class="font-bold text-emerald-700">"${escapeHtml(f.right)}"</span> (${f.count}x)
              <div class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(f.note)}</div>
            </div>
          `).join('')}
        </div>
        <button type="button" onclick="autoFixAILanguageInDoc()" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-tealbrand hover:bg-tealbrand-600 text-white shadow-sm">
          ✨ Baiki Automatik dalam Dokumen RPH
        </button>
      ` : ''}
    </div>
  `;
}

function autoFixAILanguageInDoc() {
  ['doc-tajuk', 'doc-objektif', 'doc-aktiviti-body', 'doc-refleksi'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    let html = el.innerHTML;
    AI_MALAY_CHECKS.forEach(rule => {
      html = html.replace(rule.re, rule.right);
    });
    el.innerHTML = html;
  });
  renderAISuiteWorkspace();
  if (typeof showToast === 'function') showToast('Ejaan & istilah Bahasa Melayu berjaya dimurnikan dalam dokumen!');
}

// ----------------------------------------------------------------------------
// 9. AI RESOURCE GENERATOR
// ----------------------------------------------------------------------------
function buildAIResourceText(ctx) {
  const sp = ctx.primary.spCode || '-';
  const btLine = ctx.bukuTeks ? `Rujukan Buku Teks: ${ctx.bukuTeks.tingkatan} m/s ${ctx.bukuTeks.msLabel || ctx.bukuTeks.ms}` : 'Bahan Rujukan: DSKP / Nota Guru';
  return [
    `LEMBARAN KERJA RINGKAS BAHASA MELAYU (${ctx.tingkatan.toUpperCase()})`,
    `Tema: ${ctx.tema} | Tajuk: ${ctx.tajuk}`,
    `Fokus SP: ${sp} | ${btLine}`,
    ``,
    `ARAHAN TUGASAN MURID:`,
    `1. Teliti bahan rangsangan berkaitan "${ctx.tajuk}" secara berpasangan.`,
    `2. Senaraikan 3 isi penting berserta huraian dan contoh yang relevan.`,
    `3. Bina 2 ayat gramatis menggunakan kosa kata/ungkapan menarik bertemakan "${ctx.tema}".`,
    `4. Bentangkan hasil kerja kumpulan dalam sesi perkongsian kelas.`
  ].join('\n');
}

function buildAIResourceGeneratorView(ctx) {
  const content = buildAIResourceText(ctx);
  return `
    <div class="space-y-4">
      <div class="text-xs font-bold text-navy dark:text-white">Draf Lembaran Kerja &amp; Bahan Edaran Murid:</div>
      <textarea id="ai-res-output" rows="9" class="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-800 p-3 text-xs font-mono leading-relaxed">${escapeHtml(content)}</textarea>
      <button type="button" onclick="copyAITextToClipboard(document.getElementById('ai-res-output')?.value || '', 'Lembaran kerja AI berjaya disalin!')" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-tealbrand hover:bg-tealbrand-600 text-white shadow-sm">
        📋 Salin Lembaran Kerja
      </button>
    </div>
  `;
}

// ----------------------------------------------------------------------------
// 10. AI CURRICULUM ASSISTANT
// ----------------------------------------------------------------------------
function buildAICurriculumAssistantView(ctx) {
  return `
    <div class="space-y-3">
      <div>
        <label class="block text-xs font-bold text-navy dark:text-white mb-1">Cari Standard Kandungan, SP, Buku Teks atau KOMSAS (${escapeHtml(ctx.tingkatan)})</label>
        <input type="text" id="ai-curr-search" oninput="runAICurriculumSearch(this.value)" placeholder="Taip kata kunci cth: karangan, pantun, 2.2.1, syair, tatabahasa..." class="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-800 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-tealbrand" />
      </div>
      <div id="ai-curr-results" class="max-h-72 overflow-y-auto space-y-2 pr-1">
        ${renderAICurriculumMatches(ctx.tingkatan, '')}
      </div>
    </div>
  `;
}

function renderAICurriculumMatches(tingkatan, query) {
  const q = String(query || '').toLowerCase().trim();
  const formData = (typeof CURRICULUM_DB !== 'undefined') ? CURRICULUM_DB[tingkatan] : null;
  if (!formData) return '';

  const matches = [];
  Object.entries(formData.skills || {}).forEach(([skillKey, skillObj]) => {
    (skillObj.groups || []).forEach(g => {
      (g.sp || []).forEach(sp => {
        const hay = `${skillObj.label} ${g.skCode} ${g.skDesc} ${sp.code} ${sp.desc}`.toLowerCase();
        if (!q || hay.includes(q)) {
          matches.push({ skillKey, skillLabel: skillObj.label, skCode: g.skCode, spCode: sp.code, spDesc: sp.desc });
        }
      });
    });
  });

  if (matches.length === 0) {
    return `<div class="text-xs text-slate-400 py-6 text-center">Tiada padanan ditemui bagi "${escapeHtml(query)}" dalam ${escapeHtml(tingkatan)}.</div>`;
  }

  return matches.slice(0, 18).map(m => `
    <div class="p-2.5 rounded-xl bg-white dark:bg-navy-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
      <div class="min-w-0">
        <div class="text-[11px] font-bold text-navy dark:text-mintbrand">${escapeHtml(m.skillLabel)} • SP ${escapeHtml(m.spCode)}</div>
        <div class="text-[11px] text-slate-600 dark:text-slate-300 leading-snug mt-0.5">${escapeHtml(m.spDesc)}</div>
      </div>
      <button type="button" onclick="applyAICurriculumChoice('${escapeHtml(tingkatan)}', '${escapeHtml(m.skillKey)}', '${escapeHtml(m.skCode)}', '${escapeHtml(m.spCode)}')" class="px-2.5 py-1.5 rounded-lg text-[10px] font-bold bg-tealbrand hover:bg-tealbrand-600 text-white shrink-0">
        ⚡ Terap
      </button>
    </div>
  `).join('');
}

function runAICurriculumSearch(q) {
  const tingkatan = document.getElementById('input-tingkatan')?.value || 'Tingkatan 4';
  const box = document.getElementById('ai-curr-results');
  if (box) box.innerHTML = renderAICurriculumMatches(tingkatan, q);
}

function applyAICurriculumChoice(tingkatan, skillKey, skCode, spCode) {
  const skillEl = document.getElementById('input-kemahiran');
  if (skillEl) skillEl.value = skillKey;
  if (typeof populateSKAndSPForSlot === 'function') {
    populateSKAndSPForSlot(1, tingkatan, skillKey, skCode, spCode);
  }
  if (typeof updateSKSPPreviewsAndBadge === 'function') updateSKSPPreviewsAndBadge();
  if (typeof generateRPH === 'function') generateRPH(true);
  renderAISuiteWorkspace();
  if (typeof showToast === 'function') showToast(`SP ${spCode} berjaya diterapkan ke RPH Harian!`);
}
