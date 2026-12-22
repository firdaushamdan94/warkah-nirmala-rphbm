// ============================================================================
// PENJANA SLIDE KREATIF BAHAN PdP (DIOLAH DARIPADA BUKU TEKS) — WARKAH NIRMALA
// Slaid 1: Tajuk | Slaid 2: SK, SP & Objektif | Slaid 3+: Bahan Buku Teks Kreatif
// ============================================================================

let activeSlideDeck = [];
let activeSlideIndex = 0;
let activeSlideTheme = 'navy_teal';

const SLIDE_THEMES = {
  navy_teal: {
    name: 'Warkah Nirmala (Navy & Teal)',
    bg: 'linear-gradient(135deg, #0A2540 0%, #0E4D64 60%, #169E92 100%)',
    cardBg: '#FFFFFF',
    accent: '#0E7490',
    titleColor: '#0A2540',
    badgeBg: 'rgba(22, 158, 146, 0.14)',
    badgeText: '#0F766E'
  },
  cream_gold: {
    name: 'Klasik Kertas Krim & Emas',
    bg: 'linear-gradient(135deg, #3B2F2F 0%, #6B4F35 65%, #B08948 100%)',
    cardBg: '#FFFDF7',
    accent: '#9A6B26',
    titleColor: '#2D241E',
    badgeBg: 'rgba(176, 137, 72, 0.16)',
    badgeText: '#7C5318'
  },
  emerald_modern: {
    name: 'Zamrud Moden (PAK-21)',
    bg: 'linear-gradient(135deg, #064E3B 0%, #047857 60%, #10B981 100%)',
    cardBg: '#FFFFFF',
    accent: '#047857',
    titleColor: '#064E3B',
    badgeBg: 'rgba(16, 185, 129, 0.15)',
    badgeText: '#065F46'
  },
  indigo_coral: {
    name: 'Akademik MRSM (Indigo & Koral)',
    bg: 'linear-gradient(135deg, #1E1B4B 0%, #3730A3 60%, #E11D48 100%)',
    cardBg: '#FFFFFF',
    accent: '#4338CA',
    titleColor: '#1E1B4B',
    badgeBg: 'rgba(67, 56, 202, 0.12)',
    badgeText: '#3730A3'
  }
};

function getSlideRphContext() {
  const tingkatan = document.getElementById('input-tingkatan')?.value || 'Tingkatan 4';
  const tema = document.getElementById('input-tema')?.value || 'Tema Kurikulum Bahasa Melayu';
  const tajuk = document.getElementById('input-tajuk')?.value.trim() || 'Tajuk Pelajaran Bahasa Melayu';
  const guru = document.getElementById('input-guru')?.value.trim() || 'Guru Bahasa Melayu';
  const kelas = document.getElementById('input-kelas')?.value.trim() || '';
  const pairs = (typeof getSelectedSKSPPairs === 'function') ? getSelectedSKSPPairs() : [];
  const skList = pairs.map(p => `${p.skCode} — ${p.skDesc}`);
  const spList = pairs.map(p => `${p.spCode} — ${p.spDesc}`);
  const objText = document.getElementById('doc-objektif')?.innerText.trim() || 'Murid dapat menguasai kemahiran bahasa mengikut SP yang ditetapkan.';

  // Ambil rujukan buku teks aktif atau cari padanan terbaik daripada BUKU_TEKS_DB
  let bukuTeks = (window._activeBukuTeksPage && window._activeBukuTeksPage.tingkatan === tingkatan)
    ? window._activeBukuTeksPage
    : null;

  if (!bukuTeks && typeof window.BUKU_TEKS_DB === 'object' && window.BUKU_TEKS_DB?.[tingkatan]) {
    const entries = Object.values(window.BUKU_TEKS_DB[tingkatan]);
    const targetSp = pairs[0]?.spCode || '';
    const tajukLow = tajuk.toLowerCase();
    const temaLow = tema.toLowerCase();

    const matched = entries.find(e => e.tajuk && tajukLow.includes(e.tajuk.toLowerCase()))
      || entries.find(e => targetSp && Array.isArray(e.sp) && e.sp.includes(targetSp))
      || entries.find(e => e.tema && (temaLow.includes(e.tema.toLowerCase()) || e.tema.toLowerCase().includes(temaLow)))
      || entries[1] || entries[0];

    if (matched) {
      bukuTeks = {
        ms: matched.ms,
        msLabel: String(matched.ms),
        tingkatan,
        tajuk: matched.tajuk || tajuk,
        tema: matched.tema || tema,
        sp: matched.sp || [],
        isi: matched.isi || ''
      };
    }
  }

  return { tingkatan, tema, tajuk, guru, kelas, pairs, skList, spList, objText, bukuTeks };
}

function splitTextbookSegments(isiText) {
  const clean = String(isiText || '').replace(/\[m\/s\s*\d+\]\s*/gi, '').replace(/\s+/g, ' ').trim();
  if (!clean) return { questions: [], facts: [], tasks: [] };

  const sentences = clean
    .split(/(?<=[.?!])\s+|\s*\|\s*|\s*\d+\.\s+/)
    .map(s => s.trim())
    .filter(s => s.length > 8);

  const questions = sentences.filter(s => /\?$/.test(s) || /^(apakah|bagaimanakah|mengapakah|siapakah|adakah|jelaskan|nyatakan)/i.test(s));
  const tasks = sentences.filter(s => /^(baca|dengar|tulis|bina|senaraikan|kenal pasti|bincang|berbual|hasilkan|persembahkan|deklamasikan|lafazkan|cari|analisis|lengkapkan|teliti)/i.test(s));
  const facts = sentences.filter(s => !questions.includes(s) && !tasks.includes(s));

  return {
    questions: questions.slice(0, 3),
    facts: (facts.length ? facts : sentences).slice(0, 4),
    tasks: (tasks.length ? tasks : sentences).slice(0, 4)
  };
}

function getKaranganFormulaSlides(ctx) {
  const isLower = /Tingkatan [123]\b/.test(ctx.tingkatan);
  const bahanNote = isLower
    ? 'Disesuaikan untuk Menengah Rendah (T1–T3): gunakan bahan rangsangan buku teks/petikan pendek (120–200 patah perkataan).'
    : 'Format SPM Kertas 1 (T4–T5): Bahagian A (150–200 pp, 4 perenggan) & Bahagian B (350–500 pp, 5 perenggan).';

  return [
    {
      tag: 'TEKNIK MENJAWAB KARANGAN • PENDAHULUAN',
      title: 'Rumus Pendahuluan: JETUHUP',
      subtitle: bahanNote,
      points: [
        'JE — Jenis Pendahuluan: Definisi / Pendapat Tokoh / Peribahasa.',
        'TU — Tuduhan / Isu Semasa: Nyatakan isu utama dalam era modenisasi/globalisasi.',
        'HU — Huraian Tema: Jelaskan sebab atau kepentingan isu ("Hal ini dikatakan demikian kerana...").',
        'P — Persoalan: Akhiri dengan ayat tanya berfokus soalan ("Persoalannya, apakah...?").'
      ],
      tip: 'Kerangka pantas: "Pada era modenisasi... Hal ini dikatakan demikian kerana... Persoalannya, apakah...?"'
    },
    {
      tag: 'TEKNIK MENJAWAB KARANGAN • PERENGGAN ISI',
      title: 'Rumus Perenggan Isi: TOHUCOKEP',
      subtitle: `Aplikasi penulisan terancang — ${ctx.tajuk}`,
      points: [
        'TO — Topik / Isi Utama: Gabungkan Kata Kunci Fokus + Isu/Tema + Isi.',
        'HU — Huraian: Terangkan sebab/mekanisme ("Hal ini dikatakan demikian kerana...").',
        'CO — Contoh: Sertakan bukti/uswah yang konkrit ("Sebagai uswahnya...").',
        'KE — Kesan / Implikasi: Nyatakan impak positif atau negatif ("Implikasinya...").',
        'P — Penegasan: Simpulkan isi perenggan ("Sudah terang lagi bersuluh...").'
      ],
      tip: 'Variasikan penanda wacana: "Sebagai pembuka tirai...", "Dari kodifikasi yang berbeza...", "Bertunjangkan isu yang sama...".'
    },
    {
      tag: 'TEKNIK MENJAWAB KARANGAN • KESIMPULAN',
      title: 'Rumus Penutup: KECAHA',
      subtitle: 'Penutup mantap, padat dan menyentuh nilai murni / masyarakat MADANI',
      points: [
        'KE — Kesimpulan Keseluruhan: Rumuskan semula isu/tema secara tuntas.',
        'CA — Cadangan: Seruan tindakan semua pihak ("Oleh itu, semua pihak haruslah bersinergi bagai aur dengan tebing...").',
        'HA — Harapan: Impak jangka panjang ("Hal ini penting agar... duduk sama rendah, berdiri sama tinggi...").'
      ],
      tip: 'Elakkan mengulang isi baharu dalam perenggan penutup.'
    }
  ];
}

function getKertas2FormulaSlides(ctx) {
  return [
    {
      tag: 'TEKNIK KERTAS 2 • SOALAN 2 & 4',
      title: 'Rumus Sintaksis & Bahasa Melayu Standard (PGKT)',
      subtitle: `Panduan pantas ${ctx.tingkatan} — Struktur Ayat & Bahasa Klasik`,
      points: [
        'Subjek & Predikat (Nota Goreng): Kenal pasti pemisah "itu", "ini", "ialah", "adalah", "juga".',
        'Pola Ayat: FN + FN | FN + FK | FN + FA | FN + FS.',
        'Ayat Songsang (1-2-3): Penggalkan 3 frasa; tukar kepada 213, 231, 312 atau 321.',
        'BM Standard (PGKT): Penggal ayat klasik → Ganti kata klasik → Kekal nama/fakta → Tukar kepada bahasa moden gramatis.'
      ],
      tip: 'Dalam Soalan 1 Morfologi: JANGAN tambah, gugur, atau tukar imbuhan perkataan yang diuji!'
    },
    {
      tag: 'TEKNIK KERTAS 2 • SOALAN 8 & 9',
      title: 'Rumus Novel (PUPPUL) & Rumusan (CHATCC + TECAHA)',
      subtitle: 'Teknik menjawab berstruktur untuk markah cemerlang',
      points: [
        'Novel (PUPPUL): Peristiwa Umum → Perincian Peristiwa (watak & bukti teks) → Ulasan / Alasan.',
        'Rumusan (CHATCC): Circle fokus → Highlight isi semua bahan → Asterisk huraian → Transfer → Count (≤120 pp) → Check.',
        'Penutup Rumusan (TECAHA): Tema/Isu + Cadangan + Harapan ("agar/supaya...").'
      ],
      tip: 'Jika bahan berbentuk puisi (sajak/pantun/syair), tukarkan baris puisi kepada ayat prosa yang lengkap!'
    }
  ];
}

function buildCreativeSlideDeck(mode = 'AUTO') {
  const ctx = getSlideRphContext();
  const slides = [];
  const bt = ctx.bukuTeks;
  const btLabel = bt ? `Buku Teks ${bt.tingkatan} (m/s ${bt.msLabel || bt.ms})` : `${ctx.tingkatan}`;
  const seg = splitTextbookSegments(bt?.isi || '');

  // SLAID 1: TAJUK PELAJARAN (MUKA HADAPAN KREATIF)
  slides.push({
    tag: `${ctx.tingkatan.toUpperCase()} • ${ctx.tema.toUpperCase()}`,
    title: ctx.tajuk,
    subtitle: `Bahasa Melayu • ${ctx.kelas ? ctx.kelas + ' • ' : ''}${ctx.guru}`,
    points: [
      `Tema: ${ctx.tema}`,
      `Sumber Bahan: ${btLabel}${bt?.tajuk ? ' — ' + bt.tajuk : ''}`
    ],
    tip: 'Warkah Nirmala • MRSM Bagan Datuk — "Keunggulan Pedagogi, Kecemerlangan Generasi"',
    isCover: true
  });

  // SLAID 2: SK, SP & OBJEKTIF PEMBELAJARAN
  const objLines = ctx.objText
    .replace(/^Pada akhir pengajaran dan pembelajaran,\s*murid dapat:\s*/i, '')
    .split(/\n+/)
    .map(s => s.trim())
    .filter(Boolean)
    .slice(0, 2);

  slides.push({
    tag: 'MATLAMAT PEMBELAJARAN',
    title: 'Standard Kandungan, SP & Objektif',
    subtitle: `Rujukan Rasmi Kurikulum ${ctx.tingkatan}`,
    points: [
      `Standard Kandungan (SK): ${ctx.skList[0] || '-'}`,
      `Standard Pembelajaran (SP): ${ctx.spList.join(' | ') || '-'}`,
      ...objLines.map((o, i) => `Objektif ${i + 1}: ${o}`)
    ],
    tip: 'Fahami sasaran pembelajaran hari ini sebelum meneroka bahan.'
  });

  const combinedSp = ctx.spList.join(' ').toLowerCase();
  const isKaranganMode = mode === 'KARANGAN' || (mode === 'AUTO' && /menulis|karangan|perenggan|3\.4\.|4\.2\.|4\.3\./.test(combinedSp + ' ' + ctx.tajuk.toLowerCase()));
  const isKertas2Mode = mode === 'KERTAS2' || (mode === 'AUTO' && /morfologi|sintaksis|penyuntingan|standard|rumusan|novel|3\.5\.|3\.7\.|5\.[1-6]\./.test(combinedSp + ' ' + ctx.tajuk.toLowerCase()));

  if (mode === 'AUTO' || mode === 'PDPC') {
    // SLAID 3: CETUS MINDA & RANGSANGAN BUKU TEKS
    slides.push({
      tag: `CETUS MINDA • ${btLabel.toUpperCase()}`,
      title: 'Jom Fikir & Teroka!',
      subtitle: bt?.tajuk ? `Topik Buku Teks: ${bt.tajuk}` : `Tema: ${ctx.tema}`,
      points: seg.questions.length
        ? seg.questions.map(q => `❓ ${q}`)
        : [
            `❓ Apakah pengalaman anda berkaitan "${ctx.tajuk}" dalam kehidupan seharian?`,
            `❓ Mengapakah isu "${ctx.tema}" penting kepada masyarakat dan negara?`,
            `📖 Rujuk ${btLabel} dan teliti bahan grafik/petikan yang dipaparkan.`
          ],
      tip: 'Kongsi pandangan awal anda secara berpasangan (Think-Pair-Share) selama 2 minit!'
    });

    // SLAID 4: INTI PATI & KONSEP UTAMA DARIPADA BUKU TEKS
    slides.push({
      tag: `BAHAN OLAHAN BUKU TEKS • M/S ${bt ? (bt.msLabel || bt.ms) : '-'}`,
      title: 'Inti Pati & Maklumat Penting',
      subtitle: 'Ringkasan bahan bacaan yang mudah difahami',
      points: seg.facts.length
        ? seg.facts.map(f => f)
        : [
            `Fokus utama tajuk "${ctx.tajuk}" berkait rapat dengan tema ${ctx.tema}.`,
            'Kenal pasti idea utama, bukti sokongan serta kosa kata baharu daripada petikan.',
            'Hubung kaitkan maklumat tersurat dan tersirat dengan situasi sebenar.'
          ],
      tip: `Gunakan teknik bacaan pantas (imbasan / KWLH) sambil merujuk ${btLabel}.`
    });

    // SLAID 5: AKTIVITI MURID INTERAKTIF (TERBEZA)
    slides.push({
      tag: 'AKTIVITI MURID • PEMBELAJARAN BERPUSATKAN MURID',
      title: 'Tugasan Kumpulan & Latihan Terbeza',
      subtitle: `Berdasarkan tugasan ${btLabel}`,
      points: seg.tasks.length
        ? [
            ...seg.tasks.slice(0, 3),
            '🌟 Cabaran Terbeza: Aras Asas (isi utama berpandu) • Aras Sederhana (huraian + contoh) • Aras Tinggi (rumusan kritis & pembentangan kreatif).'
          ]
        : [
            `1. Dalam kumpulan, analisis maklumat utama tentang "${ctx.tajuk}".`,
            '2. Susun isi penting ke dalam Peta Pemikiran i-THINK / pengurusan grafik.',
            '3. Bentangkan hasil kerja kumpulan melalui aktiviti Gallery Walk.'
          ],
      tip: 'Setiap ahli kumpulan memainkan peranan aktif dan bertatasusila.'
    });
  }

  if (isKaranganMode) {
    slides.push(...getKaranganFormulaSlides(ctx));
  }
  if (isKertas2Mode) {
    slides.push(...getKertas2FormulaSlides(ctx));
  }

  // SLAID PENUTUP: KUIZ PANTAS / TIKET KELUAR
  slides.push({
    tag: 'UJI MINDA & TIKET KELUAR',
    title: 'Semak Kefahaman Anda!',
    subtitle: `Refleksi Pantas — ${ctx.tajuk}`,
    points: [
      `1. Nyatakan dua (2) isi atau konsep utama yang dipelajari daripada ${btLabel}.`,
      '2. Berikan satu (1) contoh aplikasi ilmu ini dalam kehidupan harian anda.',
      '3. Tulis satu (1) soalan atau perkara yang ingin anda dalami lagi pada kelas berikutnya.'
    ],
    tip: 'Tahniah! Teruskan kecemerlangan Bahasa Melayu.'
  });

  return slides;
}

function openSlideGeneratorModal(presetMode = 'AUTO') {
  const modal = document.getElementById('slide-generator-modal');
  if (!modal) return;
  const modeSel = document.getElementById('slide-deck-mode');
  if (modeSel && presetMode) modeSel.value = presetMode;
  activeSlideDeck = buildCreativeSlideDeck(modeSel?.value || 'AUTO');
  activeSlideIndex = 0;
  modal.classList.remove('hidden');
  renderSlideStage();
}

function closeSlideGeneratorModal() {
  const modal = document.getElementById('slide-generator-modal');
  if (modal) modal.classList.add('hidden');
}

function regenerateSlideDeck() {
  const mode = document.getElementById('slide-deck-mode')?.value || 'AUTO';
  activeSlideTheme = document.getElementById('slide-deck-theme')?.value || 'navy_teal';
  activeSlideDeck = buildCreativeSlideDeck(mode);
  activeSlideIndex = 0;
  renderSlideStage();
}

function onSlideThemeChange(themeKey) {
  activeSlideTheme = themeKey || 'navy_teal';
  renderSlideStage();
}

function prevSlide() {
  if (activeSlideIndex > 0) {
    activeSlideIndex -= 1;
    renderSlideStage();
  }
}

function nextSlide() {
  if (activeSlideIndex < activeSlideDeck.length - 1) {
    activeSlideIndex += 1;
    renderSlideStage();
  }
}

function goToSlide(idx) {
  if (idx >= 0 && idx < activeSlideDeck.length) {
    activeSlideIndex = idx;
    renderSlideStage();
  }
}

function updateActiveSlideField(field, value, pointIdx = null) {
  const slide = activeSlideDeck[activeSlideIndex];
  if (!slide) return;
  if (field === 'point' && pointIdx !== null && Array.isArray(slide.points)) {
    slide.points[pointIdx] = value;
  } else if (field === 'title' || field === 'subtitle' || field === 'tip' || field === 'tag') {
    slide[field] = value;
  }
}

function renderSlideStage() {
  const stage = document.getElementById('slide-stage-preview');
  const thumbs = document.getElementById('slide-thumbs-bar');
  const counter = document.getElementById('slide-counter-label');
  if (!stage || !activeSlideDeck.length) return;

  const th = SLIDE_THEMES[activeSlideTheme] || SLIDE_THEMES.navy_teal;
  const s = activeSlideDeck[activeSlideIndex];
  if (counter) counter.textContent = `Slaid ${activeSlideIndex + 1} / ${activeSlideDeck.length}`;

  if (s.isCover) {
    stage.innerHTML = `
      <div class="w-full aspect-video rounded-2xl p-6 sm:p-10 text-white flex flex-col justify-between shadow-xl relative overflow-hidden" style="background:${th.bg}">
        <div class="flex items-center justify-between gap-2">
          <span class="px-3 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase bg-white/15 border border-white/25" contenteditable="true" onblur="updateActiveSlideField('tag', this.innerText)">${escapeHtml(s.tag)}</span>
          <span class="text-xs font-semibold text-white/80">MRSM Bagan Datuk</span>
        </div>
        <div class="space-y-3 my-auto">
          <h2 class="font-display text-xl sm:text-3xl font-extrabold leading-tight" contenteditable="true" onblur="updateActiveSlideField('title', this.innerText)">${escapeHtml(s.title)}</h2>
          <p class="text-xs sm:text-sm text-white/85 font-medium" contenteditable="true" onblur="updateActiveSlideField('subtitle', this.innerText)">${escapeHtml(s.subtitle)}</p>
          <div class="pt-2 space-y-1.5 text-xs text-white/90 bg-black/20 rounded-xl p-3 border border-white/15">
            ${s.points.map((pt, i) => `<div contenteditable="true" onblur="updateActiveSlideField('point', this.innerText, ${i})">• ${escapeHtml(pt)}</div>`).join('')}
          </div>
        </div>
        <div class="text-[11px] italic text-white/75" contenteditable="true" onblur="updateActiveSlideField('tip', this.innerText)">${escapeHtml(s.tip)}</div>
      </div>
    `;
  } else {
    stage.innerHTML = `
      <div class="w-full aspect-video rounded-2xl overflow-hidden shadow-xl border border-slate-200 flex flex-col" style="background:${th.cardBg}">
        <div class="px-6 py-4 text-white flex items-center justify-between gap-3" style="background:${th.bg}">
          <div>
            <div class="text-[10px] font-bold uppercase tracking-[0.18em] text-white/80">${escapeHtml(s.tag)}</div>
            <h3 class="font-display text-lg sm:text-xl font-extrabold leading-snug" contenteditable="true" onblur="updateActiveSlideField('title', this.innerText)">${escapeHtml(s.title)}</h3>
          </div>
          <span class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white/15 border border-white/25 shrink-0">${activeSlideIndex + 1} / ${activeSlideDeck.length}</span>
        </div>
        <div class="flex-1 p-5 sm:p-7 flex flex-col justify-between gap-3 text-slate-800 overflow-y-auto">
          <div class="text-xs font-semibold" style="color:${th.accent}" contenteditable="true" onblur="updateActiveSlideField('subtitle', this.innerText)">${escapeHtml(s.subtitle)}</div>
          <ul class="space-y-2 text-xs sm:text-sm leading-relaxed">
            ${s.points.map((pt, i) => `
              <li class="flex items-start gap-2.5 p-2 rounded-xl border border-slate-200/80 bg-white/80">
                <span class="w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5" style="background:${th.badgeBg};color:${th.badgeText}">${i + 1}</span>
                <span class="flex-1" contenteditable="true" onblur="updateActiveSlideField('point', this.innerText, ${i})">${escapeHtml(pt)}</span>
              </li>
            `).join('')}
          </ul>
          <div class="px-3.5 py-2 rounded-xl text-xs font-medium border" style="background:${th.badgeBg};color:${th.badgeText};border-color:rgba(0,0,0,0.06)" contenteditable="true" onblur="updateActiveSlideField('tip', this.innerText)">
            💡 ${escapeHtml(s.tip)}
          </div>
        </div>
      </div>
    `;
  }

  if (thumbs) {
    thumbs.innerHTML = activeSlideDeck.map((sl, idx) => {
      const act = idx === activeSlideIndex;
      return `<button type="button" onclick="goToSlide(${idx})" class="shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition ${act ? 'bg-navy text-white border-navy dark:bg-tealbrand dark:border-tealbrand' : 'bg-slate-50 dark:bg-navy-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-tealbrand'}">${idx + 1}. ${escapeHtml(sl.title.slice(0, 22))}${sl.title.length > 22 ? '...' : ''}</button>`;
    }).join('');
  }
}

function buildStandalonePresentationHtml() {
  const th = SLIDE_THEMES[activeSlideTheme] || SLIDE_THEMES.navy_teal;
  const ctx = getSlideRphContext();
  const slidesJson = JSON.stringify(activeSlideDeck);
  return `<!DOCTYPE html>
<html lang="ms">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>Slide Bahan PdP — ${escapeHtml(ctx.tajuk)}</title>
<style>
  *{box-sizing:border-box;font-family:'Segoe UI',system-ui,sans-serif}
  body{margin:0;background:#0f172a;color:#0f172a;display:flex;flex-direction:column;min-height:100vh}
  .bar{background:#0A2540;color:#fff;padding:10px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px}
  .bar button{background:#169E92;color:#fff;border:0;padding:7px 14px;border-radius:8px;font-weight:700;cursor:pointer}
  .stage{flex:1;display:flex;align-items:center;justify-content:center;padding:24px}
  .slide{width:min(960px,95vw);aspect-ratio:16/9;border-radius:18px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.45);display:flex;flex-direction:column;background:${th.cardBg}}
  .cover{background:${th.bg};color:#fff;padding:44px;justify-content:space-between}
  .head{background:${th.bg};color:#fff;padding:20px 28px}
  .body{flex:1;padding:24px 28px;display:flex;flex-direction:column;justify-content:space-between;gap:12px}
  ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px}
  li{display:flex;gap:10px;align-items:flex-start;padding:10px 14px;border-radius:12px;border:1px solid #e2e8f0;background:#fff;font-size:15px;line-height:1.45}
  .num{width:24px;height:24px;border-radius:999px;background:${th.badgeBg};color:${th.badgeText};display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;flex-shrink:0}
  .tip{padding:10px 14px;border-radius:10px;background:${th.badgeBg};color:${th.badgeText};font-size:13px;font-weight:600}
  @media print {.bar{display:none} body{background:#fff} .stage{padding:0} .slide{box-shadow:none;page-break-after:always;width:100vw;height:100vh;border-radius:0}}
</style>
</head>
<body>
<div class="bar">
  <div><strong>${escapeHtml(ctx.tajuk)}</strong> (${escapeHtml(ctx.tingkatan)})</div>
  <div style="display:flex;gap:8px;align-items:center">
    <button onclick="go(-1)">◀ Sebelum</button>
    <span id="cnt">1 / ${activeSlideDeck.length}</span>
    <button onclick="go(1)">Seterusnya ▶</button>
    <button onclick="window.print()" style="background:#334155">🖨️ Cetak / PDF</button>
  </div>
</div>
<div class="stage" id="stage"></div>
<script>
const SLIDES = ${slidesJson};
let idx = 0;
function esc(s){return String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function render(){
  const s = SLIDES[idx];
  document.getElementById('cnt').textContent = (idx+1)+' / '+SLIDES.length;
  const st = document.getElementById('stage');
  if(s.isCover){
    st.innerHTML = '<div class="slide cover"><div><small style="opacity:.8;letter-spacing:.14em;font-weight:700">'+esc(s.tag)+'</small><h1 style="font-size:34px;margin:12px 0">'+esc(s.title)+'</h1><p style="opacity:.9">'+esc(s.subtitle)+'</p></div><div style="background:rgba(0,0,0,.22);padding:14px;border-radius:12px;font-size:14px">'+s.points.map(p=>'<div>• '+esc(p)+'</div>').join('')+'</div><small style="opacity:.75">'+esc(s.tip)+'</small></div>';
  } else {
    st.innerHTML = '<div class="slide"><div class="head"><small style="opacity:.8;letter-spacing:.14em;font-weight:700">'+esc(s.tag)+'</small><h2 style="margin:4px 0 0;font-size:24px">'+esc(s.title)+'</h2></div><div class="body"><div style="font-weight:700;color:${th.accent};font-size:14px">'+esc(s.subtitle)+'</div><ul>'+s.points.map((p,i)=>'<li><span class="num">'+(i+1)+'</span><span>'+esc(p)+'</span></li>').join('')+'</ul><div class="tip">💡 '+esc(s.tip)+'</div></div></div>';
  }
}
function go(d){idx = Math.max(0, Math.min(SLIDES.length-1, idx+d)); render();}
document.addEventListener('keydown', e=>{if(e.key==='ArrowRight'||e.key===' ')go(1); if(e.key==='ArrowLeft')go(-1);});
render();
</script>
</body>
</html>`;
}

function downloadCreativeSlideDeckHtml() {
  const html = buildStandalonePresentationHtml();
  const ctx = getSlideRphContext();
  const safeName = (ctx.tajuk || 'slide-bahan-pdp').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `slide-pdp-${safeName}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  if (typeof showToast === 'function') showToast('Dek Slaid Bahan PdP (.html) berjaya dimuat turun!');
}

function openFullscreenSlidePresenter() {
  const html = buildStandalonePresentationHtml();
  const win = window.open('', '_blank');
  if (!win) {
    if (typeof showToast === 'function') showToast('Sila benarkan pop-up pelayar untuk mod pembentangan.', 'error');
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}
