export const DELAPAN_DIMENSI_NAMES = [
  "Keimanan dan Ketakwaan",
  "Kewargaan",
  "Penalaran Kritis",
  "Kreativitas",
  "Kolaborasi",
  "Kemandirian",
  "Kesehatan",
  "Komunikasi",
];

const KBC_PANCA_PDF: Record<string, string> = {
  allah:
    "Cinta Allah SWT dan Rasul-Nya: menumbuhkan pemahaman mengenai sifat Allah yang Maha Cinta serta Rasulullah sebagai sosok teladan penuh cinta; mengenal sifat jamaliyah (keindahan) dan jalaliyah (ketegasan) Allah secara lebih seimbang; memahami bahwa welas asih (rahmah) Allah lebih dominan daripada murka (ghadhab) Nya, sehingga tumbuh rasa cinta (bukan paksaan) dalam beribadah kepada Allah, menjalankan sunah Rasulullah serta berkhidmat kepada sesama dan lingkungan.",
  ilmu:
    "Cinta Ilmu: menumbuhkan pemahaman bahwa dengan ilmu, manusia mampu membukakan tabir keagungan penciptaan, hikmah di balik setiap syariat; melalui pemahaman yang mendalam tentang alam semesta, sejarah, dan ajaran agama, akan merasakan getaran cinta Ilahi yang universal.",
  lingkungan:
    "Cinta Lingkungan: memahami alam semesta sebagai manifestasi cinta dan kebesaran Allah sehingga tumbuh sikap hormat dan kasih sayang terhadap lingkungan; membangun relasi yang tidak transaksional dengan alam, tetapi dilandasi cinta dan kepedulian; menghayati sunatullah sebagai sistem keseimbangan ciptaan Allah yang perlu dijaga dan dihormati demi keberlanjutan kehidupan.",
  diri:
    "Cinta Diri dan Sesama Manusia: menumbuhkan pemahaman bahwa diri adalah manifestasi (tajalli) dari cinta Allah, sehingga murid mampu mengenal Allah melalui pengenalan diri; bersyukur dan merawat potensi dirinya sebagai karunia Ilahi; menumbuhkan sikap syukur pada diri melalui self-compassion; menguasai keterampilan Social Emotional Skill (SES) untuk menjadi pengendali emosi yang efektif; memahami keragaman sebagai bagian dari sunatullah dan fitrah kehidupan; menerapkan tasamuh (toleransi), tawasuth (moderat), syura (musyawarah) dalam interaksi sosial.",
  "tanah air": "Cinta Tanah Air: menumbuhkan semangat cinta tanah air sebagai bagian dari iman.",
};

const KBC_DIMENSI_PDF: Record<string, string> = {
  "Keimanan dan Ketakwaan":
    "Keimanan dan Ketakwaan kepada Tuhan YME: membiasakan peserta didik menjalankan ajaran agama/kepercayaannya secara konsisten sesuai usia dan tingkat pemahaman; menumbuhkan akhlak mulia dalam hubungan dengan Tuhan, sesama, dan lingkungan; menguatkan kemampuan membedakan nilai baik-buruk serta mengambil keputusan sesuai prinsip keimanan dan ketakwaan; membentuk karakter religius yang tercermin dari perilaku jujur, disiplin, amanah, dan menjauhi perbuatan tercela.",
  Kewargaan:
    "Kewargaan: menumbuhkan rasa bangga terhadap identitas, budaya, dan nilai-nilai kebangsaan Indonesia; membiasakan peserta didik menghargai keberagaman suku, agama, bahasa, dan budaya; mengembangkan sikap patuh terhadap aturan, etika bermasyarakat, dan peraturan perundang-undangan; memotivasi peserta didik untuk menjaga kelestarian lingkungan serta berkontribusi bagi harmoni dan persatuan bangsa.",
  "Penalaran Kritis":
    "Penalaran Kritis: mengembangkan kemampuan berpikir logis, analitis, dan sistematis dalam memahami informasi; melatih peserta didik untuk mengidentifikasi masalah, menganalisis penyebab, dan menemukan alternatif solusi; mendorong penggunaan literasi dan numerasi dalam pengambilan keputusan yang tepat; membiasakan peserta didik berargumentasi dengan alasan yang logis, evidence-based, dan etis.",
  Kreativitas:
    "Kreativitas: mengembangkan kemampuan menghasilkan gagasan baru secara orisinal dan bermakna; mendorong peserta didik menciptakan karya atau solusi inovatif dalam berbagai konteks pembelajaran; melatih peserta didik memodifikasi, memperbaiki, atau meningkatkan ide untuk kebutuhan yang lebih baik; membiasakan peserta didik bersikap produktif, optimis, dan tidak takut mencoba hal-hal baru.",
  Kolaborasi:
    "Kolaborasi: melatih peserta didik bekerja sama secara efektif dengan teman sebaya maupun pihak lain; menumbuhkan kepedulian, empati, dan sikap berbagi dalam kegiatan belajar dan kehidupan sosial; mengembangkan kemampuan mengelola peran, tanggung jawab, dan kontribusi dalam tim; membiasakan peserta didik menyelesaikan konflik secara damai dan menghargai pendapat orang lain.",
  Kemandirian:
    "Kemandirian: membiasakan peserta didik bertanggung jawab terhadap tugas, tindakan, dan keputusan yang diambil; mendorong peserta didik berani mengambil inisiatif dalam pembelajaran dan aktivitas sehari-hari; mengembangkan kemampuan adaptasi terhadap perubahan, tantangan, dan situasi baru; menumbuhkan motivasi diri (self-motivation) untuk belajar dan meningkatkan kualitas diri secara berkelanjutan.",
  Kesehatan:
    "Kesehatan: membentuk kebiasaan hidup bersih, sehat, dan menjaga kebugaran fisik sesuai tahap perkembangan usia; menumbuhkan kesadaran peserta didik tentang pentingnya kesehatan mental, emosi, dan keseimbangan diri; mendorong peserta didik mengenali risiko yang membahayakan diri serta menghindari perilaku merugikan; mengajak peserta didik berpartisipasi menjaga lingkungan sehat dan mendukung pola hidup sehat di masyarakat.",
  Komunikasi:
    "Komunikasi: mengembangkan kemampuan menyimak, membaca, berbicara, dan menulis secara efektif; membiasakan peserta didik berkomunikasi sesuai etika, sopan santun, dan kebenaran bahasa; menumbuhkan kemampuan menyampaikan gagasan dengan jelas dalam berbagai konteks dan media (lisan, tulisan, digital); melatih kemampuan memahami pesan orang lain, merespons dengan tepat, dan membangun komunikasi dua arah yang sehat.",
};

export function extractGradeToken(clsName: string): string {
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

export function inferPhaseFromClassName(clsName: string): string {
  const grade = extractGradeToken(clsName);
  if (grade === "XII" || grade === "XI") return "Fase F (Kelas XI/XII MA/SMA)";
  if (grade === "X") return "Fase E (Kelas X MA/SMA)";
  if (grade === "IX" || grade === "VIII" || grade === "VII") return "Fase D (MTs/SMP)";
  return "Fase E/F";
}

export function normalizeKbcText(kbc: string): string {
  const s = String(kbc || "").trim();
  if (!s) return s;
  const lower = s.toLowerCase();
  const checks: Array<[string, RegExp]> = [
    ["allah", /allah|rasul/i],
    ["lingkungan", /lingkungan/i],
    ["diri", /diri|sesama/i],
    ["tanah air", /tanah air|bangsa/i],
    ["ilmu", /ilmu/i],
  ];
  const pilarPos = checks
    .map(([key, re]) => {
      const m = s.match(re);
      return m && m.index !== undefined ? ([key, m.index] as [string, number]) : null;
    })
    .filter((x): x is [string, number] => x !== null)
    .sort((a, b) => a[1] - b[1]);

  const pKey = pilarPos.length ? pilarPos[0][0] : "ilmu";
  let dim = DELAPAN_DIMENSI_NAMES.find((d) => lower.includes(d.toLowerCase())) || null;
  if (!dim) {
    dim =
      pKey === "allah"
        ? "Keimanan dan Ketakwaan"
        : pKey === "lingkungan"
          ? "Kewargaan"
          : pKey === "diri"
            ? "Kolaborasi"
            : pKey === "tanah air"
              ? "Kewargaan"
              : "Penalaran Kritis";
  }

  const pilarFull = KBC_PANCA_PDF[pKey];
  const pilarName = pilarFull.split(":")[0].trim();
  const pilarBody = pilarFull.split(":").slice(1).join(":").trim();
  const dimFull = KBC_DIMENSI_PDF[dim];
  const dimBody = dimFull.split(":").slice(1).join(":").trim();
  return `${pilarName}: ${pilarBody} (${dim}: ${dimBody})`;
}

export function formatShortKbcBadge(kbc: string): string {
  const pilarMap: Record<string, string> = {
    "Cinta Allah SWT dan Rasul-Nya": "menumbuhkan pemahaman sifat Allah yang Maha Cinta, Rasulullah teladan penuh cinta",
    "Cinta Ilmu": "dengan ilmu, manusia membukakan tabir keagungan penciptaan",
    "Cinta Lingkungan": "memahami alam sebagai manifestasi cinta Allah, menghayati sunatullah",
    "Cinta Diri dan Sesama Manusia": "diri adalah manifestasi cinta Allah, syukur dan merawat potensi diri",
    "Cinta Tanah Air": "cinta tanah air sebagai bagian dari iman",
  };
  const dimMap: Record<string, string> = {
    "Keimanan dan Ketakwaan": "menjalankan ajaran agama secara konsisten, akhlak mulia",
    Kewargaan: "bangga terhadap identitas, budaya, dan nilai kebangsaan Indonesia",
    "Penalaran Kritis": "berpikir logis, analitis, dan sistematis",
    Kreativitas: "menghasilkan gagasan baru yang orisinal dan bermakna",
    Kolaborasi: "bekerja sama secara efektif, menghargai pendapat orang lain",
    Kemandirian: "bertanggung jawab terhadap tugas, tindakan, dan keputusan",
    Kesehatan: "hidup bersih, sehat, dan menjaga kebugaran fisik",
    Komunikasi: "menyimak, membaca, berbicara, dan menulis secara efektif",
  };
  const m = String(kbc).match(/^([^:]+):/);
  const d = String(kbc).match(/\(([^:]+):/);
  const pilar = m ? m[1].trim() : "KBC";
  const dim = d ? d[1].trim() : "";
  const pDesc = pilarMap[pilar] || "";
  const dDesc = dimMap[dim] || "";
  return `${pilar}${pDesc ? `: ${pDesc}` : ""}${dim ? ` (${dim}${dDesc ? `: ${dDesc}` : ""})` : ""}`;
}

export function getDimensiCovered(items: Array<{ kbc?: string }>): string[] {
  const found: string[] = [];
  (items || []).forEach((it) => {
    const s = String(it.kbc || "").toLowerCase();
    DELAPAN_DIMENSI_NAMES.forEach((d) => {
      if (s.includes(d.toLowerCase()) && !found.includes(d)) found.push(d);
    });
  });
  return found;
}

/**
 * Membersihkan teks TP agar 100% sesuai aturan input Rapor Digital Madrasah (RDM):
 * - Menghapus awalan subjek/predikat otomatis RDM ("Peserta didik mampu", "Ananda menunjukkan...", dll.)
 * - Mengawali tepat dengan KKO huruf awal kecil
 * - Menghapus tanda baca penutup (.,;:) di akhir
 */
export function normalizeTpText(tp: string, stripTrailingPunctuation = true): string {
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

  if (stripTrailingPunctuation) {
    s = s.replace(/[.,;:]+$/g, "").trim();
  }
  s = s.replace(/^\S+/, (w) => w.toLowerCase());
  return s;
}

export interface RdmTpValidation {
  isValid: boolean;
  length: number;
  warnings: string[];
}

export function validateRdmTp(tp: string): RdmTpValidation {
  const s = String(tp || "").trim();
  if (!s) {
    return { isValid: true, length: 0, warnings: [] };
  }
  const warnings: string[] = [];

  if (
    /^(ananda|peserta didik|siswa|murid|menunjukkan penguasaan|perlu bimbingan|perlu pendampingan|mampu|dapat)\b/i.test(
      s,
    )
  ) {
    warnings.push("Jangan awali dengan subjek/predikat RDM");
  }
  if (/^[A-Z]/.test(s)) {
    warnings.push("KKO awal harus huruf kecil");
  }
  if (/[.,;:]$/.test(s)) {
    warnings.push("Hapus titik/koma di akhir");
  }
  if (s.length > 120) {
    warnings.push(`Melebihi 120 kar (${s.length})`);
  }

  return {
    isValid: warnings.length === 0,
    length: s.length,
    warnings,
  };
}

export function parseCustomTopicsInput(raw: string): string[] {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return [];
  if (trimmed.includes("\n")) {
    return trimmed
      .split(/\r?\n+/)
      .map((t) => t.replace(/^\d+[.)]\s*/, "").trim())
      .filter(Boolean);
  }
  if (trimmed.includes(";")) {
    return trimmed
      .split(/;+/)
      .map((t) => t.trim())
      .filter(Boolean);
  }
  return trimmed
    .split(/,+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

export function buildAiPromptPreview(
  mapel: string,
  kelas: string,
  semester: string,
  kurikulum: string,
  customTopics: string,
): string {
  const fase = inferPhaseFromClassName(kelas);
  const isKbc = kurikulum.toLowerCase().includes("cinta") || kurikulum.toLowerCase().includes("kbc");
  const isDeepLearning = /deep\s*learning/i.test(kurikulum);
  const isK13 = /2013|k-13|k13/i.test(kurikulum);
  const parsedTopics = parseCustomTopicsInput(customTopics);
  const topicInstruction = parsedTopics.length
    ? ` Gunakan daftar materi berikut apa adanya: [${parsedTopics.join(" | ")}].`
    : ` Sesuaikan lingkup materi 100% akurat dengan standar CP resmi mata pelajaran ${mapel} untuk kelas ${kelas} (${fase}) Semester ${semester} di Indonesia.`;
  const curriculumInstruction = isKbc
    ? " Rumus setiap deskripsi TP WAJIB menggabungkan: KKO (huruf awal kecil) + Materi Pokok & konteks nyata + Nilai Panca Cinta (KMA 1503/2025) / Dimensi Profil Lulusan (Permendikdasmen 10/2025) yang paling relevan secara natural sehingga luwes disambung setelah 'Menunjukkan penguasaan yang baik dalam ...' maupun 'Perlu bimbingan dalam ...'; variasikan pilar Panca Cinta, DPL, dan pola kalimat antar-butir agar tidak monoton."
    : isDeepLearning
      ? " Setiap deskripsi TP wajib menonjolkan pembelajaran mendalam (inkuiri bermakna, refleksi, dan pemecahan masalah nyata) dengan variasi KKO."
      : isK13
        ? " Setiap deskripsi TP wajib menekankan penguasaan konsep pengetahuan (KI-3) dan keterampilan praktik (KI-4) dengan variasi KKO."
        : "";
  return `Buatkan CP Semester (merujuk CP/ATP resmi BSKAP & KMA sesuai fase) dan TP siap RDM yang kaya konteks keilmuan, luwes untuk kalimat rapor, serta tidak monoton untuk mapel ${mapel}, kelas ${kelas} (${fase}), semester ${semester}, ${kurikulum}.${topicInstruction} Format TP wajib langsung mulai dari KKO huruf awal kecil yang bervariasi antar-butir (tanpa mengulang kata kerja pembuka yang sama), tanpa tanda titik di akhir, dan ringkas maksimal 120 karakter.${curriculumInstruction}`;
}

