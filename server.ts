import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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
  /allah|tuhan|ilahi|syukur|hikmah|penciptaan|ciptaan|sunatullah|akhlak|amanah|kasih sayang|peduli lingkungan|kelestarian|lestari|sesama|empati|toleran|tasamuh|musyawarah|syura|tanah air|kemaslahatan|kebajikan|karunia|welas asih|cinta ilmu|cinta alam|cinta lingkungan|cinta diri|cinta sesama/i;

function findMissingKbcInTp(items: GeneratedTpItem[], isKbc: boolean): string[] {
  if (!isKbc || !items?.length) return [];
  const missing: string[] = [];
  items.forEach((it, idx) => {
    const tpText = String(it.tp || "");
    if (!KBC_VALUE_IN_TP_RE.test(tpText)) {
      missing.push(`TP ${idx + 1} (${it.lingkup || "-"}) belum mencantumkan nilai KBC/Panca Cinta langsung di dalam teks 'tp'`);
    }
  });
  return missing;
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

async function runOllamaCpAtpQuery(
  config: OllamaConfig,
  params: Parameters<typeof runOpenAiCompatCpAtpQuery>[2],
) {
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
}) {
  const { promptText, mapel, kelas, semester, kurikulum, count, isAutoMode, style, fixedTopics, promptEdited } = params;
  const isKbc = kurikulum.toLowerCase().includes("cinta") || kurikulum.toLowerCase().includes("kbc");
  const fase = inferPhaseFromClassName(kelas);
  const hasFixedTopics = fixedTopics && fixedTopics.length > 0;
  const isBebas = style === "bebas";
  const sc = promptEdited ? null : getSemesterScope(mapel, kelas, semester, kurikulum);

  const rdmTpFormatRules =
    "ATURAN WAJIB FORMAT TP RAPOR DIGITAL MADRASAH (RDM — HARUS DIPATUHI): " +
    "1) Di rapor RDM, sistem otomatis menambahkan predikat di depan teks TP seperti 'Menunjukkan penguasaan yang baik dalam [TP]', 'Perlu bimbingan dalam [TP]', atau 'Peserta didik mampu [TP]'. " +
    "2) Karena itu, field 'tp' DILARANG KERAS diawali kata 'Peserta didik mampu', 'Peserta didik dapat', 'Siswa mampu', 'Ananda mampu', 'Ananda menunjukkan', 'Menunjukkan penguasaan...', atau 'Perlu bimbingan...'. " +
    "3) Field 'tp' WAJIB langsung dimulai dari Kata Kerja Operasional (KKO) berhuruf awal KECIL (lowercase), contoh BENAR: 'mengidentifikasi besaran dan satuan dalam pengukuran menggunakan alat ukur yang sesuai'. Contoh SALAH: 'Mengidentifikasi...' atau 'Peserta didik mampu mengidentifikasi...'. " +
    "4) Field 'tp' DILARANG diakhiri tanda titik (.) atau tanda baca penutup di akhir kalimat, karena RDM akan menyambungnya otomatis di paragraf rapor. " +
    "5) Panjang field 'tp' HARUS ringkas dan padat (antara 60 hingga 115 karakter, maksimal 120 karakter) agar tidak terpotong di kolom database RDM dan tetap nyaman dibaca saat dua TP digabungkan. " +
    "6) Field 'lingkup' adalah judul sub-materi singkat (2–6 kata, unik per item, bukan kalimat panjang). ";

  const isDeepLearning = /deep\s*learning/i.test(kurikulum);
  const isK13 = /2013|k-13|k13/i.test(kurikulum);

  const curriculumStyleRules = isKbc
    ? "ATURAN WAJIB KBC (HARUS TERLIHAT NYATA DI TEKS DESKRIPSI `tp` DAN `cp` — BUKAN HANYA DI FIELD `kbc`): " +
      "Pengguna memilih Kurikulum Merdeka Berbasis Cinta (KBC Kemenag) agar DESKRIPSI `tp` BERBEDA JELAS dari Kurikulum Merdeka biasa. " +
      "1) Wajib mengisi field 'kbc' dengan format singkat 'Pilar Panca Cinta (Dimensi Profil Lulusan)', contoh: 'Cinta Ilmu (Penalaran Kritis)', 'Cinta Lingkungan (Kewargaan)', 'Cinta Diri dan Sesama Manusia (Kolaborasi)', 'Cinta Allah SWT dan Rasul-Nya (Keimanan dan Ketakwaan)', 'Cinta Tanah Air (Kewargaan)'. " +
      "Acuan KBC: " +
      ACUAN_KBC_REF +
      " Daftar 8 dimensi: " +
      DELAPAN_DIMENSI_NAMES.join(", ") +
      ". " +
      "2) YANG TERPENTING: Di dalam kalimat field 'tp' ITU SENDIRI, WAJIB tertulis eksplisit nilai KBC / Panca Cinta-nya (contoh: '...sebagai wujud syukur atas keagungan ciptaan Allah SWT', '...untuk menyingkap hikmah ilmu dan kebesaran Tuhan', '...dengan penuh kasih sayang menjaga kelestarian alam ciptaan Tuhan', '...secara empati, toleran, dan saling menghargai sesama', '...dengan sikap jujur dan amanah demi kemaslahatan tanah air'). " +
      "DILARANG KERAS hanya menulis kata umum seperti 'secara teliti dan logis' atau 'secara kritis' di field 'tp' tanpa frasa nilai KBC/Panca Cinta, karena deskripsi ini harus membedakan rapor KBC dari rapor umum! " +
      "3) Di dalam field 'cp', ikut sertakan juga semangat Panca Cinta (syukur, hikmah ilmu, kasih sayang pada alam dan sesama, cinta tanah air)."
    : isDeepLearning
      ? "KHUSUS KURIKULUM MERDEKA DEEP LEARNING (HARUS TERLIHAT DI TEKS `tp`): " +
        "Setiap deskripsi `tp` WAJIB mencerminkan pembelajaran mendalam (Mindful, Meaningful, Joyful): penyelidikan inkuiri bermakna, refleksi kritis, dan pemecahan masalah nyata (misal '...melalui penyelidikan bermakna dan refleksi untuk solusi nyata'). Isi field 'kbc' dengan string kosong ''."
      : isK13
        ? "KHUSUS KURIKULUM 2013 (K-13 — HARUS TERLIHAT DI TEKS `tp`): " +
          "Setiap deskripsi `tp` WAJIB menekankan pencapaian kompetensi pengetahuan konseptual (KI-3) serta keterampilan praktik/penyajian (KI-4), misal '...secara konseptual dan menyajikan hasil pengamatan secara terampil'. Isi field 'kbc' dengan string kosong ''."
        : "KHUSUS KURIKULUM MERDEKA REGULER: Tulis deskripsi `tp` secara lugas, akademis, fokus pada penguasaan konsep dan keterampilan ilmiah tanpa muatan religius KBC khusus Kemenag. Isi field 'kbc' dengan string kosong ''.";

  const makeSystemPrompt = (withSearch: boolean) =>
    isBebas
      ? `Jawablah dengan gaya bahasa natural, mengalir, dan lengkap sesuai kurikulum ${kurikulum} untuk ${mapel} ${kelas} Semester ${semester}. Jangan memotong kalimat agar muat kolom RDM. ${curriculumStyleRules}`
      : hasFixedTopics
        ? "Anda adalah pakar kurikulum madrasah dan Rapor Digital Madrasah (RDM) Kemenag RI. Daftar materi sudah diberikan langsung oleh guru (pengguna) sebagai sumber kebenaran utama — JANGAN mengganti, menambah, mengurangi, atau menukar urutan materinya. Tugas Anda adalah menyusun CP Semester dan merapikan setiap materi menjadi Lingkup Materi + TP RDM yang 100% sesuai aturan RDM dan ciri khas kurikulum berikut.\n" +
          `CP yang ditulis harus merangkum daftar materi tersebut untuk ${kelas} (${fase}) Semester ${semester}.\n` +
          rdmTpFormatRules +
          curriculumStyleRules
        : "Anda adalah pakar kurikulum pendidikan Indonesia resmi Kemendikdasmen (BSKAP) dan Kementerian Agama (KMA Kurikulum Merdeka & Kurikulum Merdeka Berbasis Cinta / KBC) untuk Rapor Digital Madrasah (RDM). " +
          (withSearch
            ? `Langkah 1 (wajib): gunakan Google Search untuk mencari daftar materi / lingkup materi resmi ${mapel} ${kelas} Semester ${semester} Kurikulum Merdeka di Indonesia. Langkah 2: HANYA pakai materi dari daftar hasil pencarian itu — jangan menambahkan materi semester lain, kelas lain, atau kurikulum lama. Langkah 3: sebelum menjawab, periksa ulang setiap item agar benar-benar sesuai ${kelas} (${fase}) Semester ${semester}. `
            : `Susun daftar materi resmi ${mapel} ${kelas} (${fase}) Semester ${semester} sesuai standar ${kurikulum} di Indonesia secara ketat — jangan mencampur materi semester lain, kelas lain, atau kurikulum lain. `) +
          (promptEdited
            ? "PENTING: Pengguna telah menulis/menyesuaikan prompt secara khusus; utamakan topik atau instruksi spesifik dari prompt pengguna. "
            : "") +
          (sc
            ? `ATURAN SEMESTER — WAJIB DIPATUHI, LEBIH PENTING DARI APAPUN: ${sc.note} DILARANG KERAS memakai materi semester lain. Daftar materi yang BOLEH dipakai: ${sc.allowed.join(", ")}. Daftar materi yang DILARANG dipakai: ${sc.forbidden.join(", ")}. Jika ragu, pilih materi dari daftar BOLEH saja. `
            : "") +
          `CP yang ditulis HARUS dicakup untuk semester yang diminta saja (contoh: "Pada akhir Semester ${semester} Kelas ${kelas}, peserta didik mampu..."), BUKAN CP akhir seluruh fase kecuali diminta seluruh fase. ` +
          "Sebagai acuan tambahan: untuk mapel Koding / Koding dan Kecerdasan Artifisial (KKA) Kelas X (Fase E), materinya tingkat pengenalan dasar: Berpikir Komputasional, Algoritma/Flowchart/Pseudocode, Dasar Pemrograman, Literasi Data, serta Konsep Dasar & Etika Kecerdasan Artifisial. " +
          rdmTpFormatRules +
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

  const fullQuery = fixedTopicsRule
    ? `${promptText}\n\n${fixedTopicsRule}`
    : `${promptText}\n\n${lingkupRule}\n\n${countInstruction}`;

  return { makeSystemPrompt, fullQuery, hasFixedTopics };
}

async function runOpenAiCompatCpAtpQuery(
  apiKey: string,
  options: {
    endpointUrl: string;
    providerLabel: string;
    models: string[];
  },
  params: {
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
  },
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
          temperature: 0.25,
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

function runOpenAiCpAtpQuery(
  apiKey: string,
  params: Parameters<typeof runOpenAiCompatCpAtpQuery>[2],
) {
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

async function runGroqCpAtpQuery(
  apiKey: string,
  params: Parameters<typeof runOpenAiCompatCpAtpQuery>[2],
) {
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
  params: {
    promptText: string;
    mapel: string;
    kelas: string;
    semester: string;
    kurikulum: string;
    count: number;
    isAutoMode: boolean;
    style: string;
    fixedTopics: string[];
  },
): Promise<{ data: GeneratedCpAtpPayload; modelUsed: string }> {
  const { promptText, mapel, kelas, semester, kurikulum, count, isAutoMode, style, fixedTopics } = params;
  const isKbc = kurikulum.toLowerCase().includes("cinta") || kurikulum.toLowerCase().includes("kbc");
  const fase = inferPhaseFromClassName(kelas);
  const hasFixedTopics = fixedTopics && fixedTopics.length > 0;
  const isBebas = style === "bebas";
  const sc = getSemesterScope(mapel, kelas, semester);

  const rdmTpFormatRules =
    "ATURAN WAJIB FORMAT TP RAPOR DIGITAL MADRASAH (RDM — HARUS DIPATUHI): " +
    "1) Di rapor RDM, sistem otomatis menambahkan predikat di depan teks TP seperti 'Menunjukkan penguasaan yang baik dalam [TP]', 'Perlu bimbingan dalam [TP]', atau 'Peserta didik mampu [TP]'. " +
    "2) Karena itu, field 'tp' DILARANG KERAS diawali kata 'Peserta didik mampu', 'Peserta didik dapat', 'Siswa mampu', 'Ananda mampu', 'Ananda menunjukkan', 'Menunjukkan penguasaan...', atau 'Perlu bimbingan...'. " +
    "3) Field 'tp' WAJIB langsung dimulai dari Kata Kerja Operasional (KKO) berhuruf awal KECIL (lowercase), contoh BENAR: 'mengidentifikasi besaran dan satuan dalam pengukuran menggunakan alat ukur yang sesuai'. Contoh SALAH: 'Mengidentifikasi...' atau 'Peserta didik mampu mengidentifikasi...'. " +
    "4) Field 'tp' DILARANG diakhiri tanda titik (.) atau tanda baca penutup di akhir kalimat, karena RDM akan menyambungnya otomatis di paragraf rapor. " +
    "5) Panjang field 'tp' HARUS ringkas dan padat (antara 60 hingga 115 karakter, maksimal 120 karakter) agar tidak terpotong di kolom database RDM dan tetap nyaman dibaca saat dua TP digabungkan. " +
    "6) Field 'lingkup' adalah judul sub-materi singkat (2–6 kata, unik per item, bukan kalimat panjang). ";

  const kbcFormatRules = isKbc
    ? "KHUSUS KURIKULUM MERDEKA BERBASIS CINTA (KBC Kemenag): " +
      "Wajib mengisi field 'kbc' pada setiap item HANYA dengan format singkat 'Pilar Panca Cinta (Dimensi Profil Lulusan)', contoh: 'Cinta Ilmu (Penalaran Kritis)', 'Cinta Lingkungan (Kewargaan)', 'Cinta Diri dan Sesama Manusia (Kolaborasi)', 'Cinta Allah SWT dan Rasul-Nya (Keimanan dan Ketakwaan)', 'Cinta Tanah Air (Kewargaan)'. " +
      "Pilih hanya pilar & dimensi yang paling sesuai dari acuan berikut (jangan mengarang istilah baru dan jangan menulis indikator panjang ke field 'kbc'): " +
      ACUAN_KBC_REF +
      " Integrasikan nilai karakter tersebut secara alami ke dalam konteks/cara belajar pada field 'tp' (misal 'secara teliti dan jujur', 'untuk pemanfaatan energi ramah lingkungan'), BUKAN menempelkan label paksa di akhir kalimat. Daftar 8 dimensi: " +
      DELAPAN_DIMENSI_NAMES.join(", ") +
      ". "
    : "Jika bukan kurikulum KBC, isi field 'kbc' dengan string kosong ''. ";

  const makeSystemPrompt = (withSearch: boolean) =>
    isBebas
      ? "Jawablah seperti asisten AI biasa: natural, mengalir, dan lengkap sesuai permintaan pengguna. Jangan memotong kalimat agar muat kolom RDM. Isi tetap harus akurat untuk mapel, kelas, dan semester yang diminta."
      : hasFixedTopics
        ? "Anda adalah pakar kurikulum madrasah dan Rapor Digital Madrasah (RDM) Kemenag RI. Daftar materi sudah diberikan langsung oleh guru (pengguna) sebagai sumber kebenaran utama — JANGAN mengganti, menambah, mengurangi, atau menukar urutan materinya. Tugas Anda adalah menyusun CP Semester dan merapikan setiap materi menjadi Lingkup Materi + TP RDM + KBC yang 100% sesuai aturan RDM berikut.\n" +
          `CP yang ditulis harus merangkum daftar materi tersebut untuk ${kelas} (${fase}) Semester ${semester}.\n` +
          rdmTpFormatRules +
          kbcFormatRules
        : "Anda adalah pakar kurikulum pendidikan Indonesia resmi Kemendikdasmen (BSKAP) dan Kementerian Agama (KMA Kurikulum Merdeka & Kurikulum Merdeka Berbasis Cinta / KBC) untuk Rapor Digital Madrasah (RDM). " +
          (withSearch
            ? `Langkah 1 (wajib): gunakan Google Search untuk mencari daftar materi / lingkup materi resmi ${mapel} ${kelas} Semester ${semester} Kurikulum Merdeka di Indonesia. Langkah 2: HANYA pakai materi dari daftar hasil pencarian itu — jangan menambahkan materi semester lain, kelas lain, atau kurikulum lama. Langkah 3: sebelum menjawab, periksa ulang setiap item agar benar-benar sesuai ${kelas} (${fase}) Semester ${semester}. `
            : `Susun daftar materi resmi ${mapel} ${kelas} (${fase}) Semester ${semester} sesuai standar Kurikulum Merdeka di Indonesia secara ketat — jangan mencampur materi semester lain, kelas lain, atau kurikulum lama. `) +
          (sc
            ? `ATURAN SEMESTER — WAJIB DIPATUHI, LEBIH PENTING DARI APAPUN: ${sc.note} DILARANG KERAS memakai materi semester lain. Daftar materi yang BOLEH dipakai: ${sc.allowed.join(", ")}. Daftar materi yang DILARANG dipakai: ${sc.forbidden.join(", ")}. Jika ragu, pilih materi dari daftar BOLEH saja. `
            : "") +
          `CP yang ditulis HARUS dicakup untuk semester yang diminta saja (contoh: "Pada akhir Semester ${semester} Kelas ${kelas}, peserta didik mampu..."), BUKAN CP akhir seluruh fase kecuali diminta seluruh fase. ` +
          "Sebagai acuan tambahan: untuk mapel Koding / Koding dan Kecerdasan Artifisial (KKA) Kelas X (Fase E), materinya tingkat pengenalan dasar: Berpikir Komputasional, Algoritma/Flowchart/Pseudocode, Dasar Pemrograman, Literasi Data, serta Konsep Dasar & Etika Kecerdasan Artifisial. " +
          rdmTpFormatRules +
          kbcFormatRules;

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

  const fullQuery = fixedTopicsRule
    ? `${promptText}\n\n${fixedTopicsRule}`
    : `${promptText}\n\n${lingkupRule}\n\n${countInstruction}`;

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

  const attempts: Array<{ model: string; useSearch: boolean; useSchema: boolean }> = hasFixedTopics
    ? [
        { model: "gemini-4-hydrogen", useSearch: false, useSchema: true },
        { model: "gemini-3.1-flash-lite", useSearch: false, useSchema: true },
      ]
    : [
        { model: "gemini-4-hydrogen", useSearch: true, useSchema: false },
        { model: "gemini-4-hydrogen", useSearch: false, useSchema: true },
        { model: "gemini-3.1-flash-lite", useSearch: false, useSchema: true },
      ];

  let lastError: unknown = null;
  const attemptErrors: string[] = [];
  const overloadedModels = new Set<string>();
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  for (const { model, useSearch, useSchema } of attempts) {
    if (overloadedModels.has(model)) {
      continue;
    }
    const maxRetries = useSearch ? 1 : 2;
    for (let retry = 0; retry < maxRetries; retry++) {
      const startedAt = Date.now();
      try {
        const promptContent = useSchema
          ? fullQuery
          : `${fullQuery}\n\nBALAS HANYA JSON VALID, tanpa markdown atau penjelasan lain, dengan format: {"cp": "...", "items": [{"lingkup": "...", "kbc": "...", "tp": "..."}]}`;

        const attemptTimeoutMs = useSearch ? 10000 : model === "gemini-3.1-flash-lite" ? 20000 : 14000;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), attemptTimeoutMs);
        let response;
        try {
          response = await ai.models.generateContent({
            model,
            contents: promptContent,
            config: {
              abortSignal: controller.signal,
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
          return { data: parsed, modelUsed: model };
        }
        lastError = new Error(`${model}: Format respons AI tidak valid.`);
        attemptErrors.push(`${model}: invalid JSON`);
        break;
      } catch (err) {
        lastError = err;
        const elapsed = Date.now() - startedAt;
        const errMsg = err instanceof Error ? err.message : String(err);
        attemptErrors.push(`${model}(${elapsed}ms): ${errMsg.slice(0, 120)}`);
        const isTransient503 = /503|UNAVAILABLE|high demand|overloaded/i.test(errMsg);
        if (isTransient503 && retry + 1 < maxRetries) {
          await sleep(800);
          continue;
        }
        if ((isTransient503 || /abort/i.test(errMsg)) && !useSearch) {
          overloadedModels.add(model);
        }
        if (isTransient503 && useSearch) {
          overloadedModels.add(model);
        }
        break;
      }
    }
  }

  if (attemptErrors.length > 0) {
    throw new Error(attemptErrors.join("; "));
  }
  throw lastError instanceof Error ? lastError : new Error("Gagal memanggil Gemini API.");
}

const app = express();
app.use(express.json({ limit: "2mb" }));

  app.get("/api/gemini/status", async (_req, res) => {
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
    res.json({
      configured: available,
      available,
      activeProvider: groqAvailable ? "groq" : openAiAvailable ? "openai" : geminiAvailable ? "gemini" : ollamaAvailable ? "ollama" : null,
      providers: {
        groq: groqAvailable,
        openai: openAiAvailable,
        gemini: geminiAvailable,
        ollama: ollamaAvailable,
      },
      groqModels,
      openaiKeyInvalidFormat: openAiInfo.invalidFormatDetected && !openAiAvailable && !groqAvailable,
      geminiKeyCount: geminiKeys.length,
    });
  });

  app.post("/api/gemini/generate-tp", async (req, res) => {
    const groqKeys = discoverGroqKeys();
    const openAiInfo = discoverOpenAiKeys();
    const openAiKeys = openAiInfo.validKeys;
    const geminiKeys = getGeminiApiKeys();
    const ollamaCfg = discoverOllamaConfig();
    const ollamaAvailable = Boolean(ollamaCfg);

    if (groqKeys.length === 0 && openAiKeys.length === 0 && geminiKeys.length === 0 && !ollamaAvailable) {
      res.status(200).json({
        ok: false,
        code: "NO_API_KEY",
        error: openAiInfo.invalidFormatDetected
          ? "API Key ChatGPT yang tersimpan belum berformat valid (harus diawali 'sk-'). Periksa Settings > Secrets atau pasang GROQ_API_KEY / GEMINI_API_KEY / OLLAMA_BASE_URL."
          : "API Key Groq (GROQ_API_KEY), ChatGPT (OPENAI_API_KEY), Gemini (GEMINI_API_KEY), maupun endpoint Ollama (OLLAMA_BASE_URL) belum dikonfigurasi di server.",
      });
      return;
    }

    try {
      const body = req.body || {};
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

      const queryParams = {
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
      };

      if (requestedProvider === "groq" && groqKeys.length === 0) {
        res.status(200).json({
          ok: false,
          code: "NO_GROQ_KEY",
          error: "GROQ_API_KEY belum terbaca di server Secrets.",
        });
        return;
      }
      if (requestedProvider === "openai" && openAiKeys.length === 0) {
        res.status(200).json({
          ok: false,
          code: "NO_OPENAI_KEY",
          error: openAiInfo.invalidFormatDetected
            ? "Secret OPENAI_API_KEY terdeteksi, tetapi formatnya bukan kunci OpenAI (API Key ChatGPT harus diawali 'sk-...')."
            : "OPENAI_API_KEY / CHATGPT_API_KEY belum terbaca di server Secrets.",
        });
        return;
      }
      if (requestedProvider === "gemini" && geminiKeys.length === 0) {
        res.status(200).json({
          ok: false,
          code: "NO_GEMINI_KEY",
          error: "GEMINI_API_KEY belum terbaca di server Secrets.",
        });
        return;
      }
      if (requestedProvider === "ollama" && !ollamaAvailable) {
        res.status(200).json({
          ok: false,
          code: "NO_OLLAMA_CONFIG",
          error: "OLLAMA_BASE_URL belum dikonfigurasi di server.",
        });
        return;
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
                    ...(groqKeys.length > 0 ? (["groq"] as const) : []),
                    ...(openAiKeys.length > 0 ? (["openai"] as const) : []),
                    ...(geminiKeys.length > 0 ? (["gemini"] as const) : []),
                    ...(ollamaAvailable ? (["ollama"] as const) : []),
                  ];

      let finalData: GeneratedCpAtpPayload | null = null;
      let modelUsed = "";
      let usedProvider: string = "gemini";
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
              const firstPass = await runGeminiCpAtpQuery(ai, queryParams);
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
        const scope = !fixedTopics.length && !promptEdited ? getSemesterScope(mapel, kelas, semester, kurikulum) : null;
        const semViolations = findSemesterViolation(finalData.items, scope);
        const dupViolations = !fixedTopics.length ? findDuplicateLingkup(finalData.items) : [];
        const kbcMissing = isKbc ? findMissingKbcInTp(finalData.items, true) : [];
        const violations = [...semViolations, ...dupViolations, ...kbcMissing];
        if (violations.length) {
          try {
            const fixParams = {
              ...queryParams,
              promptText:
                promptText +
                `\n\nKOREKSI PENTING: Hasil sebelumnya masih kurang tepat: ${violations.join("; ")}. ${
                  scope ? scope.note : ""
                } ${
                  kbcMissing.length
                    ? "Setiap deskripsi 'tp' WAJIB menyertakan nilai KBC / Panca Cinta secara eksplisit di dalam kalimat 'tp' (misal syukur atas ciptaan Allah, hikmah ilmu, kasih sayang menjaga kelestarian alam, empati & toleransi sesama, atau cinta tanah air), bukan kalimat umum!"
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

      res.json({
        ok: true,
        provider: usedProvider,
        modelUsed,
        data: finalData,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Gagal memanggil AI API.";
      res.status(200).json({
        ok: false,
        error: message,
      });
    }
  });

  app.all("/api/*", (_req, res) => {
    res.status(404).json({ ok: false, error: "Endpoint API tidak ditemukan." });
  });

  async function setupServer() {
    if (process.env.NODE_ENV !== "production") {
      process.env.DISABLE_HMR = "true";
      const vite = await import("vite");
      const viteServer = await vite.createServer({
        server: {
          middlewareMode: true,
          hmr: false,
          watch: null,
        },
        appType: "spa",
      });

      app.get("/@vite/client", async (req, res, next) => {
        try {
          const result = await viteServer.transformRequest(req.originalUrl);
          if (!result) return next();
          const patched = result.code.replace(
            /const transport = normalizeModuleRunnerTransport\(\(\(\) => \{[\s\S]*?\}\)\(\)\);/,
            "const transport = normalizeModuleRunnerTransport({ connect() {}, disconnect() {}, send() {} });",
          );
          res.setHeader("Content-Type", "application/javascript; charset=utf-8");
          res.send(patched);
        } catch (err) {
          next(err);
        }
      });

      app.use(viteServer.middlewares);
    } else {
      const distPath = path.resolve(__dirname, "dist");
      if (fs.existsSync(distPath)) {
        app.use(express.static(distPath));
        app.get("*", (_req, res) => {
          res.sendFile(path.join(distPath, "index.html"));
        });
      }
    }

    if (!process.env.VERCEL) {
      const PORT = 3000;
      app.listen(PORT, "0.0.0.0", () => {
        console.log(`Server Daftar Nilai RDM berjalan pada http://localhost:${PORT}`);
      });
    }
  }

  setupServer();

export default app;
