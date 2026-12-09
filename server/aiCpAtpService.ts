import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const DELAPAN_DIMENSI_NAMES = [
  "Keimanan dan Ketakwaan",
  "Kewargaan",
  "Penalaran Kritis",
  "Kreativitas",
  "Kolaborasi",
  "Kemandirian",
  "Kesehatan",
  "Komunikasi",
];

const PANCA_CINTA_REF = [
  "1. Cinta Allah SWT dan Rasul-Nya: menumbuhkan pemahaman sifat Allah yang Maha Cinta, mengenal sifat jamaliyah (keindahan) dan jalaliyah (ketegasan) secara seimbang, meyakini rahmah (welas asih) Allah lebih dominan daripada murka-Nya, sehingga tumbuh rasa cinta (bukan paksaan) dalam beribadah, menjalankan sunah Rasulullah, dan berkhidmat kepada sesama dan lingkungan.",
  "2. Cinta Ilmu: dengan ilmu, manusia membukakan tabir keagungan penciptaan dan hikmah di balik setiap syariat; melalui pemahaman mendalam tentang alam semesta, sejarah, dan ajaran agama, tumbuh getaran cinta Ilahi yang universal.",
  "3. Cinta Lingkungan: memahami alam semesta sebagai manifestasi cinta dan kebesaran Allah sehingga tumbuh hormat dan kasih sayang terhadap lingkungan; relasi dengan alam tidak transaksional, tetapi dilandasi cinta dan kepedulian; menghayati sunatullah sebagai sistem keseimbangan ciptaan Allah yang perlu dijaga dan dihormati demi keberlanjutan kehidupan.",
  "4. Cinta Diri dan Sesama Manusia: diri adalah manifestasi (tajalli) dari cinta Allah, sehingga mengenal diri adalah jalan mengenal Allah; bersyukur dan merawat potensi diri sebagai karunia Ilahi; sikap syukur pada diri melalui penerapan self-compassion (welas asih pada diri, memenuhi hak fisik, emosi, dan spiritual secara seimbang); menguasai Social Emotional Skill (SES) untuk menjadi pengendali emosi yang efektif; memahami kesatuan manusia yang setara dan saling terhubung; menghargai orang lain sebagai cerminan menghargai diri sendiri; menerima keragaman sebagai bagian sunatullah dan fitrah kehidupan; menerapkan tasamuh (toleransi), tawashuth (moderat), syura (musyawarah) dalam interaksi sosial.",
  "5. Cinta Tanah Air: menumbuhkan semangat cinta tanah air sebagai bagian dari iman.",
].join("\n");

const DELAPAN_DIMENSI_REF = [
  "1. Keimanan dan Ketakwaan kepada Tuhan YME: membiasakan menjalankan ajaran agama/kepercayaannya secara konsisten sesuai usia dan tingkat pemahaman; menumbuhkan akhlak mulia dalam hubungan dengan Tuhan, sesama, dan lingkungan; mampu membedakan nilai baik-buruk dan mengambil keputusan sesuai prinsip keimanan; karakter religius: jujur, disiplin, amanah, menjauhi perbuatan tercela.",
  "2. Kewargaan: bangga terhadap identitas, budaya, dan nilai kebangsaan Indonesia; menghargai keberagaman suku, agama, bahasa, dan budaya; patuh pada aturan, etika bermasyarakat, dan peraturan perundang-undangan; menjaga kelestarian lingkungan serta berkontribusi bagi harmoni dan persatuan bangsa.",
  "3. Penalaran Kritis: berpikir logis, analitis, dan sistematis; mengidentifikasi masalah, menganalisis penyebab, menemukan alternatif solusi; menggunakan literasi dan numerasi dalam pengambilan keputusan; berargumentasi dengan alasan logis, evidence-based, dan etis.",
  "4. Kreativitas: menghasilkan gagasan baru yang orisinal dan bermakna; menciptakan karya atau solusi inovatif; memodifikasi, memperbaiki, atau meningkatkan ide; bersikap produktif, optimis, dan tidak takut mencoba hal baru.",
  "5. Kolaborasi: bekerja sama secara efektif; menumbuhkan kepedulian, empati, dan sikap berbagi; mengelola peran, tanggung jawab, dan kontribusi dalam tim; menyelesaikan konflik secara damai dan menghargai pendapat orang lain.",
  "6. Kemandirian: bertanggung jawab terhadap tugas, tindakan, dan keputusan; berani mengambil inisiatif; adaptasi terhadap perubahan, tantangan, dan situasi baru; motivasi diri (self-motivation) untuk belajar dan meningkatkan kualitas diri secara berkelanjutan.",
  "7. Kesehatan: kebiasaan hidup bersih, sehat, dan menjaga kebugaran fisik sesuai tahap perkembangan; kesadaran akan kesehatan mental, emosi, dan keseimbangan diri; mengenali risiko yang membahayakan diri dan menghindari perilaku merugikan; berpartisipasi menjaga lingkungan sehat dan mendukung pola hidup sehat di masyarakat.",
  "8. Komunikasi: menyimak, membaca, berbicara, dan menulis secara efektif; berkomunikasi sesuai etika, sopan santun, dan kebenaran bahasa; menyampaikan gagasan dengan jelas dalam berbagai konteks dan media (lisan, tulisan, digital); memahami pesan orang lain, merespons dengan tepat, dan membangun komunikasi dua arah yang sehat.",
].join("\n");

const ACUAN_KBC_REF =
  "ACUAN WAJIB (PDF Panca Cinta & 8 Dimensi Profil Lulusan, KMA 1503/2025 & Permendikdasmen 10/2025):\nPANCA CINTA:\n" +
  PANCA_CINTA_REF +
  "\n\n8 DIMENSI PROFIL LULUSAN:\n" +
  DELAPAN_DIMENSI_REF;

const LINGKUP_UNIK_RULE =
  "ATURAN LINGKUP (wajib): field 'lingkup' BUKAN judul bab. Setiap item harus punya lingkup yang UNIK dan SPESIFIK (sub-topik). DILARANG mengulang lingkup yang sama persis di 2 item. Jika satu bab menghasilkan 2 TP, PECAH bab itu menjadi 2 sub-lingkup yang berbeda.";

interface SemesterScope {
  allowed: string[];
  forbidden: string[];
  note: string;
}

interface GeneratedTpItem {
  lingkup: string;
  kbc: string;
  tp: string;
}

interface GeneratedCpAtpPayload {
  cp: string;
  items: GeneratedTpItem[];
}

function inferPhaseFromClassName(clsName: string): string {
  const upper = String(clsName || "").toUpperCase();
  if (upper.startsWith("XII") || upper.startsWith("XI")) return "Fase F (Kelas XI/XII MA/SMA)";
  if (upper.startsWith("X")) return "Fase E (Kelas X MA/SMA)";
  if (upper.startsWith("IX") || upper.startsWith("VIII") || upper.startsWith("VII")) return "Fase D (MTs/SMP)";
  return "Fase E/F";
}

function extractGradeToken(clsName: string): string {
  const upper = String(clsName || "").toUpperCase().trim();
  const m = upper.match(/^(XII|XI|X|IX|VIII|VII)\b/);
  if (m) return m[1];
  if (upper.startsWith("XII")) return "XII";
  if (upper.startsWith("XI")) return "XI";
  if (upper.startsWith("X")) return "X";
  if (upper.startsWith("IX")) return "IX";
  if (upper.startsWith("VIII")) return "VIII";
  if (upper.startsWith("VII")) return "VII";
  return upper;
}

function getSemesterScope(mapel: string, kelas: string, semester: string, kurikulum = ""): SemesterScope | null {
  const m = String(mapel || "").toLowerCase();
  const gradeToken = extractGradeToken(kelas);
  const s = String(semester || "").toLowerCase();
  const isGanjil = s.includes("ganjil") || s === "1" || s.includes("satu");
  const isGenap = s.includes("genap") || s === "2" || s.includes("dua");
  const isK13 = /2013|k-13|k13/i.test(String(kurikulum || ""));

  const fisikaX: Array<[string, string, string, string[], string[]]> = isK13
    ? [
        ["fisika", "X", "ganjil", ["Hakikat Fisika dan Pengukuran", "Vektor", "Gerak Lurus", "Gerak Parabola", "Gerak Melingkar"], ["dinamika", "usaha dan energi", "momentum", "fluida", "gelombang", "termodinamika", "listrik statis", "medan magnet"]],
        ["fisika", "X", "genap", ["Hukum Newton tentang Gerak", "Hukum Newton tentang Gravitasi", "Usaha dan Energi", "Momentum dan Impuls", "Getaran Harmonis"], ["pengukuran", "besaran dan satuan", "angka penting", "fluida", "gelombang", "termodinamika", "listrik statis", "medan magnet"]],
      ]
    : [
        ["fisika", "X", "ganjil", ["Hakikat Ilmu Fisika dan Keselamatan Kerja", "Pengukuran, Besaran, dan Satuan", "Alat Ukur dan Angka Penting", "Ketidakpastian Pengukuran"], ["dinamika", "hukum newton", "usaha dan energi", "momentum", "tumbukan", "fluida", "gelombang", "termodinamika", "suhu dan kalor", "listrik statis", "medan magnet", "pemanasan global"]],
        ["fisika", "X", "genap", ["Bentuk dan Transformasi Energi", "Sumber Energi Terbarukan dan Tak Terbarukan", "Efisiensi Energi Ramah Lingkungan", "Pemanasan Global dan Efek Rumah Kaca", "Mitigasi Perubahan Iklim"], ["pengukuran", "besaran dan satuan", "angka penting", "ketidakpastian", "hukum newton", "bidang miring", "momentum", "tumbukan", "fluida", "gelombang", "termodinamika", "listrik statis", "medan magnet"]],
      ];

  const MAP: Array<[string, string, string, string[], string[]]> = [
    ...fisikaX,
    ["fisika", "XI", "ganjil", ["Vektor", "Kinematika Gerak", "Gerak Parabola", "Gerak Melingkar", "Dinamika Gerak", "Usaha dan Energi", "Momentum dan Impuls"], ["pengukuran", "besaran dan satuan", "ketidakpastian", "alat ukur", "angka penting", "gelombang", "termodinamika", "suhu dan kalor", "listrik statis", "medan magnet"]],
    ["fisika", "XI", "genap", ["Fluida Statis", "Fluida Dinamis", "Gelombang Mekanik, Bunyi, dan Cahaya", "Suhu dan Kalor", "Termodinamika"], ["pengukuran", "besaran dan satuan", "ketidakpastian", "alat ukur", "angka penting", "kinematika", "gerak parabola", "listrik statis", "medan magnet"]],
    ["fisika", "XII", "ganjil", ["Listrik Statis", "Listrik Dinamis / Rangkaian Arus Searah", "Medan Magnet", "Induksi Elektromagnetik", "Rangkaian Arus Bolak-Balik"], ["pengukuran", "vektor", "kinematika", "fluida", "termodinamika"]],
    ["fisika", "XII", "genap", ["Gelombang Elektromagnetik", "Teori Relativitas Khusus", "Gejala Kuantum dan Efek Fotolistrik", "Fisika Inti dan Radioaktivitas", "Teknologi Digital"], ["pengukuran", "vektor", "kinematika", "fluida", "listrik statis"]],
    ["matematika", "XI", "ganjil", ["Komposisi Fungsi dan Fungsi Invers", "Lingkaran", "Statistika (data berkelompok)"], ["trigonometri", "peluang", "barisan dan deret", "limit", "turunan", "integral"]],
    ["matematika", "XI", "genap", ["Statistika lanjutan", "Peluang", "Barisan dan Deret"], ["komposisi fungsi", "fungsi invers", "lingkaran"]],
    ["biologi", "XI", "ganjil", ["Sel dan Jaringan", "Sistem Gerak", "Sistem Sirkulasi", "Sistem Pencernaan"], ["sistem pernapasan", "sistem ekskresi", "sistem reproduksi", "sistem imun", "sistem hormon", "bioteknologi"]],
    ["biologi", "XI", "genap", ["Sistem Pernapasan", "Sistem Ekskresi", "Sistem Reproduksi", "Sistem Saraf dan Hormon", "Sistem Imun"], ["sel dan jaringan", "sistem gerak", "sistem sirkulasi", "sistem pencernaan"]],
    ["kimia", "XI", "ganjil", ["Struktur Atom dan Sistem Periodik", "Ikatan Kimia", "Stoikiometri / Perhitungan Kimia", "Larutan dan Konsentrasi"], ["termokimia", "laju reaksi", "kesetimbangan kimia", "asam basa", "larutan penyangga", "hidrolisis", "kelarutan"]],
    ["kimia", "XI", "genap", ["Termokimia", "Laju Reaksi", "Kesetimbangan Kimia", "Larutan Asam Basa dan Penyangga"], ["struktur atom", "ikatan kimia", "stoikiometri"]],
    ["bahasa indonesia", "XI", "ganjil", ["Teks Argumentasi", "Teks Eksposisi", "Cerpen", "Teks Berita"], ["teks prosedur", "teks negosiasi", "drama", "puisi", "novel"]],
    ["bahasa indonesia", "XI", "genap", ["Teks Prosedur", "Teks Negosiasi", "Drama", "Puisi / Karya Sastra"], ["teks argumentasi", "cerpen"]],
    ["inggris", "XI", "ganjil", ["Narrative Text", "Analytical Exposition", "Personal Letter / Email", "Cause and Effect"], ["procedure text", "hortatory exposition", "report text", "news item"]],
    ["inggris", "XI", "genap", ["Procedure Text", "Hortatory Exposition", "Report Text", "News Item"], ["narrative text", "analytical exposition"]],
    ["sejarah", "XI", "ganjil", ["Kolonialisme dan Perlawanan Bangsa Indonesia", "Pergerakan Kebangsaan Indonesia"], ["kerajaan hindu", "hindu-buddha", "kerajaan islam", "kesultanan islam", "pendudukan jepang", "tirani jepang", "proklamasi", "orde lama", "orde baru", "reformasi"]],
    ["sejarah", "XI", "genap", ["Di Bawah Tirani Jepang", "Proklamasi Kemerdekaan"], ["kerajaan hindu", "hindu-buddha", "kerajaan islam", "kesultanan islam", "kolonialisme", "pergerakan kebangsaan", "orde lama", "orde baru", "reformasi"]],
    ["ekonomi", "XI", "ganjil", ["Konsep Ekonomi", "Kelangkaan dan Biaya Peluang", "Permintaan, Penawaran, dan Harga Pasar", "Pasar dan Bentuk Pasar"], ["akuntansi", "jurnal", "buku besar", "laporan keuangan", "perbankan", "kebijakan moneter"]],
    ["ekonomi", "XI", "genap", ["Akuntansi Dasar", "Jurnal, Buku Besar, dan Laporan Keuangan", "Perbankan dan Kebijakan Moneter"], ["permintaan dan penawaran", "bentuk pasar"]],
    ["geografi", "XI", "ganjil", ["Posisi Strategis Indonesia", "Flora dan Fauna Indonesia", "Sumber Daya Alam", "Kependudukan"], ["mitigasi bencana", "penginderaan jauh", "sistem informasi geografis"]],
    ["geografi", "XI", "genap", ["Mitigasi Bencana", "Penginderaan Jauh dan SIG", "Keragaman Budaya dan Kearifan Lokal"], ["flora dan fauna", "kependudukan"]],
    ["sosiologi", "XI", "ganjil", ["Kelompok Sosial", "Permasalahan Sosial", "Konflik Sosial"], ["penelitian sosial", "metode penelitian", "globalisasi", "ketimpangan sosial"]],
    ["sosiologi", "XI", "genap", ["Penelitian Sosial", "Globalisasi dan Ketimpangan Sosial"], ["kelompok sosial", "konflik sosial"]],
  ];

  for (const [key, kelasKey, semKey, allowed, forbidden] of MAP) {
    if (
      m.includes(key) &&
      gradeToken === kelasKey &&
      ((semKey === "ganjil" && isGanjil) || (semKey === "genap" && isGenap))
    ) {
      return {
        allowed,
        forbidden,
        note: `${key} ${kelasKey} ${semKey === "ganjil" ? "Ganjil" : "Genap"} HANYA: ${allowed.join(", ")}.`,
      };
    }
  }
  return null;
}

function sanitizeRdmTpServer(tp: string): string {
  let s = String(tp || "").replace(/\s+/g, " ").trim();
  if (!s) return "";

  const prefixPatterns: RegExp[] = [
    /^(ananda|peserta didik|siswa|murid)\s+(telah\s+|sudah\s+)?(menunjukkan\s+penguasaan\s+(yang\s+)?((sangat\s+)?baik|cukup|kurang)\s+(dalam\s+|pada\s+|mengenai\s+)?(hal\s+)?)?/i,
    /^(ananda|peserta didik|siswa|murid)\s+(diharapkan\s+)?(mampu|dapat|bisa)\s+/i,
    /^menunjukkan\s+penguasaan\s+(yang\s+)?((sangat\s+)?baik|cukup|kurang)\s+(dalam\s+|pada\s+|mengenai\s+)?(hal\s+)?/i,
    /^perlu\s+(bimbingan|pendampingan|penguatan)\s+(lebih\s+lanjut\s+)?(dalam\s+|pada\s+|mengenai\s+)?(hal\s+)?/i,
    /^(mampu|dapat)\s+/i,
  ];

  for (let pass = 0; pass < 3; pass++) {
    let changed = false;
    for (const re of prefixPatterns) {
      const next = s.replace(re, "").trim();
      if (next !== s) {
        s = next;
        changed = true;
      }
    }
    if (!changed) break;
  }

  s = s.replace(/[.,;:]+$/g, "").trim();
  s = s.replace(/^\S+/, (w) => w.toLowerCase());
  return s;
}

function sanitizeRdmPayload(
  payload: GeneratedCpAtpPayload,
  style: string,
  isKbc: boolean,
): GeneratedCpAtpPayload {
  const isBebas = style === "bebas";
  const cleanTypography = (txt: string) =>
    txt.replace(/[\u2010\u2011\u2012\u2013\u2014]/g, "-").replace(/\s+/g, " ").trim();
  return {
    cp: cleanTypography(String(payload.cp || "-")),
    items: (payload.items || []).map((it, idx) => ({
      lingkup: cleanTypography(String(it.lingkup || `Materi ${idx + 1}`)),
      kbc: isKbc ? cleanTypography(String(it.kbc || "Cinta Ilmu (Penalaran Kritis)")) : "",
      tp: isBebas ? cleanTypography(String(it.tp || "")) : cleanTypography(sanitizeRdmTpServer(it.tp)),
    })),
  };
}

function findDuplicateLingkup(items: GeneratedTpItem[]): string[] {
  const seen = new Map<string, number>();
  const dups: string[] = [];
  (items || []).forEach((it, idx) => {
    const key = String(it.lingkup || "").toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
    if (!key) return;
    if (seen.has(key)) {
      dups.push(`TP ${(seen.get(key) ?? 0) + 1} dan TP ${idx + 1} lingkupnya sama persis: "${it.lingkup}"`);
    } else {
      seen.set(key, idx);
    }
  });
  return dups;
}

function findSemesterViolation(items: GeneratedTpItem[], scope: SemesterScope | null): string[] {
  if (!scope) return [];
  const found: string[] = [];
  (items || []).forEach((it, idx) => {
    const text = String((it.lingkup || "") + " " + (it.tp || "")).toLowerCase();
    scope.forbidden.forEach((f) => {
      if (text.includes(f)) {
        found.push(`TP ${idx + 1} (${it.lingkup || "-"}) mengandung materi terlarang: "${f}"`);
      }
    });
  });
  return found;
}

const KBC_VALUE_IN_TP_RE =
  /allah|tuhan|ilahi|syukur|hikmah|penciptaan|ciptaan|sunatullah|akhlak|amanah|kasih sayang|peduli|kelestarian|lestari|alam|lingkungan|sesama|empati|toleran|tasamuh|musyawarah|syura|tanah air|bangsa|kemaslahatan|kebajikan|karunia|welas asih|cinta|iman|takwa|kewargaan|kritis|kreatif|kreativitas|kolabora|mandiri|kemandirian|kesehatan|sehat|komunika|teliti|cermat|jujur|tanggung jawab|santun|harmonis|kebinekaan/i;

function findMissingKbcInTp(items: GeneratedTpItem[], isKbc: boolean): string[] {
  if (!isKbc || !items?.length) return [];
  const missing: string[] = [];
  items.forEach((it, idx) => {
    const tpText = String(it.tp || "");
    if (!KBC_VALUE_IN_TP_RE.test(tpText)) {
      missing.push(`TP ${idx + 1} (${it.lingkup || "-"}) belum memadukan nilai karakter/Panca Cinta/DPL secara alami di dalam teks 'tp'`);
    }
  });
  return missing;
}

function findMonotonousTpPatterns(items: GeneratedTpItem[]): string[] {
  if (!items || items.length < 3) return [];
  const issues: string[] = [];
  const kkoCounts = new Map<string, number>();
  const endingCounts = new Map<string, number>();

  items.forEach((it) => {
    const words = String(it.tp || "")
      .toLowerCase()
      .replace(/[.,;:!?]/g, "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (words.length >= 1) {
      kkoCounts.set(words[0], (kkoCounts.get(words[0]) || 0) + 1);
    }
    if (words.length >= 4) {
      const ending = words.slice(-4).join(" ");
      endingCounts.set(ending, (endingCounts.get(ending) || 0) + 1);
    }
  });

  for (const [kko, cnt] of kkoCounts.entries()) {
    if (cnt >= 3) {
      issues.push(`KKO awal "${kko}" diulang ${cnt} kali — harus bervariasi (Bloom C2–C6)`);
    }
  }
  for (const [ending, cnt] of endingCounts.entries()) {
    if (cnt >= 3) {
      issues.push(`ujung kalimat "${ending}" diulang ${cnt} kali — terlalu monoton`);
    }
  }
  return issues;
}

function parseLooseJson(txt: string): GeneratedCpAtpPayload | null {
  try {
    return JSON.parse(txt) as GeneratedCpAtpPayload;
  } catch {
    // fallback parse
  }
  const cleaned = String(txt || "").replace(/```json/gi, "").replace(/```/g, "").trim();
  try {
    return JSON.parse(cleaned) as GeneratedCpAtpPayload;
  } catch {
    // fallback slice
  }
  const s = cleaned.indexOf("{");
  const e2 = cleaned.lastIndexOf("}");
  if (s >= 0 && e2 > s) {
    try {
      return JSON.parse(cleaned.slice(s, e2 + 1)) as GeneratedCpAtpPayload;
    } catch {
      return null;
    }
  }
  return null;
}

interface OpenAiKeyDiscovery {
  validKeys: string[];
  invalidFormatDetected: boolean;
}

function discoverGroqKeys(): string[] {
  const priorityVars = ["GROQ_API_KEY", "GROQ_KEY", "GROQ_API_KEY_2", "GROQ_API_KEY_BACKUP"];
  const keys: string[] = [];
  const seen = new Set<string>();

  const addIfGroq = (raw: string | undefined) => {
    const val = (raw || "").trim();
    if (!val || val === "MY_GROQ_API_KEY" || val.startsWith("AIza") || val.startsWith("sk-")) return;
    if (!seen.has(val)) {
      seen.add(val);
      keys.push(val);
    }
  };

  for (const name of priorityVars) {
    const val = (process.env[name] || "").trim();
    if (val && val.startsWith("gsk_")) {
      addIfGroq(val);
    } else if (val && val !== "MY_GROQ_API_KEY" && !val.startsWith("sk-") && !val.startsWith("AIza") && !val.startsWith("key_")) {
      addIfGroq(val);
    }
  }

  for (const [envName, envVal] of Object.entries(process.env)) {
    const val = (envVal || "").trim();
    if (!val) continue;
    if (/GROQ/i.test(envName) && !/VITE_/i.test(envName)) {
      addIfGroq(val);
    } else if (val.startsWith("gsk_") && !/VITE_/i.test(envName)) {
      addIfGroq(val);
    }
  }

  return keys;
}

function discoverOpenAiKeys(): OpenAiKeyDiscovery {
  const priorityVars = ["OPENAI_API_KEY", "CHATGPT_API_KEY", "OPENAI_KEY", "GPT_API_KEY"];
  const validKeys: string[] = [];
  let invalidFormatDetected = false;
  const seen = new Set<string>();

  const inspect = (raw: string | undefined, strictKeyPrefixCheck: boolean) => {
    const val = (raw || "").trim();
    if (!val || val === "MY_OPENAI_API_KEY" || val === "MY_GEMINI_API_KEY" || val === "MY_GROQ_API_KEY") return;
    if (val.startsWith("sk-")) {
      if (!seen.has(val)) {
        seen.add(val);
        validKeys.push(val);
      }
      return;
    }
    if (strictKeyPrefixCheck && !val.startsWith("AIza") && !val.startsWith("gsk_")) {
      invalidFormatDetected = true;
    }
  };

  for (const name of priorityVars) {
    inspect(process.env[name], true);
  }

  for (const [envName, envVal] of Object.entries(process.env)) {
    if (/OPENAI|CHATGPT|GPT_API/i.test(envName)) {
      inspect(envVal, true);
    } else if (
      typeof envVal === "string" &&
      envVal.trim().startsWith("sk-") &&
      !/STRIPE|RESEND|CLERK|FIREBASE|VITE_/i.test(envName)
    ) {
      inspect(envVal, false);
    }
  }

  return { validKeys, invalidFormatDetected };
}

function getGeminiApiKeys(): string[] {
  const priorityVars = [
    "GEMINI_API_KEY",
    "GEMINI_API_KEY_2",
    "GEMINI_API_KEY_ALT",
    "GEMINI_API_KEY_BACKUP",
    "GOOGLE_API_KEY",
  ];
  const keys: string[] = [];
  const seen = new Set<string>();

  const addIfGemini = (raw: string | undefined) => {
    const val = (raw || "").trim();
    if (
      !val ||
      val === "MY_GEMINI_API_KEY" ||
      val.startsWith("sk-") ||
      val.startsWith("gsk_") ||
      val.startsWith("key_")
    ) {
      return;
    }
    if (!seen.has(val)) {
      seen.add(val);
      keys.push(val);
    }
  };

  for (const name of priorityVars) {
    addIfGemini(process.env[name]);
  }

  for (const envName of Object.keys(process.env).sort()) {
    const val = (process.env[envName] || "").trim();
    if (!val) continue;
    if (/^(GEMINI|GOOGLE_API_KEY|GOOGLE_GENERATIVE_AI|API_KEY_GEMINI)/i.test(envName) || /GEMINI/i.test(envName)) {
      if (!/VITE_/i.test(envName)) {
        addIfGemini(val);
      }
    } else if (
      val.startsWith("AIza") &&
      /(API|KEY|AI)/i.test(envName) &&
      !/FIREBASE|MAPS|VITE_|GCP|CLOUD/i.test(envName)
    ) {
      addIfGemini(val);
    }
  }

  return keys;
}

interface OllamaConfig {
  baseUrl: string;
  model: string;
  apiKey: string;
}

function discoverOllamaConfig(): OllamaConfig | null {
  const rawUrl = (process.env.OLLAMA_BASE_URL || process.env.OLLAMA_URL || "").trim();
  if (!rawUrl) return null;
  const model = (process.env.OLLAMA_MODEL || process.env.OLLAMA_MODEL_NAME || "llama3").trim();
  const apiKey = (process.env.OLLAMA_API_KEY || "ollama").trim();
  const cleanBase = rawUrl.endsWith("/v1") ? rawUrl : rawUrl.endsWith("/") ? `${rawUrl}v1` : `${rawUrl}/v1`;
  return { baseUrl: cleanBase, model, apiKey };
}

function getOfficialCpElementHint(mapel: string, kelas: string): string {
  const m = String(mapel || "").toLowerCase();
  const fase = inferPhaseFromClassName(kelas);
  if (/fisika|ipa\s*fisika/.test(m)) {
    return `Acuan Elemen CP BSKAP (${fase}): (1) Pemahaman Fisika — penguasaan konsep/hukum alam, pemodelan matematis, analisis fenomena, dan penerapan teknologi ramah lingkungan; (2) Keterampilan Proses — mengamati, mempertanyakan/memprediksi, merencanakan penyelidikan, mengolah/menganalisis data pengukuran, mengevaluasi ketidakpastian, dan mengomunikasikan hasil.`;
  }
  if (/kimia/.test(m)) {
    return `Acuan Elemen CP BSKAP (${fase}): (1) Pemahaman Kimia — struktur materi, reaksi & stoikiometri, energetika, kesetimbangan, dan kimia hijau berkelanjutan; (2) Keterampilan Proses — eksperimen laboratorium aman, pengolahan data kuantitatif, dan komunikasi ilmiah.`;
  }
  if (/biologi/.test(m)) {
    return `Acuan Elemen CP BSKAP (${fase}): (1) Pemahaman Biologi — struktur-fungsi sistem kehidupan, mekanisme proses biologis, keanekaragaman hayati, dan ekologi; (2) Keterampilan Proses — observasi mikroskopis/lapangan, analisis data eksperimen, dan solusi pelestarian hayati.`;
  }
  if (/matematika/.test(m)) {
    return `Acuan Elemen CP BSKAP (${fase}): Elemen Bilangan, Aljabar & Fungsi, Pengukuran, Geometri, serta Analisis Data & Peluang dengan penekanan pada penalaran matematis, pemodelan masalah kontekstual, representasi simbolik/grafis, dan pembuktian logis.`;
  }
  if (/bahasa indonesia/.test(m)) {
    return `Acuan Elemen CP BSKAP (${fase}): Menyimak, Membaca & Memirsa, Berbicara & Mempresentasikan, serta Menulis berbagai genre teks (laporan, eksposisi, argumentasi, narasi, sastra) secara kritis, santun, dan berbasis bukti.`;
  }
  if (/inggris/.test(m)) {
    return `Acuan Elemen CP BSKAP (${fase}): Listening-Speaking, Reading-Viewing, dan Writing-Presenting teks multimodal sesuai konteks sosial, struktur teks, dan unsur kebahasaan yang komunikatif.`;
  }
  if (/ipa\b/.test(m) && !/fisika|kimia|biologi/.test(m)) {
    return `Acuan Elemen CP BSKAP (${fase}): (1) Pemahaman IPA — pengukuran, zat dan perubahannya, energi, sistem kehidupan, serta fenomena bumi-antariksa; (2) Keterampilan Proses — observasi, merumuskan hipotesis, penyelidikan ilmiah, pengolahan data, dan komunikasi hasil.`;
  }
  if (/sejarah|geografi|ekonomi|sosiologi|ips/.test(m)) {
    return `Acuan Elemen CP BSKAP (${fase}): Pemahaman Konsep ilmu sosial/humaniora serta Keterampilan Proses (mengamati fenomena sosial-spasial-ekonomi/historis, meneliti sumber primer, menganalisis sebab-akibat, dan merefleksikan solusi bagi masyarakat).`;
  }
  if (/pancasila|ppkn|pkn/.test(m)) {
    return `Acuan Elemen CP BSKAP (${fase}): Pancasila, Undang-Undang Dasar Negara Republik Indonesia Tahun 1945, Bhinneka Tunggal Ika, dan Negara Kesatuan Republik Indonesia yang diwujudkan dalam sikap demokratis, toleran, dan taat hukum.`;
  }
  if (/informatika|koding|kka/.test(m)) {
    return `Acuan Elemen CP BSKAP (${fase}): Berpikir Komputasional, Literasi Digital & Etika AI, Algoritma & Pemrograman, Analisis Data, serta Sistem Komputer/Jaringan untuk pemecahan masalah nyata.`;
  }
  if (/pai|fiqih|fikih|akidah|akhlak|qur.?an|hadis|ski|arab/.test(m)) {
    return `Acuan Elemen CP KMA Kemenag (${fase}): penguasaan dalil/teks keagamaan, pemahaman makna dan hikmah syariat secara moderat (tawasuth) dan toleran (tasamuh), serta pengamalan akhlak mulia dalam kehidupan sehari-hari.`;
  }
  if (/pjok|jasmani|olahraga/.test(m)) {
    return `Acuan Elemen CP BSKAP (${fase}): Keterampilan Gerak, Pengetahuan Gerak, Pemanfaatan Gerak & Kebugaran Jasmani, serta Pengembangan Karakter sportivitas dan pola hidup sehat.`;
  }
  if (/seni|prakarya|budaya/.test(m)) {
    return `Acuan Elemen CP BSKAP (${fase}): Mengalami, Menciptakan, Merefleksikan, Berpikir dan Bekerja Artistik, serta Berdampak melalui karya seni/prakarya yang kreatif dan menghargai budaya Nusantara.`;
  }
  return `Acuan Elemen CP BSKAP/KMA (${fase}): padukan penguasaan konsep esensial mapel, keterampilan proses/praktik nyata, literasi-numerasi, serta sikap karakter positif yang relevan.`;
}

function extractTopicKeywords(text: string): string[] {
  const stop = new Set([
    "buatkan", "susun", "materi", "semester", "ganjil", "genap", "kelas", "kurikulum",
    "merdeka", "berbasis", "cinta", "mapel", "pelajaran", "peserta", "didik", "siswa",
    "tujuan", "pembelajaran", "capaian", "rdm", "format", "untuk", "dalam", "dengan",
    "yang", "dan", "atau", "pada", "dari", "fase", "madrasah", "aliyah", "tsanawiyah",
  ]);
  return String(text || "")
    .replace(/[^a-zA-Z0-9\s-]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 5 && !stop.has(w.toLowerCase()))
    .slice(0, 3);
}

async function fetchWikiExtract(baseUrl: string, query: string, limit: number, mapelLower: string): Promise<string[]> {
  try {
    const url =
      `${baseUrl}?action=query&prop=extracts&exintro=1&explaintext=1&exchars=260&generator=search&gsrsearch=` +
      encodeURIComponent(query) +
      `&gsrlimit=${limit}&format=json`;
    const resp = await fetch(url, {
      headers: { "User-Agent": "RDM-AI-Curriculum-Helper/1.0" },
      signal: AbortSignal.timeout(1800),
    });
    if (!resp.ok) return [];
    const data = (await resp.json()) as {
      query?: { pages?: Record<string, { title?: string; extract?: string }> };
    };
    const pages = data?.query?.pages ? Object.values(data.query.pages) : [];
    const allowMedia = /seni|bahasa|sastra/.test(mapelLower);
    const qTokens = query
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 4);
    const scored: Array<{ text: string; score: number }> = [];
    for (const p of pages) {
      const title = String(p.title || "").trim();
      const ext = String(p.extract || "").replace(/\s+/g, " ").trim();
      if (!title || !ext || ext.length <= 40) continue;
      if (
        /^(SMA|SMK|SMP|SD|MTs|MA|MAN|Universitas|Daftar sekolah|Kabupaten|Kecamatan)\b/i.test(title) ||
        /sekolah menengah|madrasah aliyah/i.test(title)
      ) {
        continue;
      }
      if (!allowMedia && /film dokumenter|album studio|sinetron|acara televisi|permainan video/i.test(ext)) {
        continue;
      }
      const tl = title.toLowerCase();
      const score = qTokens.reduce((acc, tok) => acc + (tl.includes(tok) ? 2 : 0), 0);
      scored.push({ text: `- ${title}: ${ext}`, score });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 2).map((s) => s.text);
  } catch {
    return [];
  }
}

async function fetchIndonesianReferenceContext(
  mapel: string,
  allowedTopics: string[],
  fixedTopics: string[],
  promptText = "",
): Promise<string> {
  const cleanMapel = String(mapel || "").trim();
  const mapelLower = cleanMapel.toLowerCase();
  const baseTopics =
    fixedTopics.length > 0
      ? fixedTopics.slice(0, 3)
      : allowedTopics.length > 0
        ? allowedTopics.slice(0, 3)
        : extractTopicKeywords(promptText);

  const rawQueries = [...baseTopics, cleanMapel];
  const seenQ = new Set<string>();
  const queries: string[] = [];
  for (const q of rawQueries) {
    const t = q.trim();
    const k = t.toLowerCase();
    if (t && !seenQ.has(k)) {
      seenQ.add(k);
      queries.push(t);
    }
  }
  if (queries.length === 0) return "";

  const wikiJobs = queries.slice(0, 4).map((q) => fetchWikiExtract("https://id.wikipedia.org/w/api.php", q, 3, mapelLower));
  const bookJobs = queries.slice(0, 2).map((q) => fetchWikiExtract("https://id.wikibooks.org/w/api.php", q, 1, mapelLower));
  const settled = await Promise.all([...wikiJobs, ...bookJobs]);

  const seenSnippets = new Set<string>();
  const snippets: string[] = [];
  for (const group of settled) {
    for (const item of group) {
      const key = item.slice(0, 45).toLowerCase();
      if (!seenSnippets.has(key)) {
        seenSnippets.add(key);
        snippets.push(item);
      }
    }
  }

  if (snippets.length === 0) return "";
  return (
    "REFERENSI KONSEP & BUKU AJAR INDONESIA (jadikan rujukan ketepatan istilah ilmiah/akademis, olah menjadi kalimat TP rapor yang natural):\n" +
    snippets.slice(0, 6).join("\n")
  );
}

function buildCpAtpPromptParts(params: {
  promptText: string;
  mapel: string;
  kelas: string;
  semester: string;
  kurikulum: string;
  count: number;
  isAutoMode: boolean;
  style: string;
  fixedTopics: string[];
  promptEdited?: boolean;
  liveWebRef?: string;
}) {
  const {
    promptText,
    mapel,
    kelas,
    semester,
    kurikulum,
    count,
    isAutoMode,
    style,
    fixedTopics,
    promptEdited,
    liveWebRef,
  } = params;
  const isKbc = kurikulum.toLowerCase().includes("cinta") || kurikulum.toLowerCase().includes("kbc");
  const fase = inferPhaseFromClassName(kelas);
  const hasFixedTopics = fixedTopics && fixedTopics.length > 0;
  const isBebas = style === "bebas";
  const sc = promptEdited ? null : getSemesterScope(mapel, kelas, semester, kurikulum);
  const cpHint = getOfficialCpElementHint(mapel, kelas);

  const rdmTpFormatRules =
    "ATURAN WAJIB FORMAT TP RAPOR DIGITAL MADRASAH (RDM — HARUS DIPATUHI): " +
    "1) Di rapor RDM, sistem otomatis menyambung predikat di depan teks TP menjadi DUA kemungkinan: 'Menunjukkan penguasaan yang baik dalam [TP].' dan 'Perlu bimbingan dalam [TP].'. " +
    "2) UJI KELUWESAN DUA ARAH: Pastikan teks 'tp' terdengar lugas, sopan, baku, dan cocok saat disambung setelah 'Menunjukkan penguasaan yang baik dalam ...' MAUPUN 'Perlu bimbingan dalam ...' — hindari kalimat terlalu panjang/berbelit atau anak kalimat pujian yang kaku di belakang. " +
    "3) Field 'tp' DILARANG diawali subjek/predikat ('Peserta didik mampu', 'Ananda...', 'Menunjukkan penguasaan...'), WAJIB langsung dimulai dari Kata Kerja Operasional (KKO) berhuruf awal KECIL (lowercase), tidak diakhiri tanda titik/koma, panjang IDEAL 65–108 karakter (HARUS <= 115 karakter, jangan melebihi 120 karakter!). " +
    "4) Field 'lingkup' adalah judul sub-materi spesifik (2–6 kata, unik per item, bukan kalimat panjang). ";

  const referenceAndDiversityRules =
    "ATURAN REFERENSI KURIKULUM RESMI & ANTI-MONOTON (WAJIB): " +
    `1) ${cpHint} ` +
    "2) Susun 'cp' (2–3 kalimat padat dan otoritatif dalam bahasa Indonesia mengalir tanpa kapitalisasi nama dimensi di tengah kalimat) merujuk langsung elemen Pemahaman Konsep dan Keterampilan Proses resmi BSKAP Kemendikdasmen / KMA Kemenag untuk semester & fase ini, serta manfaatkan REFERENSI KONSEP & BUKU AJAR di bawah agar istilah keilmuannya akurat. " +
    "3) Variasi KKO (Taksonomi Bloom Revisi C2–C6 / SOLO): setiap butir 'tp' WAJIB diawali KKO berbeda sesuai jenjang belajar (misalnya: menjelaskan, mengklasifikasikan, membandingkan, menganalisis, membuktikan, merancang, memecahkan masalah, mengevaluasi, menyajikan). DILARANG mengulang KKO awal yang sama pada beberapa TP! " +
    "4) Konteks Spesifik Materi: sertakan konsep/alat/fenomena/metode/penerapan nyata yang khas dari materi tersebut (hindari kalimat umum seperti 'memahami materi X dengan baik'). ";

  const isDeepLearning = /deep\s*learning/i.test(kurikulum);
  const isK13 = /2013|k-13|k13/i.test(kurikulum);

  const curriculumStyleRules = isKbc
    ? "ATURAN WAJIB KBC (KMA 1503/2025 & PERMENDIKDASMEN 10/2025 — HARUS LUWES & COCOK UNTUK RAPOR): " +
      "1) Wajib mengisi field 'kbc' dengan format persis 'Nama Resmi Pilar Panca Cinta (Dimensi Profil Lulusan)', memakai nama pilar lengkap: 'Cinta Allah SWT dan Rasul-Nya', 'Cinta Ilmu', 'Cinta Lingkungan', 'Cinta Diri dan Sesama Manusia', atau 'Cinta Tanah Air'. WAJIB memvariasikan pasangan pilar + dimensi antar-butir TP sesuai karakter topiknya. " +
      "Acuan KBC lengkap: " +
      ACUAN_KBC_REF +
      " Daftar 8 dimensi: " +
      DELAPAN_DIMENSI_NAMES.join(", ") +
      ". " +
      "2) RUMUS KBC FIELD 'tp': gabungkan Kata Kerja Operasional (KKO awal kecil) + Materi Pokok & Konteks Spesifik + Nilai Panca Cinta / DPL yang relevan (maks. 115 karakter, tanpa titik akhir). " +
      "3) GAYA BAHASA ALAMI RAPOR (SANGAT PENTING): JANGAN menempelkan slogan kaku seperti '...untuk menumbuhkan cinta ilmu', '...demi cinta lingkungan', atau '...sebagai bentuk ketaatan' secara berulang di ujung kalimat! Rajut nilai Panca Cinta / DPL menjadi bahasa pendidikan Indonesia yang menyatu alami, misalnya: " +
      "'menjelaskan mekanisme transformasi energi pada pembangkit listrik secara cermat dan bernalar kritis', " +
      "'mengklasifikasikan sumber energi terbarukan dan fosil dengan kepedulian terhadap kelestarian lingkungan', " +
      "'menganalisis gejala efek rumah kaca beserta langkah mitigasinya secara teliti dan bertanggung jawab', " +
      "'merancang gagasan penghematan energi ramah lingkungan melalui kerja sama tim yang kreatif dan komunikatif'. " +
      "4) Di dalam field 'cp', padukan kompetensi keilmuan mapel dengan semangat panca cinta dan profil lulusan secara natural."
    : isDeepLearning
      ? "KHUSUS KURIKULUM MERDEKA DEEP LEARNING: " +
        "Setiap deskripsi `tp` WAJIB bervariasi dan mencerminkan pembelajaran mendalam (inkuiri bermakna, refleksi kritis, transfer konsep, atau pemecahan masalah nyata) dalam bahasa rapor yang natural. Field `cp` ditulis 2–3 kalimat mendalam sesuai CP BSKAP. Isi field 'kbc' dengan string kosong ''."
      : isK13
        ? "KHUSUS KURIKULUM 2013 (K-13): " +
          "Setiap deskripsi `tp` WAJIB bervariasi menekankan penguasaan pengetahuan konseptual (KI-3) serta keterampilan praktik/eksperimen/penyajian (KI-4) secara spesifik per materi. Field `cp` merangkum KI-3 & KI-4 semester. Isi field 'kbc' dengan string kosong ''."
        : "KHUSUS KURIKULUM MERDEKA REGULER: Tulis `cp` (2–3 kalimat padat mengacu CP BSKAP) dan deskripsi `tp` secara akademis, kaya konteks ilmiah/praktik, luwes dibaca di rapor, dan bervariasi KKO-nya tanpa muatan religius KBC khusus Kemenag. Isi field 'kbc' dengan string kosong ''.";

  const makeSystemPrompt = (withSearch: boolean) =>
    isBebas
      ? `Jawablah dengan gaya bahasa natural, akademis, kaya referensi kurikulum resmi, dan lengkap sesuai ${kurikulum} untuk ${mapel} ${kelas} Semester ${semester}. Jangan memotong kalimat agar muat kolom RDM. ${referenceAndDiversityRules} ${curriculumStyleRules}`
      : hasFixedTopics
        ? "Anda adalah pakar kurikulum madrasah, penyusun modul ajar CP/ATP BSKAP & Kemenag RI, dan Rapor Digital Madrasah (RDM). Daftar materi sudah diberikan langsung oleh guru (pengguna) sebagai sumber kebenaran utama — JANGAN mengganti, menambah, mengurangi, atau menukar urutan materinya. " +
          (withSearch
            ? `Gunakan Google Search terlebih dahulu untuk mencari referensi resmi CP/ATP dan contoh Tujuan Pembelajaran ${mapel} ${kelas} Semester ${semester} di Indonesia untuk materi-materi tersebut agar istilah, kedalaman konsep, dan redaksi TP sangat akurat dan natural.`
            : "Susun CP Semester dan Lingkup Materi spesifik + TP RDM yang kaya referensi keilmuan, luwes dibaca di rapor, serta bervariasi KKO-nya.") +
          `\nCP yang ditulis harus merangkum daftar materi tersebut untuk ${kelas} (${fase}) Semester ${semester}.\n` +
          rdmTpFormatRules +
          referenceAndDiversityRules +
          curriculumStyleRules
        : "Anda adalah pakar kurikulum pendidikan Indonesia resmi Kemendikdasmen (BSKAP) dan Kementerian Agama (KMA Kurikulum Merdeka & Kurikulum Merdeka Berbasis Cinta / KBC) untuk Rapor Digital Madrasah (RDM). " +
          (withSearch
            ? `Langkah 1 (wajib): gunakan Google Search untuk mencari CP, ATP, Modul Ajar, dan lingkup materi resmi ${mapel} ${kelas} Semester ${semester} Kurikulum Merdeka di Indonesia. Langkah 2: gunakan referensi resmi hasil pencarian tersebut sebagai dasar materi & redaksi TP — jangan mencampur materi semester lain, kelas lain, atau kurikulum lama. Langkah 3: periksa ulang setiap item agar 100% sesuai ${kelas} (${fase}) Semester ${semester}. `
            : `Susun daftar materi resmi ${mapel} ${kelas} (${fase}) Semester ${semester} sesuai standar CP/ATP resmi ${kurikulum} di Indonesia secara ketat — jangan mencampur materi semester lain, kelas lain, atau kurikulum lain. `) +
          (promptEdited
            ? "PENTING: Pengguna telah menulis/menyesuaikan prompt secara khusus; utamakan topik atau instruksi spesifik dari prompt pengguna. "
            : "") +
          (sc
            ? `ATURAN SEMESTER — WAJIB DIPATUHI, LEBIH PENTING DARI APAPUN: ${sc.note} DILARANG KERAS memakai materi semester lain. Daftar materi yang BOLEH dipakai: ${sc.allowed.join(", ")}. Daftar materi yang DILARANG dipakai: ${sc.forbidden.join(", ")}. Jika ragu, pilih materi dari daftar BOLEH saja. `
            : "") +
          `CP yang ditulis HARUS dicakup untuk semester yang diminta saja (contoh: "Pada akhir Semester ${semester} Kelas ${kelas}, peserta didik mampu..."), BUKAN CP akhir seluruh fase kecuali diminta seluruh fase. ` +
          "Sebagai acuan tambahan: untuk mapel Koding / Koding dan Kecerdasan Artifisial (KKA) Kelas X (Fase E), materinya tingkat pengenalan dasar: Berpikir Komputasional, Algoritma/Flowchart/Pseudocode, Dasar Pemrograman, Literasi Data, serta Konsep Dasar & Etika Kecerdasan Artifisial. " +
          rdmTpFormatRules +
          referenceAndDiversityRules +
          curriculumStyleRules;

  const lingkupRule =
    LINGKUP_UNIK_RULE +
    " Contoh yang BENAR untuk Sejarah XI Ganjil: 'Kolonialisme: Kedatangan Bangsa Barat' vs 'Perlawanan Bangsa Indonesia terhadap Kolonialisme'.";

  const countInstruction = isAutoMode
    ? `Tentukan secara otomatis jumlah butir Lingkup Materi dan Tujuan Pembelajaran (TP) yang paling proporsional dan esensial (antara 3 hingga 6 butir TP utama) sesuai struktur standar ${kurikulum} untuk ${kelas} (${fase}) Semester ${semester}.`
    : `Buatkan tepat ${count} butir Lingkup Materi dan Tujuan Pembelajaran (TP) utama yang paling esensial dan berurutan untuk ${kelas} (${fase}) Semester ${semester}.`;

  const fixedTopicsRule =
    fixedTopics && fixedTopics.length
      ? `DAFTAR MATERI DARI PENGGUNA (SUMBER KEBENARAN UTAMA):\n${fixedTopics
          .map((x, i) => `${i + 1}. ${x}`)
          .join("\n")}\n\nATURAN MUTLAK: Buatkan TEPAT ${
          fixedTopics.length
        } item sesuai urutan daftar di atas. DILARANG menambah, menghapus, atau mengganti materi. Tugasmu HANYA menyusun CP dan deskripsi TP siap RDM serta KBC untuk setiap materi.`
      : "";

  const refBlock = liveWebRef ? `\n\n${liveWebRef}` : "";
  const fullQuery = fixedTopicsRule
    ? `${promptText}\n\n${fixedTopicsRule}${refBlock}`
    : `${promptText}\n\n${lingkupRule}\n\n${countInstruction}${refBlock}`;

  return { makeSystemPrompt, fullQuery };
}

interface QueryParams {
  promptText: string;
  mapel: string;
  kelas: string;
  semester: string;
  kurikulum: string;
  count: number;
  isAutoMode: boolean;
  style: string;
  fixedTopics: string[];
  promptEdited?: boolean;
  liveWebRef?: string;
}

async function runOpenAiCompatCpAtpQuery(
  apiKey: string,
  options: {
    endpointUrl: string;
    providerLabel: string;
    models: string[];
  },
  params: QueryParams,
): Promise<{ data: GeneratedCpAtpPayload; modelUsed: string }> {
  const { makeSystemPrompt, fullQuery } = buildCpAtpPromptParts(params);
  const systemPrompt = makeSystemPrompt(false);
  const userContent = `${fullQuery}\n\nBALAS HANYA JSON VALID (tanpa markdown atau teks tambahan) dengan struktur persis: {"cp": "string", "items": [{"lingkup": "string", "kbc": "string", "tp": "string"}]}`;

  const modelErrors: string[] = [];

  for (const model of options.models) {
    for (const useJsonMode of [true, false]) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 20000);
      try {
        const payloadBody: Record<string, unknown> = {
          model,
          temperature: 0.58,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userContent },
          ],
        };
        if (useJsonMode) {
          payloadBody.response_format = { type: "json_object" };
        }
        const resp = await fetch(options.endpointUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          signal: controller.signal,
          body: JSON.stringify(payloadBody),
        });

        const bodyText = await resp.text();
        if (!resp.ok) {
          let errMsg = `${options.providerLabel} HTTP ${resp.status}`;
          try {
            const parsedErr = JSON.parse(bodyText);
            errMsg = parsedErr?.error?.message || errMsg;
          } catch {
            // keep status message
          }
          if (resp.status === 400 && useJsonMode && /response_format|json/i.test(errMsg)) {
            continue;
          }
          modelErrors.push(`${model} (${resp.status}): ${errMsg}`);
          break;
        }

        const json = JSON.parse(bodyText);
        const rawContent = json?.choices?.[0]?.message?.content || "";
        const parsed = parseLooseJson(rawContent);
        if (parsed && parsed.cp && Array.isArray(parsed.items) && parsed.items.length > 0) {
          return { data: parsed, modelUsed: `${options.providerLabel} ${model}` };
        }
        modelErrors.push(`${model}: Format respons tidak valid`);
        break;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        modelErrors.push(`${model}: ${msg}`);
        break;
      } finally {
        clearTimeout(timer);
      }
    }
  }

  throw new Error(
    modelErrors.length > 0
      ? `${options.providerLabel}: ${modelErrors.join("; ")}`
      : `Gagal memanggil ${options.providerLabel} API.`,
  );
}

async function runOllamaCpAtpQuery(config: OllamaConfig, params: QueryParams) {
  return runOpenAiCompatCpAtpQuery(
    config.apiKey,
    {
      endpointUrl: `${config.baseUrl}/chat/completions`,
      providerLabel: "Ollama",
      models: [config.model],
    },
    params,
  );
}

function runOpenAiCpAtpQuery(apiKey: string, params: QueryParams) {
  return runOpenAiCompatCpAtpQuery(
    apiKey,
    {
      endpointUrl: "https://api.openai.com/v1/chat/completions",
      providerLabel: "ChatGPT",
      models: ["gpt-4o-mini", "gpt-4.1-mini"],
    },
    params,
  );
}

let lastWorkingGroqModel = "";

async function fetchAllGroqChatModelIds(apiKey: string): Promise<string[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const resp = await fetch("https://api.groq.com/openai/v1/models", {
      method: "GET",
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: controller.signal,
    });
    if (!resp.ok) return [];
    const data = (await resp.json()) as { data?: Array<{ id?: string; active?: boolean }> };
    return (data?.data || [])
      .filter((m) => m && m.active !== false && typeof m.id === "string")
      .map((m) => String(m.id))
      .filter((id) => !/whisper|tts|orpheus|guard|safeguard|embed|allam/i.test(id));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function fetchGroqAvailableChatModels(apiKey: string): Promise<string[]> {
  const preferredOrder = [
    ...(lastWorkingGroqModel ? [lastWorkingGroqModel] : []),
    "llama-3.3-70b-versatile",
    "meta-llama/llama-4-maverick-17b-128e-instruct",
    "openai/gpt-oss-120b",
    "moonshotai/kimi-k2-instruct",
    "meta-llama/llama-4-scout-17b-16e-instruct",
    "qwen/qwen3-32b",
    "qwen/qwen3.8-27b",
    "openai/gpt-oss-20b",
    "llama-3.1-8b-instant",
  ];
  const ids = await fetchAllGroqChatModelIds(apiKey);
  if (ids.length === 0) return Array.from(new Set(preferredOrder)).slice(0, 4);
  const ranked = Array.from(
    new Set([
      ...preferredOrder.filter((id) => ids.includes(id)),
      ...ids.filter((id) => !preferredOrder.includes(id)),
    ]),
  );
  return ranked.slice(0, 4);
}

async function runGroqCpAtpQuery(apiKey: string, params: QueryParams) {
  const models = await fetchGroqAvailableChatModels(apiKey);
  const res = await runOpenAiCompatCpAtpQuery(
    apiKey,
    {
      endpointUrl: "https://api.groq.com/openai/v1/chat/completions",
      providerLabel: "Groq",
      models,
    },
    params,
  );
  if (res.modelUsed.startsWith("Groq ")) {
    lastWorkingGroqModel = res.modelUsed.slice(5).trim();
  }
  return res;
}

async function runGeminiCpAtpQuery(
  ai: GoogleGenAI,
  params: QueryParams,
  hasFallbackProviders = false,
): Promise<{ data: GeneratedCpAtpPayload; modelUsed: string }> {
  const { makeSystemPrompt, fullQuery } = buildCpAtpPromptParts(params);

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      cp: { type: Type.STRING },
      items: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            lingkup: { type: Type.STRING },
            kbc: { type: Type.STRING },
            tp: { type: Type.STRING },
          },
          required: ["lingkup", "kbc", "tp"],
        },
      },
    },
    required: ["cp", "items"],
  };

  const attempts: Array<{ model: string; useSearch: boolean; useSchema: boolean }> = [
    { model: "gemini-4-hydrogen", useSearch: true, useSchema: false },
    { model: "gemini-4-hydrogen", useSearch: false, useSchema: true },
    { model: "gemini-3.1-flash-lite", useSearch: true, useSchema: false },
    { model: "gemini-3.1-flash-lite", useSearch: false, useSchema: true },
  ];

  const attemptErrors: string[] = [];
  const overloadedModels = new Set<string>();
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  for (const { model, useSearch, useSchema } of attempts) {
    if (overloadedModels.has(model)) {
      continue;
    }
    const maxRetries = useSearch || hasFallbackProviders ? 1 : 2;
    for (let retry = 0; retry < maxRetries; retry++) {
      const startedAt = Date.now();
      try {
        const promptContent = useSchema
          ? fullQuery
          : `${fullQuery}\n\nBALAS HANYA JSON VALID, tanpa markdown atau penjelasan lain, dengan format: {"cp": "...", "items": [{"lingkup": "...", "kbc": "...", "tp": "..."}]}`;

        const attemptTimeoutMs = useSearch
          ? hasFallbackProviders
            ? 6500
            : 9500
          : model === "gemini-3.1-flash-lite"
            ? hasFallbackProviders
              ? 8500
              : 13000
            : 8500;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), attemptTimeoutMs);
        let response;
        try {
          response = await ai.models.generateContent({
            model,
            contents: promptContent,
            config: {
              abortSignal: controller.signal,
              ...(model === "gemini-3.1-flash-lite" ? { temperature: 0.58 } : {}),
              systemInstruction: makeSystemPrompt(useSearch),
              ...(model === "gemini-4-hydrogen"
                ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                : {}),
              ...(useSearch ? { tools: [{ googleSearch: {} }] } : {}),
              ...(useSchema
                ? {
                    responseMimeType: "application/json",
                    responseSchema,
                  }
                : {}),
            },
          });
        } finally {
          clearTimeout(timer);
        }

        const rawText = response.text || "";
        const parsed = parseLooseJson(rawText);
        if (parsed && parsed.cp && Array.isArray(parsed.items) && parsed.items.length > 0) {
          return { data: parsed, modelUsed: model + (useSearch ? " (Search)" : "") };
        }
        attemptErrors.push(`${model}: invalid JSON`);
        break;
      } catch (err) {
        const elapsed = Date.now() - startedAt;
        const errMsg = err instanceof Error ? err.message : String(err);
        attemptErrors.push(`${model}(${elapsed}ms): ${errMsg.slice(0, 120)}`);
        const isTransient503 = /503|UNAVAILABLE|high demand|overloaded/i.test(errMsg);
        const isQuotaOrAuth = /429|RESOURCE_EXHAUSTED|quota|PERMISSION_DENIED|API_KEY_INVALID/i.test(errMsg);
        if (isQuotaOrAuth) {
          if (!useSearch) {
            overloadedModels.add(model);
          }
          break;
        }
        if (isTransient503 && retry + 1 < maxRetries && elapsed < 2500) {
          await sleep(400);
          continue;
        }
        if (isTransient503 || (/abort/i.test(errMsg) && !useSearch)) {
          overloadedModels.add(model);
        }
        break;
      }
    }
  }

  throw new Error(attemptErrors.length > 0 ? attemptErrors.join("; ") : "Gagal memanggil Gemini API.");
}

export async function getAiStatusPayload() {
  const groqKeys = discoverGroqKeys();
  const groqAvailable = groqKeys.length > 0;
  const groqModels = groqAvailable ? await fetchAllGroqChatModelIds(groqKeys[0]) : [];
  const openAiInfo = discoverOpenAiKeys();
  const openAiAvailable = openAiInfo.validKeys.length > 0;
  const geminiKeys = getGeminiApiKeys();
  const geminiAvailable = geminiKeys.length > 0;
  const ollamaCfg = discoverOllamaConfig();
  const ollamaAvailable = Boolean(ollamaCfg);
  const available = groqAvailable || openAiAvailable || geminiAvailable || ollamaAvailable;
  return {
    configured: available,
    available,
    activeProvider: geminiAvailable
      ? "gemini"
      : groqAvailable
        ? "groq"
        : openAiAvailable
          ? "openai"
          : ollamaAvailable
            ? "ollama"
            : null,
    providers: {
      groq: groqAvailable,
      openai: openAiAvailable,
      gemini: geminiAvailable,
      ollama: ollamaAvailable,
    },
    groqModels,
    openaiKeyInvalidFormat: openAiInfo.invalidFormatDetected && !openAiAvailable && !groqAvailable,
    geminiKeyCount: geminiKeys.length,
  };
}

export async function generateTpPayload(rawBody: Record<string, unknown>) {
  const groqKeys = discoverGroqKeys();
  const openAiInfo = discoverOpenAiKeys();
  const openAiKeys = openAiInfo.validKeys;
  const geminiKeys = getGeminiApiKeys();
  const ollamaCfg = discoverOllamaConfig();
  const ollamaAvailable = Boolean(ollamaCfg);

  if (groqKeys.length === 0 && openAiKeys.length === 0 && geminiKeys.length === 0 && !ollamaAvailable) {
    return {
      ok: false,
      code: "NO_API_KEY",
      error: openAiInfo.invalidFormatDetected
        ? "API Key ChatGPT yang tersimpan belum berformat valid (harus diawali 'sk-'). Periksa Settings > Secrets atau pasang GROQ_API_KEY / GEMINI_API_KEY / OLLAMA_BASE_URL."
        : "API Key Groq (GROQ_API_KEY), ChatGPT (OPENAI_API_KEY), Gemini (GEMINI_API_KEY), maupun endpoint Ollama (OLLAMA_BASE_URL) belum dikonfigurasi di server.",
    };
  }

  const requestStartedAt = Date.now();
  try {
    const body = rawBody || {};
    const requestedProvider = String(body.provider || "auto").toLowerCase();
    const mapel = String(body.mapel || "Fisika").trim();
    const kelas = String(body.kelas || "X-1").trim();
    const semester = String(body.semester || "Genap").trim();
    const kurikulum = String(body.kurikulum || "Kurikulum Merdeka").trim();
    const isKbc = kurikulum.toLowerCase().includes("cinta") || kurikulum.toLowerCase().includes("kbc");
    const isAutoMode = Boolean(body.isAutoMode);
    const count = Math.max(1, Math.min(10, Number(body.count) || 4));
    const style = String(body.style || body.aiStyle || "rdm");
    const promptText = String(body.promptText || "").trim();
    const promptEdited = Boolean(body.promptEdited);
    const fixedTopics = Array.isArray(body.fixedTopics)
      ? body.fixedTopics.map((s: unknown) => String(s || "").trim()).filter(Boolean)
      : [];

    const initialScope = !fixedTopics.length && !promptEdited ? getSemesterScope(mapel, kelas, semester, kurikulum) : null;
    const liveWebRef = await fetchIndonesianReferenceContext(
      mapel,
      initialScope?.allowed || [],
      fixedTopics,
      promptText,
    );

    const queryParams: QueryParams = {
      promptText,
      mapel,
      kelas,
      semester,
      kurikulum,
      count,
      isAutoMode,
      style,
      fixedTopics,
      promptEdited,
      liveWebRef,
    };

    if (requestedProvider === "groq" && groqKeys.length === 0) {
      return {
        ok: false,
        code: "NO_GROQ_KEY",
        error: "GROQ_API_KEY belum terbaca di server Secrets.",
      };
    }
    if (requestedProvider === "openai" && openAiKeys.length === 0) {
      return {
        ok: false,
        code: "NO_OPENAI_KEY",
        error: openAiInfo.invalidFormatDetected
          ? "Secret OPENAI_API_KEY terdeteksi, tetapi formatnya bukan kunci OpenAI (API Key ChatGPT harus diawali 'sk-...')."
          : "OPENAI_API_KEY / CHATGPT_API_KEY belum terbaca di server Secrets.",
      };
    }
    if (requestedProvider === "gemini" && geminiKeys.length === 0) {
      return {
        ok: false,
        code: "NO_GEMINI_KEY",
        error: "GEMINI_API_KEY belum terbaca di server Secrets.",
      };
    }
    if (requestedProvider === "ollama" && !ollamaAvailable) {
      return {
        ok: false,
        code: "NO_OLLAMA_CONFIG",
        error: "OLLAMA_BASE_URL belum dikonfigurasi di server.",
      };
    }

    const providerOrder: Array<"groq" | "openai" | "gemini" | "ollama"> =
      requestedProvider === "groq"
        ? ["groq"]
        : requestedProvider === "openai"
          ? ["openai"]
          : requestedProvider === "gemini"
            ? ["gemini"]
            : requestedProvider === "ollama"
              ? ["ollama"]
              : [
                  ...(geminiKeys.length > 0 ? (["gemini"] as const) : []),
                  ...(groqKeys.length > 0 ? (["groq"] as const) : []),
                  ...(openAiKeys.length > 0 ? (["openai"] as const) : []),
                  ...(ollamaAvailable ? (["ollama"] as const) : []),
                ];

    let finalData: GeneratedCpAtpPayload | null = null;
    let modelUsed = "";
    let usedProvider = "gemini";
    let activeGroqKey = "";
    let activeOpenAiKey = "";
    let activeGeminiKey = "";
    let activeOllamaConfig: OllamaConfig | null = null;
    const providerErrors: string[] = [];

    for (const prov of providerOrder) {
      if (prov === "groq") {
        let groqErrMsg = "";
        for (const grKey of groqKeys) {
          try {
            const firstPass = await runGroqCpAtpQuery(grKey, queryParams);
            finalData = firstPass.data;
            modelUsed = firstPass.modelUsed;
            usedProvider = "groq";
            activeGroqKey = grKey;
            break;
          } catch (grErr) {
            groqErrMsg = grErr instanceof Error ? grErr.message : String(grErr);
          }
        }
        if (finalData) break;
        if (groqErrMsg) providerErrors.push(`Groq: ${groqErrMsg}`);
      } else if (prov === "openai") {
        let openAiErrMsg = "";
        for (const oKey of openAiKeys) {
          try {
            const firstPass = await runOpenAiCpAtpQuery(oKey, queryParams);
            finalData = firstPass.data;
            modelUsed = firstPass.modelUsed;
            usedProvider = "openai";
            activeOpenAiKey = oKey;
            break;
          } catch (oErr) {
            openAiErrMsg = oErr instanceof Error ? oErr.message : String(oErr);
          }
        }
        if (finalData) break;
        if (openAiErrMsg) providerErrors.push(`ChatGPT: ${openAiErrMsg}`);
      } else if (prov === "ollama" && ollamaCfg) {
        try {
          const firstPass = await runOllamaCpAtpQuery(ollamaCfg, queryParams);
          finalData = firstPass.data;
          modelUsed = firstPass.modelUsed;
          usedProvider = "ollama";
          activeOllamaConfig = ollamaCfg;
          break;
        } catch (olErr) {
          providerErrors.push(`Ollama: ${olErr instanceof Error ? olErr.message : String(olErr)}`);
        }
      } else {
        let geminiErrMsg = "";
        for (const gKey of geminiKeys) {
          try {
            const ai = new GoogleGenAI({
              apiKey: gKey,
              httpOptions: {
                headers: {
                  "User-Agent": "aistudio-build",
                },
              },
            });
            const firstPass = await runGeminiCpAtpQuery(ai, queryParams, providerOrder.length > 1);
            finalData = firstPass.data;
            modelUsed = firstPass.modelUsed;
            usedProvider = "gemini";
            activeGeminiKey = gKey;
            break;
          } catch (gErr) {
            geminiErrMsg = gErr instanceof Error ? gErr.message : String(gErr);
          }
        }
        if (finalData) break;
        if (geminiErrMsg) providerErrors.push(`Gemini: ${geminiErrMsg}`);
      }
    }

    if (!finalData) {
      throw new Error(providerErrors.length > 0 ? providerErrors.join(" | ") : "Gagal memanggil server AI.");
    }

    if (finalData?.items?.length) {
      const scope = initialScope;
      const semViolations = findSemesterViolation(finalData.items, scope);
      const dupViolations = !fixedTopics.length ? findDuplicateLingkup(finalData.items) : [];
      const kbcMissing = isKbc ? findMissingKbcInTp(finalData.items, true) : [];
      const monotonyIssues = findMonotonousTpPatterns(finalData.items);
      const elapsedSoFar = Date.now() - requestStartedAt;
      const hasHardViolations = semViolations.length > 0 || dupViolations.length > 0;
      const violations =
        elapsedSoFar < 11000
          ? [...semViolations, ...dupViolations, ...kbcMissing, ...monotonyIssues]
          : elapsedSoFar < 16000 && hasHardViolations
            ? [...semViolations, ...dupViolations, ...kbcMissing]
            : [];
      if (violations.length) {
        try {
          const fixParams: QueryParams = {
            ...queryParams,
            promptText:
              promptText +
              `\n\nKOREKSI PENTING: Hasil sebelumnya masih kurang tepat: ${violations.join("; ")}. ${
                scope ? scope.note : ""
              } ${
                kbcMissing.length
                  ? "Setiap deskripsi 'tp' WAJIB mengikuti rumus: Kata Kerja Operasional (KKO huruf awal kecil) + Materi Pokok + Nilai Panca Cinta / Dimensi Profil Lulusan (DPL) yang relevan (misal cinta Allah & ketakwaan, cinta ilmu & penalaran kritis, cinta lingkungan & kemandirian, cinta sesama & kolaborasi, atau cinta tanah air & kewargaan)!"
                  : ""
              } ${
                monotonyIssues.length
                  ? "Pastikan variasi KKO (C2–C6), konteks materi spesifik, dan struktur kalimat beragam antar-butir TP agar tidak monoton!"
                  : ""
              } Perbaiki agar 100% sesuai.`,
          };
          const fixed =
            usedProvider === "groq" && activeGroqKey
              ? await runGroqCpAtpQuery(activeGroqKey, fixParams)
              : usedProvider === "openai" && activeOpenAiKey
                ? await runOpenAiCpAtpQuery(activeOpenAiKey, fixParams)
                : usedProvider === "ollama" && activeOllamaConfig
                  ? await runOllamaCpAtpQuery(activeOllamaConfig, fixParams)
                  : await runGeminiCpAtpQuery(
                      new GoogleGenAI({
                        apiKey: activeGeminiKey || geminiKeys[0] || "",
                        httpOptions: { headers: { "User-Agent": "aistudio-build" } },
                      }),
                      fixParams,
                    );
          const stillBad = [
            ...findSemesterViolation(fixed.data.items, scope),
            ...(!fixedTopics.length ? findDuplicateLingkup(fixed.data.items) : []),
            ...(isKbc ? findMissingKbcInTp(fixed.data.items, true) : []),
            ...findMonotonousTpPatterns(fixed.data.items),
          ];
          if (stillBad.length < violations.length) {
            finalData = fixed.data;
            modelUsed = `${fixed.modelUsed} (diperbaiki)`;
          }
        } catch {
          // Biarkan guru memeriksa di modal checklist
        }
      }
    }

    finalData = sanitizeRdmPayload(finalData, style, isKbc);

    return {
      ok: true,
      provider: usedProvider,
      modelUsed,
      data: finalData,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memanggil AI API.";
    return {
      ok: false,
      error: message,
    };
  }
}
