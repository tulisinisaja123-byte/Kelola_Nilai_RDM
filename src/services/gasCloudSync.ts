import { seedInitialScoresIfEmpty } from "../data/initialState";
import type { RdmAppState } from "../types/rdm";

export const GAS_CLOUD_CONFIG_KEY = "rdm_gas_cloud_config_v1";

export interface GasCloudConfig {
  webAppUrl: string;
  secretKey: string;
  autoSync: boolean;
  lastSyncedAt?: string;
}

export interface GasPingResult {
  ok: boolean;
  fileExists: boolean;
  updatedAt?: string | null;
  message?: string;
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
// CLOUD BACKUP RDM — GOOGLE APPS SCRIPT (SIMPAN KE GOOGLE DRIVE)
// Cara pasang:
// 1. Buka https://script.google.com -> Proyek Baru
// 2. Hapus isi awal, tempel seluruh kode ini, lalu Simpan (Ctrl+S)
// 3. Klik Terapkan (Deploy) -> Deployment baru (New deployment)
// 4. Pilih jenis: Aplikasi Web (Web app)
//    - Jalankan sebagai (Execute as): Saya (Me)
//    - Yang memiliki akses (Who has access): Siapa saja (Anyone)
// 5. Klik Terapkan -> Izinkan akses Google Drive -> Salin URL Web App
// ============================================================

var SECRET_KEY = "${safeSecret}";
var FOLDER_NAME = "RDM Nilai Cloud Backup";
var FILE_NAME = "rdm_nilai_cloud.json";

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

function doGet(e) {
  try {
    var params = (e && e.parameter) ? e.parameter : {};
    if (!isAuthorized(params.secret)) {
      return jsonOut({ ok: false, error: "Kunci rahasia (Secret Key) tidak cocok." });
    }

    var action = params.action || "ping";
    var folder = getOrCreateFolder();
    var file = findDataFile(folder);

    if (action === "ping") {
      return jsonOut({
        ok: true,
        fileExists: Boolean(file),
        updatedAt: file ? file.getLastUpdated().toISOString() : null,
        message: "Terhubung ke Google Drive!"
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
