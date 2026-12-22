// ============================================================================
// ENJIN PENJANAAN AKTIVITI PdPc 5P1R PINTAR & TERBEZA — MRSM BAGAN DATUK 2027
// Diinspirasikan oleh korpus RPH Cadangan Bahasa Melayu MRSM Bagan Datuk
// (KP2027 Tingkatan 1 & DSKP KSSM Tingkatan 2–5) serta strategi PAK-21.
//
// 5P1R = 1. Pelibatan | 2. Penerokaan | 3. Penerangan |
//        4. Pengembangan | 5. Penilaian | 6. Rumusan
// ============================================================================

let daily5P1RVariationCounter = 0;
const weeklySlotVariationMap = {};

function hashTextSeed(str) {
  let h = 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h) + s.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

function summarizeSpFocus(spObj) {
  if (!spObj) return '';
  const desc = String(spObj.desc || '').trim();
  if (!desc) return spObj.code ? `SP ${spObj.code}` : '';
  const clean = desc.replace(/\.$/, '');
  const shortDesc = clean.length > 115 ? clean.slice(0, 112).replace(/\s+\S*$/, '') + '...' : clean;
  return spObj.code ? `<strong>${escapeHtml(spObj.code)}</strong> (${escapeHtml(shortDesc)})` : escapeHtml(shortDesc);
}

function resolve5P1RProfile(objType, skList, spList) {
  const primarySk = String(skList?.[0]?.code || '').trim();
  const primarySp = String(spList?.[0]?.code || '').trim();
  const combinedText = [
    primarySk,
    primarySp,
    skList?.[0]?.desc || '',
    spList?.[0]?.desc || ''
  ].join(' ').toLowerCase();

  // Fokus Khas (Karangan / Gemilang / Lisan)
  if (objType === 'KHAS_KARANGAN') return 'MENULIS_KARANGAN_PROSA';
  if (objType === 'KHAS_GEMILANG') return 'MEMBACA_PROSES_INFERENS';
  if (objType === 'KHAS_LISAN') return 'BERTUTUR_RUNDING_ULAS';

  // Padanan tepat berdasarkan kod SK / SP rasmi DSKP & kata kunci SP
  if (/^1\.[12]\b/.test(primarySk) || /^1\.[12]\./.test(primarySp) || (objType === 'MENDENGAR' && !/berunding|berbahas|mengulas/.test(combinedText))) {
    return 'MENDENGAR_FAHAM';
  }
  if (/^1\.[78]\b/.test(primarySk) || /^1\.[78]\./.test(primarySp) || /berunding|berbahas|berhujah|mengulas|persetujuan|menerima atau menolak/.test(combinedText)) {
    return 'BERTUTUR_RUNDING_ULAS';
  }
  if (/^1\.[3-6]\b/.test(primarySk) || /^1\.[3-6]\./.test(primarySp) || objType === 'BERTUTUR') {
    return 'BERTUTUR_PERBINCANGAN';
  }

  if (/^2\.1\b/.test(primarySk) || /^2\.1\./.test(primarySp) || /mekanis|intonasi|nada|sebutan yang betul/.test(combinedText)) {
    return 'MEMBACA_MEKANIS';
  }
  if (/^2\.2\b/.test(primarySk) || /^2\.2\./.test(primarySp) || /makna perkataan|rangkai kata|istilah|kamus|glosari/.test(combinedText)) {
    return 'MEMBACA_MAKNA_KOSA';
  }
  if (/^2\.4\b/.test(primarySk) || /^2\.4\./.test(primarySp) || /ekstensif|fiksyen|bukan fiksyen|bacaan luas/.test(combinedText)) {
    return 'MEMBACA_EKSTENSIF_FIKSYEN';
  }
  if (/^2\.3\b/.test(primarySk) || /^2\.3\./.test(primarySp) || objType === 'MEMBACA') {
    return 'MEMBACA_PROSES_INFERENS';
  }

  if (/^3\.7\b/.test(primarySk) || /^3\.7\./.test(primarySp) || /mengedit|memurnikan|kesalahan ejaan|tanda baca/.test(combinedText)) {
    return 'MENULIS_EDIT_MURNI';
  }
  if (/^3\.5\b/.test(primarySk) || /^3\.5\./.test(primarySp) || /meringkas|ringkasan|rumusan|merumus/.test(combinedText)) {
    return 'MENULIS_RINGKASAN_RUMUSAN';
  }
  if (/^3\.6\b/.test(primarySk) || /^3\.6\./.test(primarySp) || /mengolah.*grafik|pelbagai bentuk penulisan|risalah|poster/.test(combinedText)) {
    return 'MENULIS_OLAH_GRAFIK';
  }
  if (/^3\.4\b/.test(primarySk) || /^3\.4\./.test(primarySp) || /pendahuluan|perenggan isi|kesimpulan|kerangka|karangan|prosa secara terancang/.test(combinedText)) {
    return 'MENULIS_KARANGAN_PROSA';
  }
  if (/^3\.[1-3]\b/.test(primarySk) || /^3\.[1-3]\./.test(primarySp) || objType === 'MENULIS') {
    return 'MENULIS_MAKLUMAT_ULASAN';
  }

  if (/^4\.2\b/.test(primarySk) || /^4\.2\./.test(primarySp) || /peribahasa|perbandingan semacam|kiasan|ungkapan menarik|bidalan|simpulan bahasa/.test(combinedText)) {
    return 'SENI_PERIBAHASA_UNGKAPAN';
  }
  if (/^4\.[34]\b/.test(primarySk) || /^4\.[34]\./.test(primarySp) || /menghasilkan.*puisi|menghasilkan.*fiksyen|mempersembahkan|iklan|promosi|skrip/.test(combinedText)) {
    return 'SENI_KARYA_PERSEMBAHAN';
  }
  if (/^4\.1\b/.test(primarySk) || /^4\.1\./.test(primarySp) || objType === 'SENI') {
    return 'SENI_APRESIASI_SASTERA';
  }

  if (/^5\.6\b/.test(primarySk) || /^5\.6\./.test(primarySp) || /kesalahan bahasa|kesalahan kata|kesalahan frasa|membetulkan kesalahan/.test(combinedText)) {
    return 'TATA_KESALAHAN_BAHASA';
  }
  if (/^5\.[3-5]\b/.test(primarySk) || /^5\.[3-5]\./.test(primarySp) || /imbuhan|kata terbitan|frasa|pola ayat|ayat dasar|ayat tunggal|ayat majmuk|songsang|pasif|ajuk|pindah|ragam ayat/.test(combinedText)) {
    return 'TATA_IMBUHAN_FRASA_AYAT';
  }
  if (/^5\.[12]\b/.test(primarySk) || /^5\.[12]\./.test(primarySp) || objType === 'TATA') {
    return 'TATA_GOLONGAN_KATA';
  }

  return 'MENULIS_KARANGAN_PROSA';
}

function get5P1RBlueprintBank(ctx) {
  const { t, tm, sp1Short, tpLow, tpHigh } = ctx;
  const spTag = sp1Short ? ` berfokuskan ${sp1Short}` : '';

  return {
    MENDENGAR_FAHAM: [
      {
        label: 'Audio Ujaran • Think-Pair-Share • Pendekatan Terbeza',
        p1: [
          `Guru mengimbas pengetahuan sedia ada murid menerusi klip audio/video ringkas berkaitan <em>${t}</em> dan mengaitkannya dengan pengalaman harian.`,
          `Sesi sumbang saran awal untuk mencetuskan persoalan inkuiri serta menghubungkaitkan objektif PdPc${spTag}.`
        ],
        p2: [
          `Murid diperdengarkan bahan ujaran bertemakan <em>${tm}</em> secara teliti sambil mencatat kata kunci dan maklumat penting dalam <strong>Peta Buih</strong>.`,
          `Secara berpasangan (<em>Think-Pair-Share</em>), murid membandingkan catatan isi tersurat dan tersirat yang berjaya dikesan.`
        ],
        p3: [
          `Beberapa pasangan dipilih secara rawak untuk menerangkan dapatan makna perkataan, istilah dan mesej utama daripada bahan yang didengar.`,
          `Guru menjelaskan teknik mendengar aktif dan memurnikan kefahaman murid terhadap laras serta konteks ujaran.`
        ],
        p4: [
          `Murid menjawab soalan respons mendengar secara <strong>terbeza</strong>: kumpulan bimbingan (${tpLow}) melengkapkan jadual isi berpandu, manakala kumpulan cemerlang (${tpHigh}) menaakul implikasi serta memberikan justifikasi lisan.`,
          `Murid membina respons lisan menggunakan sebutan baku dan ayat yang gramatis.`
        ],
        p5: [
          `Perbincangan jawapan secara dua hala bersama guru dan rakan bagi menilai ketepatan maklumat yang dicatat.`,
          `Guru melaksanakan Pentaksiran Bilik Darjah (PBD) lisan serta memberikan maklum balas pembetulan segera.`
        ],
        p6: [
          `Murid secara rawak merumuskan isi utama pelajaran dan nilai murni daripada tajuk <em>${t}</em>.`,
          `Guru menugaskan latihan mendengar kendiri sebagai pengukuhan sesi seterusnya.`
        ]
      },
      {
        label: 'Rally Table • Peta Pokok • Pembelajaran Masteri',
        p1: [
          `Guru memaparkan gambar rangsangan berkaitan <em>${t}</em> dan mengemukakan soalan tekaan pantas untuk menarik minat murid.`,
          `Murid mengaitkan jawapan mereka dengan kepentingan kemahiran mendengar dalam kehidupan seharian.`
        ],
        p2: [
          `Murid mendengar rakaman dialog/taklimat bertema <em>${tm}</em> buat kali pertama untuk gambaran umum dan kali kedua untuk perincian fakta.`,
          `Dalam kumpulan kecil (<em>Rally Table</em>), murid bergilir-gilir menyenaraikan fakta tepat dan kosa kata penting ke dalam <strong>Peta Pokok</strong>.`
        ],
        p3: [
          `Wakil kumpulan membentangkan klasifikasi maklumat yang didengar dengan intonasi yang jelas dan bertatasusila.`,
          `Guru bertindak sebagai pemudah cara untuk mengesahkan ketepatan maksud istilah serta struktur ayat respons murid.`
        ],
        p4: [
          `Menggunakan pendekatan pembelajaran masteri dan <strong>aktiviti terbeza</strong>, murid melengkapkan latihan respons mendengar beraras sederhana hingga KBAT${spTag}.`,
          `Murid yang menguasai awal membantu rakan sebaya menyemak ketepatan isi utama.`
        ],
        p5: [
          `Pelaksanaan kuiz kilat lisan (<em>Quiz-Quiz-Trade</em>) untuk menguji daya tumpuan dan pemahaman mendengar murid.`,
          `Guru merekod tahap penguasaan PBD murid berdasarkan ketepatan respons.`
        ],
        p6: [
          `Murid melengkapkan kad refleksi ringkas (<em>Exit Ticket</em>) tentang satu perkara baharu yang dipelajari hari ini.`,
          `Guru merumuskan keseluruhan PdPc dan mengingatkan persediaan topik seterusnya.`
        ]
      },
      {
        label: 'Teknik 5W1H • Kontekstual • Semakan Rakan Sebaya',
        p1: [
          `Guru bercerita tentang satu situasi semasa yang berkait rapat dengan <em>${t}</em> untuk merangsang rasa ingin tahu murid.`,
          `Murid berkongsi reaksi spontan dan menyatakan hubung kaitnya dengan objektif pembelajaran.`
        ],
        p2: [
          `Murid mendengar bacaan petikan/ujaran bertema <em>${tm}</em> sambil mengaplikasikan teknik <strong>5W1H</strong> (Apa, Siapa, Bila, Di mana, Mengapa, Bagaimana).`,
          `Murid menyaring fakta sahih dan mengenal pasti maklumat tersirat secara kolaboratif.`
        ],
        p3: [
          `Wakil kumpulan menerangkan jawapan 5W1H di hadapan kelas menggunakan bahasa Melayu baku yang kemas.`,
          `Guru membimbing murid membezakan fakta utama dengan huraian sampingan dalam wacana lisan.`
        ],
        p4: [
          `Murid menyusun semula maklumat yang didengar menjadi satu penyampaian lisan ringkas secara <strong>terbeza</strong> (rangka kata kunci bagi ${tpLow}; huraian kritis bagi ${tpHigh}).`,
          `Sesi maklum balas segera dilaksanakan antara pasangan dalam kumpulan.`
        ],
        p5: [
          `Pentaksiran formatif dilaksanakan menerusi sesi soal jawab spontan dan semakan senarai semak rakan sebaya.`,
          `Guru meneguhkan aspek kesantunan bahasa dan kejelasan pengucapan murid.`
        ],
        p6: [
          `Dua orang murid merumuskan pengajaran utama bertemakan <em>${tm}</em>.`,
          `Guru memberikan panduan bacaan awal (<em>Flipped Classroom</em>) bagi kelas berikutnya.`
        ]
      }
    ],

    BERTUTUR_PERBINCANGAN: [
      {
        label: 'Team Stand-N-Share • Kertas Mahjung • Terbeza Peranan',
        p1: [
          `Guru menayangkan klip video/isu semasa berkaitan <em>${t}</em> dan mengemukakan soalan pemula untuk mencungkil pengetahuan sedia ada murid.`,
          `Sumbang saran dua hala antara guru dan murid bagi mengaitkan isu dengan objektif pertuturan${spTag}.`
        ],
        p2: [
          `Murid dibahagikan kepada empat kumpulan kecil dan dibekalkan kertas mahjung untuk meneroka subtopik berbeza bertemakan <em>${tm}</em>.`,
          `Setiap ahli membahagikan peranan secara <strong>terbeza</strong> (pencatat fakta, penghurai contoh, penyampai utama) bagi merangka isi perbincangan.`
        ],
        p3: [
          `Setiap kumpulan berkongsi idea melalui aktiviti <em>Team Stand-N-Share</em> dengan sebutan baku, intonasi wajar dan bahasa yang santun.`,
          `Guru memberikan panduan teknik penyampaian lisan yang tersusun serta memurnikan struktur ayat pertuturan murid.`
        ],
        p4: [
          `Murid mengembangkan hujah kumpulan dengan mengemukakan sekurang-kurangnya dua cadangan penyelesaian atau perbandingan bernas berkaitan <em>${t}</em>.`,
          `Kumpulan lain mengajukan soalan bercapah aras KBAT untuk dijawab secara spontan.`
        ],
        p5: [
          `Guru dan rakan sebaya menilai penyampaian kumpulan berdasarkan ketepatan isi, kelancaran, tatabahasa dan keyakinan diri (PBD).`,
          `Maklum balas konstruktif diberikan serta-merta untuk penambahbaikan pengucapan.`
        ],
        p6: [
          `Murid merumuskan gagasan utama perbincangan serta nilai kerjasama dan hemah tinggi.`,
          `Guru menggalakkan murid berlatih mengulas isu semasa di luar bilik darjah.`
        ]
      },
      {
        label: 'Main Peranan (Role Play) • Simulasi Temu Bual • PBD Lisan',
        p1: [
          `Guru mengemukakan contoh situasi sebenar (wawancara / taklimat / perbualan rasmi) berkaitan <em>${t}</em> untuk merangsang minat murid.`,
          `Murid mengenal pasti ciri-ciri komunikasi berkesan dan kesantunan berbahasa.`
        ],
        p2: [
          `Dalam kumpulan berpasangan/bertiga, murid meneliti bahan rangsangan bertema <em>${tm}</em> dan merangka skrip ringkas temu bual atau main peranan.`,
          `Pelaksanaan <strong>terbeza proses</strong>: murid ${tpLow} dibekalkan kad panduan soalan/frasa wacana, manakala murid ${tpHigh} membina dialog spontan berserta ungkapan menarik.`
        ],
        p3: [
          `Murid berlatih mempersembahkan simulasi/dialog dalam kumpulan kecil sambil menyemak kelancaran sebutan dan kesesuaian laras bahasa.`,
          `Guru memantau setiap kumpulan dan memperbetul kesalahan istilah atau intonasi secara langsung.`
        ],
        p4: [
          `Beberapa kumpulan mempersembahkan aktiviti <em>Role Play</em> / wawancara bertajuk <em>${t}</em> di hadapan kelas dengan penuh keyakinan.`,
          `Murid lain mencatat isi penting yang diperoleh daripada persembahan rakan dalam pengurusan grafik.`
        ],
        p5: [
          `Penilaian rakan sebaya (<em>Two Stars and a Wish</em>) dan pentaksiran PBD guru terhadap kelancaran, ketepatan isi dan adab berkomunikasi.`,
          `Guru memuji kekuatan penyampaian dan menegur kesalahan bahasa secara membina.`
        ],
        p6: [
          `Wakil murid menyatakan kesimpulan isi pelajaran dan refleksi keyakinan bertutur.`,
          `Guru memberikan latihan pengukuhan lisan untuk persediaan sesi akan datang.`
        ]
      },
      {
        label: 'Hot Seat (Kerusi Panas) • Soalan Bercapah KBAT',
        p1: [
          `Guru mengimbas pengetahuan lepas murid menerusi satu pernyataan provokatif berkaitan <em>${t}</em>.`,
          `Murid menyatakan pendirian awal (setuju/tidak setuju) beserta satu alasan ringkas.`
        ],
        p2: [
          `Murid meneliti teks dan bahan visual bertemakan <em>${tm}</em> untuk mengenal pasti fakta utama, punca dan kesan.`,
          `Secara berkumpulan, murid merangka 3 soalan bercapah aras KBAT untuk diajukan semasa sesi <em>Hot Seat</em>.`
        ],
        p3: [
          `Seorang wakil daripada setiap kumpulan duduk di <em>Kerusi Panas (Hot Seat)</em> untuk menerangkan maklumat dan menjawab persoalan rakan secara spontan.`,
          `Guru membimbing penyoal dan responden agar menggunakan laras bahasa formal dan ayat yang gramatis.`
        ],
        p4: [
          `Aktiviti <strong>terbeza</strong>: murid melengkapkan peta minda dapatan <em>Hot Seat</em> (murid ${tpLow} menyenaraikan 3 isi asas; murid ${tpHigh} menambah 2 huraian kritis serta cadangan penambahbaikan).`,
          `Murid berkongsi satu idea paling bernas dengan pasangan sebelah.`
        ],
        p5: [
          `Guru melaksanakan PBD formatif ke atas kebolehan bersoal jawab, ketepatan hujah dan tatasusila murid.`,
          `Sesi ulasan pantas dijalankan bagi memurnikan kosa kata dan gaya penyampaian.`
        ],
        p6: [
          `Murid merumuskan pelajaran hari ini dan melengkapkan refleksi kendiri ringkas.`,
          `Guru menutup sesi dengan penekanan nilai rasional dan saling menghormati.`
        ]
      }
    ],

    BERTUTUR_RUNDING_ULAS: [
      {
        label: 'Forum / Mini Debat • Hujah Rasional & Bertatasusila',
        p1: [
          `Guru memaparkan tajuk perbincangan/isu kontemporari berkaitan <em>${t}</em> dan menjelaskan kepentingan berhujah secara rasional serta bertatasusila.`,
          `Murid membuat perkaitan antara isu semasa dengan objektif pembelajaran${spTag}.`
        ],
        p2: [
          `Dalam kumpulan kecil (pro/kontra atau panel forum), murid meneroka bukti dan menyusun hujah bernas bertemakan <em>${tm}</em> ke dalam <strong>Peta Pelbagai Alir</strong>.`,
          `Guru menerapkan <strong>pendekatan terbeza</strong> dengan menyediakan bank frasa penanda wacana rundingan bagi murid yang memerlukan sokongan (${tpLow}).`
        ],
        p3: [
          `Setiap panel/kumpulan membentangkan hujah asas dan menyatakan pendirian secara jelas, lancar serta meyakinkan.`,
          `Guru memurnikan teknik penyampaian hujah, laras bahasa formal dan cara menyanggah pendapat dengan sopan.`
        ],
        p4: [
          `Sesi mini debat/forum terbuka: murid berunding untuk menerima atau menolak hujah rakan berserta bukti dan contoh relevan berkaitan <em>${t}</em>.`,
          `Murid mencatat rumusan kata sepakat yang dicapai oleh kelas.`
        ],
        p5: [
          `Penilaian rubrik bertutur (isi, kelancaran, tatabahasa, intonasi dan kesantunan) oleh guru serta penilai rakan sebaya.`,
          `Guru memberikan ulasan penambahbaikan berfokus kepada aspek pematangan hujah.`
        ],
        p6: [
          `Pengerusi forum/wakil murid merumuskan resolusi perbincangan bertemakan <em>${tm}</em>.`,
          `Guru menugaskan murid membuat catatan ringkas isu semasa sebagai persediaan ujian bertutur.`
        ]
      },
      {
        label: 'Klinik Ujian Bertutur • Simulasi Individu & Kumpulan',
        p1: [
          `Guru mengingatkan semula kriteria pemarkahan ujian bertutur dan menayangkan contoh penyampaian lisan cemerlang berkaitan <em>${t}</em>.`,
          `Murid mengenal pasti elemen kekuatan seperti sebutan baku, kosa kata luas dan keyakinan diri.`
        ],
        p2: [
          `Setiap kumpulan menerima kad tugasan bertemakan <em>${tm}</em> dan merangka isi ulasan lisan berstruktur (pendahuluan ringkas, 2–3 isi berserta contoh, penutup).`,
          `Murid berlatih menyampaikan ulasan secara individu (1–2 minit) di hadapan ahli kumpulan masing-masing.`
        ],
        p3: [
          `Ahli kumpulan memberikan maklum balas segera terhadap kelancaran dan kejelasan isi rakan (<em>Peer Coaching</em>).`,
          `Guru membimbing kumpulan yang memerlukan bantuan menyusun ayat majmuk dan penanda wacana lisan.`
        ],
        p4: [
          `Simulasi pusingan bertutur kumpulan di hadapan kelas secara <strong>terbeza</strong>: murid berinteraksi secara spontan untuk membincangkan jalan penyelesaian isu <em>${t}</em>.`,
          `Murid menyisipkan sekurang-kurangnya satu peribahasa atau ungkapan menarik dalam hujah.`
        ],
        p5: [
          `Guru melaksanakan pentaksiran PBD formatif menggunakan senarai semak kemahiran bertutur.`,
          `Sesi soal jawab refleksi kelemahan lazim seperti penggunaan kata pengisi dan intonasi mendatar.`
        ],
        p6: [
          `Murid menyenaraikan satu aspek kekuatan dan satu sasaran penambahbaikan bertutur masing-masing.`,
          `Guru merumuskan sesi dan memberikan dorongan keyakinan diri.`
        ]
      },
      {
        label: 'Pembelajaran Berasaskan Masalah (PBM) • 3 Stray 1 Stay',
        p1: [
          `Guru mengemukakan satu senario masalah sebenar berkaitan <em>${t}</em> dan mencabar murid memikirkan solusi terbaik.`,
          `Sumbang saran awal antara guru dengan murid mengenai punca utama senario tersebut.`
        ],
        p2: [
          `Melalui pendekatan Pembelajaran Berasaskan Masalah (PBM), setiap kumpulan menganalisis bahan teks bertema <em>${tm}</em> dan merundingkan tiga cadangan penyelesaian paling praktikal.`,
          `Hasil rundingan dipetakan secara kemas pada kertas sebak.`
        ],
        p3: [
          `Pelaksanaan aktiviti <em>3 Stray 1 Stay</em>: seorang wakil kekal menerangkan justifikasi kumpulan manakala tiga ahli lain bergerak meninjau dan menyoal kumpulan lain.`,
          `Guru memantau ketepatan penggunaan bahasa formal semasa sesi penerangan.`
        ],
        p4: [
          `Ahli kumpulan kembali bergabung untuk memurnikan cadangan berdasarkan maklum balas yang diperoleh (<strong>terbeza produk</strong> mengikut keupayaan huraian kumpulan).`,
          `Setiap kumpulan membentangkan satu keputusan muktamad yang paling meyakinkan.`
        ],
        p5: [
          `Undian rakan sebaya bagi cadangan terbaik disertai pentaksiran PBD guru terhadap kemahiran berunding dan mengulas.`,
          `Guru mengulas ketepatan bahasa dan kematangan pemikiran kritis murid.`
        ],
        p6: [
          `Murid membuat kesimpulan pelajaran dan mengaitkan penyelesaian masalah dengan nilai tanggungjawab.`,
          `Guru memberikan tugasan bacaan awal bagi sesi PdPc akan datang.`
        ]
      }
    ],

    MEMBACA_MEKANIS: [
      {
        label: 'Bacaan Bergilir Ekspresif • Pemodelan Intonasi & Nada',
        p1: [
          `Guru menayangkan klip pendek pembaca berita/pengucapan awam atau bahan promosi berkaitan <em>${t}</em> sebagai rangsangan.`,
          `Murid bersoal jawab tentang perbezaan nada, jeda dan intonasi yang berkesan semasa membaca secara mekanis.`
        ],
        p2: [
          `Guru memodelkan bacaan perenggan pertama petikan bertema <em>${tm}</em> dengan sebutan baku, jeda dan intonasi yang tepat.`,
          `Secara berpasangan, murid berlatih membaca petikan secara bergilir-gilir sambil menandakan tanda baca dan penekanan suara.`
        ],
        p3: [
          `Beberapa orang murid dipilih secara rawak untuk membaca perenggan teks di hadapan kelas mengikut nada yang sesuai${spTag}.`,
          `Rakan sekelas dan guru memberikan pandangan membina tentang kelancaran, sebutan dan artikulasi.`
        ],
        p4: [
          `Aktiviti <strong>terbeza</strong>: murid ${tpLow} berlatih bacaan berpandu dengan bimbingan guru pada perkataan sukar, manakala murid ${tpHigh} mempersembahkan bacaan ekspresif bahan promosi/karya dengan gaya penyampaian meyakinkan.`,
          `Murid turut mengenal pasti 3 maklumat utama daripada bahan yang dibaca.`
        ],
        p5: [
          `Pentaksiran PBD bacaan mekanis dijalankan menggunakan senarai semak sebutan baku, jeda, intonasi dan kelancaran.`,
          `Guru memurnikan kesalahan sebutan kata pinjaman atau imbuhan yang sering dikelirukan.`
        ],
        p6: [
          `Murid merumuskan panduan membaca mekanis yang baik serta isi kandungan petikan <em>${t}</em>.`,
          `Guru memberikan tugasan latihan bacaan lantang kendiri di rumah.`
        ]
      },
      {
        label: 'Rally Coach Bacaan • Semakan Sebutan Rakan Sebaya',
        p1: [
          `Guru menyemak persediaan awal murid dan mengimbas pengetahuan sedia ada berkaitan <em>${t}</em>.`,
          `Murid menyatakan tujuan pembacaan hari ini dan menghubungkaitkannya dengan objektif PdPc.`
        ],
        p2: [
          `Dalam kumpulan kecil (4–5 orang), setiap murid bergilir membaca satu perenggan petikan bertemakan <em>${tm}</em> menggunakan teknik <em>Rally Coach</em>.`,
          `Rakan pasangan bertindak sebagai jurulatih untuk menandakan perkataan yang memerlukan pembetulan sebutan atau intonasi.`
        ],
        p3: [
          `Setiap kumpulan membentangkan satu perenggan bacaan terbaik serta berkongsi pandangan tentang isi tersurat dan tersirat petikan.`,
          `Guru menerangkan peraturan sebutan baku dan kesesuaian nada mengikut laras teks.`
        ],
        p4: [
          `Murid melengkapkan latihan pemahaman ringkas berdasarkan petikan secara <strong>terbeza</strong> (soalan bertumpu bagi ${tpLow}; soalan bercapah KBAT bagi ${tpHigh}).`,
          `Guru memantau kemajuan individu secara berfokus.`
        ],
        p5: [
          `Semakan jawapan bersama kelas dan penilaian PBD formatif terhadap ketepatan bacaan serta pemahaman murid.`,
          `Guru memberikan pujian dan cadangan penambahbaikan intonasi.`
        ],
        p6: [
          `Beberapa orang murid secara rawak membuat kesimpulan tajuk perbincangan hari ini.`,
          `Guru memaklumkan bahan bacaan awal untuk pertemuan berikutnya.`
        ]
      },
      {
        label: 'Teater Pembaca Mini • Pembelajaran Masteri',
        p1: [
          `Guru memaparkan petikan dialog/pengumuman ringkas bertajuk <em>${t}</em> dan meminta dua murid membacanya dengan dua nada berbeza.`,
          `Murid berbincang bagaimana intonasi mempengaruhi pemahaman pendengar.`
        ],
        p2: [
          `Murid meneliti keseluruhan teks bertema <em>${tm}</em> secara berkumpulan dan membahagikan bahagian bacaan mengikut watak/perenggan (konsep Teater Pembaca Mini).`,
          `Murid menggariskan perkataan penting yang perlu diberi penekanan suara.`
        ],
        p3: [
          `Kumpulan mempersembahkan bacaan mekanis berpadu secara bergilir di hadapan kelas dengan penuh penghayatan.`,
          `Guru mengulas ketepatan jeda, kelantangan suara dan kesesuaian nada setiap kumpulan.`
        ],
        p4: [
          `Menggunakan pendekatan pembelajaran masteri dan <strong>aktiviti terbeza</strong>, murid menjawab 3 soalan pemahaman teks serta menyenaraikan 3 kata kunci baharu${spTag}.`,
          `Murid menyemak jawapan bersama ahli kumpulan.`
        ],
        p5: [
          `Guru melaksanakan PBD membaca dan memberikan maklum balas khusus kepada murid yang masih memerlukan bimbingan kelancaran.`,
          `Sesi soal jawab pengukuhan makna perkataan dijalankan.`
        ],
        p6: [
          `Murid merumuskan mesej teks dan nilai murni yang dipelajari.`,
          `Guru menutup PdPc dengan latihan bacaan susulan.`
        ]
      }
    ],

    MEMBACA_MAKNA_KOSA: [
      {
        label: 'Eksplorasi PRPM / Kamus & Glosari • Teknik QUACK • Gallery Walk',
        p1: [
          `Guru memaparkan beberapa istilah/rangkai kata menarik berkaitan <em>${t}</em> dan meminta murid meneka maksudnya berdasarkan pengetahuan sedia ada.`,
          `Sumbang saran awal mengaitkan kepentingan ketepatan kosa kata dengan objektif pembelajaran${spTag}.`
        ],
        p2: [
          `Murid membaca petikan bertemakan <em>${tm}</em> menggunakan teknik bacaan <strong>QUACK</strong> sambil mengeluarkan perkataan, istilah dan rangkai kata sukar.`,
          `Murid merujuk <strong>Pusat Rujukan Persuratan Melayu (PRPM)</strong>, Kamus Dewan atau Glosari untuk mendapatkan makna tepat mengikut konteks petikan.`
        ],
        p3: [
          `Wakil kumpulan membentangkan makna rangkai kata/istilah yang ditemui dan menjelaskan perbezaan maksud literal berbanding konteks teks.`,
          `Guru memurnikan tafsiran makna serta membimbing penggunaan istilah dalam laras bahasa yang tepat.`
        ],
        p4: [
          `Secara <strong>terbeza</strong>, murid membina ayat baharu daripada kosa kata sasaran: kumpulan ${tpLow} membina 3 ayat tunggal/mudah berpandu, manakala kumpulan ${tpHigh} menghasilkan satu perenggan padat yang menyisipkan sekurang-kurangnya 4 istilah baharu.`,
          `Hasil kerja kumpulan dipaparkan pada kertas sebak untuk sesi <em>Gallery Walk</em>.`
        ],
        p5: [
          `Murid bergerak melakukan <em>Gallery Walk</em> bagi menyemak ketepatan makna dan kegramatisan ayat kumpulan lain serta meninggalkan nota pelekat ulasan.`,
          `Guru melaksanakan PBD formatif dan membetulkan kesalahan penggunaan kata secara segera.`
        ],
        p6: [
          `Murid merumuskan sekurang-kurangnya 4 kosa kata baharu yang dikuasai hari ini dalam buku catatan glosari peribadi.`,
          `Guru memberikan tugasan mencari 3 istilah tambahan bertema <em>${tm}</em>.`
        ]
      },
      {
        label: 'Teknik CHATT • Peta Buih Kosa Kata • Think-Pair-Share',
        p1: [
          `Guru menunjukkan infografik ringkas berkaitan <em>${t}</em> dan bersoal jawab dengan murid mengenai istilah utama yang tertera.`,
          `Murid menghubungkaitkan perbendaharaan kata tersebut dengan tajuk pelajaran hari ini.`
        ],
        p2: [
          `Murid membaca teks bertema <em>${tm}</em> mengaplikasikan teknik <strong>CHATT</strong> (menggariskan kata kunci, menandakan istilah dan mencatat definisi ringkas).`,
          `Secara berpasangan (<em>Think-Pair-Share</em>), murid memetakan perkataan sasaran beserta sinonim dan maksud konteks ke dalam <strong>Peta Buih</strong>.`
        ],
        p3: [
          `Beberapa pasangan menerangkan maksud rangkai kata pilihan di papan putih dan mengujinya dalam satu contoh ayat lisan.`,
          `Guru menerangkan kaedah meneka makna perkataan melalui petunjuk konteks (<em>context clues</em>) sebelum merujuk kamus.`
        ],
        p4: [
          `Aktiviti <strong>terbeza</strong>: murid melengkapkan latihan memadankan makna dan menjawab soalan pemahaman kosa kata (murid ${tpLow} dibantu senarai pilihan makna; murid ${tpHigh} menerangkan maksud rangkai kata dengan ayat sendiri tanpa menyalin teks).`,
          `Guru membimbing murid yang memerlukan sokongan secara individu.`
        ],
        p5: [
          `Kuiz kilat kosa kata secara berkumpulan untuk menguji kefahaman makna dan ketepatan aplikasi dalam ayat.`,
          `Guru merekod tahap penguasaan PBD murid berdasarkan ketepatan latihan.`
        ],
        p6: [
          `Murid menyatakan kesimpulan tajuk dan memilih satu istilah baharu yang paling menarik untuk digunakan dalam karangan.`,
          `Guru merumuskan PdPc dan memberikan latihan pengukuhan kendiri.`
        ]
      },
      {
        label: 'Pembelajaran Masteri • Peta Pokok Istilah • Semakan Silang',
        p1: [
          `Guru memilih seorang murid membaca petikan pembuka berkaitan <em>${t}</em> dan menyoal maksud dua ungkapan penting dalamnya.`,
          `Murid meramalkan kandungan keseluruhan teks berdasarkan kata kunci tersebut.`
        ],
        p2: [
          `Murid meneliti keseluruhan petikan bertemakan <em>${tm}</em> dan mengelaskan kosa kata baharu (kata umum, istilah bidang, ungkapan menarik) ke dalam <strong>Peta Pokok</strong>.`,
          `Setiap kumpulan mengesahkan makna tepat menggunakan kamus atau glosari.`
        ],
        p3: [
          `Ketua kumpulan membentangkan dapatan <em>Peta Pokok</em> serta mengaitkan maksud ungkapan dengan mesej utama penulis.`,
          `Guru mengukuhkan pemahaman murid tentang peluasan makna dan ketepatan diksi.`
        ],
        p4: [
          `Menggunakan pendekatan pembelajaran masteri dan <strong>tugasan terbeza</strong>, murid menjawab latihan pemahaman rangkai kata serta membina ayat gramatis mengikut konteks${spTag}.`,
          `Murid saling menyemak ayat pasangan bagi memastikan tiada kesalahan imbuhan atau ejaan.`
        ],
        p5: [
          `Sesi perbincangan jawapan kelas dan semakan PBD oleh guru bagi memastikan sekurang-kurangnya 80% murid menguasai objektif.`,
          `Ulasan pemurnian diberikan terhadap ayat yang kurang tepat maksudnya.`
        ],
        p6: [
          `Murid melengkapkan <em>Exit Ticket</em> dengan menulis satu ayat gramatis menggunakan istilah baharu hari ini.`,
          `Guru menutup sesi dan memaklumkan fokus kelas seterusnya.`
        ]
      }
    ],

    MEMBACA_PROSES_INFERENS: [
      {
        label: 'Teknik SQ3R • Peta Buih Berganda • Pendekatan Terbeza KBAT',
        p1: [
          `Guru memaparkan dua bahan rangsangan ringkas (petikan pendek & grafik) berkaitan <em>${t}</em> untuk mencetuskan persoalan awal murid.`,
          `Sumbang saran guru dan murid mengaitkan fokus bahan dengan objektif pembelajaran${spTag}.`
        ],
        p2: [
          `Murid membaca petikan bertemakan <em>${tm}</em> secara mentalis menggunakan teknik bacaan <strong>SQ3R</strong> (<em>Survey, Question, Read, Recite, Review</em>).`,
          `Dalam kumpulan koperatif, murid mengekstrak persamaan/perbezaan maklumat serta bukti teks ke dalam <strong>Peta Buih Berganda</strong>.`
        ],
        p3: [
          `Wakil kumpulan membentangkan analisis maklumat tersurat, maklumat tersirat dan inferens yang diperoleh daripada pelbagai bahan.`,
          `Guru memurnikan teknik menjawab soalan pemahaman berstruktur menggunakan ayat yang lengkap dan tepat.`
        ],
        p4: [
          `Murid melaksanakan latihan pemahaman <strong>terbeza</strong>: kumpulan ${tpLow} menjawab soalan fakta tersurat dengan bimbingan kata kunci, manakala kumpulan ${tpHigh} membina jawapan inferens dan pendapat KBAT berserta huraian matang.`,
          `Murid membandingkan jawapan bersama ahli kumpulan untuk penambahbaikan.`
        ],
        p5: [
          `Semakan silang jawapan mengikut skema pemarkahan bersama guru dan rakan sekelas.`,
          `Guru melaksanakan PBD membaca dan mengenal pasti murid yang memerlukan bimbingan susulan.`
        ],
        p6: [
          `Beberapa orang murid merumuskan isi penting teks serta nilai murni daripada tajuk <em>${t}</em>.`,
          `Guru memberikan latihan pengukuhan pemahaman sebagai tindak susul.`
        ]
      },
      {
        label: 'Konstruktivisme • Kad KWLH & Teknik ACID • Gallery Walk',
        p1: [
          `Guru mengimbas pengetahuan sedia ada murid dengan bercerita tentang fenomena berkaitan <em>${t}</em> dan meminta murid mengisi ruang <strong>K</strong> (Tahu) dan <strong>W</strong> (Ingin Tahu) pada kad <strong>KWLH</strong>.`,
          `Murid mengaitkan jangkaan awal mereka dengan subtopik PdPc.`
        ],
        p2: [
          `Murid meneroka teks pelbagai bahan bertema <em>${tm}</em> secara konstruktivisme sambil menandakan teks dengan teknik <strong>ACID</strong> (<em>Agree, Confusing, Interesting, Disagree</em>).`,
          `Secara berpasangan, murid mengenal pasti fokus utama bahan, isi tersurat dan alasan inferens.`
        ],
        p3: [
          `Wakil kumpulan membentangkan dapatan <em>ACID</em> dan menerangkan justifikasi mereka dengan merujuk bukti tepat daripada petikan.`,
          `Guru mengukuhkan kemahiran menaakul maklumat tersirat dan cara menyusun jawapan pemahaman yang kemas.`
        ],
        p4: [
          `Melalui <strong>aktiviti terbeza</strong>, setiap kumpulan menyiapkan peta pemikiran perbandingan bahan pada kertas sebak dan menjawab satu soalan KBAT terbuka berkaitan <em>${t}</em>.`,
          `Sesi <em>Gallery Walk</em> dijalankan bagi membolehkan murid menilai dan menambah baik idea kumpulan lain.`
        ],
        p5: [
          `Guru menjalankan pentaksiran formatif (PBD) berdasarkan ketepatan analisis bahan dan mutu jawapan soalan pemahaman.`,
          `Perbincangan dua hala memurnikan kesalahan bahasa dalam jawapan murid.`
        ],
        p6: [
          `Murid melengkapkan ruang <strong>L</strong> (Dipelajari) dan <strong>H</strong> (Bagaimana Tahu Lebih Lanjut) pada kad <strong>KWLH</strong>.`,
          `Guru merumuskan keseluruhan pembelajaran hari ini.`
        ]
      },
      {
        label: 'Pembelajaran Berasaskan Masalah (PBM) • Round Table Bukti Teks',
        p1: [
          `Guru mengemukakan satu persoalan mencabar berkaitan <em>${t}</em> berdasarkan isu semasa untuk merangsang pemikiran kritis murid.`,
          `Murid mengemukakan pandangan awal sebelum meneroka bahan teks sebenar.`
        ],
        p2: [
          `Dalam kumpulan kecil, murid membaca petikan dan bahan grafik bertemakan <em>${tm}</em> untuk mengumpul maklumat bagi menyelesaikan persoalan yang dikemukakan (PBM).`,
          `Menggunakan teknik <em>Round Table</em>, setiap ahli mencatat satu bukti teks atau inferens secara bergilir.`
        ],
        p3: [
          `Setiap kumpulan menerangkan rumusan analisis maklumat dan perkaitan antara bahan 1 dengan bahan 2 di hadapan kelas.`,
          `Guru menjelaskan strategi mengenal pasti kata tugas soalan dan mengelakkan kesilapan menyalin bulat-bulat.`
        ],
        p4: [
          `Murid melengkapkan lembaran latihan pemahaman beraras <strong>terbeza</strong> (pemulihan: mengenal pasti 3 isi daripada teks; pengukuhan/pengayaan: mensintesis maklumat daripada dua bahan dan memberikan cadangan KBAT).`,
          `Guru membimbing kumpulan sasaran secara berfokus.`
        ],
        p5: [
          `Perbincangan jawapan secara kelas dengan semakan ketepatan isi, ejaan dan binaan ayat.`,
          `Guru merekod penguasaan PBD murid dan memberi maklum balas pembinaan.`
        ],
        p6: [
          `Wakil murid merumuskan dapatan utama daripada kedua-dua bahan bacaan.`,
          `Guru mengingatkan persediaan bacaan awal untuk sesi PdPc seterusnya.`
        ]
      }
    ],

    MEMBACA_EKSTENSIF_FIKSYEN: [
      {
        label: 'Book Talk • Peta Alir Peristiwa • 3 Stray 1 Stay',
        p1: [
          `Guru menayangkan kulit buku/petikan pembuka karya bertajuk <em>${t}</em> dan mencungkil pengalaman bacaan sedia ada murid.`,
          `Murid meramalkan tema, watak dan konflik berdasarkan bahan rangsangan.`
        ],
        p2: [
          `Murid membaca petikan karya fiksyen/bukan fiksyen bertema <em>${tm}</em> secara senyap dan menandakan peristiwa menarik serta nilai murni.`,
          `Dalam kumpulan, murid menyusun kronologi peristiwa penting atau maklumat utama ke dalam <strong>Peta Alir</strong>.`
        ],
        p3: [
          `Aktiviti <em>3 Stray 1 Stay</em>: wakil kumpulan berkongsi ulasan bacaan (<em>Book Talk</em>) tentang sinopsis, nilai dan pengajaran karya kepada pelawat kumpulan lain.`,
          `Guru memperkukuh teknik menghuraikan peristiwa berserta bukti teks yang tepat.`
        ],
        p4: [
          `Tugasan <strong>terbeza</strong>: murid ${tpLow} melengkapkan jadual 3 peristiwa dan nilai berpandu, manakala murid ${tpHigh} menulis ulasan kritis tentang kerelevanan karya <em>${t}</em> dengan kehidupan remaja masa kini.`,
          `Murid bertukar pendapat secara berpasangan mengenai pengajaran yang paling berkesan.`
        ],
        p5: [
          `Guru melaksanakan PBD membaca dan menyemak ketepatan format jawapan berasaskan bahan fiksyen/bukan fiksyen.`,
          `Maklum balas segera diberikan terhadap kematangan huraian murid.`
        ],
        p6: [
          `Murid merumuskan pengajaran utama karya dan menyarankan satu bahan bacaan lanjutan berkaitan <em>${tm}</em>.`,
          `Guru menggalakkan budaya membaca luas (NILAM) sebagai amalan berterusan.`
        ]
      },
      {
        label: 'Bacaan Terarah • Hot Seat Watak • Pengurusan Grafik',
        p1: [
          `Guru mengaitkan konflik kehidupan harian murid dengan situasi dalam bahan bacaan bertajuk <em>${t}</em>.`,
          `Sumbang saran awal untuk menentukan fokus bacaan ekstensif hari ini${spTag}.`
        ],
        p2: [
          `Murid membaca petikan secara individu dan secara berpasangan mengenal pasti maklumat penting, latar serta perwatakan.`,
          `Dapatan bacaan dipindahkan ke dalam <strong>Peta Pokok</strong> yang kemas.`
        ],
        p3: [
          `Aktiviti <em>Hot Seat</em>: murid yang terpilih melakonkan peranan watak/penulis untuk menjawab soalan rakan tentang tindakan, sebab dan kesannya dalam teks.`,
          `Guru memandu perbincangan agar murid mengaitkan jawapan dengan bukti sahih dalam bahan.`
        ],
        p4: [
          `Pendekatan <strong>terbeza</strong>: murid melengkapkan latihan pemahaman ekstensif mengikut tahap penguasaan (soalan fakta asas hingga soalan penilaian kritis dan nilai murni).`,
          `Murid membincangkan jawapan terbaik bersama guru dan rakan.`
        ],
        p5: [
          `Semakan tugasan oleh guru dan pentaksiran PBD ke atas keupayaan memproses maklumat dan menghayati karya.`,
          `Guru memberikan ulasan penambahbaikan penulisan jawapan.`
        ],
        p6: [
          `Dua orang murid merumuskan pengajaran dan nilai daripada teks <em>${t}</em>.`,
          `Guru memberikan tugasan bacaan bab/petikan seterusnya.`
        ]
      },
      {
        label: 'Inkuiri Teks • Think-Pair-Share • Exit Ticket',
        p1: [
          `Guru memaparkan petikan kata-kata hikmah/dialog penting berkaitan <em>${t}</em> dan meminta murid menafsirkan maksud tersiratnya.`,
          `Murid menghubungkaitkan petikan tersebut dengan objektif pembelajaran.`
        ],
        p2: [
          `Murid meneroka teks bacaan bertema <em>${tm}</em> secara inkuiri untuk mencari bukti yang menyokong atau menyangkal tanggapan awal mereka.`,
          `Secara berpasangan (<em>Think-Pair-Share</em>), murid membanding beza dua maklumat atau peristiwa utama daripada bahan.`
        ],
        p3: [
          `Beberapa pasangan membentangkan perbandingan maklumat serta kosa kata menarik yang ditemui dalam bahan bacaan.`,
          `Guru merumuskan ciri-ciri gaya penyampaian teks dan ketepatan maklumat.`
        ],
        p4: [
          `Murid menghasilkan satu nota ulasan bacaan ringkas secara <strong>terbeza</strong> (templat berpandu bagi ${tpLow}; perenggan ulasan kritis berserta ungkapan menarik bagi ${tpHigh}).`,
          `Rakan sebelah menyemak kejelasan isi dan tatabahasa.`
        ],
        p5: [
          `Guru menilai hasil ulasan bacaan murid untuk PBD dan membincangkan contoh jawapan berkualiti di hadapan kelas.`,
          `Peneguhan diberikan terhadap kosa kata dan nilai murni.`
        ],
        p6: [
          `Murid melengkapkan <em>Exit Ticket</em> dengan menulis satu iktibar utama yang boleh diamalkan dalam kehidupan.`,
          `Guru menutup PdPc dengan pengayaan bacaan kendiri.`
        ]
      }
    ],

    MENULIS_MAKLUMAT_ULASAN: [
      {
        label: 'Flipped Classroom • Analisis Bahan Grafik • Penulisan Terbeza',
        p1: [
          `Guru mengimbas pengetahuan sedia ada murid dan menyemak nota persediaan awal (<em>Flipped Classroom</em>) berkaitan <em>${t}</em>.`,
          `Sumbang saran guru dan murid mengenai ciri-ciri penulisan maklumat/ulasan yang padat dan meyakinkan.`
        ],
        p2: [
          `Murid meneliti gambar rajah/infografik dan petikan bertemakan <em>${tm}</em> untuk mengenal pasti isi tersurat dan isi tersirat.`,
          `Dalam kumpulan kecil, murid menyusun maklumat dan hujah justifikasi ke dalam <strong>Peta Pokok</strong>.`
        ],
        p3: [
          `Wakil kumpulan membentangkan kerangka maklumat yang diperoleh daripada bahan rangsangan.`,
          `Guru menerangkan teknik mengolah isi menjadi perenggan justifikasi/ulasan yang kohesif menggunakan penanda wacana yang sesuai${spTag}.`
        ],
        p4: [
          `Murid menulis perenggan ulasan/justifikasi secara <strong>terbeza</strong>: kumpulan ${tpLow} melengkapkan perenggan menggunakan kerangka ayat berpandu, manakala kumpulan ${tpHigh} menghasilkan ulasan kritis lengkap dengan huraian tersirat dan peribahasa.`,
          `Guru memantau dan membimbing ketepatan struktur ayat murid.`
        ],
        p5: [
          `Beberapa orang murid dipilih secara rawak untuk membaca hasil penulisan mereka untuk ulasan bersama guru dan rakan.`,
          `Guru melaksanakan PBD menulis serta menyemak ejaan, imbuhan dan tanda baca.`
        ],
        p6: [
          `Murid merumuskan teknik penulisan ulasan/maklumat yang berkesan bagi tajuk <em>${t}</em>.`,
          `Guru memberikan latihan pengukuhan penulisan sebagai tugasan lanjutan.`
        ]
      },
      {
        label: 'Round Table Fakta • Pengurusan Grafik • Semakan Rakan Sebaya',
        p1: [
          `Guru memaparkan petikan ringkas berkaitan <em>${t}</em> dan menyoal murid apakah maklumat terpenting yang wajar diketengahkan.`,
          `Murid mengaitkan jawapan dengan objektif PdPc hari ini.`
        ],
        p2: [
          `Melalui aktiviti <em>Round Table</em>, setiap ahli kumpulan menyumbang satu fakta, contoh atau penilaian secara bergilir berdasarkan bahan bertema <em>${tm}</em>.`,
          `Kumpulan menyaring dan menyusun isi mengikut urutan keutamaan dalam pengurusan grafik.`
        ],
        p3: [
          `Wakil kumpulan menerangkan justifikasi pemilihan isi mereka di hadapan kelas.`,
          `Guru menjelaskan cara membina ayat huraian yang gramatis serta mengelakkan pengulangan isi.`
        ],
        p4: [
          `Murid melengkapkan tugasan penulisan maklumat/justifikasi secara <strong>terbeza produk</strong> mengikut tahap penguasaan masing-masing.`,
          `Murid menyemak draf penulisan rakan sebelah menggunakan senarai semak bahasa.`
        ],
        p5: [
          `Pentaksiran formatif (PBD) dilaksanakan oleh guru terhadap ketepatan isi, koheren perenggan dan ketepatan tatabahasa.`,
          `Pembetulan segera dibuat terhadap kesalahan ayat lazim di papan putih.`
        ],
        p6: [
          `Murid menyatakan kesimpulan isi pelajaran dan nilai murni yang diterapkan.`,
          `Guru menutup sesi dengan makluman tajuk penulisan seterusnya.`
        ]
      },
      {
        label: 'Pembelajaran Masteri • Pengolahan Jadual ke Prosa',
        p1: [
          `Guru menunjukkan satu jadual data/poster ringkas bertajuk <em>${t}</em> dan mencungkil tafsiran awal murid.`,
          `Murid bersoal jawab tentang perbezaan maklumat tersurat dengan tafsiran tersirat.`
        ],
        p2: [
          `Secara berpasangan, murid memindahkan maklumat utama daripada bahan rangsangan bertema <em>${tm}</em> ke dalam borang kerangka isi.`,
          `Murid menentukan penanda wacana dan kosa kata tepat bagi setiap isi.`
        ],
        p3: [
          `Guru memodelkan penulisan satu perenggan contoh yang kemas dan gramatis di papan putih.`,
          `Murid mengenal pasti struktur ayat utama, ayat huraian dan ayat contoh dalam model tersebut.`
        ],
        p4: [
          `Menggunakan pendekatan pembelajaran masteri dan <strong>bimbingan terbeza</strong>, murid menghasilkan penulisan lengkap berdasarkan bahan rangsangan${spTag}.`,
          `Murid cemerlang membantu memurnikan draf rakan dalam kumpulan.`
        ],
        p5: [
          `Guru menyemak tugasan murid secara rawak dan melaksanakan PBD menulis.`,
          `Sesi soal jawab pemurnian bahasa dijalankan secara kelas.`
        ],
        p6: [
          `Murid melengkapkan refleksi ringkas tentang kemahiran menulis yang dikuasai hari ini.`,
          `Guru memberikan latihan pengayaan kendiri.`
        ]
      }
    ],

    MENULIS_KARANGAN_PROSA: [
      {
        label: 'Rumus Pendahuluan & I-H-C-U • Gallery Walk Kertas Sebak • Terbeza Produk',
        p1: [
          `Guru mencetuskan minat murid melalui bahan rangsangan visual/isu semasa berkaitan <em>${t}</em> dan mengimbas pengetahuan sedia ada tentang rumus binaan karangan.`,
          `Sumbang saran guru dan murid bagi menganalisis kehendak tugasan (tema, fokus dan format)${spTag}.`
        ],
        p2: [
          `Murid meneliti teks dan bahan rangsangan bertemakan <em>${tm}</em> secara berkumpulan untuk mengekstrak sekurang-kurangnya tiga isi utama serta contoh konkrit.`,
          `Murid menyusun kerangka karangan secara terancang ke dalam <strong>Peta Pokok</strong>.`
        ],
        p3: [
          `Guru menerangkan rumus pembinaan perenggan matang — <strong>Pendahuluan</strong> (Ayat Tema, Ayat Rangsangan, Ayat Arahan) serta pengembangan <strong>Perenggan Isi (Teknik I-H-C-U: Isi–Huraian–Contoh–Ungkapan)</strong>.`,
          `Wakil kumpulan membentangkan kerangka idea untuk dimurnikan bersama guru.`
        ],
        p4: [
          `Dalam kumpulan, murid membina perenggan lengkap pada kertas sebak secara <strong>terbeza</strong>: kumpulan ${tpLow} menggunakan kad panduan kata hubung & rangka ayat, manakala kumpulan ${tpHigh} memperkaya huraian dengan kosa kata luas, penanda wacana matang dan peribahasa berimpak tinggi.`,
          `Hasil penulisan ditampal pada dinding kelas untuk sesi <em>Gallery Walk</em>.`
        ],
        p5: [
          `Sesi <em>Gallery Walk</em> dan penilaian rakan sebaya (menyemak ketepatan isi, kohesi perenggan, ejaan dan tatabahasa).`,
          `Guru melaksanakan Pentaksiran Bilik Darjah (PBD) penulisan serta memberikan ulasan penambahbaikan secara langsung.`
        ],
        p6: [
          `Murid merumuskan ciri-ciri karangan cemerlang dan mencatat satu peribahasa baharu yang dipelajari.`,
          `Guru menugaskan murid melengkapkan karangan penuh secara individu sebagai latihan pengukuhan/pengayaan.`
        ]
      },
      {
        label: 'Klinik Karangan Berstruktur • Think-Pair-Share • Semakan Rubrik',
        p1: [
          `Guru memaparkan dua contoh perenggan karangan bertajuk <em>${t}</em> (satu sederhana, satu cemerlang) untuk dibandingkan oleh murid.`,
          `Murid mengenal pasti elemen yang menjadikan sesuatu perenggan lebih matang, kohesif dan menarik.`
        ],
        p2: [
          `Secara berpasangan (<em>Think-Pair-Share</em>), murid mencerakinkan kehendak soalan bertema <em>${tm}</em> dan merangka isi utama beserta huraian sebab-akibat dalam <strong>Peta Pelbagai Alir</strong>.`,
          `Murid memilih sekurang-kurangnya dua ungkapan menarik/peribahasa yang sepadan dengan tema.`
        ],
        p3: [
          `Beberapa pasangan membentangkan kerangka isi dan ayat topik mereka di hadapan kelas.`,
          `Guru memurnikan ketepatan fokus isi agar tidak terpesong daripada kehendak tugasan.`
        ],
        p4: [
          `Sesi penulisan individu/berpasangan mengikut <strong>pendekatan terbeza proses</strong>: guru mengadakan klinik bimbingan berfokus bagi murid ${tpLow} membina perenggan terpandu, manakala murid ${tpHigh} menghasilkan sekurang-kurangnya dua perenggan karangan beraras cemerlang.`,
          `Murid menyemak semula penggunaan penanda wacana dan ragam ayat.`
        ],
        p5: [
          `Penilaian rakan sebaya berpandukan rubrik penulisan (isi, bahasa, pengolahan dan wacana) serta pentaksiran PBD guru.`,
          `Guru memaparkan satu contoh perenggan murid terbaik sebagai model kelas.`
        ],
        p6: [
          `Murid melengkapkan <em>Exit Ticket</em> mengenai satu strategi penulisan yang akan diamalkan dalam karangan seterusnya.`,
          `Guru merumuskan PdPc dan memberikan latihan lanjutan.`
        ]
      },
      {
        label: 'Pembelajaran Berasaskan Masalah • Round Table Perenggan • 3 Stray 1 Stay',
        p1: [
          `Guru mengemukakan satu isu semasa/masalah masyarakat berkaitan <em>${t}</em> dan bersoal jawab dengan murid mengenai punca serta langkah menanganinya.`,
          `Murid menghubungkaitkan perbincangan dengan objektif penulisan prosa hari ini.`
        ],
        p2: [
          `Melalui teknik <em>Round Table</em>, setiap ahli kumpulan menyumbang satu komponen perenggan (ayat judul, ayat huraian mengapa, ayat contoh, ayat penegas) bertemakan <em>${tm}</em>.`,
          `Kumpulan menggabungkan sumbangan tersebut menjadi satu perenggan yang padu dan gramatis.`
        ],
        p3: [
          `Aktiviti <em>3 Stray 1 Stay</em>: murid meninjau hasil perenggan kumpulan lain untuk menimba idea huraian baharu dan mencadangkan penambahbaikan kosa kata.`,
          `Guru memperjelas penggunaan ayat majmuk dan variasi struktur ayat dalam karangan.`
        ],
        p4: [
          `Setiap murid menulis perenggan kesimpulan atau perenggan isi tambahan secara individu dengan <strong>pendekatan terbeza</strong> (sokongan frasa pemula bagi ${tpLow}; huraian kritis & kaitan wawasan negara bagi ${tpHigh}).`,
          `Murid menyunting kesalahan ejaan dan imbuhan kendiri.`
        ],
        p5: [
          `Guru melaksanakan pentaksiran PBD penulisan serta mengadakan sesi pemurnian kesalahan bahasa lazim di papan putih.`,
          `Pujian diberikan kepada kumpulan yang menghasilkan pengolahan paling kreatif.`
        ],
        p6: [
          `Wakil murid merumuskan keseluruhan isi karangan dan nilai murni bertema <em>${tm}</em>.`,
          `Guru memberikan tugasan mencari bahan bukti/statistik semasa sebagai persediaan karangan berikutnya.`
        ]
      },
      {
        label: 'Flipped Classroom • Bengkel Pendahuluan & Kesimpulan • Pembelajaran Masteri',
        p1: [
          `Guru menyemak nota kerangka awal yang disediakan murid lebih awal (<em>Flipped Classroom</em>) berkaitan <em>${t}</em>.`,
          `Sumbang saran pantas mengenai kepelbagaian jenis pendahuluan (definisi, suasana, sejarah, persoalan).`
        ],
        p2: [
          `Murid membaca petikan rangsangan bertema <em>${tm}</em> dan menggariskan fakta, tokoh atau peribahasa yang boleh dijadikan pencetus pendahuluan dan kesimpulan.`,
          `Secara berkumpulan, murid merangka draf pendahuluan dan kesimpulan dalam pengurusan grafik.`
        ],
        p3: [
          `Wakil kumpulan membentangkan hasil draf mereka dan menjelaskan jenis pendahuluan yang dipilih.`,
          `Guru memberikan ulasan tentang kekuatan ayat rangsangan, ketepatan ayat arahan dan impak ayat harapan pada penutup.`
        ],
        p4: [
          `Menggunakan pendekatan pembelajaran masteri dan <strong>tugasan terbeza</strong>, murid menghasilkan perenggan lengkap yang kemas dan gramatis${spTag}.`,
          `Murid saling bertukar buku untuk menyemak tanda baca, ejaan dan penanda wacana.`
        ],
        p5: [
          `Guru melaksanakan PBD formatif dan memurnikan sampel penulisan murid secara dua hala.`,
          `Murid membuat pembetulan segera pada ruang catatan.`
        ],
        p6: [
          `Murid membuat kesimpulan tentang peranan pendahuluan dan kesimpulan yang berkesan dalam menarik perhatian pemeriksa.`,
          `Guru menutup sesi dengan latihan pengukuhan kendiri.`
        ]
      }
    ],

    MENULIS_RINGKASAN_RUMUSAN: [
      {
        label: 'Pemetaan Fokus & Isi Tersurat/Tersirat • Terbeza Kandungan • Semakan Patah Perkataan',
        p1: [
          `Guru memaparkan petikan ringkas bertajuk <em>${t}</em> dan mencabar murid meringkaskan mesej utamanya dalam satu ayat tepat.`,
          `Sumbang saran guru dan murid tentang perbezaan antara menyalin teks dengan meringkaskan/merumuskan secara gramatis${spTag}.`
        ],
        p2: [
          `Murid membaca petikan (dan bahan grafik jika berkaitan) bertemakan <em>${tm}</em> secara teliti lalu menggariskan isi-isi penting dalam setiap perenggan.`,
          `Secara berpasangan, murid mengasingkan isi mengikut fokus soalan (Fokus 1 / Fokus 2) dalam jadual pemetaan isi.`
        ],
        p3: [
          `Wakil pasangan membentangkan senarai isi yang dikenal pasti untuk disahkan ketepatannya oleh rakan dan guru.`,
          `Guru menerangkan teknik menggabungkan isi menggunakan penanda wacana yang sesuai serta kaedah mengira patah perkataan dengan tepat.`
        ],
        p4: [
          `Murid menulis perenggan ringkasan/rumusan lengkap secara <strong>terbeza</strong>: murid ${tpLow} dibekalkan senarai penanda wacana dan rangka ayat pendahuluan/kesimpulan, manakala murid ${tpHigh} mengolah sekurang-kurangnya 6–8 isi secara padat dan gramatis menepati had patah perkataan.`,
          `Murid menyemak kiraan patah perkataan dan membuang perkataan lewah.`
        ],
        p5: [
          `Semakan silang rakan sebaya (mengira jumlah isi tepat, ketepatan bahasa dan jumlah patah perkataan) serta pentaksiran PBD guru.`,
          `Guru memurnikan contoh kesalahan penggabungan ayat yang dikesan.`
        ],
        p6: [
          `Murid merumuskan langkah sistematik menulis ringkasan/rumusan yang cemerlang.`,
          `Guru memberikan satu latihan pengukuhan ringkasan/rumusan bertema <em>${tm}</em>.`
        ]
      },
      {
        label: 'Pembelajaran Masteri • Think-Pair-Share • Bengkel Suntingan Padat',
        p1: [
          `Guru mengimbas pengetahuan sedia ada murid tentang teknik penulisan ringkasan/rumusan dan mengaitkannya dengan tajuk <em>${t}</em>.`,
          `Murid menyatakan kriteria utama rumusan/ringkasan yang berkualiti.`
        ],
        p2: [
          `Murid membaca teks bertema <em>${tm}</em> secara mentalis dan menandakan kata kunci isi penting menggunakan pen penyerlah.`,
          `Melalui <em>Think-Pair-Share</em>, murid menyaring isi yang bertindih dan memastikan tiada contoh panjang disalin.`
        ],
        p3: [
          `Guru memodelkan cara menggabungkan dua isi berbeza dalam satu ayat majmuk yang gramatis dan ekonomis.`,
          `Murid membentangkan satu ayat gabungan buatan sendiri untuk semakan pantas kelas.`
        ],
        p4: [
          `Menggunakan pendekatan pembelajaran masteri dan <strong>aktiviti terbeza</strong>, murid menghasilkan satu penulisan ringkasan/rumusan lengkap dalam masa yang ditetapkan.`,
          `Murid melakukan suntingan kendiri terhadap ejaan, imbuhan dan kesesuaian penanda wacana.`
        ],
        p5: [
          `Guru memilih dua sampel tugasan murid untuk dibedah bersama kelas bagi menilai kekuatan isi dan kepadatan bahasa (PBD).`,
          `Murid mencatat pembetulan segera pada hasil kerja masing-masing.`
        ],
        p6: [
          `Beberapa orang murid merumuskan isi pelajaran serta strategi menjimatkan patah perkataan.`,
          `Guru menutup sesi dengan cadangan latihan pengayaan.`
        ]
      },
      {
        label: 'Analisis Pelbagai Bahan • Gallery Walk • Two Stars and a Wish',
        p1: [
          `Guru menunjukkan dua bahan berbeza (teks pendek + infografik/puisi) berkaitan <em>${t}</em> dan meminta murid mengenal pasti tema sepunya kedua-duanya.`,
          `Murid merumuskan fokus tugasan berdasarkan bahan rangsangan tersebut.`
        ],
        p2: [
          `Dalam kumpulan kecil, murid memindahkan semua isi penting daripada bahan bertema <em>${tm}</em> ke dalam <strong>Peta Pokok</strong> mengikut fokus.`,
          `Setiap kumpulan memilih penanda wacana yang paling lancar untuk merangkaikan isi.`
        ],
        p3: [
          `Kumpulan menghasilkan draf ringkasan/rumusan pada kertas sebak dan membentangkan fokus serta kesimpulan mereka secara ringkas.`,
          `Guru memurnikan ayat pendahuluan dan ayat kesimpulan (cadangan + harapan) agar menepati format.`
        ],
        p4: [
          `Aktiviti <strong>terbeza</strong>: setiap murid menulis semula versi individu yang dimurnikan mengikut tahap penguasaan masing-masing (bimbingan guru bagi ${tpLow}; olahan bahasa matang bagi ${tpHigh}).`,
          `Murid memastikan panjang penulisan tidak melebihi had yang ditetapkan.`
        ],
        p5: [
          `Sesi <em>Gallery Walk</em> dengan maklum balas <em>Two Stars and a Wish</em> daripada rakan sebaya dan pentaksiran PBD guru.`,
          `Guru mengulas ketepatan isi dan mutu penggunaan bahasa.`
        ],
        p6: [
          `Murid menyatakan kesimpulan pelajaran dan nilai murni bertema <em>${tm}</em>.`,
          `Guru memberikan tugasan bacaan awal bagi sesi berikutnya.`
        ]
      }
    ],

    MENULIS_OLAH_GRAFIK: [
      {
        label: 'Team Project (Risalah / Infografik) • Gallery Walk • Terbeza Tugas',
        p1: [
          `Guru memaparkan contoh risalah/poster digital menarik berkaitan <em>${t}</em> dan bersoal jawab tentang ciri penyampaian maklumat yang berkesan.`,
          `Murid mengaitkan paparan visual tersebut dengan objektif pembelajaran${spTag}.`
        ],
        p2: [
          `Dalam kumpulan <em>Team Project</em>, murid meneroka pelbagai bahan sumber bertemakan <em>${tm}</em> untuk menyaring fakta penting, data dan pesanan utama.`,
          `Setiap ahli membahagikan tugasan secara <strong>terbeza</strong> (penyunting teks, pereka susun atur grafik, penulis slogan/ungkapan).`
        ],
        p3: [
          `Wakil kumpulan menerangkan pelan pengolahan maklumat teks kepada bentuk risalah/poster/bahan grafik kreatif.`,
          `Guru memantau ketepatan fakta, keringkasan ayat dan kesesuaian laras bahasa.`
        ],
        p4: [
          `Murid menghasilkan produk bahan grafik atau pengolahan penulisan kreatif bertajuk <em>${t}</em> dengan menggunakan ayat gramatis, tajuk menarik serta elemen visual yang tersusun.`,
          `Hasil projek dipamerkan di sudut kumpulan untuk sesi <em>Gallery Walk</em>.`
        ],
        p5: [
          `Murid menilai hasil projek rakan menggunakan senarai semak (ketepatan maklumat, kejelasan grafik dan ketepatan bahasa) sambil guru melaksanakan PBD.`,
          `Guru memberikan ulasan kekuatan dan cadangan penambahbaikan.`
        ],
        p6: [
          `Murid merumuskan isi pelajaran serta berkongsi pengalaman bekerja secara kolaboratif.`,
          `Guru menggalakkan murid mempamerkan hasil terbaik di sudut Bahasa Melayu kelas.`
        ]
      },
      {
        label: 'Pembelajaran Inkuiri • Round Table Pengolahan Teks',
        p1: [
          `Guru bercerita tentang kepentingan menyampaikan maklumat kompleks dalam bentuk yang mudah difahami masyarakat berkaitan <em>${t}</em>.`,
          `Sumbang saran jenis-jenis bahan grafik dan bentuk penulisan yang sesuai.`
        ],
        p2: [
          `Melalui pembelajaran inkuiri, murid menganalisis petikan bertema <em>${tm}</em> secara berpasangan dan mengenal pasti maklumat utama yang perlu diolah.`,
          `Aktiviti <em>Round Table</em> digunakan untuk mencadangkan format pengolahan (carta alir, dialog, laporan ringkas atau iklan bermaklumat).`
        ],
        p3: [
          `Guru menerangkan teknik meringkaskan ayat panjang menjadi poin bermaklumat tanpa mengubah maksud asal.`,
          `Wakil kumpulan berkongsi draf olahan awal untuk mendapatkan maklum balas kelas.`
        ],
        p4: [
          `Murid melengkapkan tugasan pengolahan maklumat secara <strong>terbeza</strong>: kumpulan ${tpLow} melengkapkan templat grafik separa siap, manakala kumpulan ${tpHigh} menghasilkan bahan penulisan + grafik asli berserta slogan kreatif.`,
          `Murid menyemak semula ketepatan ejaan dan tanda baca.`
        ],
        p5: [
          `Pembentangan ringkas hasil karya diikuti pentaksiran formatif (PBD) guru terhadap ketepatan isi dan kreativiti bahasa.`,
          `Sesi soal jawab pemurnian dijalankan bersama kelas.`
        ],
        p6: [
          `Murid melengkapkan refleksi kendiri (<em>Exit Ticket</em>) mengenai kemahiran mengolah maklumat.`,
          `Guru merumuskan keseluruhan PdPc hari ini.`
        ]
      },
      {
        label: 'Konstruktivisme • Peta Pemikiran ke Prosa Kreatif',
        p1: [
          `Guru menunjukkan sekeping poster/carta berkaitan <em>${t}</em> dan meminta murid menterjemahkannya secara lisan kepada dua ayat lengkap.`,
          `Murid mengaitkan aktiviti tersebut dengan objektif PdPc hari ini.`
        ],
        p2: [
          `Murid meneliti bahan pelbagai sumber bertema <em>${tm}</em> secara konstruktivisme dan menghubungkaitkan isi daripada setiap bahan ke dalam <strong>Peta Dakap</strong>.`,
          `Murid berbincang tentang gaya bahasa paling sesuai bagi khalayak sasaran.`
        ],
        p3: [
          `Wakil kumpulan menerangkan hubung kait maklumat yang ditemui serta laras bahasa yang dipilih.`,
          `Guru memberikan bimbingan tentang kesinambungan idea dan penggunaan penanda wacana.`
        ],
        p4: [
          `Murid mengolah dapatan menjadi satu penulisan bermaklumat/bahan grafik lengkap secara <strong>terbeza produk</strong> mengikut kemampuan kumpulan.`,
          `Murid menyemak hasil kerja secara silang bersama pasangan.`
        ],
        p5: [
          `Guru melaksanakan PBD dan mengulas sampel olahan terbaik dari sudut kejelasan mesej dan kegramatisan ayat.`,
          `Pembetulan kesalahan ejaan/istilah dibuat secara terus.`
        ],
        p6: [
          `Murid merumuskan mesej utama tajuk <em>${t}</em> dan nilai kreativiti serta inovasi.`,
          `Guru menugaskan latihan pengukuhan kendiri.`
        ]
      }
    ],

    MENULIS_EDIT_MURNI: [
      {
        label: 'Detektif Bahasa • Papan Putih Perbandingan • Terbeza Proses',
        p1: [
          `Guru memaparkan tiga ayat pendek berkaitan <em>${t}</em> yang mengandungi kesalahan ejaan, imbuhan dan tanda baca untuk dikesan secara spontan oleh murid.`,
          `Murid menjelaskan mengapa ketepatan penyuntingan sangat penting dalam penulisan rasmi${spTag}.`
        ],
        p2: [
          `Dalam kumpulan kecil ("Detektif Bahasa"), murid membaca petikan bertemakan <em>${tm}</em> dan menggariskan semua kesalahan ejaan, tanda baca, kata serta struktur ayat.`,
          `Murid mengkategorikan kesalahan yang ditemui ke dalam jadual analisis kesalahan.`
        ],
        p3: [
          `Wakil setiap kumpulan menulis kesalahan yang ditemui serta pembetulannya di papan putih untuk dibuat perbandingan antara kumpulan.`,
          `Guru berbincang secara dua hala bagi menjelaskan hukum tatabahasa dan sistem ejaan Dewan Bahasa dan Pustaka (DBP).`
        ],
        p4: [
          `Murid melaksanakan latihan menyunting dan memurnikan petikan secara <strong>terbeza proses</strong>: kumpulan ${tpLow} membetulkan kesalahan yang telah digariskan, manakala kumpulan ${tpHigh} mengesan sendiri kesalahan tersembunyi serta menulis semula perenggan lengkap yang gramatis.`,
          `Guru membimbing murid yang masih keliru dengan imbuhan atau penggunaan kata sendi.`
        ],
        p5: [
          `Semakan jawapan bersama kelas disertai justifikasi hukum bahasa oleh murid dan pentaksiran PBD guru.`,
          `Murid mencatat senarai kesalahan lazim yang perlu dielakkan pada masa hadapan.`
        ],
        p6: [
          `Beberapa orang murid merumuskan tiga jenis kesalahan paling kerap ditemui hari ini dan cara membetulkannya.`,
          `Guru memberikan latihan pemurnian tambahan sebagai pengukuhan.`
        ]
      },
      {
        label: 'Rally Coach Penyuntingan • Senarai Semak DBP • Kuiz Kilat',
        p1: [
          `Guru mengimbas pengetahuan lepas murid menerusi gambar papan tanda/iklan sebenar yang mempunyai kesalahan bahasa berkait tema <em>${tm}</em>.`,
          `Sumbang saran pantas untuk membetulkan kesalahan pada bahan tersebut.`
        ],
        p2: [
          `Secara berpasangan (<em>Rally Coach</em>), seorang murid mengenal pasti kesalahan dalam perenggan bertajuk <em>${t}</em> manakala pasangannya menyemak dan menyatakan sebab pembetulan berpandukan senarai semak ejaan & tatabahasa.`,
          `Peranan pasangan bertukar pada perenggan berikutnya.`
        ],
        p3: [
          `Pasangan terpilih membentangkan hasil suntingan dan menerangkan alasan pembetulan di hadapan kelas.`,
          `Guru memperkukuh pemahaman tentang kata pinjaman, kata majmuk mantap dan tanda baca.`
        ],
        p4: [
          `Murid menyunting dan menulis semula satu petikan pendek secara individu mengikut <strong>tahap terbeza</strong> (5 kesalahan asas bagi ${tpLow}; 8–10 kesalahan pelbagai aras bagi ${tpHigh}).`,
          `Murid membuat semakan akhir sebelum menghantar tugasan.`
        ],
        p5: [
          `Kuiz kilat "Betul atau Salah?" secara berkumpulan serta pentaksiran PBD guru terhadap ketepatan penyuntingan murid.`,
          `Maklum balas pembetulan diberikan secara langsung.`
        ],
        p6: [
          `Murid merumuskan pelajaran hari ini dan melengkapkan <em>Exit Ticket</em> dengan satu pembetulan ejaan baharu yang dipelajari.`,
          `Guru menutup sesi PdPc dengan pesanan semakan kendiri dalam setiap penulisan.`
        ]
      },
      {
        label: 'Klinik Suntingan Skrip • Pembelajaran Masteri',
        p1: [
          `Guru memaparkan satu petikan draf karangan pendek berkaitan <em>${t}</em> dan menyoal murid apakah punca markah bahasanya terjejas.`,
          `Murid menghubungkaitkan pemerhatian dengan objektif mengedit dan memurnikan teks.`
        ],
        p2: [
          `Murid meneliti petikan bertema <em>${tm}</em> secara individu dan menandakan kesalahan ejaan, imbuhan, kata tugas dan binaan ayat menggunakan kod warna.`,
          `Seterusnya, murid berbincang dalam kumpulan kecil untuk mencapai persetujuan jawapan terbaik.`
        ],
        p3: [
          `Ketua kumpulan membentangkan pembetulan kumpulan beserta justifikasi tatabahasa.`,
          `Guru menerangkan peraturan tatabahasa berkaitan kesalahan yang paling banyak menimbulkan kekeliruan.`
        ],
        p4: [
          `Melalui pendekatan pembelajaran masteri dan <strong>aktiviti terbeza</strong>, murid memurnikan satu teks baharu bertajuk <em>${t}</em> sehingga mencapai sekurang-kurangnya 80% ketepatan.`,
          `Murid cemerlang membantu menyemak hasil suntingan rakan dalam kumpulan.`
        ],
        p5: [
          `Guru menjalankan pentaksiran PBD dan menyemak semula jawapan secara kolektif.`,
          `Peneguhan diberikan terhadap ketelitian dan sikap prihatin terhadap bahasa kebangsaan.`
        ],
        p6: [
          `Wakil murid membuat rumusan pelajaran dan nilai cintai bahasa Melayu.`,
          `Guru memberikan tugasan suntingan kendiri pada karangan lepas murid.`
        ]
      }
    ],

    SENI_APRESIASI_SASTERA: [
      {
        label: 'Hot Seat Watak • Kotak Novel / Carta KOMSAS • Pendekatan Terbeza',
        p1: [
          `Guru mengimbas pengetahuan sedia ada murid menerusi tayangan klip pendek/ilustrasi berkait karya <em>${t}</em> untuk menghidupkan suasana apresiasi sastera.`,
          `Sumbang saran guru dan murid mengaitkan tema karya dengan pengalaman hidup serta objektif PdPc${spTag}.`
        ],
        p2: [
          `Murid membaca petikan karya sastera (cerpen/novel/puisi) bertemakan <em>${tm}</em> secara ekspresif dan mengenal pasti sinopsis, tema, persoalan, nilai serta pengajaran.`,
          `Dalam kumpulan, murid melengkapkan <strong>Kotak Novel / Carta KOMSAS</strong> (atau <strong>Peta Buih</strong>) dengan bukti peristiwa tepat daripada teks.`
        ],
        p3: [
          `Pelaksanaan aktiviti <em>Hot Seat (Kerusi Panas)</em>: beberapa orang murid dipilih secara rawak untuk duduk di kerusi panas dan menjawab soalan rakan tentang perwatakan, konflik, gaya bahasa serta pengajaran karya.`,
          `Guru memurnikan jawapan murid serta menerangkan format penulisan jawapan sastera/KOMSAS yang tepat.`
        ],
        p4: [
          `Murid melengkapkan latihan apresiasi sastera secara <strong>terbeza</strong>: kumpulan ${tpLow} menyenaraikan 2 nilai & pengajaran berserta contoh peristiwa berpandu, manakala kumpulan ${tpHigh} menganalisis gaya bahasa serta menghuraikan 3 persoalan berserta justifikasi kritis.`,
          `Murid berkongsi dapatan tambahan hasil sesi <em>Hot Seat</em>.`
        ],
        p5: [
          `Perbincangan jawapan bersama guru dan rakan bagi menilai ketepatan contoh peristiwa dan kelengkapan huraian.`,
          `Guru melaksanakan pentaksiran PBD dan meneguhkan penghayatan keindahan bahasa Melayu.`
        ],
        p6: [
          `Murid secara rawak merumuskan iktibar dan nilai murni daripada karya <em>${t}</em>.`,
          `Guru memberikan tugasan bacaan bab/sajak seterusnya sebagai persediaan.`
        ]
      },
      {
        label: 'Deklamasi & Melagukan Puisi • Analisis Gaya Bahasa • Gallery Walk',
        p1: [
          `Guru menayangkan video deklamasi sajak atau alunan syair/gurindam/seloka yang berkait dengan <em>${t}</em> bagi merangsang penghayatan murid.`,
          `Murid bersoal jawab tentang nada, irama dan emosi yang terpancar dalam karya tersebut.`
        ],
        p2: [
          `Murid mendeklamasikan/membaca karya secara bergilir-gilir (satu rangkap/perenggan seorang) dengan intonasi dan penghayatan yang sesuai.`,
          `Dalam kumpulan, murid meneroka maksud setiap rangkap serta mengesan unsur gaya bahasa (metafora, personifikasi, repetisi, sinkope, anafora, imej alam).`
        ],
        p3: [
          `Wakil kumpulan membentangkan tafsiran maksud rangkap dan contoh gaya bahasa yang ditemui daripada petikan bertema <em>${tm}</em>.`,
          `Guru menerangkan konsep gaya bahasa dan kesan estetika terhadap keindahan karya.`
        ],
        p4: [
          `Melalui <strong>aktiviti terbeza</strong>, setiap kumpulan menyediakan poster mini analisis karya pada kertas sebak untuk <em>Gallery Walk</em> (kumpulan ${tpLow} memfokuskan maksud & nilai; kumpulan ${tpHigh} menganalisis gaya bahasa, bentuk dan kritikan sosial karya).`,
          `Murid bergerak mencatat dapatan daripada kumpulan lain.`
        ],
        p5: [
          `Sesi soal jawab PBD formatif dan ulasan rakan sebaya terhadap ketepatan tafsiran serta gaya penyampaian.`,
          `Guru memurnikan kefahaman murid tentang istilah kesusasteraan.`
        ],
        p6: [
          `Murid merumuskan mesej utama karya <em>${t}</em> dan kepentingan menghargai warisan sastera.`,
          `Guru memberikan latihan pengukuhan apresiasi puisi/prosa.`
        ]
      },
      {
        label: 'Main Peranan / Lakonan Babak • 3 Stray 1 Stay • Nilai & Pengajaran',
        p1: [
          `Guru mengemukakan satu dilema watak yang mirip dengan karya <em>${t}</em> dan menyoal bagaimana murid akan bertindak jika berada dalam situasi tersebut.`,
          `Murid menghubungkaitkan perbincangan awal dengan objektif apresiasi karya hari ini.`
        ],
        p2: [
          `Murid meneliti petikan cerpen/novel bertemakan <em>${tm}</em> dalam kumpulan kecil dan memilih satu babak paling berkesan untuk dilakonkan secara ringkas.`,
          `Murid mengenal pasti watak, latar masyarakat dan pengajaran daripada babak tersebut.`
        ],
        p3: [
          `Kumpulan mempersembahkan lakonan pendek/penceritaan kreatif babak karya di hadapan kelas sambil menerangkan aspek sastera yang ditetapkan.`,
          `Guru memberikan ulasan terhadap ketepatan tafsiran watak serta penggunaan bahasa yang indah.`
        ],
        p4: [
          `Sesi <em>3 Stray 1 Stay</em> untuk melengkapkan nota aspek sastera secara <strong>terbeza</strong> mengikut tahap murid, diikuti latihan menjawab 2 soalan struktur KOMSAS/Novel.`,
          `Murid menyemak jawapan bersama rakan kumpulan.`
        ],
        p5: [
          `Guru menyemak nota dan jawapan latihan murid untuk PBD serta memurnikan teknik pengolahan bukti peristiwa.`,
          `Penghargaan diberikan kepada persembahan kumpulan paling kreatif.`
        ],
        p6: [
          `Wakil murid merumuskan nilai murni yang boleh diteladani daripada watak dalam karya <em>${t}</em>.`,
          `Guru mengarahkan murid membuat bacaan awal bagi topik seterusnya.`
        ]
      }
    ],

    SENI_PERIBAHASA_UNGKAPAN: [
      {
        label: 'Eksplorasi Petikan • Peta Titi Analogi • Aplikasi Ayat Terbeza',
        p1: [
          `Guru memaparkan sekeping gambar simbolik berkaitan <em>${t}</em> dan mencabar murid meneka peribahasa atau perbandingan semacam yang sepadan.`,
          `Sumbang saran awal mengenai keindahan peribahasa Melayu dalam memperkaya penulisan dan pertuturan${spTag}.`
        ],
        p2: [
          `Murid membaca petikan bertemakan <em>${tm}</em> dan mengeluarkan semua peribahasa, perbandingan semacam, kiasan atau ungkapan menarik yang ditemui.`,
          `Secara berkumpulan, murid memadankan ungkapan tersebut dengan maksud dan situasi sebenar dalam <strong>Peta Titi</strong>.`
        ],
        p3: [
          `Murid dipilih secara rawak untuk menulis peribahasa/ungkapan beserta maksudnya di papan putih untuk disemak bersama rakan.`,
          `Guru menerangkan perbezaan penggunaan peribahasa mengikut konteks situasi serta kesilapan lazim yang perlu dielakkan.`
        ],
        p4: [
          `Tugasan <strong>terbeza</strong>: murid ${tpLow} membina 3 ayat mudah yang jelas maksud peribahasanya dengan panduan konteks, manakala murid ${tpHigh} menulis satu perenggan karangan pendek bertajuk <em>${t}</em> yang menyisipkan sekurang-kurangnya 3 peribahasa/ungkapan menarik secara semula jadi.`,
          `Murid saling membaca ayat pasangan untuk menilai kesesuaian konteks.`
        ],
        p5: [
          `Guru menyemak tugasan murid secara rawak di hadapan kelas dan melaksanakan pentaksiran PBD.`,
          `Kuiz pantas padanan situasi-peribahasa dijalankan untuk mengukuhkan ingatan.`
        ],
        p6: [
          `Murid merumuskan 3 peribahasa terbaik hari ini dan mencatatnya dalam buku bank ungkapan menarik.`,
          `Guru menugaskan murid mencari 2 peribahasa tambahan bertema <em>${tm}</em>.`
        ]
      },
      {
        label: 'Fan-N-Pick Kad Peribahasa • Think-Pair-Share • Gallery Walk',
        p1: [
          `Guru membacakan satu perenggan biasa dan satu perenggan berhias peribahasa tentang <em>${t}</em> lalu meminta murid menilai mana yang lebih berimpak.`,
          `Murid mengaitkan jawapan dengan objektif pembelajaran seni bahasa hari ini.`
        ],
        p2: [
          `Dalam kumpulan berempat, murid menjalankan permainan bahasa <em>Fan-N-Pick</em> menggunakan kad peribahasa/ungkapan menarik bertemakan <em>${tm}</em> (cabut kad, baca situasi, padankan peribahasa, sahkan jawapan).`,
          `Murid merekodkan maksud tepat setiap kad yang berjaya diselesaikan.`
        ],
        p3: [
          `Wakil kumpulan membentangkan dua situasi kehidupan harian yang paling tepat menggambarkan peribahasa yang diperoleh.`,
          `Guru memurnikan ketepatan ejaan dan struktur ungkapan tradisi tersebut.`
        ],
        p4: [
          `Secara berpasangan (<em>Think-Pair-Share</em>) dan <strong>terbeza</strong>, murid menghasilkan mini poster/dialog ringkas bertajuk <em>${t}</em> yang mengaplikasikan sekurang-kurangnya 3 ungkapan indah.`,
          `Hasil kerja dipamerkan untuk sesi <em>Gallery Walk</em> ringkas.`
        ],
        p5: [
          `Semakan rakan sebaya terhadap ketepatan konteks penggunaan peribahasa dan pentaksiran formatif (PBD) oleh guru.`,
          `Guru memberikan pujian kepada ayat yang paling kreatif dan gramatis.`
        ],
        p6: [
          `Dua orang murid berkongsi peribahasa kegemaran mereka hari ini beserta pengajarannya.`,
          `Guru merumuskan sesi dan menggalakkan aplikasi dalam karangan seterusnya.`
        ]
      },
      {
        label: 'Flipped Classroom • Round Table Ungkapan • Pembelajaran Masteri',
        p1: [
          `Guru menyemak senarai peribahasa/perbandingan semacam yang dicari murid sebelum kelas (<em>Flipped Classroom</em>) berkaitan <em>${t}</em>.`,
          `Murid berkongsi satu ungkapan baharu yang ditemui bersama kelas.`
        ],
        p2: [
          `Murid meneliti bahan teks bertema <em>${tm}</em> dan mengkategorikan ungkapan menarik mengikut nilai atau situasi (kerjasama, kegigihan, ilmu, perpaduan) dalam <strong>Peta Pokok</strong>.`,
          `Aktiviti <em>Round Table</em> dijalankan bagi membina ayat kontekstual secara bergilir.`
        ],
        p3: [
          `Wakil kumpulan menerangkan cara menyisipkan ungkapan menarik pada ayat huraian atau ayat penegas karangan.`,
          `Guru membimbing murid agar penggunaan peribahasa tidak kelihatan dipaksa.`
        ],
        p4: [
          `Menggunakan pendekatan pembelajaran masteri dan <strong>aktiviti terbeza</strong>, murid melengkapkan latihan isi tempat kosong dan pembinaan ayat peribahasa${spTag}.`,
          `Murid menyemak jawapan bersama guru dan rakan.`
        ],
        p5: [
          `Guru melaksanakan PBD dan merekod penguasaan murid berdasarkan ketepatan latihan.`,
          `Ulasan pembetulan diberikan serta-merta bagi penggunaan ungkapan yang kurang tepat.`
        ],
        p6: [
          `Murid melengkapkan <em>Exit Ticket</em> dengan satu peribahasa yang berkait dengan nilai murni hari ini.`,
          `Guru menutup sesi PdPc.`
        ]
      }
    ],

    SENI_KARYA_PERSEMBAHAN: [
      {
        label: 'Bengkel Penciptaan Karya • Persembahan Kumpulan • Penilaian Rakan Sebaya',
        p1: [
          `Guru memperdengarkan/menayangkan contoh karya kreatif (sajak/pantun/seloka/iklan) bertemakan <em>${tm}</em> untuk mencetuskan ilham murid.`,
          `Sumbang saran ciri-ciri rima, diksi indah dan penyampaian menarik berkaitan <em>${t}</em>${spTag}.`
        ],
        p2: [
          `Dalam kumpulan kecil, murid menyenaraikan kata kunci, imej dan mesej utama yang ingin diketengahkan dalam karya mereka.`,
          `Murid merangka draf puisi/prosa/skrip promosi menggunakan pengurusan grafik secara kolaboratif.`
        ],
        p3: [
          `Guru menerangkan teknik penyusunan rima, gaya bahasa dan intonasi persembahan yang berkesan.`,
          `Setiap kumpulan berkongsi rangkap/draf awal untuk mendapatkan cadangan pemurnian daripada guru.`
        ],
        p4: [
          `Bengkel penghasilan karya secara <strong>terbeza</strong>: kumpulan ${tpLow} melengkapkan karya berpandukan rangka rangkap/baris pemula, manakala kumpulan ${tpHigh} mencipta karya asli lengkap dengan sisipan gaya bahasa dan persembahan kreatif.`,
          `Setiap kumpulan mempersembahkan hasil karya di hadapan kelas dengan intonasi dan gaya meyakinkan.`
        ],
        p5: [
          `Penilaian rakan sebaya (<em>Two Stars and a Wish</em>) dan pentaksiran PBD guru dari aspek kreativiti bahasa, ketepatan tema dan mutu persembahan.`,
          `Guru memberikan ulasan apresiasi kepada setiap kumpulan.`
        ],
        p6: [
          `Murid merumuskan nilai keindahan bahasa dan perasaan mereka selepas menghasilkan karya sendiri.`,
          `Guru menggalakkan murid menyunting karya untuk diterbitkan di buletin/papan kenyataan Bahasa Melayu.`
        ]
      },
      {
        label: 'Team Project Iklan & Promosi • Round Table Skrip • Simulasi Kreatif',
        p1: [
          `Guru menayangkan satu contoh iklan/promosi kreatif yang berkait dengan isu <em>${t}</em> dan menyoal murid apakah unsur yang paling memikat perhatian.`,
          `Murid mengenal pasti penggunaan laras bahasa pujukan dan slogan yang efektif.`
        ],
        p2: [
          `Melalui aktiviti <em>Round Table</em>, ahli kumpulan mencetuskan idea slogan, isi maklumat dan gaya persembahan iklan/promosi bertemakan <em>${tm}</em>.`,
          `Kumpulan menyusun skrip pendek yang padat, santun dan menarik.`
        ],
        p3: [
          `Guru membimbing setiap kumpulan memurnikan pemilihan diksi, ayat seruan/perintah yang sopan dan ketepatan bahasa Melayu baku.`,
          `Kumpulan mengadakan latihan ringkas penyelarasan suara dan peranan.`
        ],
        p4: [
          `Setiap kumpulan mempersembahkan iklan/promosi atau karya kreatif mereka secara <strong>terbeza peranan</strong> di hadapan kelas.`,
          `Murid lain mencatat kekuatan laras bahasa dan mesej yang disampaikan.`
        ],
        p5: [
          `Guru melaksanakan PBD dan mengulas keberkesanan penyampaian, kreativiti serta ketepatan tatabahasa setiap kumpulan.`,
          `Undian rakan sebaya bagi persembahan paling kreatif dijalankan.`
        ],
        p6: [
          `Wakil murid membuat rumusan tentang peranan bahasa kreatif dalam komunikasi harian.`,
          `Guru menutup sesi dengan penghargaan kepada semua kumpulan.`
        ]
      },
      {
        label: 'Lyrical Lessons / Adaptasi Kreatif • Gallery Walk Karya',
        p1: [
          `Guru mengimbas pengetahuan lepas murid dengan memaparkan rangkap puisi/dialog popular yang berkait rapat dengan tema <em>${tm}</em>.`,
          `Murid bersoal jawab tentang mesej dan gaya bahasa dalam bahan tersebut.`
        ],
        p2: [
          `Murid meneroka teks sumber bertajuk <em>${t}</em> dan mengekstrak ungkapan indah untuk diadaptasi menjadi karya puisi/cerita pendek.`,
          `Secara berpasangan, murid membina draf karya yang menepati tema dan format.`
        ],
        p3: [
          `Beberapa pasangan membacakan draf awal mereka untuk ulasan pantas guru dan rakan sekelas.`,
          `Guru membimbing cara memperkukuh kesatuan idea dan keindahan diksi.`
        ],
        p4: [
          `Murid memurnikan dan memperindah karya pada kertas warna/kad kreatif secara <strong>terbeza</strong> (sokongan bank kosa kata indah bagi ${tpLow}; pengolahan bebas berimpak tinggi bagi ${tpHigh}).`,
          `Karya dipamerkan untuk sesi <em>Gallery Walk</em> dan bacaan ekspresif terpilih.`
        ],
        p5: [
          `Murid meninggalkan komen apresiasi pada hasil karya rakan sambil guru melaksanakan pentaksiran PBD.`,
          `Guru memurnikan sebarang kesilapan ejaan atau tatabahasa.`
        ],
        p6: [
          `Murid melengkapkan <em>Exit Ticket</em> mengenai kepuasan berkarya dan nilai murni yang dipelajari.`,
          `Guru merumuskan keseluruhan PdPc hari ini.`
        ]
      }
    ],

    TATA_GOLONGAN_KATA: [
      {
        label: 'Eksplorasi Petikan/Komik • Peta Pokok • Gallery Walk • Terbeza',
        p1: [
          `Guru menayangkan bahan rangsangan (paparan komik/video pendek/petikan ringkas) berkaitan <em>${t}</em> untuk menarik minat murid.`,
          `Sumbang saran guru dan murid mengaitkan contoh perkataan dalam bahan dengan objektif tatabahasa${spTag}.`
        ],
        p2: [
          `Murid membaca teks utama bertemakan <em>${tm}</em> lalu mengenal pasti serta mengeluarkan kata sasaran (golongan kata / kata ganda / akronim).`,
          `Dalam kumpulan kecil, murid mengelaskan perkataan yang ditemui mengikut jenisnya ke dalam <strong>Peta Pokok</strong> pada kertas sebak.`
        ],
        p3: [
          `Guru memberikan penerangan konsep dan hukum tatabahasa DBP berserta contoh perbandingan yang jelas.`,
          `Wakil kumpulan membentangkan pengelasan kata mereka untuk disahkan ketepatannya bersama kelas.`
        ],
        p4: [
          `Aktiviti <strong>terbeza</strong>: kumpulan ${tpLow} membina 4 ayat mudah menggunakan kata sasaran berpandukan gambar/frasa, manakala kumpulan ${tpHigh} menulis satu perenggan pengalaman bertajuk <em>${t}</em> yang mengaplikasikan sekurang-kurangnya 5 kata sasaran dengan tepat.`,
          `Hasil kerja ditampal di dinding untuk sesi <em>Gallery Walk</em>.`
        ],
        p5: [
          `Murid meninjau hasil kumpulan lain (<em>Gallery Walk</em>) untuk memberi komen ketepatan tatabahasa, diikuti pentaksiran PBD guru.`,
          `Guru membetulkan kesalahan penggunaan kata yang dikenal pasti secara serta-merta.`
        ],
        p6: [
          `Beberapa orang murid merumuskan jenis golongan kata yang dipelajari dan satu contoh ayat gramatis.`,
          `Guru memberikan latihan pengukuhan tatabahasa sebagai kerja lanjutan.`
        ]
      },
      {
        label: 'Pembelajaran Inkuiri • Rally Table • Kuiz Kilat Tatabahasa',
        p1: [
          `Guru menulis dua ayat hampir serupa berkaitan <em>${t}</em> di papan putih dan menyoal murid apakah perbezaan fungsi perkataan yang digariskan.`,
          `Murid mengemukakan hipotesis awal sebelum diterangkan konsep tatabahasa hari ini.`
        ],
        p2: [
          `Melalui pendekatan inkuiri, murid meneroka petikan bertema <em>${tm}</em> secara berpasangan (<em>Rally Table</em>) untuk menyenaraikan contoh kata sasaran dan mengenal pasti ciri-cirinya.`,
          `Murid mencatat dapatan dalam jadual perbandingan ringkas.`
        ],
        p3: [
          `Pasangan terpilih menerangkan dapatan pengelasan kata di hadapan kelas.`,
          `Guru mengukuhkan kefahaman murid tentang perbezaan fungsi kata dalam pelbagai laras bahasa.`
        ],
        p4: [
          `Murid melaksanakan latihan aplikasi tatabahasa secara <strong>terbeza</strong> (pemulihan: mengisi tempat kosong dengan kata tepat; pengukuhan/pengayaan: membina ayat gramatis pelbagai konteks daripada kata sasaran).`,
          `Guru membimbing murid yang memerlukan sokongan secara berfokus.`
        ],
        p5: [
          `Pelaksanaan kuiz kilat tatabahasa secara berkumpulan dan semakan latihan untuk rekod PBD.`,
          `Perbincangan dua hala memurnikan kekeliruan lazim murid.`
        ],
        p6: [
          `Murid melengkapkan <em>Exit Ticket</em> dengan membina satu ayat tepat menggunakan kata yang dipelajari.`,
          `Guru merumuskan keseluruhan sesi PdPc.`
        ]
      },
      {
        label: 'Flipped Classroom • Pembinaan Ayat Papan Putih • Pembelajaran Masteri',
        p1: [
          `Guru menyemak nota awal murid (<em>Flipped Classroom</em>) mengenai golongan kata/kata ganda berkaitan tajuk <em>${t}</em>.`,
          `Sumbang saran pantas untuk menguji kefahaman asas murid sebelum latihan bermula.`
        ],
        p2: [
          `Murid membaca petikan buku teks bertema <em>${tm}</em> secara bergilir dan menggariskan kata sasaran yang terdapat dalam setiap perenggan.`,
          `Murid menyenaraikan bentuk kata tersebut bersama padanan maknanya.`
        ],
        p3: [
          `Beberapa orang murid dipilih secara rawak untuk menulis ayat contoh di papan putih berdasarkan perkataan yang dipilih guru.`,
          `Murid lain memberikan ulasan kegramatisan ayat sebelum guru memurnikan jawapan.`
        ],
        p4: [
          `Menggunakan pendekatan pembelajaran masteri dan <strong>latihan terbeza</strong>, murid melengkapkan modul latihan tatabahasa mengikut tahap penguasaan masing-masing.`,
          `Murid yang selesai awal membantu menyemak latihan rakan dalam kumpulan.`
        ],
        p5: [
          `Semakan jawapan secara kelas dan pentaksiran PBD guru bagi memastikan ketepatan sekurang-kurangnya 80%.`,
          `Guru menegaskan kepentingan ketepatan kata dalam penulisan karangan.`
        ],
        p6: [
          `Wakil murid merumuskan konsep tatabahasa hari ini.`,
          `Guru memaklumkan tajuk tatabahasa bagi pertemuan akan datang.`
        ]
      }
    ],

    TATA_IMBUHAN_FRASA_AYAT: [
      {
        label: 'Analisis Binaan Ayat/Frasa • Peta Dakap • Terbeza Proses',
        p1: [
          `Guru memaparkan dua contoh binaan kata terbitan/frasa/ayat berkaitan <em>${t}</em> (cth. susunan biasa vs songsang atau aktif vs pasif) untuk dibandingkan oleh murid.`,
          `Sumbang saran guru dan murid mengaitkan perbezaan struktur tersebut dengan objektif PdPc${spTag}.`
        ],
        p2: [
          `Murid membaca petikan bertemakan <em>${tm}</em> dan menggariskan bentuk imbuhan, jenis frasa atau struktur ayat sasaran.`,
          `Secara berkumpulan, murid mencerakinkan binaan kata/frasa/pola ayat tersebut ke dalam <strong>Peta Dakap</strong> atau <strong>Peta Pokok</strong>.`
        ],
        p3: [
          `Guru menerangkan rumus tatabahasa (hukum imbuhan / 4 pola ayat dasar / teknik menukar susunan & ragam ayat) dengan jelas di papan putih.`,
          `Wakil kumpulan membentangkan hasil cerakinan mereka untuk disahkan bersama kelas.`
        ],
        p4: [
          `Murid melaksanakan latihan penukaran/pembinaan ayat secara <strong>terbeza proses</strong>: kumpulan ${tpLow} dibimbing membina/menukar 4 ayat berpandukan jadual rumus, manakala kumpulan ${tpHigh} menghasilkan 5 ayat majmuk/terbitan gramatis serta menukarkan perenggan lengkap tanpa mengubah maksud asal.`,
          `Murid menyemak jawapan pasangan secara silang.`
        ],
        p5: [
          `Perbincangan jawapan di papan putih disertai ulasan hukum tatabahasa DBP dan pentaksiran PBD formatif oleh guru.`,
          `Pembetulan segera dibuat terhadap ayat yang tidak menepati hukum sintaksis atau morfologi.`
        ],
        p6: [
          `Murid merumuskan rumus utama tatabahasa hari ini menggunakan kata-kata sendiri.`,
          `Guru memberikan latihan pengukuhan/pengayaan sebagai persediaan sesi berikutnya.`
        ]
      },
      {
        label: 'Lyrical Lessons / Teks Autentik • Rally Coach • Semakan Silang',
        p1: [
          `Guru memperdengarkan/memaparkan petikan lirik lagu atau dialog autentik yang berkaitan dengan <em>${t}</em> untuk menarik perhatian murid.`,
          `Murid mengenal pasti jenis ayat atau kata berimbuhan menarik yang terdapat dalam bahan tersebut.`
        ],
        p2: [
          `Melalui aktiviti <em>Lyrical Lessons</em> / analisis petikan bertema <em>${tm}</em>, murid secara berpasangan mengeluarkan struktur ayat atau imbuhan sasaran daripada bahan.`,
          `Secara bergilir (<em>Rally Coach</em>), seorang murid menukarkan/membina ayat baharu manakala pasangan menyemak ketepatan hukum tatabahasanya.`
        ],
        p3: [
          `Beberapa pasangan membacakan ayat asal dan ayat baharu yang dibina di hadapan kelas.`,
          `Guru memurnikan struktur ayat serta menerangkan kesan variasi ayat terhadap mutu penulisan karangan.`
        ],
        p4: [
          `Aktiviti <strong>terbeza</strong>: murid melengkapkan lembaran kerja tatabahasa mengikut tahap penguasaan (soalan pengecaman & padanan bagi ${tpLow}; soalan sintesis/cerakinan/penukaran ayat KBAT bagi ${tpHigh}).`,
          `Guru memantau dan memberikan bimbingan individu kepada murid sasaran.`
        ],
        p5: [
          `Semakan jawapan bersama kelas dan penilaian PBD guru berdasarkan ketepatan binaan kata/frasa/ayat.`,
          `Sesi soal jawab pantas merungkai kekeliruan murid.`
        ],
        p6: [
          `Murid melengkapkan kad <strong>KWL</strong> ringkas bagi menyemak penguasaan topik tatabahasa hari ini.`,
          `Guru merumuskan PdPc dan menugaskan pembacaan nota awal topik seterusnya.`
        ]
      },
      {
        label: 'Pembelajaran Masteri • Klinik Pola & Struktur Ayat • Think-Pair-Share',
        p1: [
          `Guru mengimbas pengetahuan lepas murid dengan meminta 3 murid membina ayat spontan berdasarkan satu gambar berkaitan <em>${t}</em>.`,
          `Murid bersama guru menganalisis subjek, predikat atau bentuk kata dalam ayat spontan tersebut.`
        ],
        p2: [
          `Murid meneliti teks buku teks bertema <em>${tm}</em> secara individu dan menyenaraikan contoh imbuhan/frasa/ayat sasaran dalam buku nota.`,
          `Melalui <em>Think-Pair-Share</em>, murid membandingkan senarai dapatan dan mengelaskannya dengan tepat.`
        ],
        p3: [
          `Guru menjelaskan langkah sistematik mengenal pasti dan membina struktur tatabahasa sasaran tanpa kesilapan lazim.`,
          `Murid dipilih secara rawak untuk menyelesaikan dua soalan sampel di papan putih.`
        ],
        p4: [
          `Menggunakan pendekatan pembelajaran masteri dan <strong>tugasan terbeza</strong>, murid menjawab latihan pemantapan tatabahasa serta membina satu perenggan pendek yang menerapkan aspek tatabahasa hari ini.`,
          `Murid cemerlang bertindak sebagai pembimbing rakan sebaya.`
        ],
        p5: [
          `Guru melaksanakan pentaksiran PBD dan membincangkan jawapan terbaik bersama murid.`,
          `Maklum balas pembetulan diberikan secara konstruktif.`
        ],
        p6: [
          `Dua orang murid merumuskan kunci utama penguasaan topik tatabahasa hari ini.`,
          `Guru menutup sesi dengan latihan kendiri.`
        ]
      }
    ],

    TATA_KESALAHAN_BAHASA: [
      {
        label: 'Klinik Kesalahan Bahasa • Gallery Walk Justifikasi • Terbeza',
        p1: [
          `Guru memaparkan petikan dialog/berita pendek berkaitan <em>${t}</em> yang mempunyai beberapa kesalahan kata, frasa dan ayat untuk dicungkil oleh murid.`,
          `Sumbang saran awal mengenai kesan kesalahan tatabahasa terhadap kejelasan maksud ayat${spTag}.`
        ],
        p2: [
          `Dalam kumpulan kecil, murid menganalisis petikan bertemakan <em>${tm}</em> untuk mengenal pasti semua kesalahan bahasa (hukum D-M, kata pemeri, kata sendi, imbuhan, ayat tergantung).`,
          `Murid mencatat kesalahan, pembetulan dan alasan hukum tatabahasa pada kertas sebak.`
        ],
        p3: [
          `Wakil kumpulan membentangkan hasil analisis kesalahan bahasa serta menjustifikasikan setiap pembetulan.`,
          `Guru memurnikan jawapan dan memperjelas hukum Tatabahasa Dewan yang berkaitan.`
        ],
        p4: [
          `Aktiviti <strong>terbeza</strong>: kumpulan ${tpLow} membetulkan 5 kesalahan kata/frasa berpandukan petunjuk jenis kesalahan, manakala kumpulan ${tpHigh} mengesan sendiri 8–10 kesalahan bahasa dan menulis semula keseluruhan petikan dengan gramatis.`,
          `Hasil kumpulan dipaparkan untuk sesi <em>Gallery Walk</em>.`
        ],
        p5: [
          `Semakan silang semasa <em>Gallery Walk</em> dan pentaksiran PBD formatif guru terhadap ketepatan analisis kesalahan murid.`,
          `Guru mengulas kesalahan bahasa yang paling kerap terlepas pandang.`
        ],
        p6: [
          `Murid merumuskan tiga hukum tatabahasa penting yang dikuasai hari ini.`,
          `Guru menugaskan latihan pemantapan analisis kesalahan bahasa.`
        ]
      },
      {
        label: 'Round Table "Bedah Ayat" • Papan Putih • Kuiz Pantas PBD',
        p1: [
          `Guru mengemukakan dua contoh kesalahan lazim dalam media sosial/iklan berkait tema <em>${tm}</em> dan meminta murid membetulkannya secara lisan.`,
          `Murid mengaitkan aktiviti rangsangan dengan objektif PdPc hari ini.`
        ],
        p2: [
          `Melalui aktiviti <em>Round Table</em> "Bedah Ayat", setiap ahli kumpulan bergilir mengesan dan membetulkan satu ayat bermasalah bertajuk <em>${t}</em>.`,
          `Ahli lain menyemak sama ada pembetulan tersebut menepati hukum bahasa.`
        ],
        p3: [
          `Beberapa murid menulis ayat asal dan ayat yang telah dimurnikan di papan putih untuk perbincangan dua hala.`,
          `Guru menerangkan sebab kesalahan dari sudut morfologi dan sintaksis.`
        ],
        p4: [
          `Murid melengkapkan latihan individu secara <strong>terbeza</strong> mengikut tahap penguasaan bagi memantapkan kemahiran mengenal pasti kesalahan kata, frasa dan ayat.`,
          `Guru membimbing secara berfokus kumpulan murid yang memerlukan bantuan.`
        ],
        p5: [
          `Kuiz pantas "Lampu Isyarat" (Hijau = Gramatis, Merah = Salah) untuk menguji kepekaan tatabahasa murid serta rekod PBD.`,
          `Guru memberi maklum balas pembetulan segera.`
        ],
        p6: [
          `Murid mencatat satu kesalahan bahasa yang tidak akan diulangi lagi pada <em>Exit Ticket</em>.`,
          `Guru merumuskan sesi dan nilai murni memartabatkan bahasa Melayu.`
        ]
      },
      {
        label: 'Pembelajaran Berasaskan Masalah • Think-Pair-Share • Pemurnian Petikan',
        p1: [
          `Guru mengedarkan satu bahan rasmi ringkas (memo/laporan) bertajuk <em>${t}</em> yang mengandungi kesilapan bahasa dan menugaskan murid berperanan sebagai "Editor Bahasa".`,
          `Murid menyatakan peranan editor dalam memastikan ketepatan dokumen rasmi.`
        ],
        p2: [
          `Secara berpasangan (<em>Think-Pair-Share</em>), murid meneliti bahan bertema <em>${tm}</em> baris demi baris untuk mengesan kesalahan istilah, frasa dan struktur ayat.`,
          `Murid merujuk nota tatabahasa atau kamus untuk mengesahkan pembetulan.`
        ],
        p3: [
          `Pasangan terpilih menerangkan kesalahan paling sukar yang berjaya dikesan beserta cadangan pemurniannya.`,
          `Guru membimbing murid membezakan kesalahan tatabahasa dengan kesalahan ejaan.`
        ],
        p4: [
          `Murid menulis semula teks yang telah dimurnikan secara <strong>terbeza</strong> (bimbingan senarai semak bagi ${tpLow}; pemurnian penuh & penggayaan ayat gramatis bagi ${tpHigh}).`,
          `Semakan kendiri dilakukan sebelum sesi penilaian.`
        ],
        p5: [
          `Guru menyemak hasil suntingan murid dan melaksanakan PBD tatabahasa.`,
          `Perbincangan kelas memurnikan sebarang baki kekeliruan.`
        ],
        p6: [
          `Wakil murid merumuskan pengajaran hari ini dan kepentingan ketepatan bahasa dalam urusan rasmi.`,
          `Guru menutup sesi PdPc.`
        ]
      }
    ]
  };
}

function toStudentCentricLine(line) {
  let s = String(line || '').trim();
  if (!s) return s;

  // Pastikan perkataan "murid" digunakan, bukan "pelajar"
  s = s.replace(/\bpelajar\b/gi, (m) => (m[0] === 'P' ? 'Murid' : 'murid'));

  const rules = [
    [/^Guru (memaparkan|menunjukkan|menayangkan)\b/i, (_, v) => `Murid melihat guru ${v.toLowerCase()}`],
    [/^Guru (memperdengarkan\/menayangkan|memperdengarkan\/memaparkan)\b/i, (_, v) => `Murid mendengar dan melihat guru ${v.toLowerCase()}`],
    [/^Guru memperdengarkan\b/i, 'Murid mendengar guru memperdengarkan'],
    [/^Guru (menerangkan|menjelaskan|mengulas)\b/i, (_, v) => `Murid mendengar guru ${v.toLowerCase()}`],
    [/^Guru membimbing murid\b/i, 'Murid dibimbing oleh guru'],
    [/^Guru membimbing\b/i, 'Murid dibimbing oleh guru bagi'],
    [/^Guru (mengemukakan|mengajukan)\b/i, (_, v) => `Murid meneliti dan merespons apabila guru ${v.toLowerCase()}`],
    [/^Guru mengedarkan\b/i, 'Murid menerima dan meneliti bahan apabila guru mengedarkan'],
    [/^Guru menyemak\b/i, 'Murid bersama-sama guru menyemak'],
    [/^Guru menjalankan\b/i, 'Murid mengikuti aktiviti apabila guru menjalankan'],
    [/^Guru memberikan\b/i, 'Murid menerima dan mengambil maklum apabila guru memberikan'],
    [/^Guru (merumuskan|menutup)\b/i, (_, v) => `Murid bersama-sama guru ${v.toLowerCase()}`],
    [/^Guru\s+([a-zà-ÿ])/i, (_, ch) => `Murid mengikuti sesi apabila guru ${ch.toLowerCase()}`],
    [/^Rakan sekelas dan guru memberikan\b/i, 'Murid menerima daripada rakan sekelas dan guru']
  ];

  for (const [re, rep] of rules) {
    if (re.test(s)) {
      s = s.replace(re, rep);
      break;
    }
  }
  return s;
}

function buildSmart5P1RActivities(opts) {
  const format = opts.format || 'HIKMAH';
  const objType = opts.objType || 'MENULIS';
  const tajuk = opts.tajuk || 'Tajuk Pembelajaran';
  const tema = opts.tema || 'Tema Kurikulum';
  const tempoh = Number(opts.tempoh) === 90 ? 90 : 60;
  const skList = Array.isArray(opts.skList) ? opts.skList : [];
  const spList = Array.isArray(opts.spList) ? opts.spList : [];
  const isKP2027 = Boolean(opts.isKP2027);
  const variationIdx = Number.isFinite(opts.variationIdx) ? Math.abs(opts.variationIdx) : 0;

  const t = escapeHtml(tajuk);
  const tm = escapeHtml(tema);
  const sp1Short = summarizeSpFocus(spList[0]);
  const sp2Short = spList.length > 1 ? summarizeSpFocus(spList[1]) : '';
  const tpLow = isKP2027 ? 'TP 1–2' : 'TP 1–3';
  const tpHigh = isKP2027 ? 'TP 3–4' : 'TP 4–6';

  const profileKey = resolve5P1RProfile(objType, skList, spList);
  const bank = get5P1RBlueprintBank({ t, tm, sp1Short, tpLow, tpHigh });
  const variants = bank[profileKey] || bank.MENULIS_KARANGAN_PROSA;
  const chosenIdx = variationIdx % variants.length;
  const bp = variants[chosenIdx];

  // Pembahagian masa 5P1R / 5P Ringkas mengikut tempoh kelas (60 Minit / 90 Minit)
  const masa = (format === 'RINGKAS_5P')
    ? (tempoh === 90
      ? { pelibatan: 10, penerokaan: 20, penerangan: 20, pengembangan: 25, penilaian: 15, rumusan: 0 }
      : { pelibatan: 5,  penerokaan: 15, penerangan: 15, pengembangan: 15, penilaian: 10, rumusan: 0 })
    : (tempoh === 90
      ? { pelibatan: 10, penerokaan: 20, penerangan: 15, pengembangan: 25, penilaian: 15, rumusan: 5 }
      : { pelibatan: 5,  penerokaan: 15, penerangan: 10, pengembangan: 15, penilaian: 10, rumusan: 5 });

  // Salin langkah supaya boleh selitkan ciri format HIKMAH & gabung jalin SP ke-2 tanpa ubah sumber
  const p1 = [...bp.p1];
  const p2 = [...bp.p2];
  const p3 = [...bp.p3];
  const p4 = [...bp.p4];
  const p5 = [...bp.p5];
  const p6 = [...bp.p6];

  if (format === 'HIKMAH') {
    p1[1] = p1[1].replace(/\.$/, '') + ' menerusi persoalan inkuiri falsafah (HIKMAH).';
  }
  if (opts.bukuTeks && opts.bukuTeks.ms) {
    const bt = opts.bukuTeks;
    const btMs = escapeHtml(String(bt.msLabel || bt.ms));
    const btTing = escapeHtml(String(bt.tingkatan || opts.tingkatan || ''));
    p1.unshift(`<strong>Rujukan Buku Teks (${btTing}, m/s ${btMs}):</strong> Murid melihat guru memaparkan bahan rangsangan dan tajuk daripada Buku Teks halaman ${btMs}${bt.tajuk ? ` (<em>${escapeHtml(bt.tajuk)}</em>)` : ''}.`);
    p4[0] = `${p4[0].replace(/\.$/, '')} berpandukan maklumat pada Buku Teks halaman ${btMs}.`;
  }
  if (sp2Short) {
    p4.push(`Gabung jalin ${sp2Short}: Murid turut mengintegrasikan aspek kemahiran kedua ini secara terancang dalam tugasan yang dihasilkan.`);
  }
  // Suntikan Rumus Teknik Menjawab (Slide T4 & T5 serta penyesuaian Karangan T1–T3)
  if (profileKey === 'MENULIS_KARANGAN_PROSA' || profileKey === 'MENULIS_MAKLUMAT_ULASAN') {
    const isLowerForm = /Tingkatan [123]\b/.test(String(opts.tingkatan || ''));
    const ppNote = isLowerForm
      ? 'disesuaikan dengan bahan rangsangan Menengah Rendah (120–200 patah perkataan)'
      : 'mengikut format SPM Bahagian A (150–200 pp) atau Bahagian B (350–500 pp)';
    p3.push(`<strong>Rumus Penulisan Karangan (JETUHUP &amp; TOHUCOKEP):</strong> Murid dibimbing merangka pendahuluan menggunakan rumus <em>JETUHUP</em> (Jenis, Tuduhan/Isu, Huraian Tema, Persoalan) dan perenggan isi menggunakan rumus <em>TOHUCOKEP</em> (Topik, Huraian, Contoh, Kesan, Penegasan), ${ppNote}.`);
    p6.unshift(`<strong>Rumus Penutup (KECAHA):</strong> Murid melengkapkan kesimpulan karangan menggunakan kerangka <em>KECAHA</em> (Kesimpulan Keseluruhan, Cadangan, Harapan).`);
  } else if (profileKey === 'MENULIS_RINGKASAN_RUMUSAN') {
    p3.push(`<strong>Rumus Rumusan (CHATCC &amp; TECAHA):</strong> Murid mengaplikasikan langkah <em>CHATCC</em> (Circle fokus, Highlight isi semua bahan, Asterisk huraian, Transfer, Count ≤120 pp, Check) serta menutup rumusan dengan rumus <em>TECAHA</em> (Tema, Cadangan, Harapan).`);
  } else if (profileKey === 'SENI_APRESIASI_SASTERA') {
    p3.push(`<strong>Rumus Novel &amp; Prosa Klasik (PUPPUL &amp; PGKT):</strong> Murid menghuraikan peristiwa novel dengan rumus <em>PUPPUL</em> (Peristiwa Umum, Perincian Peristiwa, Ulasan) atau memindahkan bahasa klasik kepada Bahasa Melayu Standard dengan rumus <em>PGKT</em> (Penggal, Ganti, Kekal, Tukar).`);
  } else if (profileKey === 'TATA_IMBUHAN_FRASA_AYAT') {
    p3.push(`<strong>Teknik Sintaksis (Nota Goreng &amp; Songsang):</strong> Murid mengenal pasti pemisah Subjek-Predikat (<em>itu, ini, ialah, adalah, juga</em>), pola ayat (<em>FN+FN, FN+FK, FN+FA, FN+FS</em>), serta menukar ayat susunan biasa (1-2-3) kepada ayat songsang (213/231/312/321).`);
  } else if (profileKey === 'TATA_KESALAHAN_BAHASA' || profileKey === 'MENULIS_EDIT_MURNI') {
    p3.push(`<strong>Teknik Penyuntingan Kertas 2:</strong> Murid menyemak 4 kategori kesalahan utama (Kesalahan Ejaan, Kesalahan Imbuhan, Kesalahan Istilah, dan Kesalahan Bahasa) secara sistematik.`);
  }
  if (isKP2027 && opts.kp27Meta) {
    const km = opts.kp27Meta;
    if (km.penyerapan) {
      p3.push(`<strong>Penyerapan Aspek Tatabahasa / Seni Bahasa (KP2027):</strong> Murid mengenal pasti dan mengaplikasikan <em>${escapeHtml(km.penyerapan)}</em> dalam aktiviti kemahiran bahasa.`);
    }
    if (!/aras rendah|aras sederhana|aras tinggi/i.test(p4[0] || '')) {
      p4[0] = `${p4[0].replace(/\.$/, '')} secara <strong>terbeza 3 aras KP2027</strong> (Aras Rendah, Sederhana &amp; Tinggi; ${escapeHtml(km.tpSasaran || 'TP 1–4')}).`;
    }
    if (km.karakter) {
      p5.push(`<strong>Penyepaduan Karakter &amp; ENT (KP2027):</strong> Murid mengamalkan elemen karakter <em>${escapeHtml(km.karakter)}</em> serta mengaitkannya dengan <em>${escapeHtml(km.ent || 'ESD')}</em> dalam situasi sebenar.`);
    }
  }

  const phases = [
    { num: 1, name: 'Pelibatan',    min: masa.pelibatan,    items: p1.map(toStudentCentricLine) },
    { num: 2, name: 'Penerokaan',   min: masa.penerokaan,   items: p2.map(toStudentCentricLine) },
    { num: 3, name: 'Penerangan',   min: masa.penerangan,   items: p3.map(toStudentCentricLine) },
    { num: 4, name: 'Pengembangan', min: masa.pengembangan, items: p4.map(toStudentCentricLine) },
    { num: 5, name: 'Penilaian',    min: masa.penilaian,    items: p5.map(toStudentCentricLine) },
    { num: 6, name: 'Rumusan',      min: masa.rumusan,      items: p6.map(toStudentCentricLine) }
  ];

  const activePhases = (format === 'RINGKAS_5P') ? phases.slice(0, 5) : phases;

  const html = activePhases.map(ph => {
    if (format === 'COMPACT' || format === 'RINGKAS_5P') {
      const compactText = ph.items[0] + (ph.num === 4 && sp2Short ? ` ${ph.items[ph.items.length - 1]}` : '');
      return `
        <tr>
          <td class="px-3 py-1.5 border border-slate-300 font-bold text-navy align-top" contenteditable="true">${ph.num}. ${ph.name} (${ph.min}m)</td>
          <td class="px-3 py-1.5 border border-slate-300 leading-snug" contenteditable="true">${compactText}</td>
        </tr>
      `;
    }

    const bodyHtml = format === 'KPM'
      ? ph.items.map((line, i) => `${i + 1}. ${line}`).join('<br>')
      : ph.items.map(line => `• ${line}`).join('<br>');

    return `
      <tr>
        <td class="px-3 py-2 border border-slate-300 font-bold text-navy align-top" contenteditable="true">${ph.num}. ${ph.name}<br><span class="font-normal text-slate-500">(${ph.min} Minit)</span></td>
        <td class="px-3 py-2 border border-slate-300 leading-relaxed" contenteditable="true">${bodyHtml}</td>
      </tr>
    `;
  }).join('');

  return {
    html,
    strategyLabel: bp.label,
    variationNumber: chosenIdx + 1,
    totalVariations: variants.length,
    profileKey
  };
}

function cycleDaily5P1RVariation() {
  daily5P1RVariationCounter += 1;
  if (typeof generateRPH === 'function') {
    generateRPH(true);
    const info = window._lastDaily5P1RInfo;
    if (info && typeof showToast === 'function') {
      showToast(`Variasi 5P1R #${info.variationNumber}/${info.totalVariations}: ${info.strategyLabel}`);
    }
  }
}

function cycleWeeklySlot5P1R(slotId) {
  const rec = (typeof lastGeneratedWeeklyRecords !== 'undefined' && Array.isArray(lastGeneratedWeeklyRecords))
    ? lastGeneratedWeeklyRecords.find(r => r.slotId === slotId)
    : null;
  if (!rec) {
    if (typeof showToast === 'function') showToast('Sila jana RPH Seminggu terlebih dahulu.', 'error');
    return;
  }

  const nextIdx = (weeklySlotVariationMap[slotId] ?? rec.variationIdx ?? 0) + 1;
  weeklySlotVariationMap[slotId] = nextIdx;

  const res = buildSmart5P1RActivities({
    format: rec.formatCode || 'HIKMAH',
    objType: rec.objType,
    tajuk: rec.tajuk,
    tema: rec.tema,
    tempoh: rec.tempoh,
    skList: rec.skList,
    spList: rec.spList,
    tingkatan: rec.tingkatan,
    isKP2027: rec.system === 'KP2027',
    variationIdx: nextIdx,
    bukuTeks: rec.bukuTeks || null
  });

  rec.variationIdx = nextIdx;
  if (rec.documentHtml) rec.documentHtml.aktivitiBody = res.html;
  const tbody = document.getElementById(`weekly-aktiviti-body-${slotId}`);
  if (tbody) tbody.innerHTML = res.html;

  if (typeof showToast === 'function') {
    showToast(`Variasi 5P1R (${rec.kelas}) ditukar ke #${res.variationNumber}/${res.totalVariations}: ${res.strategyLabel}`);
  }
}
