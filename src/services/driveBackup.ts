import { seedInitialScoresIfEmpty } from "../data/initialState";
import { clearDriveAccessToken } from "../firebase";
import type { RdmAppState } from "../types/rdm";

export const DRIVE_BACKUP_FOLDER_NAME = "RDM Nilai Cloud Backup";
export const DRIVE_BACKUP_FILE_NAME = "rdm_nilai_cloud.json";

export interface DriveBackupFileInfo {
  id: string;
  name: string;
  modifiedTime: string | null;
  webViewLink: string | null;
}

export interface DriveBackupStatus {
  folderId: string;
  file: DriveBackupFileInfo | null;
}

export class DriveAuthExpiredError extends Error {
  constructor(message = "Sesi akses Google Drive telah berakhir. Silakan izinkan ulang Google Drive.") {
    super(message);
    this.name = "DriveAuthExpiredError";
  }
}

async function driveFetch(
  url: string,
  accessToken: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers || {});
  headers.set("Authorization", `Bearer ${accessToken}`);
  const resp = await fetch(url, { ...init, headers });

  if (resp.status === 401) {
    clearDriveAccessToken();
    throw new DriveAuthExpiredError();
  }

  if (!resp.ok) {
    let detail = "";
    try {
      const errBody = (await resp.json()) as { error?: { message?: string; status?: string } };
      detail = errBody?.error?.message || "";
    } catch {
      detail = await resp.text().catch(() => "");
    }
    if (resp.status === 403 && /insufficient|scope|permission|auth/i.test(detail)) {
      clearDriveAccessToken();
      throw new DriveAuthExpiredError(
        "Izin Google Drive belum diberikan atau kedaluwarsa. Klik hubungkan ulang Google Drive.",
      );
    }
    throw new Error(detail || `Gagal mengakses Google Drive (HTTP ${resp.status}).`);
  }

  return resp;
}

export async function findOrCreateDriveBackupFolder(accessToken: string): Promise<string> {
  const params = new URLSearchParams({
    q: `name = '${DRIVE_BACKUP_FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
    fields: "files(id,name)",
    spaces: "drive",
    pageSize: "5",
  });

  const listResp = await driveFetch(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
    accessToken,
  );
  const listData = (await listResp.json()) as { files?: Array<{ id: string; name: string }> };
  if (listData.files && listData.files.length > 0 && listData.files[0].id) {
    return listData.files[0].id;
  }

  const createResp = await driveFetch(
    "https://www.googleapis.com/drive/v3/files?fields=id,name",
    accessToken,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: DRIVE_BACKUP_FOLDER_NAME,
        mimeType: "application/vnd.google-apps.folder",
      }),
    },
  );
  const created = (await createResp.json()) as { id?: string };
  if (!created.id) {
    throw new Error("Gagal membuat folder cadangan di Google Drive.");
  }
  return created.id;
}

export async function findDriveBackupStatus(accessToken: string): Promise<DriveBackupStatus> {
  const folderId = await findOrCreateDriveBackupFolder(accessToken);
  const params = new URLSearchParams({
    q: `name = '${DRIVE_BACKUP_FILE_NAME}' and '${folderId}' in parents and trashed = false`,
    fields: "files(id,name,modifiedTime,webViewLink)",
    orderBy: "modifiedTime desc",
    spaces: "drive",
    pageSize: "5",
  });

  const resp = await driveFetch(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
    accessToken,
  );
  const data = (await resp.json()) as {
    files?: Array<{ id: string; name: string; modifiedTime?: string; webViewLink?: string }>;
  };

  const first = data.files?.[0];
  if (!first?.id) {
    return { folderId, file: null };
  }

  return {
    folderId,
    file: {
      id: first.id,
      name: first.name || DRIVE_BACKUP_FILE_NAME,
      modifiedTime: first.modifiedTime || null,
      webViewLink: first.webViewLink || null,
    },
  };
}

export async function createDriveBackupFile(
  accessToken: string,
  folderId: string,
  state: RdmAppState,
): Promise<DriveBackupFileInfo> {
  const boundary = `rdm_drive_boundary_${Date.now()}`;
  const metadata = {
    name: DRIVE_BACKUP_FILE_NAME,
    parents: [folderId],
    mimeType: "application/json",
  };
  const jsonContent = JSON.stringify(state, null, 2);

  const multipartBody = [
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    JSON.stringify(metadata),
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    jsonContent,
    `--${boundary}--`,
  ].join("\r\n");

  const resp = await driveFetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime,webViewLink",
    accessToken,
    {
      method: "POST",
      headers: {
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    },
  );
  const created = (await resp.json()) as {
    id: string;
    name?: string;
    modifiedTime?: string;
    webViewLink?: string;
  };
  return {
    id: created.id,
    name: created.name || DRIVE_BACKUP_FILE_NAME,
    modifiedTime: created.modifiedTime || new Date().toISOString(),
    webViewLink: created.webViewLink || null,
  };
}

export async function overwriteDriveBackupFile(
  accessToken: string,
  fileId: string,
  state: RdmAppState,
): Promise<DriveBackupFileInfo> {
  const resp = await driveFetch(
    `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(fileId)}?uploadType=media&fields=id,name,modifiedTime,webViewLink`,
    accessToken,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json; charset=UTF-8",
      },
      body: JSON.stringify(state, null, 2),
    },
  );
  const updated = (await resp.json()) as {
    id: string;
    name?: string;
    modifiedTime?: string;
    webViewLink?: string;
  };
  return {
    id: updated.id,
    name: updated.name || DRIVE_BACKUP_FILE_NAME,
    modifiedTime: updated.modifiedTime || new Date().toISOString(),
    webViewLink: updated.webViewLink || null,
  };
}

export async function downloadDriveBackupFile(
  accessToken: string,
  fileId: string,
): Promise<RdmAppState> {
  const resp = await driveFetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    accessToken,
  );
  const parsed = (await resp.json()) as Partial<RdmAppState>;
  if (!parsed || !Array.isArray(parsed.subjects) || typeof parsed.classStudents !== "object") {
    throw new Error("Format file cadangan JSON di Google Drive tidak valid.");
  }

  const normalized: RdmAppState = {
    schoolName: String(parsed.schoolName || "MAS Muhammadiyah Cikaramas"),
    academicYear: String(parsed.academicYear || "2025/2026"),
    semester: String(parsed.semester || "Genap"),
    titimangsa: String(parsed.titimangsa || ""),
    principalName: String(parsed.principalName || ""),
    principalNip: String(parsed.principalNip || ""),
    ...(typeof parsed.principalNipLabel === "string"
      ? { principalNipLabel: parsed.principalNipLabel }
      : {}),
    activeSubjectId: String(parsed.activeSubjectId || "fisika"),
    activeClassId: String(parsed.activeClassId || "X-1"),
    classes: Array.isArray(parsed.classes) ? parsed.classes : [],
    subjects: parsed.subjects,
    classStudents: parsed.classStudents || {},
    colWidths: parsed.colWidths && typeof parsed.colWidths === "object" ? parsed.colWidths : {},
    semesterArchives:
      parsed.semesterArchives && typeof parsed.semesterArchives === "object"
        ? parsed.semesterArchives
        : undefined,
  };
  seedInitialScoresIfEmpty(normalized);
  return normalized;
}
