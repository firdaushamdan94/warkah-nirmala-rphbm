// ============================================================================
// BANK AKTIVITI PAK-21 SELARAS SK & SP BAHASA MELAYU (T1–T5)
// Berpandukan analisis AKTIVITI PAK21.pdf (100 Aktiviti PAK21 & 8 Peta i-Think)
// Dipetakan khusus mengikut profil SK/SP & 6 Fasa 5E HIKMAH MRSM
// ============================================================================

const PAK21_LIBRARY = [
  // --- MENDENGAR & BERTUTUR ---
  {
    id: 'PAK-LISTEN-RELAY',
    name: 'Listening Relay',
    bmName: 'Larian Maklumat Lisan',
    phaseNum: 2,
    phaseName: 'Penerokaan',
    profiles: ['MENDENGAR_FAHAM'],
    step: '<strong>Listening Relay:</strong> Murid mendengar teks audio/ujaran secara berperingkat, mencatat kata kunci lalu menyampaikan semula maklumat tepat kepada ahli kumpulan sebelum disemak bersama guru.',
    pbd: 'Ketepatan penyampaian semula isi tersurat dan arahan yang didengar.'
  },
  {
    id: 'PAK-DICLOGLOSS',
    name: 'Dictogloss',
    bmName: 'Bina Semula Teks Lisan',
    phaseNum: 4,
    phaseName: 'Pengembangan',
    profiles: ['MENDENGAR_FAHAM', 'TATA_IMBUHAN_FRASA_AYAT'],
    step: '<strong>Dictogloss:</strong> Murid mendengar petikan pendek yang dibacakan dua kali, mencatat kata kunci penting dan bekerjasama membina semula teks lengkap menggunakan ayat gramatis.',
    pbd: 'Kegramatisan ayat dan ketepatan isi yang dibina semula.'
  },
  {
    id: 'PAK-INFO-GAP',
    name: 'Information Gap',
    bmName: 'Lengkapkan Jurang Maklumat',
    phaseNum: 2,
    phaseName: 'Penerokaan',
    profiles: ['MENDENGAR_FAHAM', 'BERTUTUR_PERBINCANGAN'],
    step: '<strong>Information Gap:</strong> Pasangan murid menerima bahagian maklumat yang berbeza dan perlu bersoal jawab secara bertatasusila untuk melengkapkan jadual maklumat penuh.',
    pbd: 'Keupayaan menyoal dan memberikan respons lisan yang tepat.'
  },
  {
    id: 'PAK-INSIDE-OUTSIDE',
    name: 'Inside-Outside Circle',
    bmName: 'Bulatan Dalam-Luar',
    phaseNum: 3,
    phaseName: 'Penerangan',
    profiles: ['BERTUTUR_PERBINCANGAN', 'BERTUTUR_RUNDING_ULAS'],
    step: '<strong>Inside-Outside Circle:</strong> Murid membentuk dua bulatan sepusat dan bertukar pasangan mengikut pusingan jam untuk menjawab soalan bertutur secara spontan.',
    pbd: 'Kelancaran, sebutan baku dan kesantunan berbahasa.'
  },
  {
    id: 'PAK-TALKING-CHIPS',
    name: 'Talking Chips',
    bmName: 'Token Bicara Seimbang',
    phaseNum: 4,
    phaseName: 'Pengembangan',
    profiles: ['BERTUTUR_PERBINCANGAN', 'BERTUTUR_RUNDING_ULAS'],
    step: '<strong>Talking Chips:</strong> Setiap ahli kumpulan meletakkan token bicara setiap kali mengemukakan idea bagi memastikan semua murid terlibat aktif dan mendengar giliran rakan.',
    pbd: 'Keseimbangan penyertaan dan kematangan hujah kumpulan.'
  },
  {
    id: 'PAK-FISHBOWL',
    name: 'Fishbowl Discussion',
    bmName: 'Perbincangan Mangkuk Ikan',
    phaseNum: 4,
    phaseName: 'Pengembangan',
    profiles: ['BERTUTUR_RUNDING_ULAS', 'SENI_APRESIASI_SASTERA'],
    step: '<strong>Fishbowl Discussion:</strong> Kumpulan kecil berbincang isu di bulatan dalam manakala murid bulatan luar menilai kekuatan hujah serta memberikan maklum balas konstruktif.',
    pbd: 'Penilaian rakan sebaya terhadap hujah rasional dan intonasi.'
  },
  {
    id: 'PAK-TUG-OF-WAR',
    name: 'Tug of War',
    bmName: 'Tarik Tali Hujah',
    phaseNum: 4,
    phaseName: 'Pengembangan',
    profiles: ['BERTUTUR_RUNDING_ULAS', 'MENULIS_KARANGAN_PROSA'],
    step: '<strong>Tug of War:</strong> Murid mengumpul serta menyusun kekuatan hujah menyokong dan menentang sesuatu pendirian di atas garisan penilaian sebelum mencapai kata sepakat.',
    pbd: 'Kualiti justifikasi dan keupayaan membandingkan kekuatan hujah.'
  },
  {
    id: 'PAK-SIX-HATS',
    name: 'Six Thinking Hats',
    bmName: 'Enam Topi Pemikiran',
    phaseNum: 4,
    phaseName: 'Pengembangan',
    profiles: ['BERTUTUR_RUNDING_ULAS', 'MENULIS_KARANGAN_PROSA'],
    step: '<strong>Six Thinking Hats:</strong> Kumpulan menganalisis isu daripada enam sudut berbeza (fakta, emosi, risiko, manfaat, kreativiti, rumusan) untuk menghasilkan hujah yang menyeluruh.',
    pbd: 'Keluasan perspektif KBAT dalam huraian lisan atau penulisan.'
  },

  // --- MEMBACA & MEMAHAMI ---
  {
    id: 'PAK-PAIRED-READ',
    name: 'Paired Reading',
    bmName: 'Bacaan Berpasangan',
    phaseNum: 2,
    phaseName: 'Penerokaan',
    profiles: ['MEMBACA_MEKANIS'],
    step: '<strong>Paired Reading:</strong> Murid membaca petikan secara berpasangan dan saling membimbing dari segi sebutan baku, jeda, nada serta intonasi yang betul.',
    pbd: 'Kelancaran membaca dan ketepatan intonasi mengikut laras teks.'
  },
  {
    id: 'PAK-RECIPROCAL',
    name: 'Reciprocal Teaching',
    bmName: 'Pengajaran Timbal Balik',
    phaseNum: 2,
    phaseName: 'Penerokaan',
    profiles: ['MEMBACA_PROSES_INFERENS', 'MENULIS_RINGKASAN_RUMUSAN'],
    step: '<strong>Reciprocal Teaching:</strong> Murid bergilir-gilir menjalankan empat peranan utama dalam kumpulan iaitu meramal, menyoal, menjelaskan maksud dan merumuskan petikan.',
    pbd: 'Kefahaman menyeluruh terhadap isi tersurat dan tersirat petikan.'
  },
  {
    id: 'PAK-QAR',
    name: 'Question-Answer Relationship (QAR)',
    bmName: 'Hubungan Soalan-Jawapan',
    phaseNum: 4,
    phaseName: 'Pengembangan',
    profiles: ['MEMBACA_PROSES_INFERENS'],
    step: '<strong>QAR (Question-Answer Relationship):</strong> Murid mengenal pasti sama ada jawapan diperoleh secara langsung dalam teks, gabungan beberapa maklumat, atau penaakulan KBAT sendiri.',
    pbd: 'Ketepatan teknik menjawab soalan pemahaman pelbagai aras.'
  },
  {
    id: 'PAK-READING-RACE',
    name: 'Reading Race',
    bmName: 'Perlumbaan Mencari Fakta',
    phaseNum: 2,
    phaseName: 'Penerokaan',
    profiles: ['MEMBACA_PROSES_INFERENS', 'MEMBACA_MAKNA_KOSA'],
    step: '<strong>Reading Race:</strong> Kumpulan bersaing secara sihat mencari dan menggariskan maklumat khusus atau istilah penting dalam petikan dalam tempoh masa yang ditetapkan.',
    pbd: 'Kepantasan dan ketepatan imbasan maklumat teks.'
  },
  {
    id: 'PAK-READING-CIRCLE',
    name: 'Reading Circle',
    bmName: 'Lingkaran Pembaca',
    phaseNum: 2,
    phaseName: 'Penerokaan',
    profiles: ['MEMBACA_EKSTENSIF_FIKSYEN', 'SENI_APRESIASI_SASTERA'],
    step: '<strong>Reading Circle:</strong> Murid membaca karya yang sama dan menjalankan peranan khusus (penghurai plot, pengesan nilai, pengumpul kosa kata indah, penyoal kritis).',
    pbd: 'Kedalaman penghayatan dan analisis karya fiksyen/KOMSAS.'
  },
  {
    id: 'PAK-PREDICT-CONFIRM',
    name: 'Predict and Confirm',
    bmName: 'Ramal dan Sahkan',
    phaseNum: 1,
    phaseName: 'Pelibatan',
    profiles: ['MEMBACA_EKSTENSIF_FIKSYEN', 'MEMBACA_PROSES_INFERENS'],
    step: '<strong>Predict and Confirm:</strong> Murid meramalkan perkembangan cerita atau mesej petikan berdasarkan tajuk/gambar sebelum membaca untuk mengesahkan ketepatan ramalan.',
    pbd: 'Kemahiran menaakul dan membuat inferens awal.'
  },
  {
    id: 'PAK-WORD-WALL',
    name: 'Word Wall',
    bmName: 'Dinding Kosa Kata',
    phaseNum: 5,
    phaseName: 'Penilaian',
    profiles: ['MEMBACA_MAKNA_KOSA', 'SENI_PERIBAHASA_UNGKAPAN'],
    step: '<strong>Word Wall:</strong> Murid mempamerkan istilah, rangkai kata atau ungkapan menarik baharu berserta maksud dan contoh ayat pada papan/dinding kelas.',
    pbd: 'Penguasaan kosa kata baharu dan ketepatan penggunaannya dalam ayat.'
  },

  // --- MENULIS & KREATIVITI ---
  {
    id: 'PAK-TEXT-ANNOTATION',
    name: 'Text Annotation',
    bmName: 'Anotasi Teks Berfokus',
    phaseNum: 2,
    phaseName: 'Penerokaan',
    profiles: ['MENULIS_RINGKASAN_RUMUSAN', 'MEMBACA_PROSES_INFERENS'],
    step: '<strong>Text Annotation:</strong> Murid menandakan kata kunci, isi penting mengikut fokus, bukti dan persoalan terus pada petikan sebelum menyusun ringkasan/rumusan.',
    pbd: 'Ketepatan mengenal pasti isi tersurat dan fokus tugasan.'
  },
  {
    id: 'PAK-BRAINWRITING',
    name: 'Brainwriting',
    bmName: 'Penulisan Cetusan Idea',
    phaseNum: 2,
    phaseName: 'Penerokaan',
    profiles: ['MENULIS_KARANGAN_PROSA', 'MENULIS_MAKLUMAT_ULASAN'],
    step: '<strong>Brainwriting:</strong> Setiap murid mencatat satu idea isi pada helaian kertas dan menukarkannya kepada ahli kumpulan secara pusingan untuk ditambah huraian serta contoh.',
    pbd: 'Kepelbagaian dan kematangan isi serta huraian karangan.'
  },
  {
    id: 'PAK-RAFT',
    name: 'RAFT Writing',
    bmName: 'Penulisan Peranan-Format (RAFT)',
    phaseNum: 4,
    phaseName: 'Pengembangan',
    profiles: ['MENULIS_KARANGAN_PROSA', 'MENULIS_OLAH_GRAFIK', 'MENULIS_MAKLUMAT_ULASAN'],
    step: '<strong>RAFT Writing:</strong> Murid menghasilkan penulisan berdasarkan empat unsur terancang: <em>Role</em> (Peranan), <em>Audience</em> (Khalayak), <em>Format</em>, dan <em>Topic</em>.',
    pbd: 'Kesesuaian laras bahasa, format dan pengolahan idea.'
  },
  {
    id: 'PAK-PEER-EDITING',
    name: 'Peer Editing',
    bmName: 'Suntingan Rakan Sebaya',
    phaseNum: 5,
    phaseName: 'Penilaian',
    profiles: ['MENULIS_EDIT_MURNI', 'MENULIS_KARANGAN_PROSA', 'TATA_KESALAHAN_BAHASA'],
    step: '<strong>Peer Editing:</strong> Murid menyemak draf penulisan rakan menggunakan kod semakan ejaan, imbuhan, tanda baca dan struktur ayat sebelum pemurnian akhir.',
    pbd: 'Ketepatan mengesan dan membetulkan kesalahan bahasa.'
  },
  {
    id: 'PAK-RANKING-LADDER',
    name: 'Ranking Ladder',
    bmName: 'Tangga Keutamaan Idea',
    phaseNum: 3,
    phaseName: 'Penerangan',
    profiles: ['MENULIS_KARANGAN_PROSA', 'BERTUTUR_RUNDING_ULAS'],
    step: '<strong>Ranking Ladder:</strong> Murid menyusun isi atau cadangan mengikut urutan keutamaan paling relevan dan memberikan justifikasi di hadapan kelas.',
    pbd: 'Keupayaan menilai kepentingan isi dan menyusun hujah.'
  },

  // --- SENI BAHASA & PERIBAHASA ---
  {
    id: 'PAK-STORYBOARD',
    name: 'Storyboard',
    bmName: 'Papan Cerita Visual',
    phaseNum: 4,
    phaseName: 'Pengembangan',
    profiles: ['SENI_APRESIASI_SASTERA', 'SENI_KARYA_PERSEMBAHAN'],
    step: '<strong>Storyboard:</strong> Murid menyusun perkembangan plot karya sastera atau cerita kreatif dalam bentuk panel visual berserta dialog dan pengajaran.',
    pbd: 'Kreativiti penyusunan plot dan penghayatan aspek sastera.'
  },
  {
    id: 'PAK-PICTIONARY',
    name: 'Pictionary / Charades Peribahasa',
    bmName: 'Teka Peribahasa Melalui Lakaran',
    phaseNum: 1,
    phaseName: 'Pelibatan',
    profiles: ['SENI_PERIBAHASA_UNGKAPAN'],
    step: '<strong>Pictionary / Charades:</strong> Murid melukis petunjuk visual atau melakonkan situasi peribahasa tanpa menyebut jawapan untuk diteka oleh rakan sekelas.',
    pbd: 'Keupayaan mengecam dan menerangkan maksud peribahasa.'
  },
  {
    id: 'PAK-QUIZ-QUIZ-TRADE',
    name: 'Quiz-Quiz-Trade',
    bmName: 'Soal-Soal-Tukar Kad',
    phaseNum: 5,
    phaseName: 'Penilaian',
    profiles: ['SENI_PERIBAHASA_UNGKAPAN', 'TATA_GOLONGAN_KATA', 'TATA_IMBUHAN_FRASA_AYAT'],
    step: '<strong>Quiz-Quiz-Trade:</strong> Murid berpasangan menggunakan kad soalan, saling menyoal dan membimbing jawapan sebelum bertukar kad dengan pasangan baharu.',
    pbd: 'Penguasaan pantas peribahasa dan hukum tatabahasa.'
  },

  // --- TATABAHASA ---
  {
    id: 'PAK-ODD-ONE-OUT',
    name: 'Odd One Out',
    bmName: 'Kesan Unsur Berbeza',
    phaseNum: 1,
    phaseName: 'Pelibatan',
    profiles: ['TATA_GOLONGAN_KATA', 'TATA_IMBUHAN_FRASA_AYAT'],
    step: '<strong>Odd One Out:</strong> Murid mengenal pasti satu perkataan/frasa/ayat yang berlainan golongan atau struktur daripada set pilihan dan menjelaskan alasannya.',
    pbd: 'Ketepatan mengecam golongan kata dan binaan sintaksis.'
  },
  {
    id: 'PAK-MINI-WHITEBOARD',
    name: 'Mini Whiteboard',
    bmName: 'Papan Putih Mini Serentak',
    phaseNum: 5,
    phaseName: 'Penilaian',
    profiles: ['TATA_GOLONGAN_KATA', 'TATA_IMBUHAN_FRASA_AYAT', 'TATA_KESALAHAN_BAHASA', 'MENULIS_EDIT_MURNI'],
    step: '<strong>Mini Whiteboard:</strong> Setiap murid menulis jawapan pembetulan atau binaan ayat gramatis pada papan putih mini dan mengangkatnya serentak untuk semakan segera guru.',
    pbd: 'Penilaian formatif menyeluruh terhadap ketepatan tatabahasa.'
  },
  {
    id: 'PAK-STATION-ROTATION',
    name: 'Station Rotation',
    bmName: 'Pusingan Stesen Berfokus',
    phaseNum: 4,
    phaseName: 'Pengembangan',
    profiles: ['TATA_GOLONGAN_KATA', 'TATA_KESALAHAN_BAHASA', 'MEMBACA_MAKNA_KOSA'],
    step: '<strong>Station Rotation:</strong> Kumpulan bergerak secara bergilir ke 4 stesen tugasan berbeza (pengelasan kata, suntingan ayat, bina ayat majmuk, kuiz kilat).',
    pbd: 'Penguasaan pelbagai subkemahiran tatabahasa secara aktif.'
  },
  {
    id: 'PAK-NUMBERED-HEADS',
    name: 'Numbered Heads Together',
    bmName: 'Nombor Kepala Bersama',
    phaseNum: 3,
    phaseName: 'Penerangan',
    profiles: ['TATA_GOLONGAN_KATA', 'TATA_IMBUHAN_FRASA_AYAT', 'MEMBACA_PROSES_INFERENS'],
    step: '<strong>Numbered Heads Together:</strong> Setiap ahli kumpulan diberi nombor (1–4), berbincang jawapan bersama dan murid yang dipanggil nombornya menerangkan jawapan.',
    pbd: 'Tanggungjawab bersama dan kejelasan penerangan konsep.'
  },

  // --- PENTAKSIRAN FORMATIF & RUMUSAN (SESUAI UNTUK PENUTUP / PENILAIAN) ---
  {
    id: 'PAK-TWO-STARS-WISH',
    name: 'Two Stars and a Wish',
    bmName: 'Dua Bintang & Satu Harapan',
    phaseNum: 5,
    phaseName: 'Penilaian',
    profiles: ['ALL'],
    step: '<strong>Two Stars and a Wish:</strong> Rakan sebaya memberikan dua pujian kekuatan dan satu cadangan penambahbaikan terhadap hasil pembentangan atau penulisan kumpulan lain.',
    pbd: 'Refleksi penilaian rakan sebaya yang membina.'
  },
  {
    id: 'PAK-TRAFFIC-LIGHT',
    name: 'Traffic Light & Exit Ticket',
    bmName: 'Lampu Isyarat & Tiket Keluar',
    phaseNum: 6,
    phaseName: 'Rumusan',
    profiles: ['ALL'],
    step: '<strong>Traffic Light &amp; Exit Ticket:</strong> Murid menunjukkan kad warna (Hijau/Kuning/Merah) untuk tahap kefahaman dan menulis satu rumusan/contoh utama pada tiket keluar.',
    pbd: 'Semakan kendiri tahap penguasaan murid di akhir PdPc.'
  },
  {
    id: 'PAK-321-REFLECTION',
    name: '3-2-1 Reflection',
    bmName: 'Refleksi 3-2-1',
    phaseNum: 6,
    phaseName: 'Rumusan',
    profiles: ['ALL'],
    step: '<strong>3-2-1 Reflection:</strong> Murid mencatat 3 perkara yang dipelajari, 2 aspek paling menarik dan 1 persoalan atau tindakan susulan selepas sesi PdPc.',
    pbd: 'Rumusan berstruktur dan metakognisi murid.'
  }
];

function getRelevantPAK21ForCurrentRPH() {
  const tingkatan = document.getElementById('input-tingkatan')?.value || 'Tingkatan 4';
  const kemahiranKey = document.getElementById('input-kemahiran')?.value || '3.0';
  const skSel = document.getElementById('input-sk-1');
  const spSel = document.getElementById('input-sp-1');
  const skOpt = skSel?.options[skSel.selectedIndex];
  const spOpt = spSel?.options[spSel.selectedIndex];
  const skillInfo = (typeof CURRICULUM_DB !== 'undefined') ? CURRICULUM_DB[tingkatan]?.skills?.[kemahiranKey] : null;
  const objType = skillInfo?.objType || 'MENULIS';

  const skList = [{ code: skOpt?.value || '', desc: skOpt?.getAttribute('data-desc') || skOpt?.textContent || '' }];
  const spList = [{ code: spOpt?.value || '', desc: spOpt?.getAttribute('data-desc') || spOpt?.textContent || '' }];

  const profileKey = (typeof resolve5P1RProfile === 'function')
    ? resolve5P1RProfile(objType, skList, spList)
    : 'MENULIS_KARANGAN_PROSA';

  const matched = PAK21_LIBRARY.filter(a => a.profiles.includes(profileKey) || a.profiles.includes('ALL'));
  return { profileKey, skCode: skList[0].code, spCode: spList[0].code, matched };
}

function togglePAK21PickerModal(forceOpen = null) {
  const modal = document.getElementById('pak21-picker-modal');
  if (!modal) return;
  const shouldOpen = forceOpen !== null ? forceOpen : modal.classList.contains('hidden');
  modal.classList.toggle('hidden', !shouldOpen);
  if (shouldOpen) renderPAK21PickerList();
}

function renderPAK21PickerList() {
  const listEl = document.getElementById('pak21-picker-list');
  const ctxLabel = document.getElementById('pak21-context-label');
  const phaseFilter = document.getElementById('pak21-phase-filter')?.value || 'ALL';
  if (!listEl) return;

  const { skCode, spCode, matched } = getRelevantPAK21ForCurrentRPH();
  if (ctxLabel) {
    ctxLabel.textContent = `Ditapis khas untuk SK ${skCode || '-'} / SP ${spCode || '-'} (${matched.length} aktiviti serasi)`;
  }

  const items = phaseFilter === 'ALL'
    ? matched
    : matched.filter(it => String(it.phaseNum) === String(phaseFilter));

  if (items.length === 0) {
    listEl.innerHTML = '<div class="text-xs text-slate-400 text-center py-6">Tiada aktiviti PAK21 bagi fasa ini. Pilih "Semua Fasa".</div>';
    return;
  }

  listEl.innerHTML = items.map(it => {
    const isSpecific = !it.profiles.includes('ALL');
    return `
      <div class="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-navy-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="space-y-1 min-w-0">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-navy text-white">Fasa ${it.phaseNum}: ${escapeHtml(it.phaseName)}</span>
            <span class="text-xs font-bold text-navy dark:text-white">${escapeHtml(it.name)}</span>
            <span class="text-[11px] text-slate-500 dark:text-slate-400">(${escapeHtml(it.bmName)})</span>
            ${isSpecific ? '<span class="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-tealbrand/15 text-tealbrand dark:bg-mintbrand/15 dark:text-mintbrand">Selaras SK/SP</span>' : ''}
          </div>
          <p class="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">${it.step}</p>
          <div class="text-[10.5px] text-slate-500 dark:text-slate-400"><strong>PBD:</strong> ${escapeHtml(it.pbd)}</div>
        </div>
        <button type="button" onclick="insertPAK21IntoPhase('${it.id}')" class="shrink-0 px-3 py-2 rounded-xl text-xs font-bold bg-tealbrand hover:bg-tealbrand-600 text-white shadow-sm transition whitespace-nowrap">
          + Sisip ke Fasa ${it.phaseNum}
        </button>
      </div>
    `;
  }).join('');
}

function insertPAK21IntoPhase(pakId) {
  const item = PAK21_LIBRARY.find(a => a.id === pakId);
  if (!item) return;

  const tbody = document.getElementById('doc-aktiviti-body');
  if (!tbody) return;
  const rows = tbody.querySelectorAll('tr');
  const targetRow = rows[item.phaseNum - 1];
  if (!targetRow) return;
  const cell = targetRow.querySelectorAll('td')[1];
  if (!cell) return;

  const tajuk = document.getElementById('input-tajuk')?.value.trim() || 'topik ini';
  const line = `• ${item.step} <em>(Fokus: ${escapeHtml(tajuk)})</em>`;
  if (!cell.innerHTML.includes(item.name)) {
    cell.innerHTML = cell.innerHTML.trim() + `<br>${line}`;
  }
  togglePAK21PickerModal(false);
  if (typeof showToast === 'function') {
    showToast(`Aktiviti PAK21 "${item.name}" disisip ke Fasa ${item.phaseNum} (${item.phaseName})!`);
  }
}
