import { seedInitialScoresIfEmpty } from "../data/initialState";
import type { RdmAppState } from "../types/rdm";

export const GAS_CLOUD_CONFIG_KEY = "rdm_gas_cloud_config_v1";

export interface GasCloudConfig {
  webAppUrl: string;
  secretKey: string;
  autoSync: boolean;
  lastSyncedAt?: string;
}

export interface GasAiProviders {
  groq: boolean;
  openai: boolean;
  gemini: boolean;
  ollama?: boolean;
}

export interface GasAiStatusResult {
  ok: boolean;
  available: boolean;
  activeProvider: "groq" | "openai" | "gemini" | "ollama" | null;
  providers: GasAiProviders;
  scriptVersion?: string;
}

export interface GasPingResult {
  ok: boolean;
  fileExists: boolean;
  updatedAt?: string | null;
  message?: string;
  ai?: GasAiStatusResult;
}

export interface GasLoadResult {
  found: boolean;
  state?: RdmAppState;
  updatedAt?: string | null;
}

export interface GasSaveResult {
  updatedAt?: string | null;
  bytes?: number;
}

export interface GasGenerateTpResponse {
  ok?: boolean;
  error?: string;
  provider?: string;
  modelUsed?: string;
  data?: {
    cp?: string;
    items?: Array<{ lingkup?: string; kbc?: string; tp?: string }>;
  };
}

export function generateDefaultGasSecret(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let out = "RDM-";
  for (let i = 0; i < 8; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

export function loadGasCloudConfig(): GasCloudConfig | null {
  try {
    const raw = localStorage.getItem(GAS_CLOUD_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GasCloudConfig>;
    if (!parsed || typeof parsed.webAppUrl !== "string" || !parsed.webAppUrl.trim()) {
      return null;
    }
    return {
      webAppUrl: parsed.webAppUrl.trim(),
      secretKey: String(parsed.secretKey || ""),
      autoSync: parsed.autoSync !== false,
      lastSyncedAt: parsed.lastSyncedAt,
    };
  } catch {
    return null;
  }
}

export function saveGasCloudConfig(config: GasCloudConfig | null): void {
  try {
    if (!config) {
      localStorage.removeItem(GAS_CLOUD_CONFIG_KEY);
    } else {
      localStorage.setItem(GAS_CLOUD_CONFIG_KEY, JSON.stringify(config));
    }
  } catch {
    // Ignore storage errors
  }
}

export function isValidGasWebAppUrl(url: string): boolean {
  const trimmed = url.trim();
  return /^https:\/\/script\.google\.com\/(a\/macros\/[^/]+\/)?macros\/s\/[A-Za-z0-9_-]+\/exec(\?.*)?$/i.test(
    trimmed,
  );
}

export function buildGoogleAppsScriptCode(secretKey: string): string {
  const safeSecret = String(secretKey || "").replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return `// ============================================================
// CLOUD BACKUP + AI GENERATOR RDM — GOOGLE APPS SCRIPT
// (Simpan Data ke Google Drive + Mesin AI Groq / ChatGPT / Gemini)
//
// Cara pasang:
// 1. Buka https://script.google.com -> Proyek Baru
// 2. Hapus isi awal, tempel seluruh kode ini, lalu Simpan (Ctrl+S)
// 3. (Opsional untuk Generator AI):
//    Buka Setelan Proyek (ikon roda gigi) -> Properti Skrip (Script Properties)
//    Tambahkan salah satu properti:
//    - GROQ_API_KEY   (dari console.groq.com)
//    - OPENAI_API_KEY (dari platform.openai.com)
//    - GEMINI_API_KEY (dari aistudio.google.com)
//    (Atau isi langsung di variabel API_KEY di bawah sebelum Deploy)
// 4. Klik Terapkan (Deploy) -> Deployment baru (New deployment)
//    (Jika memperbarui skrip lama: Kelola Deployment -> Edit -> Versi Baru)
//    - Jenis: Aplikasi Web (Web app)
//    - Jalankan sebagai (Execute as): Saya (Me)
//    - Yang memiliki akses (Who has access): Siapa saja (Anyone)
// 5. Klik Terapkan -> Izinkan akses Google Drive & koneksi eksternal -> Salin URL Web App
// 6. PENTING jika memperbarui skrip lama (muncul error UrlFetchApp / script.external_request):
//    Di editor script.google.com, pilih fungsi "otorisasiIzinSekarang" di toolbar atas
//    lalu klik tombol "Jalankan (Run)" sekali untuk menyetujui izin koneksi eksternal,
//    kemudian Deploy -> Kelola Deployment -> Edit -> Versi Baru -> Terapkan.
// ============================================================

var SECRET_KEY = "${safeSecret}";
var FOLDER_NAME = "RDM Nilai Cloud Backup";
var FILE_NAME = "rdm_nilai_cloud.json";

// Opsional: isi di sini jika tidak memakai Script Properties
var GROQ_API_KEY_FALLBACK = "";
var OPENAI_API_KEY_FALLBACK = "";
var GEMINI_API_KEY_FALLBACK = "";
var OLLAMA_BASE_URL_FALLBACK = ""; // Contoh: https://xxx.trycloudflare.com atau https://ollama.com/v1
var OLLAMA_MODEL_FALLBACK = "llama3.1";
var OLLAMA_API_KEY_FALLBACK = "";

function otorisasiIzinSekarang() {
  DriveApp.getRootFolder().getName();
  UrlFetchApp.fetch("https://www.googleapis.com", { muteHttpExceptions: true });
  Logger.log("Izin Google Drive dan koneksi eksternal (UrlFetchApp) sudah aktif!");
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateFolder() {
  var folders = DriveApp.getFoldersByName(FOLDER_NAME);
  if (folders.hasNext()) return folders.next();
  return DriveApp.createFolder(FOLDER_NAME);
}

function findDataFile(folder) {
  var files = folder.getFilesByName(FILE_NAME);
  if (files.hasNext()) return files.next();
  return null;
}

function isAuthorized(secret) {
  if (!SECRET_KEY) return true;
  return String(secret || "") === SECRET_KEY;
}

function getProp_(name, fallbackVal) {
  try {
    var v = PropertiesService.getScriptProperties().getProperty(name);
    if (v && String(v).trim()) return String(v).trim();
  } catch (e) {}
  return String(fallbackVal || "").trim();
}

function getAiKeys_() {
  var groq = getProp_("GROQ_API_KEY", GROQ_API_KEY_FALLBACK);
  var openai = getProp_("OPENAI_API_KEY", OPENAI_API_KEY_FALLBACK) || getProp_("CHATGPT_API_KEY", "");
  var gemini = getProp_("GEMINI_API_KEY", GEMINI_API_KEY_FALLBACK) || getProp_("GOOGLE_API_KEY", "");
  var ollamaUrl = getProp_("OLLAMA_BASE_URL", OLLAMA_BASE_URL_FALLBACK) || getProp_("OLLAMA_URL", "");
  var ollamaModel = getProp_("OLLAMA_MODEL", OLLAMA_MODEL_FALLBACK) || getProp_("OLLAMA_MODEL_NAME", "llama3.1");
  var ollamaKey = getProp_("OLLAMA_API_KEY", OLLAMA_API_KEY_FALLBACK) || "ollama";
  if (groq.indexOf("AIza") === 0 || groq.indexOf("sk-") === 0) groq = "";
  if (openai && openai.indexOf("sk-") !== 0) openai = "";
  if (gemini && (gemini.indexOf("sk-") === 0 || gemini.indexOf("gsk_") === 0)) gemini = "";
  if (ollamaUrl) {
    if (ollamaUrl.slice(-3) !== "/v1") {
      ollamaUrl = ollamaUrl.slice(-1) === "/" ? (ollamaUrl + "v1") : (ollamaUrl + "/v1");
    }
  }
  return {
    groq: groq,
    openai: openai,
    gemini: gemini,
    ollamaUrl: ollamaUrl,
    ollamaModel: ollamaModel,
    ollamaKey: ollamaKey
  };
}

function getGasAiStatus_() {
  var keys = getAiKeys_();
  var groqAvail = Boolean(keys.groq);
  var openaiAvail = Boolean(keys.openai);
  var geminiAvail = Boolean(keys.gemini);
  var ollamaAvail = Boolean(keys.ollamaUrl);
  var available = groqAvail || openaiAvail || geminiAvail || ollamaAvail;
  return {
    ok: true,
    available: available,
    activeProvider: geminiAvail ? "gemini" : groqAvail ? "groq" : openaiAvail ? "openai" : ollamaAvail ? "ollama" : null,
    providers: {
      groq: groqAvail,
      openai: openaiAvail,
      gemini: geminiAvail,
      ollama: ollamaAvail
    },
    scriptVersion: "2.2-ai"
  };
}

function parseLooseJson_(txt) {
  try {
    return JSON.parse(txt);
  } catch (e) {}
  var cleaned = String(txt || "").replace(/\`\`\`json/gi, "").replace(/\`\`\`/g, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch (e2) {}
  var s = cleaned.indexOf("{");
  var eIdx = cleaned.lastIndexOf("}");
  if (s >= 0 && eIdx > s) {
    try {
      return JSON.parse(cleaned.slice(s, eIdx + 1));
    } catch (e3) {
      return null;
    }
  }
  return null;
}

function sanitizeRdmTp_(tp) {
  var s = String(tp || "").replace(/\\s+/g, " ").trim();
  if (!s) return "";
  var patterns = [
    /^(ananda|peserta didik|siswa|murid)\\s+(telah\\s+|sudah\\s+)?(menunjukkan\\s+penguasaan\\s+(yang\\s+)?((sangat\\s+)?baik|cukup|kurang)\\s+(dalam\\s+|pada\\s+|mengenai\\s+)?(hal\\s+)?)?/i,
    /^(ananda|peserta didik|siswa|murid)\\s+(diharapkan\\s+)?(mampu|dapat|bisa)\\s+/i,
    /^menunjukkan\\s+penguasaan\\s+(yang\\s+)?((sangat\\s+)?baik|cukup|kurang)\\s+(dalam\\s+|pada\\s+|mengenai\\s+)?(hal\\s+)?/i,
    /^perlu\\s+(bimbingan|pendampingan|penguatan)\\s+(lebih\\s+lanjut\\s+)?(dalam\\s+|pada\\s+|mengenai\\s+)?(hal\\s+)?/i,
    /^(mampu|dapat)\\s+/i
  ];
  for (var pass = 0; pass < 3; pass++) {
    var changed = false;
    for (var i = 0; i < patterns.length; i++) {
      var next = s.replace(patterns[i], "").trim();
      if (next !== s) {
        s = next;
        changed = true;
      }
    }
    if (!changed) break;
  }
  s = s.replace(/[.,;:]+$/g, "").trim();
  s = s.replace(/^\\S+/, function (w) { return w.toLowerCase(); });
  return s;
}

function sanitizePayload_(payload, style, isKbc) {
  var isBebas = style === "bebas";
  function cleanTypo(txt) {
    return String(txt || "").replace(/[\\u2010\\u2011\\u2012\\u2013\\u2014]/g, "-").replace(/\\s+/g, " ").trim();
  }
  var outItems = [];
  var items = payload.items || [];
  for (var i = 0; i < items.length; i++) {
    var it = items[i] || {};
    outItems.push({
      lingkup: cleanTypo(it.lingkup || ("Materi " + (i + 1))),
      kbc: isKbc ? cleanTypo(it.kbc || "Cinta Ilmu (Penalaran Kritis)") : "",
      tp: isBebas ? cleanTypo(it.tp || "") : cleanTypo(sanitizeRdmTp_(it.tp))
    });
  }
  return {
    cp: cleanTypo(payload.cp || "-"),
    items: outItems
  };
}

function fetchLiveRefsGas_(mapel, fixedTopics, promptText) {
  var queries = [];
  var seenQ = {};
  function addQ(q) {
    var t = String(q || "").trim();
    var k = t.toLowerCase();
    if (t && !seenQ[k]) {
      seenQ[k] = true;
      queries.push(t);
    }
  }
  for (var i = 0; i < fixedTopics.length && i < 3; i++) {
    addQ(fixedTopics[i]);
  }
  if (queries.length === 0 && promptText) {
    var words = String(promptText).replace(/[^a-zA-Z0-9\\s-]/g, " ").split(/\\s+/);
    var stop = { buat: 1, buatkan: 1, susun: 1, materi: 1, semester: 1, ganjil: 1, genap: 1, kelas: 1, kurikulum: 1, merdeka: 1, berbasis: 1, cinta: 1, mapel: 1, pelajaran: 1, peserta: 1, didik: 1, siswa: 1, tujuan: 1, pembelajaran: 1, capaian: 1, format: 1, untuk: 1, dalam: 1, dengan: 1 };
    for (var wIdx = 0; wIdx < words.length && queries.length < 3; wIdx++) {
      var w = words[wIdx].trim();
      if (w.length >= 5 && !stop[w.toLowerCase()]) addQ(w);
    }
  }
  addQ(mapel);

  var snippets = [];
  var bases = ["https://id.wikipedia.org/w/api.php", "https://id.wikibooks.org/w/api.php"];
  for (var j = 0; j < queries.length && j < 4; j++) {
    for (var b = 0; b < (j < 2 ? 2 : 1); b++) {
      try {
        var url = bases[b] + "?action=query&prop=extracts&exintro=1&explaintext=1&exchars=260&generator=search&gsrsearch=" +
          encodeURIComponent(queries[j]) + "&gsrlimit=" + (b === 0 ? 3 : 1) + "&format=json";
        var resp = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
        if (resp.getResponseCode() >= 200 && resp.getResponseCode() < 300) {
          var json = JSON.parse(resp.getContentText());
          var pages = json && json.query && json.query.pages ? json.query.pages : null;
          if (pages) {
            for (var pid in pages) {
              var p = pages[pid];
              var title = String((p && p.title) || "").trim();
              var ext = String((p && p.extract) || "").replace(/\\s+/g, " ").trim();
              if (
                title &&
                ext.length > 40 &&
                !/^(SMA|SMK|SMP|SD|MTs|MA|MAN|Universitas|Daftar sekolah|Kabupaten|Kecamatan)\\b/i.test(title) &&
                !/film dokumenter|album studio|sinetron|acara televisi|permainan video/i.test(ext)
              ) {
                snippets.push("- " + title + ": " + ext);
              }
            }
          }
        }
      } catch (e) {}
    }
  }
  return snippets.length ? ("REFERENSI KONSEP & BUKU AJAR INDONESIA (olah istilahnya secara natural ke TP rapor):\\n" + snippets.slice(0, 6).join("\\n")) : "";
}

function buildPrompts_(body) {
  var mapel = String(body.mapel || "Fisika").trim();
  var kelas = String(body.kelas || "X-1").trim();
  var semester = String(body.semester || "Genap").trim();
  var kurikulum = String(body.kurikulum || "Kurikulum Merdeka").trim();
  var isKbc = kurikulum.toLowerCase().indexOf("cinta") >= 0 || kurikulum.toLowerCase().indexOf("kbc") >= 0;
  var isDeepLearning = /deep\\s*learning/i.test(kurikulum);
  var isK13 = /2013|k-13|k13/i.test(kurikulum);
  var isAutoMode = Boolean(body.isAutoMode);
  var count = Math.max(1, Math.min(10, Number(body.count) || 4));
  var style = String(body.style || body.aiStyle || "rdm");
  var promptText = String(body.promptText || "").trim();
  var fixedTopics = Array.isArray(body.fixedTopics) ? body.fixedTopics : [];
  var hasFixed = fixedTopics.length > 0;
  var liveRefs = fetchLiveRefsGas_(mapel, fixedTopics, promptText);

  var rdmRules =
    "ATURAN WAJIB FORMAT TP RAPOR DIGITAL MADRASAH (RDM): " +
    "1) Di rapor RDM, kalimat otomatis disambung menjadi DUA kemungkinan: 'Menunjukkan penguasaan yang baik dalam [TP].' dan 'Perlu bimbingan dalam [TP].'. Pastikan redaksi 'tp' lugas, baku, dan luwes untuk keduanya! " +
    "2) Field 'tp' DILARANG diawali subjek/predikat ('Peserta didik mampu', 'Ananda...'), WAJIB langsung dimulai KKO huruf awal KECIL (lowercase), tanpa titik akhir, panjang IDEAL 65-108 karakter (HARUS <= 115 karakter, jangan melebihi 120 karakter!). " +
    "3) Field 'lingkup' adalah judul sub-materi spesifik (2-6 kata, unik per item). " +
    "4) ANTI-MONOTON & KEDALAMAN REFERENSI (WAJIB): susun 'cp' (2-3 kalimat padat bahasa Indonesia mengalir tanpa kapitalisasi nama dimensi di tengah kalimat, merujuk elemen CP resmi BSKAP Kemendikdasmen & KMA Kemenag sesuai fase/semester) dan setiap 'tp' WAJIB memakai KKO awal BERBEDA (C2-C6: menjelaskan, mengklasifikasikan, membandingkan, menganalisis, membuktikan, merancang, memecahkan masalah, mengevaluasi, menyajikan) disertai konteks nyata/metode/fenomena khas tiap materi. ";

  var kurRules = isKbc
    ? "ATURAN WAJIB KBC (KMA 1503/2025 & Permendikdasmen 10/2025): " +
      "Acuan 5 Panca Cinta: Cinta Allah SWT dan Rasul-Nya; Cinta Ilmu; Cinta Lingkungan; Cinta Diri dan Sesama Manusia; Cinta Tanah Air. " +
      "Acuan 8 DPL: Keimanan dan Ketakwaan; Kewargaan; Penalaran Kritis; Kreativitas; Kolaborasi; Kemandirian; Kesehatan; Komunikasi. " +
      "Isi field 'kbc' dengan format persis 'Nama Resmi Pilar Panca Cinta (Dimensi Profil Lulusan)' dan VARIASIKAN antar-item sesuai relevansi materi. " +
      "Untuk field 'tp', WAJIB memakai rumus KKO (awal kecil) + Materi Pokok & Konteks Spesifik + Nilai Panca Cinta / DPL yang relevan (maks. 115 karakter), dengan GAYA BAHASA ALAMI untuk rapor (JANGAN menempelkan slogan kaku seperti '...untuk menumbuhkan cinta ilmu' di semua kalimat; rajut menjadi sikap alami seperti 'secara cermat dan bernalar kritis', 'dengan kepedulian terhadap kelestarian lingkungan', 'secara teliti dan bertanggung jawab', atau 'melalui kerja sama tim yang kreatif dan komunikatif')."
    : isDeepLearning
      ? "KHUSUS DEEP LEARNING: Setiap 'tp' wajib bervariasi KKO-nya dan menonjolkan penyelidikan bermakna, refleksi kritis, serta pemecahan masalah nyata secara natural. Field 'kbc' isi string kosong ''."
      : isK13
        ? "KHUSUS KURIKULUM 2013: Setiap 'tp' wajib bervariasi KKO-nya serta menekankan penguasaan konsep (KI-3) dan keterampilan praktik/penyajian (KI-4). Field 'kbc' isi string kosong ''."
        : "KURIKULUM MERDEKA REGULER: Tulis 'cp' merujuk CP BSKAP dan 'tp' secara lugas, kaya konteks ilmiah/praktik, dengan KKO yang bervariasi. Field 'kbc' isi string kosong ''.";

  var systemPrompt = style === "bebas"
    ? "Jawablah natural, kaya referensi CP/ATP resmi, bervariasi, dan lengkap sesuai " + kurikulum + " untuk " + mapel + " " + kelas + " Semester " + semester + ". " + kurRules
    : "Anda pakar kurikulum Indonesia (BSKAP Kemendikdasmen & KMA Kemenag) serta Rapor Digital Madrasah (RDM). Jika fitur penelusuran/search tersedia, cari referensi CP/ATP resmi di Indonesia terlebih dahulu. Susun CP Semester yang berbobot referensi resmi dan Lingkup Materi + TP siap RDM yang kaya variasi serta luwes dibaca untuk " +
      mapel + " kelas " + kelas + " Semester " + semester + " (" + kurikulum + "). " + rdmRules + kurRules;

  var extraRule = hasFixed
    ? "DAFTAR MATERI DARI PENGGUNA (WAJIB IKUTI PERSIS " + fixedTopics.length + " ITEM):\\n" + fixedTopics.map(function (t, i) { return (i + 1) + ". " + t; }).join("\\n")
    : (isAutoMode ? "Tentukan otomatis 3-6 butir TP utama yang esensial untuk semester ini." : "Buatkan tepat " + count + " butir TP utama untuk semester ini.");

  var userPrompt = promptText + "\\n\\n" + extraRule + (liveRefs ? ("\\n\\n" + liveRefs) : "") + '\\n\\nBALAS HANYA JSON VALID (tanpa markdown) dengan struktur persis: {"cp": "string", "items": [{"lingkup": "string", "kbc": "string", "tp": "string"}]}';

  return { systemPrompt: systemPrompt, userPrompt: userPrompt, style: style, isKbc: isKbc };
}

function fetchGroqModelsGas_(apiKey) {
  var preferred = [
    "openai/gpt-oss-120b",
    "qwen/qwen3.8-27b",
    "qwen/qwen3-32b",
    "openai/gpt-oss-20b",
    "llama-3.3-70b-versatile",
    "meta-llama/llama-4-maverick-17b-128e-instruct",
    "moonshotai/kimi-k2-instruct",
    "llama-3.1-8b-instant"
  ];
  var activeIds = [];
  try {
    var resp = UrlFetchApp.fetch("https://api.groq.com/openai/v1/models", {
      method: "get",
      headers: { Authorization: "Bearer " + apiKey },
      muteHttpExceptions: true
    });
    if (resp.getResponseCode() >= 200 && resp.getResponseCode() < 300) {
      var parsed = JSON.parse(resp.getContentText());
      var list = parsed && parsed.data ? parsed.data : [];
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m && m.active !== false && typeof m.id === "string") {
          var id = String(m.id);
          if (!/whisper|tts|orpheus|guard|safeguard|embed|allam/i.test(id)) {
            activeIds.push(id);
          }
        }
      }
    }
  } catch (e) {}

  if (activeIds.length === 0) {
    return preferred.slice(0, 5);
  }
  var ranked = [];
  for (var j = 0; j < preferred.length; j++) {
    if (activeIds.indexOf(preferred[j]) >= 0 && ranked.indexOf(preferred[j]) < 0) {
      ranked.push(preferred[j]);
    }
  }
  for (var k = 0; k < activeIds.length; k++) {
    if (ranked.indexOf(activeIds[k]) < 0) {
      ranked.push(activeIds[k]);
    }
  }
  return ranked.slice(0, 5);
}

function callOpenAiCompat_(endpointUrl, apiKey, providerLabel, models, systemPrompt, userPrompt) {
  var errs = [];
  for (var i = 0; i < models.length; i++) {
    var model = models[i];
    var modes = [true, false];
    for (var mIdx = 0; mIdx < modes.length; mIdx++) {
      var useJson = modes[mIdx];
      var payloadObj = {
        model: model,
        temperature: 0.58,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ]
      };
      if (useJson) {
        payloadObj.response_format = { type: "json_object" };
      }
      var resp = UrlFetchApp.fetch(endpointUrl, {
        method: "post",
        contentType: "application/json",
        headers: { Authorization: "Bearer " + apiKey },
        muteHttpExceptions: true,
        payload: JSON.stringify(payloadObj)
      });
      var code = resp.getResponseCode();
      var text = resp.getContentText();
      if (code >= 200 && code < 300) {
        var json = JSON.parse(text);
        var raw = (json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content) || "";
        var parsed = parseLooseJson_(raw);
        if (parsed && parsed.cp && Array.isArray(parsed.items) && parsed.items.length > 0) {
          return { data: parsed, modelUsed: providerLabel + " " + model };
        }
        errs.push(model + ": JSON tidak valid");
        break;
      } else {
        if (code === 400 && useJson && /response_format|json/i.test(text)) {
          continue;
        }
        errs.push(model + " (" + code + "): " + text.slice(0, 140));
        break;
      }
    }
  }
  throw new Error(providerLabel + ": " + errs.join("; "));
}

function callGeminiGas_(apiKey, systemPrompt, userPrompt) {
  var attempts = [
    { model: "gemini-4-hydrogen", useSearch: true },
    { model: "gemini-4-hydrogen", useSearch: false },
    { model: "gemini-3.1-flash-lite", useSearch: true },
    { model: "gemini-3.1-flash-lite", useSearch: false }
  ];
  var errs = [];
  var skipModels = {};
  for (var i = 0; i < attempts.length; i++) {
    var att = attempts[i];
    if (skipModels[att.model]) continue;
    var url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(att.model) + ":generateContent?key=" + encodeURIComponent(apiKey);
    var genCfg = att.model === "gemini-3.1-flash-lite"
      ? (att.useSearch ? { temperature: 0.58 } : { responseMimeType: "application/json", temperature: 0.58 })
      : (att.useSearch ? {} : { responseMimeType: "application/json" });
    var bodyObj = {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      generationConfig: genCfg
    };
    if (att.useSearch) {
      bodyObj.tools = [{ google_search: {} }];
    }
    var resp = UrlFetchApp.fetch(url, {
      method: "post",
      contentType: "application/json",
      muteHttpExceptions: true,
      payload: JSON.stringify(bodyObj)
    });
    var code = resp.getResponseCode();
    var text = resp.getContentText();
    if (code >= 200 && code < 300) {
      var json = JSON.parse(text);
      var cand = json.candidates && json.candidates[0];
      var parts = cand && cand.content && cand.content.parts;
      var raw = "";
      if (parts && parts.length) {
        for (var pIdx = 0; pIdx < parts.length; pIdx++) {
          if (parts[pIdx] && parts[pIdx].text) raw += parts[pIdx].text;
        }
      }
      var parsed = parseLooseJson_(raw);
      if (parsed && parsed.cp && Array.isArray(parsed.items) && parsed.items.length > 0) {
        return { data: parsed, modelUsed: "Gemini " + att.model + (att.useSearch ? " (Search)" : "") };
      }
      errs.push(att.model + ": JSON tidak valid");
    } else {
      errs.push(att.model + " (" + code + "): " + text.slice(0, 140));
      if (code === 429 && !att.useSearch) {
        skipModels[att.model] = true;
      }
    }
  }
  throw new Error("Gemini: " + errs.join("; "));
}

function handleGenerateTpGas_(body) {
  var keys = getAiKeys_();
  if (!keys.groq && !keys.openai && !keys.gemini && !keys.ollamaUrl) {
    return {
      ok: false,
      code: "NO_API_KEY",
      error: "API Key AI belum diisi di Google Apps Script. Buka script.google.com -> Setelan Proyek -> Properti Skrip, lalu tambahkan GROQ_API_KEY / OPENAI_API_KEY / GEMINI_API_KEY / OLLAMA_BASE_URL."
    };
  }
  var requested = String(body.provider || "auto").toLowerCase();
  var prompts = buildPrompts_(body);
  var order = requested === "groq" ? ["groq"]
    : requested === "openai" ? ["openai"]
    : requested === "gemini" ? ["gemini"]
    : requested === "ollama" ? ["ollama"]
    : ["gemini", "groq", "openai", "ollama"];

  var errs = [];
  for (var i = 0; i < order.length; i++) {
    var p = order[i];
    try {
      if (p === "groq" && keys.groq) {
        var groqModels = fetchGroqModelsGas_(keys.groq);
        var r1 = callOpenAiCompat_("https://api.groq.com/openai/v1/chat/completions", keys.groq, "Groq", groqModels, prompts.systemPrompt, prompts.userPrompt);
        return { ok: true, provider: "groq", modelUsed: r1.modelUsed + " via Apps Script", data: sanitizePayload_(r1.data, prompts.style, prompts.isKbc) };
      }
      if (p === "openai" && keys.openai) {
        var r2 = callOpenAiCompat_("https://api.openai.com/v1/chat/completions", keys.openai, "ChatGPT", ["gpt-4o-mini", "gpt-4.1-mini"], prompts.systemPrompt, prompts.userPrompt);
        return { ok: true, provider: "openai", modelUsed: r2.modelUsed + " via Apps Script", data: sanitizePayload_(r2.data, prompts.style, prompts.isKbc) };
      }
      if (p === "gemini" && keys.gemini) {
        var r3 = callGeminiGas_(keys.gemini, prompts.systemPrompt, prompts.userPrompt);
        return { ok: true, provider: "gemini", modelUsed: r3.modelUsed + " via Apps Script", data: sanitizePayload_(r3.data, prompts.style, prompts.isKbc) };
      }
      if (p === "ollama" && keys.ollamaUrl) {
        if (/localhost|127\\.0\\.0\\.1/i.test(keys.ollamaUrl)) {
          throw new Error("Ollama: Apps Script di cloud tidak dapat mengakses localhost. Gunakan URL tunnel HTTPS (mis. Cloudflare Tunnel / ngrok) atau Ollama Cloud di OLLAMA_BASE_URL.");
        }
        var r4 = callOpenAiCompat_(keys.ollamaUrl + "/chat/completions", keys.ollamaKey, "Ollama", [keys.ollamaModel], prompts.systemPrompt, prompts.userPrompt);
        return { ok: true, provider: "ollama", modelUsed: r4.modelUsed + " via Apps Script", data: sanitizePayload_(r4.data, prompts.style, prompts.isKbc) };
      }
    } catch (err) {
      errs.push(String(err));
    }
  }
  return { ok: false, error: errs.length ? errs.join(" | ") : "Provider AI yang dipilih belum dikonfigurasi di Apps Script." };
}

function doGet(e) {
  try {
    var params = (e && e.parameter) ? e.parameter : {};
    if (!isAuthorized(params.secret)) {
      return jsonOut({ ok: false, error: "Kunci rahasia (Secret Key) tidak cocok." });
    }

    var action = params.action || "ping";
    if (action === "ai_status") {
      return jsonOut(getGasAiStatus_());
    }

    var folder = getOrCreateFolder();
    var file = findDataFile(folder);

    if (action === "ping") {
      return jsonOut({
        ok: true,
        fileExists: Boolean(file),
        updatedAt: file ? file.getLastUpdated().toISOString() : null,
        message: "Terhubung ke Google Drive & AI Apps Script!",
        ai: getGasAiStatus_()
      });
    }

    if (action === "load") {
      if (!file) {
        return jsonOut({ ok: true, found: false });
      }
      var content = file.getBlob().getDataAsString("UTF-8");
      var parsed = JSON.parse(content);
      return jsonOut({
        ok: true,
        found: true,
        data: parsed,
        updatedAt: file.getLastUpdated().toISOString()
      });
    }

    return jsonOut({ ok: false, error: "Action GET tidak dikenal." });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    var body = JSON.parse(raw);

    if (!isAuthorized(body.secret)) {
      return jsonOut({ ok: false, error: "Kunci rahasia (Secret Key) tidak cocok." });
    }

    if (body.action === "generate_tp") {
      return jsonOut(handleGenerateTpGas_(body));
    }

    if (body.action === "save") {
      if (!body.data) {
        return jsonOut({ ok: false, error: "Payload data kosong." });
      }
      var folder = getOrCreateFolder();
      var file = findDataFile(folder);
      var jsonStr = JSON.stringify(body.data);

      if (file) {
        file.setContent(jsonStr);
      } else {
        file = folder.createFile(FILE_NAME, jsonStr, MimeType.PLAIN_TEXT);
      }

      return jsonOut({
        ok: true,
        updatedAt: file.getLastUpdated().toISOString(),
        bytes: jsonStr.length
      });
    }

    return jsonOut({ ok: false, error: "Action POST tidak dikenal." });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}
`;
}

async function parseGasResponse<T>(resp: Response): Promise<T & { ok?: boolean; error?: string }> {
  const text = await resp.text();
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status} dari Google Apps Script.`);
  }
  const trimmed = text.trim();
  if (trimmed.startsWith("<") || trimmed.toLowerCase().includes("<!doctype html")) {
    throw new Error(
      "Akses Web App ditolak Google. Saat Deploy di Apps Script, pastikan 'Who has access / Yang memiliki akses' dipilih 'Anyone / Siapa saja'.",
    );
  }
  let parsed: T & { ok?: boolean; error?: string };
  try {
    parsed = JSON.parse(trimmed) as T & { ok?: boolean; error?: string };
  } catch {
    throw new Error("Respons dari Google Apps Script bukan JSON yang valid.");
  }
  if (parsed && parsed.ok === false) {
    throw new Error(parsed.error || "Google Apps Script mengembalikan error.");
  }
  return parsed;
}

function normalizeRemoteState(raw: unknown): RdmAppState {
  const data = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const state: RdmAppState = {
    schoolName: String(data.schoolName || "MAS Muhammadiyah Cikaramas"),
    academicYear: String(data.academicYear || "2025/2026"),
    semester: String(data.semester || "Genap"),
    titimangsa: String(data.titimangsa || ""),
    principalName: String(data.principalName || ""),
    principalNip: String(data.principalNip || ""),
    ...(typeof data.principalNipLabel === "string"
      ? { principalNipLabel: data.principalNipLabel }
      : {}),
    activeSubjectId: String(data.activeSubjectId || "fisika"),
    activeClassId: String(data.activeClassId || "X-1"),
    classes: Array.isArray(data.classes) ? (data.classes as RdmAppState["classes"]) : [],
    subjects: Array.isArray(data.subjects) ? (data.subjects as RdmAppState["subjects"]) : [],
    classStudents:
      data.classStudents && typeof data.classStudents === "object"
        ? (data.classStudents as RdmAppState["classStudents"])
        : {},
    colWidths:
      data.colWidths && typeof data.colWidths === "object"
        ? (data.colWidths as Record<string, number>)
        : {},
    semesterArchives:
      data.semesterArchives && typeof data.semesterArchives === "object"
        ? (data.semesterArchives as RdmAppState["semesterArchives"])
        : undefined,
  };
  seedInitialScoresIfEmpty(state);
  return state;
}

export async function pingGasCloud(config: GasCloudConfig): Promise<GasPingResult> {
  const url = new URL(config.webAppUrl.trim());
  url.searchParams.set("action", "ping");
  if (config.secretKey) {
    url.searchParams.set("secret", config.secretKey);
  }
  const resp = await fetch(url.toString(), {
    method: "GET",
    redirect: "follow",
  });
  return parseGasResponse<GasPingResult>(resp);
}

export async function getGasAiStatus(config: GasCloudConfig): Promise<GasAiStatusResult> {
  const url = new URL(config.webAppUrl.trim());
  url.searchParams.set("action", "ai_status");
  if (config.secretKey) {
    url.searchParams.set("secret", config.secretKey);
  }
  const resp = await fetch(url.toString(), {
    method: "GET",
    redirect: "follow",
  });
  return parseGasResponse<GasAiStatusResult>(resp);
}

export async function generateTpViaGas(
  config: GasCloudConfig,
  payload: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<GasGenerateTpResponse> {
  const resp = await fetch(config.webAppUrl.trim(), {
    method: "POST",
    redirect: "follow",
    signal,
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
    },
    body: JSON.stringify({
      ...payload,
      action: "generate_tp",
      secret: config.secretKey,
    }),
  });
  return parseGasResponse<GasGenerateTpResponse>(resp);
}

export async function loadGasCloud(config: GasCloudConfig): Promise<GasLoadResult> {
  const url = new URL(config.webAppUrl.trim());
  url.searchParams.set("action", "load");
  if (config.secretKey) {
    url.searchParams.set("secret", config.secretKey);
  }
  const resp = await fetch(url.toString(), {
    method: "GET",
    redirect: "follow",
  });
  const res = await parseGasResponse<{ found?: boolean; data?: unknown; updatedAt?: string | null }>(
    resp,
  );
  if (!res.found || !res.data) {
    return { found: false };
  }
  return {
    found: true,
    state: normalizeRemoteState(res.data),
    updatedAt: res.updatedAt || null,
  };
}

export async function saveGasCloud(
  config: GasCloudConfig,
  state: RdmAppState,
): Promise<GasSaveResult> {
  // Use text/plain;charset=utf-8 so browser sends a simple CORS request without OPTIONS preflight
  const resp = await fetch(config.webAppUrl.trim(), {
    method: "POST",
    redirect: "follow",
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
    },
    body: JSON.stringify({
      action: "save",
      secret: config.secretKey,
      data: state,
    }),
  });
  return parseGasResponse<GasSaveResult>(resp);
}
