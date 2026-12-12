import {
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithPopup,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AdminModal } from "./components/AdminModal";
import { AiTpGeneratorModal } from "./components/AiTpGeneratorModal";
import { AppHeader, type CloudSyncState } from "./components/AppHeader";
import { GasCloudModal } from "./components/GasCloudModal";
import { GradesTable } from "./components/GradesTable";
import { IntervalAndTpSection } from "./components/IntervalAndTpSection";
import {
  ColKatrolModal,
  CustomDialogModal,
  DistributionModal,
  ImportDataModal,
  PindahPerangkatModal,
  PrintPreviewModal,
  RdmTemplateFillModal,
  SemesterArchivesModal,
  StudentsModal,
} from "./components/RdmModals";
import { StatusBarZoom } from "./components/StatusBarZoom";
import { SubjectClassNav } from "./components/SubjectClassNav";
import {
  createDefaultClassSetting,
  loadInitialAppState,
  OFFLINE_STORAGE_KEY,
  seedInitialScoresIfEmpty,
} from "./data/initialState";
import {
  auth,
  clearDriveAccessToken,
  getDriveAccessToken,
  googleProvider,
  setDriveAccessToken,
} from "./firebase";
import {
  buildTeacherUsageSummary,
  checkIsAdmin,
  loadOrCreateCloudWorkbook,
  saveCloudWorkbook,
  subscribeCloudWorkbook,
  upsertTeacherUsage,
} from "./services/cloudSync";
import {
  createDriveBackupFile,
  downloadDriveBackupFile,
  DRIVE_BACKUP_FILE_NAME,
  DRIVE_BACKUP_FOLDER_NAME,
  DriveAuthExpiredError,
  findDriveBackupStatus,
  overwriteDriveBackupFile,
} from "./services/driveBackup";
import {
  loadGasCloud,
  loadGasCloudConfig,
  pingGasCloud,
  saveGasCloud,
  saveGasCloudConfig,
  type GasCloudConfig,
} from "./services/gasCloudSync";
import type {
  ClassSetting,
  ColumnKatrolConfig,
  CustomDialogOptions,
  RdmAppState,
  Student,
  StudentPromotionConfig,
} from "./types/rdm";
import {
  computeClassRows,
  getActiveClassId,
  getActiveClassSettings,
  getActiveSubject,
  getSubjectClasses,
  getSumatifColumnCount,
} from "./utils/calculations";
import {
  downloadDesktopInstallerHta,
  downloadImportTemplateCsv,
  downloadImportTemplateExcel,
  downloadInnoSetupExePackage,
  downloadOfflineHtml,
  downloadWordDocCurrentClass,
  exportBackupJson,
  exportExcelAllClasses,
  exportExcelClass,
  parseSpreadsheetRowsToClass,
} from "./utils/exportHelpers";

const MAX_UNDO_HISTORY = 60;

function stableStringify(val: unknown): string {
  if (val === null || typeof val !== "object") {
    return JSON.stringify(val);
  }
  if (Array.isArray(val)) {
    return `[${val.map((item) => stableStringify(item === undefined ? null : item)).join(",")}]`;
  }
  const entries = Object.entries(val as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(",")}}`;
}

export default function App() {
  const [appState, setAppState] = useState<RdmAppState>(() => loadInitialAppState());
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);
  const lastSnapshotRef = useRef<string>(JSON.stringify(appState));

  const [zoom, setZoom] = useState<number>(100);
  const faviconUrl = "/assets/aistudio/Gemini_Generated_Image_vwxpuzvwxpuzvwxp_61c8e3e0.png";
  const [selectionSummary, setSelectionSummary] = useState<string>("");
  const [aiMateriListText, setAiMateriListText] = useState<string>("");

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Firebase Auth & Cloud Sync state
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [cloudSyncState, setCloudSyncState] = useState<CloudSyncState>("idle");
  const [driveTokenReady, setDriveTokenReady] = useState(false);
  const [driveBackupBusy, setDriveBackupBusy] = useState(false);
  const [driveLastBackupAt, setDriveLastBackupAt] = useState<string | null>(null);
  const pendingInitialDriveBackupRef = useRef(false);
  const cloudReadyUidRef = useRef<string | null>(null);
  const lastCloudSnapRef = useRef<string>("");
  const lastCloudCanonicalRef = useRef<string>("");
  const cloudSaveTimerRef = useRef<number | null>(null);
  const cloudSavePendingRef = useRef<boolean>(false);
  const cloudSaveInFlightRef = useRef<boolean>(false);
  const usageSaveTimerRef = useRef<number | null>(null);
  const lastUsageKeyRef = useRef<string>("");
  const appStateRef = useRef<RdmAppState>(appState);
  appStateRef.current = appState;

  // Google Apps Script Cloud Sync state
  const [gasConfig, setGasConfig] = useState<GasCloudConfig | null>(() => loadGasCloudConfig());
  const [gasSyncState, setGasSyncState] = useState<CloudSyncState>(() => {
    const existing = loadGasCloudConfig();
    if (!existing) return "idle";
    return typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "synced";
  });
  const [gasBusy, setGasBusy] = useState(false);
  const gasSaveTimerRef = useRef<number | null>(null);
  const gasConfigRef = useRef<GasCloudConfig | null>(gasConfig);
  gasConfigRef.current = gasConfig;

  // Modals state
  const [colKatrolKey, setColKatrolKey] = useState<string | null>(null);
  const [distModalOpen, setDistModalOpen] = useState(false);
  const [studentsModalOpen, setStudentsModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [pindahModalOpen, setPindahModalOpen] = useState(false);
  const [rdmFillModalOpen, setRdmFillModalOpen] = useState(false);
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [gasModalOpen, setGasModalOpen] = useState(false);
  const [semesterArchivesModalOpen, setSemesterArchivesModalOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);

  // Promise-based custom dialog state
  const [customDialog, setCustomDialog] = useState<CustomDialogOptions | null>(null);
  const dialogResolverRef = useRef<((val: boolean | string | string[] | null) => void) | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 3000);
  }, []);

  const showCustomDialog = useCallback((opts: CustomDialogOptions) => {
    return new Promise<boolean | string | string[] | null>((resolve) => {
      dialogResolverRef.current = resolve;
      setCustomDialog(opts);
    });
  }, []);

  const handleResolveCustomDialog = useCallback((val: boolean | string | string[] | null) => {
    const resolver = dialogResolverRef.current;
    dialogResolverRef.current = null;
    setCustomDialog(null);
    if (resolver) resolver(val);
  }, []);

  useEffect(() => {
    const onOfflineReady = () => {
      showToast("Aplikasi tersimpan penuh — siap digunakan kapan saja secara offline.");
    };
    const onOffline = () => {
      if (authUser) setCloudSyncState("offline");
      if (gasConfigRef.current) setGasSyncState("offline");
      showToast("Koneksi terputus — aplikasi tetap aktif dalam mode offline & data tersimpan lokal.");
    };
    const onOnline = () => {
      if (authUser) setCloudSyncState("synced");
      if (gasConfigRef.current) setGasSyncState("synced");
      showToast("Terhubung kembali ke internet — fitur AI Online & sinkronisasi cloud siap.");
    };
    window.addEventListener("pwa-offline-ready", onOfflineReady);
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("pwa-offline-ready", onOfflineReady);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, [authUser, showToast]);

  const persistToBrowser = useCallback((stateToSave: RdmAppState, showBanner = false) => {
    try {
      localStorage.setItem(OFFLINE_STORAGE_KEY, JSON.stringify(stateToSave));
      if (showBanner) {
        showToast("Data & pengaturan tersimpan otomatis secara lokal.");
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [showToast]);

  const scheduleUsageSync = useCallback((user: User, nextState: RdmAppState, immediate = false) => {
    if (!user.emailVerified || !navigator.onLine) return;
    const summaryKey = JSON.stringify(buildTeacherUsageSummary(user, nextState));
    if (!immediate && summaryKey === lastUsageKeyRef.current) return;

    const runSync = async () => {
      try {
        await upsertTeacherUsage(user, nextState);
        lastUsageKeyRef.current = summaryKey;
      } catch {
        // Non-blocking usage logging
      }
    };

    if (immediate) {
      void runSync();
      return;
    }

    if (usageSaveTimerRef.current) {
      window.clearTimeout(usageSaveTimerRef.current);
    }
    usageSaveTimerRef.current = window.setTimeout(() => {
      void runSync();
    }, 3500);
  }, []);

  const scheduleCloudSave = useCallback((user: User, nextState: RdmAppState) => {
    if (cloudReadyUidRef.current !== user.uid) return;
    const serialized = JSON.stringify(nextState);
    if (serialized === lastCloudSnapRef.current) return;

    if (!navigator.onLine) {
      setCloudSyncState("offline");
    } else {
      setCloudSyncState("syncing");
    }

    if (cloudSaveTimerRef.current) {
      window.clearTimeout(cloudSaveTimerRef.current);
    }
    cloudSavePendingRef.current = true;

    cloudSaveTimerRef.current = window.setTimeout(async () => {
      cloudSavePendingRef.current = false;
      cloudSaveTimerRef.current = null;
      cloudSaveInFlightRef.current = true;
      try {
        await saveCloudWorkbook(user, nextState);
        lastCloudSnapRef.current = serialized;
        lastCloudCanonicalRef.current = stableStringify(nextState);
        if (!cloudSavePendingRef.current) {
          setCloudSyncState(navigator.onLine ? "synced" : "offline");
        }
        scheduleUsageSync(user, nextState, false);
      } catch {
        setCloudSyncState(navigator.onLine ? "error" : "offline");
      } finally {
        cloudSaveInFlightRef.current = false;
      }
    }, 1500);
  }, [scheduleUsageSync]);

  const scheduleGasSave = useCallback((cfg: GasCloudConfig, nextState: RdmAppState) => {
    if (!cfg.autoSync) return;
    if (!navigator.onLine) {
      setGasSyncState("offline");
      return;
    }
    setGasSyncState("syncing");
    if (gasSaveTimerRef.current) {
      window.clearTimeout(gasSaveTimerRef.current);
    }
    gasSaveTimerRef.current = window.setTimeout(async () => {
      try {
        const res = await saveGasCloud(cfg, nextState);
        const updatedCfg: GasCloudConfig = {
          ...cfg,
          lastSyncedAt: res.updatedAt || new Date().toISOString(),
        };
        setGasConfig(updatedCfg);
        saveGasCloudConfig(updatedCfg);
        setGasSyncState(navigator.onLine ? "synced" : "offline");
      } catch {
        setGasSyncState(navigator.onLine ? "error" : "offline");
      }
    }, 1800);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (!user) {
        clearDriveAccessToken();
        setDriveTokenReady(false);
        setDriveLastBackupAt(null);
        pendingInitialDriveBackupRef.current = false;
        cloudReadyUidRef.current = null;
        lastCloudSnapRef.current = "";
        lastCloudCanonicalRef.current = "";
        cloudSavePendingRef.current = false;
        cloudSaveInFlightRef.current = false;
        lastUsageKeyRef.current = "";
        setIsAdmin(false);
        setAdminModalOpen(false);
        setCloudSyncState("idle");
      }
    });
    return unsub;
  }, []);

  // Verify Admin role when signed in
  useEffect(() => {
    if (!authReady || !authUser) {
      setIsAdmin(false);
      return;
    }
    let cancelled = false;
    checkIsAdmin(authUser)
      .then((flag) => {
        if (!cancelled) setIsAdmin(flag);
      })
      .catch(() => {
        if (!cancelled) setIsAdmin(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, authUser]);

  // Load initial cloud workbook and subscribe for cross-device live updates when signed in
  const uid = authUser?.uid || null;
  useEffect(() => {
    if (!authReady || !authUser || !uid) return;

    let cancelled = false;
    let unsubSnapshot: (() => void) | null = null;

    (async () => {
      setCloudSyncState(navigator.onLine ? "syncing" : "offline");
      try {
        const { state: cloudState, createdNew } = await loadOrCreateCloudWorkbook(
          authUser,
          appStateRef.current,
        );
        if (cancelled) return;

        const snapStr = JSON.stringify(cloudState);
        cloudReadyUidRef.current = uid;
        lastCloudSnapRef.current = snapStr;
        lastCloudCanonicalRef.current = stableStringify(cloudState);

        if (!createdNew) {
          lastSnapshotRef.current = snapStr;
          setAppState(cloudState);
          persistToBrowser(cloudState, false);
          showToast("Data buku nilai dari akun Cloud berhasil dimuat.");
        } else {
          showToast("Akun Cloud terhubung — data lokal saat ini tersimpan ke Cloud.");
        }
        setCloudSyncState(navigator.onLine ? "synced" : "offline");
        const activeStateAfterLoad = createdNew ? appStateRef.current : cloudState;
        scheduleUsageSync(authUser, activeStateAfterLoad, true);
        if (pendingInitialDriveBackupRef.current && getDriveAccessToken()) {
          pendingInitialDriveBackupRef.current = false;
          void runDriveJsonBackupRef.current(activeStateAfterLoad, true);
        }

        unsubSnapshot = subscribeCloudWorkbook(
          authUser,
          (remoteState, fromCache) => {
            if (cloudSavePendingRef.current || cloudSaveInFlightRef.current) {
              return;
            }
            const remoteCanonical = stableStringify(remoteState);
            const localCanonical = stableStringify(appStateRef.current);
            if (
              remoteCanonical === localCanonical ||
              remoteCanonical === lastCloudCanonicalRef.current
            ) {
              if (!fromCache && navigator.onLine) setCloudSyncState("synced");
              return;
            }
            const remoteSnap = JSON.stringify(remoteState);
            lastCloudSnapRef.current = remoteSnap;
            lastCloudCanonicalRef.current = remoteCanonical;
            lastSnapshotRef.current = remoteSnap;
            setAppState(remoteState);
            persistToBrowser(remoteState, false);
            setCloudSyncState(navigator.onLine ? "synced" : "offline");
            if (!fromCache) {
              showToast("Pembaruan nilai dari perangkat lain disinkronkan.");
            }
          },
          () => {
            setCloudSyncState(navigator.onLine ? "error" : "offline");
          },
        );
      } catch (err) {
        if (!cancelled) {
          setCloudSyncState(navigator.onLine ? "error" : "offline");
          const msg = err instanceof Error ? err.message : String(err);
          if (!msg.includes("offline")) {
            showToast("Mode offline aktif — perubahan tetap tersimpan lokal.");
          }
        }
      }
    })();

    return () => {
      cancelled = true;
      if (cloudSaveTimerRef.current) {
        window.clearTimeout(cloudSaveTimerRef.current);
        cloudSaveTimerRef.current = null;
      }
      cloudSavePendingRef.current = false;
      if (usageSaveTimerRef.current) {
        window.clearTimeout(usageSaveTimerRef.current);
      }
      if (unsubSnapshot) unsubSnapshot();
    };
  }, [authReady, authUser, uid, persistToBrowser, scheduleUsageSync, showToast]);

  const signInBusyRef = useRef(false);

  const requestDrivePermissionPopup = useCallback(async (): Promise<string | null> => {
    const existing = getDriveAccessToken();
    if (existing) {
      setDriveTokenReady(true);
      return existing;
    }
    if (!navigator.onLine) {
      showToast("Akses Google Drive memerlukan koneksi internet.");
      return null;
    }
    if (signInBusyRef.current) return null;
    signInBusyRef.current = true;
    try {
      const result = auth.currentUser
        ? await reauthenticateWithPopup(auth.currentUser, googleProvider)
        : await signInWithPopup(auth, googleProvider);
      const cred = GoogleAuthProvider.credentialFromResult(result);
      const token = cred?.accessToken || null;
      setDriveAccessToken(token);
      setDriveTokenReady(Boolean(token));
      if (!token) {
        showToast("Izin Google Drive belum dicentang saat login. Silakan centang akses Google Drive.");
      }
      return token;
    } catch (err) {
      const code = (err as { code?: string })?.code || "";
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        showToast("Otorisasi Google Drive dibatalkan sebelum selesai.");
        return null;
      }
      if (code === "auth/popup-blocked") {
        showToast("Popup otorisasi diblokir browser. Izinkan popup lalu coba lagi.");
        return null;
      }
      console.error("Google Drive auth error:", code, err);
      showToast("Gagal menghubungkan izin Google Drive.");
      return null;
    } finally {
      signInBusyRef.current = false;
    }
  }, [showToast]);

  const runDriveJsonBackup = useCallback(
    async (targetState: RdmAppState, initialAuto = false) => {
      if (!navigator.onLine) {
        if (!initialAuto) showToast("Menyimpan cadangan ke Google Drive memerlukan koneksi internet.");
        return;
      }
      const accessToken = initialAuto ? getDriveAccessToken() : await requestDrivePermissionPopup();
      if (!accessToken) return;

      setDriveBackupBusy(true);
      try {
        const status = await findDriveBackupStatus(accessToken);
        if (!status.file) {
          const created = await createDriveBackupFile(accessToken, status.folderId, targetState);
          setDriveLastBackupAt(created.modifiedTime || new Date().toISOString());
          showToast(
            `✔ File cadangan "${DRIVE_BACKUP_FILE_NAME}" otomatis dibuat di Google Drive pribadi Anda!`,
          );
          return;
        }

        const updatedLabel = status.file.modifiedTime
          ? ` (terakhir diperbarui ${new Date(status.file.modifiedTime).toLocaleString("id-ID", {
              dateStyle: "medium",
              timeStyle: "short",
            })})`
          : "";

        const ok = await showCustomDialog({
          title: "File Cadangan Ditemukan di Google Drive",
          message:
            `File "${DRIVE_BACKUP_FILE_NAME}" sudah ada di folder "${DRIVE_BACKUP_FOLDER_NAME}" Google Drive Anda${updatedLabel}.\n\n` +
            `Apakah Anda ingin memperbarui isi file cadangan di Google Drive dengan data nilai saat ini?`,
          confirmText: "Ya, Perbarui File Drive",
        });

        if (!ok) {
          setDriveLastBackupAt(status.file.modifiedTime);
          if (!initialAuto) showToast("Pembaruan file Google Drive dibatalkan.");
          return;
        }

        const updated = await overwriteDriveBackupFile(accessToken, status.file.id, targetState);
        setDriveLastBackupAt(updated.modifiedTime || new Date().toISOString());
        showToast(`✔ File cadangan "${DRIVE_BACKUP_FILE_NAME}" di Google Drive berhasil diperbarui!`);
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          setDriveTokenReady(false);
          showToast(err.message);
        } else {
          showToast(err instanceof Error ? err.message : "Gagal mencadangkan ke Google Drive.");
        }
      } finally {
        setDriveBackupBusy(false);
      }
    },
    [requestDrivePermissionPopup, showCustomDialog, showToast],
  );

  const runDriveJsonBackupRef = useRef(runDriveJsonBackup);
  runDriveJsonBackupRef.current = runDriveJsonBackup;

  const handleLoadFromPersonalDrive = useCallback(async () => {
    if (!navigator.onLine) {
      showToast("Memuat cadangan dari Google Drive memerlukan koneksi internet.");
      return;
    }
    const accessToken = await requestDrivePermissionPopup();
    if (!accessToken) return;

    setDriveBackupBusy(true);
    try {
      const status = await findDriveBackupStatus(accessToken);
      if (!status.file) {
        showToast(
          `Belum ada file "${DRIVE_BACKUP_FILE_NAME}" di folder "${DRIVE_BACKUP_FOLDER_NAME}" Google Drive Anda.`,
        );
        return;
      }

      const updatedLabel = status.file.modifiedTime
        ? ` (${new Date(status.file.modifiedTime).toLocaleString("id-ID", {
            dateStyle: "medium",
            timeStyle: "short",
          })})`
        : "";

      const ok = await showCustomDialog({
        title: "Muat Cadangan JSON dari Google Drive?",
        message:
          `Data nilai saat ini akan diganti dengan isi file "${DRIVE_BACKUP_FILE_NAME}" dari Google Drive Anda${updatedLabel}. Lanjutkan?`,
        confirmText: "Ya, Muat Data Drive",
      });
      if (!ok) return;

      const loadedState = await downloadDriveBackupFile(accessToken, status.file.id);
      const prevSnap = lastSnapshotRef.current;
      const nextSnap = JSON.stringify(loadedState);
      setUndoStack((u) => [...u.slice(-MAX_UNDO_HISTORY + 1), prevSnap]);
      setRedoStack([]);
      lastSnapshotRef.current = nextSnap;
      setAppState(loadedState);
      persistToBrowser(loadedState, false);
      setDriveLastBackupAt(status.file.modifiedTime);
      if (authUser) {
        scheduleCloudSave(authUser, loadedState);
      }
      showToast("✔ Data cadangan JSON berhasil dimuat dari Google Drive pribadi Anda!");
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        setDriveTokenReady(false);
        showToast(err.message);
      } else {
        showToast(err instanceof Error ? err.message : "Gagal memuat data dari Google Drive.");
      }
    } finally {
      setDriveBackupBusy(false);
    }
  }, [authUser, persistToBrowser, requestDrivePermissionPopup, scheduleCloudSave, showCustomDialog, showToast]);

  const handleSignInGoogle = useCallback(async () => {
    if (!navigator.onLine) {
      showToast("Login Google memerlukan koneksi internet. Anda tetap bisa bekerja secara offline.");
      return;
    }
    if (signInBusyRef.current) return;
    signInBusyRef.current = true;
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const cred = GoogleAuthProvider.credentialFromResult(result);
      const accessToken = cred?.accessToken || null;
      setDriveAccessToken(accessToken);
      setDriveTokenReady(Boolean(accessToken));
      if (accessToken) {
        pendingInitialDriveBackupRef.current = true;
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || "";
      const message = (err as { message?: string })?.message || "";

      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        showToast("Jendela login Google ditutup sebelum selesai. Klik Masuk Cloud untuk mencoba lagi.");
        return;
      }
      if (code === "auth/popup-blocked") {
        showToast("Popup login diblokir browser. Izinkan popup lalu coba lagi.");
        return;
      }

      console.error("Google Sign-In error:", code, message, err);

      if (code === "auth/unauthorized-domain") {
        const host = window.location.hostname || "domain ini";
        await showCustomDialog({
          title: "Domain Belum Diizinkan di Firebase",
          message:
            `Login Google ditolak karena domain "${host}" belum terdaftar di Firebase Authentication.\n\n` +
            `Cara memperbaiki:\n` +
            `1. Buka Firebase Console → pilih project Anda\n` +
            `2. Masuk ke menu Authentication → Settings → Authorized domains\n` +
            `3. Klik Add domain lalu tambahkan: ${host}`,
          confirmText: "Mengerti",
        });
        return;
      }
      if (code === "auth/operation-not-allowed") {
        showToast("Provider Login Google belum diaktifkan di Firebase Console.");
        return;
      }
      if (code === "auth/network-request-failed") {
        showToast("Koneksi jaringan ke server Google gagal. Pastikan koneksi stabil.");
        return;
      }
      showToast(`Gagal masuk dengan Google${code ? ` (${code})` : ""}.`);
    } finally {
      signInBusyRef.current = false;
    }
  }, [showCustomDialog, showToast]);

  const handleSignOut = useCallback(async () => {
    try {
      if (cloudSaveTimerRef.current) {
        window.clearTimeout(cloudSaveTimerRef.current);
        cloudSaveTimerRef.current = null;
      }
      cloudSavePendingRef.current = false;
      clearDriveAccessToken();
      setDriveTokenReady(false);
      setDriveLastBackupAt(null);
      pendingInitialDriveBackupRef.current = false;
      await signOut(auth);
      showToast("Berhasil keluar akun. Data lokal di perangkat tetap aman.");
    } catch {
      showToast("Gagal keluar akun.");
    }
  }, [showToast]);

  const handleForceSyncCloud = useCallback(async () => {
    if (!authUser) return;
    if (!navigator.onLine) {
      setCloudSyncState("offline");
      showToast("Perangkat sedang offline — data disimpan lokal & akan tersinkron saat online.");
      return;
    }
    setCloudSyncState("syncing");
    try {
      await saveCloudWorkbook(authUser, appStateRef.current);
      cloudReadyUidRef.current = authUser.uid;
      lastCloudSnapRef.current = JSON.stringify(appStateRef.current);
      lastCloudCanonicalRef.current = stableStringify(appStateRef.current);
      scheduleUsageSync(authUser, appStateRef.current, true);
      setCloudSyncState("synced");
      showToast("Seluruh data berhasil disinkronkan ke Cloud.");
    } catch {
      setCloudSyncState("error");
      showToast("Gagal menyinkronkan ke Cloud.");
    }
  }, [authUser, scheduleUsageSync, showToast]);

  const handleConnectGasCloud = useCallback(
    async (nextCfg: GasCloudConfig) => {
      if (!navigator.onLine) {
        showToast("Menghubungkan Google Apps Script memerlukan koneksi internet.");
        return;
      }
      setGasBusy(true);
      setGasSyncState("syncing");
      try {
        const ping = await pingGasCloud(nextCfg);
        let finalCfg: GasCloudConfig = { ...nextCfg };

        if (ping.fileExists) {
          const updatedInfo = ping.updatedAt
            ? ` (terakhir diperbarui ${new Date(ping.updatedAt).toLocaleString("id-ID", {
                dateStyle: "medium",
                timeStyle: "short",
              })})`
            : "";
          const shouldLoad = await showCustomDialog({
            title: "File Cadangan Ditemukan di Google Drive",
            message:
              `Koneksi ke Google Apps Script berhasil! File "rdm_nilai_cloud.json" sudah ada di Google Drive Anda${updatedInfo}.\n\n` +
              `Pilih "Muat dari Drive" untuk memakai data dari Google Drive, atau "Batal" untuk menyimpan data lokal saat ini ke Drive.`,
            confirmText: "Muat dari Drive",
          });

          if (shouldLoad) {
            const loaded = await loadGasCloud(nextCfg);
            if (loaded.found && loaded.state) {
              const snapStr = JSON.stringify(loaded.state);
              lastSnapshotRef.current = snapStr;
              setAppState(loaded.state);
              persistToBrowser(loaded.state, false);
              finalCfg.lastSyncedAt = loaded.updatedAt || new Date().toISOString();
              showToast("Berhasil terhubung & data dari Google Drive dimuat!");
            }
          } else {
            const saved = await saveGasCloud(nextCfg, appStateRef.current);
            finalCfg.lastSyncedAt = saved.updatedAt || new Date().toISOString();
            showToast("Berhasil terhubung & data lokal disimpan ke Google Drive!");
          }
        } else {
          const saved = await saveGasCloud(nextCfg, appStateRef.current);
          finalCfg.lastSyncedAt = saved.updatedAt || new Date().toISOString();
          showToast("Google Apps Script terhubung & data nilai tersimpan ke Google Drive!");
        }

        setGasConfig(finalCfg);
        saveGasCloudConfig(finalCfg);
        setGasSyncState("synced");
        setGasModalOpen(false);
      } catch (err) {
        setGasSyncState("error");
        const msg = err instanceof Error ? err.message : "Gagal terhubung ke Google Apps Script.";
        showToast(msg);
      } finally {
        setGasBusy(false);
      }
    },
    [persistToBrowser, showCustomDialog, showToast],
  );

  const handleForceSyncGas = useCallback(async () => {
    const cfg = gasConfigRef.current;
    if (!cfg) {
      setGasModalOpen(true);
      return;
    }
    if (!navigator.onLine) {
      setGasSyncState("offline");
      showToast("Perangkat sedang offline — data disimpan lokal.");
      return;
    }
    setGasBusy(true);
    setGasSyncState("syncing");
    try {
      const res = await saveGasCloud(cfg, appStateRef.current);
      const updatedCfg: GasCloudConfig = {
        ...cfg,
        lastSyncedAt: res.updatedAt || new Date().toISOString(),
      };
      setGasConfig(updatedCfg);
      saveGasCloudConfig(updatedCfg);
      setGasSyncState("synced");
      showToast("Data berhasil disimpan ke Google Drive!");
    } catch (err) {
      setGasSyncState("error");
      showToast(err instanceof Error ? err.message : "Gagal menyimpan ke Google Drive.");
    } finally {
      setGasBusy(false);
    }
  }, [showToast]);

  const handleDownloadGasCloud = useCallback(async () => {
    const cfg = gasConfigRef.current;
    if (!cfg) {
      setGasModalOpen(true);
      return;
    }
    if (!navigator.onLine) {
      showToast("Memuat data dari Google Drive memerlukan koneksi internet.");
      return;
    }
    setGasBusy(true);
    setGasSyncState("syncing");
    try {
      const loaded = await loadGasCloud(cfg);
      if (!loaded.found || !loaded.state) {
        setGasSyncState("synced");
        showToast("Belum ada file cadangan di Google Drive. Simpan data terlebih dahulu.");
        return;
      }
      const ok = await showCustomDialog({
        title: "Muat Data dari Google Drive?",
        message:
          "Seluruh data nilai di perangkat saat ini akan diganti dengan cadangan terbaru dari Google Drive. Lanjutkan?",
        confirmText: "Ya, Muat Data",
      });
      if (!ok) {
        setGasSyncState("synced");
        return;
      }
      const prevSnap = lastSnapshotRef.current;
      const nextSnap = JSON.stringify(loaded.state);
      setUndoStack((u) => [...u.slice(-MAX_UNDO_HISTORY + 1), prevSnap]);
      setRedoStack([]);
      lastSnapshotRef.current = nextSnap;
      setAppState(loaded.state);
      persistToBrowser(loaded.state, false);

      const updatedCfg: GasCloudConfig = {
        ...cfg,
        lastSyncedAt: loaded.updatedAt || new Date().toISOString(),
      };
      setGasConfig(updatedCfg);
      saveGasCloudConfig(updatedCfg);
      setGasSyncState("synced");
      setGasModalOpen(false);
      showToast("Data nilai berhasil dimuat dari Google Drive!");
    } catch (err) {
      setGasSyncState("error");
      showToast(err instanceof Error ? err.message : "Gagal memuat data dari Google Drive.");
    } finally {
      setGasBusy(false);
    }
  }, [persistToBrowser, showCustomDialog, showToast]);

  const handleUpdateGasAutoSync = useCallback((autoSync: boolean) => {
    setGasConfig((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, autoSync };
      saveGasCloudConfig(updated);
      return updated;
    });
  }, []);

  const handleDisconnectGas = useCallback(() => {
    if (gasSaveTimerRef.current) {
      window.clearTimeout(gasSaveTimerRef.current);
    }
    saveGasCloudConfig(null);
    setGasConfig(null);
    setGasSyncState("idle");
    setGasModalOpen(false);
    showToast("Koneksi Google Apps Script diputus. Data lokal tetap aman.");
  }, [showToast]);

  const mutateAppState = useCallback(
    (
      updater: (draft: RdmAppState) => void,
      options?: { recordUndo?: boolean; showSaveToast?: boolean },
    ) => {
      const recordUndo = options?.recordUndo ?? true;
      setAppState((prev) => {
        const draft: RdmAppState = JSON.parse(JSON.stringify(prev));
        updater(draft);
        const nextSnap = JSON.stringify(draft);
        if (recordUndo && nextSnap !== lastSnapshotRef.current) {
          const prevSnap = lastSnapshotRef.current;
          setUndoStack((u) => {
            const next = [...u, prevSnap];
            return next.length > MAX_UNDO_HISTORY ? next.slice(next.length - MAX_UNDO_HISTORY) : next;
          });
          setRedoStack([]);
        }
        lastSnapshotRef.current = nextSnap;
        persistToBrowser(draft, Boolean(options?.showSaveToast));
        if (authUser) {
          scheduleCloudSave(authUser, draft);
        } else if (gasConfigRef.current) {
          scheduleGasSave(gasConfigRef.current, draft);
        }
        return draft;
      });
    },
    [authUser, persistToBrowser, scheduleCloudSave, scheduleGasSave],
  );

  const handleUndo = useCallback(() => {
    setUndoStack((prevUndo) => {
      if (prevUndo.length === 0) return prevUndo;
      const targetSnap = prevUndo[prevUndo.length - 1];
      const currentSnap = lastSnapshotRef.current;
      setRedoStack((prevRedo) => [...prevRedo, currentSnap]);
      lastSnapshotRef.current = targetSnap;
      const parsed: RdmAppState = JSON.parse(targetSnap);
      setAppState(parsed);
      persistToBrowser(parsed, false);
      if (authUser) {
        scheduleCloudSave(authUser, parsed);
      } else if (gasConfigRef.current) {
        scheduleGasSave(gasConfigRef.current, parsed);
      }
      showToast("Perubahan dibatalkan (Undo).");
      return prevUndo.slice(0, -1);
    });
  }, [authUser, persistToBrowser, scheduleCloudSave, scheduleGasSave, showToast]);

  const handleRedo = useCallback(() => {
    setRedoStack((prevRedo) => {
      if (prevRedo.length === 0) return prevRedo;
      const targetSnap = prevRedo[prevRedo.length - 1];
      const currentSnap = lastSnapshotRef.current;
      setUndoStack((prevUndo) => [...prevUndo, currentSnap]);
      lastSnapshotRef.current = targetSnap;
      const parsed: RdmAppState = JSON.parse(targetSnap);
      setAppState(parsed);
      persistToBrowser(parsed, false);
      if (authUser) {
        scheduleCloudSave(authUser, parsed);
      } else if (gasConfigRef.current) {
        scheduleGasSave(gasConfigRef.current, parsed);
      }
      showToast("Perubahan diulangi (Redo).");
      return prevRedo.slice(0, -1);
    });
  }, [authUser, persistToBrowser, scheduleCloudSave, scheduleGasSave, showToast]);

  const anyModalOpen = Boolean(
    colKatrolKey ||
      distModalOpen ||
      studentsModalOpen ||
      importModalOpen ||
      pindahModalOpen ||
      rdmFillModalOpen ||
      printModalOpen ||
      aiModalOpen ||
      gasModalOpen ||
      semesterArchivesModalOpen ||
      adminModalOpen ||
      customDialog,
  );

  // Global keyboard shortcuts (Ctrl+Z / Ctrl+Y) & Ctrl+Wheel Zoom
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (anyModalOpen) return;
      const activeEl = document.activeElement as HTMLElement | null;
      const isTextEdit =
        activeEl &&
        ((activeEl.tagName === "INPUT" && (activeEl as HTMLInputElement).type === "text") ||
          activeEl.tagName === "TEXTAREA");

      if (!isTextEdit && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if (!isTextEdit && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) {
        e.preventDefault();
        setZoom((z) => Math.max(30, Math.min(160, z + (e.deltaY < 0 ? 5 : -5))));
      }
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("wheel", onWheel);
    };
  }, [anyModalOpen, handleRedo, handleUndo]);

  const activeSubject = useMemo(() => getActiveSubject(appState), [appState]);
  const subjectClasses = useMemo(
    () => getSubjectClasses(appState, activeSubject),
    [appState, activeSubject],
  );
  const activeClassId = useMemo(
    () => getActiveClassId(appState, activeSubject),
    [appState, activeSubject],
  );
  const classSettings = useMemo(
    () => getActiveClassSettings(activeSubject, activeClassId),
    [activeSubject, activeClassId],
  );
  const computedRows = useMemo(
    () => computeClassRows(appState, activeSubject, activeClassId),
    [appState, activeSubject, activeClassId],
  );
  const activeStudents = appState.classStudents[activeClassId] || [];

  // Navigation & Settings handlers
  const handleSelectSubject = (id: string) => {
    mutateAppState((draft) => {
      draft.activeSubjectId = id;
    }, { recordUndo: false });
  };

  const handleSelectClass = (id: string) => {
    mutateAppState((draft) => {
      draft.activeClassId = id;
    }, { recordUndo: false });
  };

  const handleAddSubject = async () => {
    const res = await showCustomDialog({
      title: "Tambah Mata Pelajaran Baru",
      message: "Masukkan nama mata pelajaran baru:",
      showInput: true,
      placeholder: "Contoh: Matematika / Biologi / Bahasa Arab",
      confirmText: "Tambah Mapel",
    });
    if (typeof res !== "string" || !res.trim()) return;
    const id = "subj_" + Date.now();
    mutateAppState(
      (draft) => {
        draft.subjects.push({
          id,
          name: res.trim(),
          teacherName: "Guru " + res.trim(),
          classSettings: {},
          scoresByClass: {},
        });
        seedInitialScoresIfEmpty(draft);
        draft.activeSubjectId = id;
      },
      { recordUndo: true, showSaveToast: true },
    );
  };

  const handleDeleteSubject = async (targetSubjId: string) => {
    if (appState.subjects.length <= 1) {
      showToast("Minimal harus tersedia 1 mata pelajaran aktif.");
      return;
    }
    const subjObj = appState.subjects.find((s) => s.id === targetSubjId);
    if (!subjObj) return;

    const ok = await showCustomDialog({
      title: `Hapus Mata Pelajaran ${subjObj.name}?`,
      message: `Mata pelajaran "${subjObj.name}" beserta seluruh nilai, katrol, dan deskripsi TP di semua kelas akan dihapus.\n\n(Anda tetap bisa menekan Ctrl+Z / Undo jika tidak sengaja).`,
      confirmText: "Ya, Hapus Mapel",
    });
    if (!ok) return;

    mutateAppState((draft) => {
      draft.subjects = draft.subjects.filter((s) => s.id !== targetSubjId);
      if (draft.activeSubjectId === targetSubjId && draft.subjects.length > 0) {
        draft.activeSubjectId = draft.subjects[0].id;
      }
    });
    showToast(`Mata pelajaran ${subjObj.name} berhasil dihapus.`);
  };

  const handleAddClass = async () => {
    const res = await showCustomDialog({
      title: `Tambah Kelas Baru (${activeSubject.name})`,
      message: `Masukkan nama kelas baru untuk mata pelajaran ${activeSubject.name} (contoh: XII-3 atau X-4):`,
      showInput: true,
      placeholder: "XII-3",
      confirmText: "Tambah Kelas",
    });
    if (typeof res !== "string" || !res.trim()) return;
    const clean = res.trim().toUpperCase();
    if (subjectClasses.some((c) => c.id === clean)) {
      showToast(`Kelas ${clean} sudah ada pada mapel ${activeSubject.name}.`);
      return;
    }

    mutateAppState(
      (draft) => {
        const subj = getActiveSubject(draft);
        const clsList = getSubjectClasses(draft, subj);
        clsList.push({ id: clean, name: clean });
        if (!draft.classes.some((c) => c.id === clean)) {
          draft.classes.push({ id: clean, name: clean });
        }
        if (!draft.classStudents[clean] || draft.classStudents[clean].length === 0) {
          draft.classStudents[clean] = [{ id: `${clean}_s_1`, name: `SISWA 1 (${clean})` }];
        }
        seedInitialScoresIfEmpty(draft);
        draft.activeClassId = clean;
      },
      { recordUndo: true, showSaveToast: true },
    );
  };

  const handleDeleteClass = async (targetClassId: string) => {
    if (subjectClasses.length <= 1) {
      showToast(`Minimal harus tersedia 1 kelas aktif pada mapel ${activeSubject.name}.`);
      return;
    }
    const clsObj = subjectClasses.find((c) => c.id === targetClassId);
    if (!clsObj) return;
    const studentCount = (appState.classStudents[targetClassId] || []).length;
    const ok = await showCustomDialog({
      title: `Hapus Kelas ${clsObj.name} dari ${activeSubject.name}?`,
      message: `Kelas "${clsObj.name}" (${studentCount} siswa) beserta nilai dan TP-nya hanya akan dihapus dari mata pelajaran ${activeSubject.name}. Mata pelajaran lain tidak terpengaruh.\n\n(Anda tetap bisa menekan Ctrl+Z / Undo jika tidak sengaja).`,
      confirmText: "Ya, Hapus Kelas",
    });
    if (!ok) return;

    mutateAppState((draft) => {
      const subj = getActiveSubject(draft);
      subj.classes = getSubjectClasses(draft, subj).filter((c) => c.id !== targetClassId);
      if (subj.classSettings) delete subj.classSettings[targetClassId];
      if (subj.scoresByClass) delete subj.scoresByClass[targetClassId];

      const stillUsed = draft.subjects.some(
        (s) => Array.isArray(s.classes) && s.classes.some((c) => c.id === targetClassId),
      );
      if (!stillUsed) {
        draft.classes = draft.classes.filter((c) => c.id !== targetClassId);
        delete draft.classStudents[targetClassId];
      }

      if (draft.activeClassId === targetClassId && subj.classes.length > 0) {
        draft.activeClassId = subj.classes[0].id;
      }
    });
    showToast(`Kelas ${clsObj.name} dihapus dari mapel ${activeSubject.name}.`);
  };

  const handleUpdateMetaField = (field: keyof RdmAppState, value: string) => {
    if (field === "academicYear") {
      const currentState = appStateRef.current;
      const archives = Object.values(currentState.semesterArchives || {});
      if (archives.length > 0) {
        const targetYear = value.trim();
        if (targetYear === (currentState.academicYear || "").trim()) return;

        const matchingArchives = archives.filter(
          (arc) => (arc.academicYear || "").trim() === targetYear,
        );
        if (matchingArchives.length > 0) {
          const exactMatch = matchingArchives.find((arc) => arc.semester === currentState.semester);
          const targetArc = exactMatch || matchingArchives[0];
          handleLoadArchive(targetArc.id);
          showToast(`Otomatis memuat arsip: TP ${targetArc.academicYear} – Smt ${targetArc.semester}`);
        } else {
          showToast(`Belum ada arsip untuk TP ${targetYear}. Buat semester baru via menu "Arsip Smt".`);
        }
        return;
      }
    }

    if (field === "semester") {
      const currentState = appStateRef.current;
      const archives = Object.values(currentState.semesterArchives || {});
      if (archives.length > 0) {
        const targetYear = currentState.academicYear || "2025/2026";
        const targetSmt = value;

        const yrSlug = targetYear.replace(/[^a-zA-Z0-9]/g, "_");
        const smtSlug = targetSmt.toLowerCase();
        const targetArcId = `tp_${yrSlug}_${smtSlug}`;

        if (currentState.semesterArchives?.[targetArcId]) {
          handleLoadArchive(targetArcId);
          showToast(`Otomatis memuat arsip: TP ${targetYear} – Smt ${targetSmt}`);
        } else {
          showToast(`Belum ada arsip untuk TP ${targetYear} – Smt ${targetSmt}. Buat semester baru via menu "Arsip Smt".`);
          return;
        }
        return;
      }
    }

    mutateAppState((draft) => {
      (draft as unknown as Record<string, unknown>)[field] = value;
    });
  };

  const handleUpdateSubjectMetaField = (
    field: "teacherName" | "teacherNip" | "teacherNipLabel",
    value: string,
  ) => {
    mutateAppState((draft) => {
      const subj = getActiveSubject(draft);
      subj[field] = value;
    });
  };

  const handleUpdateClassSetting = (
    field: "kktp" | "bobotSumatif" | "bobotSas" | "katrolMode" | "katrolMin" | "katrolMax" | "noDropSmtLalu",
    value: string | number | boolean,
  ) => {
    mutateAppState((draft) => {
      const subj = getActiveSubject(draft);
      const clsId = getActiveClassId(draft, subj);
      const cs = getActiveClassSettings(subj, clsId);

      if (field === "bobotSumatif") {
        const v = Math.max(0, Math.min(100, Number(value) || 0));
        cs.bobotSumatif = v;
        cs.bobotSas = 100 - v;
      } else if (field === "bobotSas") {
        const v = Math.max(0, Math.min(100, Number(value) || 0));
        cs.bobotSas = v;
        cs.bobotSumatif = 100 - v;
      } else if (field === "noDropSmtLalu") {
        cs.noDropSmtLalu = Boolean(value);
      } else if (field === "kktp" || field === "katrolMin" || field === "katrolMax") {
        cs[field] = Number(value);
      } else if (field === "katrolMode") {
        cs.katrolMode = value as ClassSetting["katrolMode"];
      }
    });
  };

  const handleResetClassKatrol = () => {
    mutateAppState((draft) => {
      const subj = getActiveSubject(draft);
      const clsId = getActiveClassId(draft, subj);
      const cs = getActiveClassSettings(subj, clsId);
      cs.katrolMode = "none";
      cs.noDropSmtLalu = false;
      cs.colKatrol = {};
    });
    showToast(`Katrol kelas ${activeClassId} direset ke nilai murni.`);
  };

  const handleCopyClassSettings = async () => {
    const otherClasses = subjectClasses.filter((c) => c.id !== activeClassId);
    if (otherClasses.length === 0) {
      showToast("Tidak ada kelas lain pada mapel ini.");
      return;
    }
    const sourceGrade = activeClassId.split("-")[0].trim().toUpperCase();
    const picked = await showCustomDialog({
      title: `Salin Pengaturan Kelas ${activeClassId} ke Kelas Lain`,
      message: `Pilih kelas tujuan pada mapel ${activeSubject.name} untuk menerima pengaturan KKTP, Bobot & Metode Katrol (kelas setingkat otomatis dicentang):`,
      classOptions: otherClasses.map((c) => ({
        id: c.id,
        name: c.name,
        checked: c.id.split("-")[0].trim().toUpperCase() === sourceGrade,
      })),
      confirmText: "Salin ke Kelas Terpilih",
    });
    if (!Array.isArray(picked) || picked.length === 0) return;

    mutateAppState(
      (draft) => {
        const subj = getActiveSubject(draft);
        const clsId = getActiveClassId(draft, subj);
        const cs = getActiveClassSettings(subj, clsId);
        picked.forEach((targetId) => {
          const prevTps = getActiveClassSettings(subj, targetId).tps;
          subj.classSettings[targetId] = JSON.parse(JSON.stringify(cs));
          subj.classSettings[targetId].tps = prevTps;
        });
      },
      { recordUndo: true, showSaveToast: true },
    );
    showToast(`Pengaturan kelas ${activeClassId} berhasil disalin ke ${picked.join(", ")}.`);
  };

  const handleCopyTpsToOtherClasses = async () => {
    const otherClasses = subjectClasses.filter((c) => c.id !== activeClassId);
    if (otherClasses.length === 0) {
      showToast("Tidak ada kelas lain pada mapel ini.");
      return;
    }
    const sourceGrade = activeClassId.split("-")[0].trim().toUpperCase();
    const picked = await showCustomDialog({
      title: `Salin Deskripsi TP Kelas ${activeClassId} ke Kelas Lain`,
      message: `Centang kelas tujuan pada mapel ${activeSubject.name} yang ingin disamakan deskripsi TP-nya (kelas tingkat lain tidak dicentang otomatis agar tetap aman):`,
      classOptions: otherClasses.map((c) => ({
        id: c.id,
        name: c.name,
        checked: c.id.split("-")[0].trim().toUpperCase() === sourceGrade,
      })),
      confirmText: "Salin TP ke Kelas Terpilih",
    });
    if (!Array.isArray(picked) || picked.length === 0) return;

    mutateAppState(
      (draft) => {
        const subj = getActiveSubject(draft);
        const clsId = getActiveClassId(draft, subj);
        const cs = getActiveClassSettings(subj, clsId);
        picked.forEach((targetId) => {
          const targetCs = getActiveClassSettings(subj, targetId);
          targetCs.tps = [...cs.tps];
        });
      },
      { recordUndo: true, showSaveToast: true },
    );
    showToast(`Deskripsi TP kelas ${activeClassId} berhasil disalin ke ${picked.join(", ")}.`);
  };

  // Table mutations
  const handleAddSumatifColumn = () => {
    const nextNum = getSumatifColumnCount(activeSubject, activeClassId) + 1;
    mutateAppState((draft) => {
      const subj = getActiveSubject(draft);
      const clsId = getActiveClassId(draft, subj);
      const cs = getActiveClassSettings(subj, clsId);
      const students = draft.classStudents[clsId] || [];
      const nextIdx = getSumatifColumnCount(subj, clsId);

      if (!subj.scoresByClass[clsId]) subj.scoresByClass[clsId] = {};
      students.forEach((st) => {
        if (!subj.scoresByClass[clsId][st.id]) {
          subj.scoresByClass[clsId][st.id] = { s: [], sas: null, smtLalu: null };
        }
        const arr = subj.scoresByClass[clsId][st.id].s;
        while (arr.length <= nextIdx) arr.push(null);
      });
      while (cs.tps.length <= nextIdx) cs.tps.push("");
    });
    showToast(`Kolom Sumatif ${nextNum} ditambahkan.`);
  };

  const handleRemoveSumatifColumn = async (colIdx: number) => {
    const currentCount = getSumatifColumnCount(activeSubject, activeClassId);
    if (currentCount <= 1) {
      showToast("Minimal harus tersedia 1 kolom Sumatif.");
      return;
    }
    const ok = await showCustomDialog({
      title: `Hapus Kolom Sumatif ${colIdx + 1}?`,
      message: `Nilai kolom Sumatif ${colIdx + 1} dan deskripsi TP ${colIdx + 1} pada kelas ${activeClassId} akan dihapus.`,
      confirmText: "Hapus Kolom",
    });
    if (!ok) return;

    mutateAppState((draft) => {
      const subj = getActiveSubject(draft);
      const clsId = getActiveClassId(draft, subj);
      const cs = getActiveClassSettings(subj, clsId);
      const students = draft.classStudents[clsId] || [];

      students.forEach((st) => {
        const rec = subj.scoresByClass[clsId]?.[st.id];
        if (rec && Array.isArray(rec.s) && colIdx < rec.s.length) {
          rec.s.splice(colIdx, 1);
        }
      });
      if (colIdx < cs.tps.length) cs.tps.splice(colIdx, 1);

      const nextColKatrol: Record<string, ColumnKatrolConfig> = {};
      Object.keys(cs.colKatrol || {}).forEach((k) => {
        if (k === "sas") nextColKatrol.sas = cs.colKatrol.sas;
        else if (k.startsWith("s_")) {
          const idx = Number(k.slice(2));
          if (idx < colIdx) nextColKatrol[`s_${idx}`] = cs.colKatrol[k];
          else if (idx > colIdx) nextColKatrol[`s_${idx - 1}`] = cs.colKatrol[k];
        }
      });
      cs.colKatrol = nextColKatrol;
    });
    showToast(`Kolom Sumatif ${colIdx + 1} dihapus.`);
  };

  const handleFillSampleData = async () => {
    const ok = await showCustomDialog({
      title: `Isi Nilai Simulasi Kelas ${activeClassId}?`,
      message: `Nilai Sumatif 1–4 dan SAS kelas ${activeClassId} akan diisi contoh nilai simulasi untuk pengujian.`,
      confirmText: "Isi Simulasi",
    });
    if (!ok) return;

    mutateAppState(
      (draft) => {
        const subj = getActiveSubject(draft);
        const clsId = getActiveClassId(draft, subj);
        const students = draft.classStudents[clsId] || [];
        if (!subj.scoresByClass[clsId]) subj.scoresByClass[clsId] = {};
        students.forEach((st, idx) => {
          const base = 70 + ((idx * 7) % 24);
          subj.scoresByClass[clsId][st.id] = {
            s: [base, Math.min(98, base + 3), Math.max(62, base - 4), Math.min(96, base + 2), null, null, null, null, null, null],
            sas: Math.min(96, Math.max(60, base + 1)),
            smtLalu: 85 + (idx % 5),
          };
        });
      },
      { recordUndo: true, showSaveToast: true },
    );
  };

  const handleAddNewStudentRow = () => {
    mutateAppState((draft) => {
      const subj = getActiveSubject(draft);
      const clsId = getActiveClassId(draft, subj);
      if (!draft.classStudents[clsId]) draft.classStudents[clsId] = [];
      const students = draft.classStudents[clsId];
      const newId = `${clsId}_s_${Date.now()}`;
      const colCount = getSumatifColumnCount(subj, clsId);
      students.push({ id: newId, name: `SISWA BARU ${students.length + 1}` });
      if (!subj.scoresByClass[clsId]) subj.scoresByClass[clsId] = {};
      subj.scoresByClass[clsId][newId] = {
        s: Array(colCount).fill(null),
        sas: null,
        smtLalu: null,
      };
    });
  };

  const handleRemoveStudentRow = async (studentId: string) => {
    const target = activeStudents.find((s) => s.id === studentId);
    if (!target) return;
    const ok = await showCustomDialog({
      title: "Hapus Baris Siswa?",
      message: `Hapus siswa "${target.name}" dari kelas ${activeClassId}?`,
      confirmText: "Hapus",
    });
    if (!ok) return;

    mutateAppState((draft) => {
      const clsId = getActiveClassId(draft, getActiveSubject(draft));
      draft.classStudents[clsId] = (draft.classStudents[clsId] || []).filter((s) => s.id !== studentId);
      draft.subjects.forEach((s) => {
        if (s.scoresByClass?.[clsId]) {
          delete s.scoresByClass[clsId][studentId];
        }
      });
    });
  };

  const handleResetCurrentClassData = async () => {
    const ok = await showCustomDialog({
      title: `Reset Nilai Kelas ${activeClassId}?`,
      message: `Seluruh nilai Sumatif, SAS, Nilai Smt Lalu, dan pengaturan katrol per kolom pada kelas ${activeClassId} (Mapel ${activeSubject.name}) akan dikosongkan. Daftar nama siswa tetap dipertahankan.\n\n(Anda tetap bisa menekan Ctrl+Z / Undo jika tidak sengaja).`,
      confirmText: "Ya, Reset Nilai Kelas",
    });
    if (!ok) return;

    mutateAppState((draft) => {
      const subj = getActiveSubject(draft);
      const clsId = getActiveClassId(draft, subj);
      const cs = getActiveClassSettings(subj, clsId);
      const colCount = getSumatifColumnCount(subj, clsId);
      const students = draft.classStudents[clsId] || [];

      if (!subj.scoresByClass[clsId]) subj.scoresByClass[clsId] = {};
      students.forEach((st) => {
        subj.scoresByClass[clsId][st.id] = {
          s: Array(colCount).fill(null),
          sas: null,
          smtLalu: null,
        };
      });
      cs.colKatrol = {};
    });
    showToast(`Seluruh nilai kelas ${activeClassId} (${activeSubject.name}) berhasil direset.`);
  };

  const handleStudentNameChange = (studentId: string, newName: string) => {
    mutateAppState((draft) => {
      const clsId = getActiveClassId(draft, getActiveSubject(draft));
      const st = (draft.classStudents[clsId] || []).find((s) => s.id === studentId);
      if (st) st.name = newName.toUpperCase();
    });
  };

  const handleScoreChange = (
    studentId: string,
    type: "s" | "sas" | "smtLalu",
    colIdx: number,
    rawVal: string,
  ) => {
    mutateAppState((draft) => {
      const subj = getActiveSubject(draft);
      const clsId = getActiveClassId(draft, subj);
      if (!subj.scoresByClass[clsId]) subj.scoresByClass[clsId] = {};
      if (!subj.scoresByClass[clsId][studentId]) {
        subj.scoresByClass[clsId][studentId] = { s: [], sas: null, smtLalu: null };
      }
      const rec = subj.scoresByClass[clsId][studentId];
      let parsed: number | null =
        rawVal === "" || rawVal === null ? null : Math.max(0, Math.min(100, Number(rawVal)));
      if (parsed !== null && Number.isNaN(parsed)) parsed = null;

      if (type === "s") {
        if (!Array.isArray(rec.s)) rec.s = [];
        rec.s[colIdx] = parsed;
      } else if (type === "sas") {
        rec.sas = parsed;
      } else if (type === "smtLalu") {
        rec.smtLalu = parsed !== null ? Math.round(parsed) : null;
      }
    });
  };

  const handleBulkSetCells = useCallback(
    (updates: Array<{ r: number; c: number; val: number | null }>, msg?: string) => {
      mutateAppState((draft) => {
        const subj = getActiveSubject(draft);
        const clsId = getActiveClassId(draft, subj);
        const students = draft.classStudents[clsId] || [];
        const sumCount = getSumatifColumnCount(subj, clsId);
        if (!subj.scoresByClass[clsId]) subj.scoresByClass[clsId] = {};

        updates.forEach(({ r, c, val }) => {
          const st = students[r];
          if (!st) return;
          if (!subj.scoresByClass[clsId][st.id]) {
            subj.scoresByClass[clsId][st.id] = { s: [], sas: null, smtLalu: null };
          }
          const rec = subj.scoresByClass[clsId][st.id];
          const clamped =
            val === null || val === undefined || Number.isNaN(Number(val))
              ? null
              : Math.max(0, Math.min(100, Number(val)));

          if (c < sumCount) {
            if (!Array.isArray(rec.s)) rec.s = [];
            rec.s[c] = clamped;
          } else if (c === sumCount) {
            rec.sas = clamped;
          } else if (c === sumCount + 1) {
            rec.smtLalu = clamped !== null ? Math.round(clamped) : null;
          }
        });
      });
      if (msg) showToast(msg);
    },
    [mutateAppState, showToast],
  );

  const handleUpdateColWidth = useCallback(
    (colKey: string, width: number | null, persist = true) => {
      mutateAppState(
        (draft) => {
          if (!draft.colWidths) draft.colWidths = {};
          if (width === null) delete draft.colWidths[colKey];
          else draft.colWidths[colKey] = width;
        },
        { recordUndo: persist },
      );
    },
    [mutateAppState],
  );

  const handleSaveColKatrol = (colKey: string, cfg: ColumnKatrolConfig | null) => {
    mutateAppState((draft) => {
      const subj = getActiveSubject(draft);
      const clsId = getActiveClassId(draft, subj);
      const cs = getActiveClassSettings(subj, clsId);
      if (!cfg) {
        delete cs.colKatrol[colKey];
      } else {
        cs.colKatrol[colKey] = cfg;
      }
    });
    showToast(cfg ? `Katrol kolom diterapkan untuk kelas ${activeClassId}.` : "Katrol kolom direset.");
  };

  const handleSaveStudentsList = (names: string[]) => {
    mutateAppState((draft) => {
      const subj = getActiveSubject(draft);
      const clsId = getActiveClassId(draft, subj);
      const oldStudents = draft.classStudents[clsId] || [];
      const colCount = getSumatifColumnCount(subj, clsId);

      const newStudents = names.map((name, idx) => {
        const old = oldStudents[idx];
        const id = old ? old.id : `${clsId}_s_${Date.now()}_${idx}`;
        draft.subjects.forEach((s) => {
          if (!s.scoresByClass[clsId]) s.scoresByClass[clsId] = {};
          if (!s.scoresByClass[clsId][id]) {
            s.scoresByClass[clsId][id] = { s: Array(colCount).fill(null), sas: null, smtLalu: null };
          }
        });
        return { id, name };
      });
      draft.classStudents[clsId] = newStudents;
    });
    showToast(`Daftar ${names.length} siswa diperbarui.`);
  };

  const handleMoveStudentsToClass = (
    studentIds: string[],
    targetClassId: string,
    carryScores: boolean,
  ) => {
    const cleanTarget = targetClassId.trim().toUpperCase();
    if (!cleanTarget || studentIds.length === 0) return;

    let movedCount = 0;
    let sourceCls = activeClassId;

    mutateAppState((draft) => {
      const subj = getActiveSubject(draft);
      const srcClsId = getActiveClassId(draft, subj);
      sourceCls = srcClsId;
      if (cleanTarget === srcClsId) return;

      if (!draft.classes.some((c) => c.id === cleanTarget)) {
        draft.classes.push({ id: cleanTarget, name: cleanTarget });
      }
      draft.subjects.forEach((s) => {
        const clsList = getSubjectClasses(draft, s);
        if (!clsList.some((c) => c.id === cleanTarget)) {
          clsList.push({ id: cleanTarget, name: cleanTarget });
        }
        if (!s.classSettings[cleanTarget]) {
          const srcCs = s.classSettings[srcClsId];
          s.classSettings[cleanTarget] = srcCs
            ? { ...JSON.parse(JSON.stringify(srcCs)), colKatrol: {} }
            : createDefaultClassSetting(73, 10);
        }
      });

      const movingSet = new Set(studentIds);
      const srcList = draft.classStudents[srcClsId] || [];
      const movingStudents = srcList.filter((s) => movingSet.has(s.id));
      draft.classStudents[srcClsId] = srcList.filter((s) => !movingSet.has(s.id));
      if (!draft.classStudents[cleanTarget]) draft.classStudents[cleanTarget] = [];

      movingStudents.forEach((st, idx) => {
        const exists = draft.classStudents[cleanTarget].some((x) => x.id === st.id);
        const destId = exists ? `${cleanTarget}_s_${Date.now()}_${idx}` : st.id;
        draft.classStudents[cleanTarget].push({ id: destId, name: st.name });

        draft.subjects.forEach((s) => {
          if (!s.scoresByClass[cleanTarget]) s.scoresByClass[cleanTarget] = {};
          const colCount = getSumatifColumnCount(s, cleanTarget);
          const oldRec = s.scoresByClass[srcClsId]?.[st.id];
          if (carryScores && oldRec) {
            const nextS = Array.isArray(oldRec.s) ? [...oldRec.s] : [];
            while (nextS.length < colCount) nextS.push(null);
            s.scoresByClass[cleanTarget][destId] = {
              s: nextS,
              sas: oldRec.sas ?? null,
              smtLalu: oldRec.smtLalu ?? null,
            };
          } else {
            s.scoresByClass[cleanTarget][destId] = {
              s: Array(colCount).fill(null),
              sas: null,
              smtLalu: null,
            };
          }
          if (s.scoresByClass[srcClsId]) {
            delete s.scoresByClass[srcClsId][st.id];
          }
        });
      });

      movedCount = movingStudents.length;
    });

    if (movedCount > 0) {
      showToast(`${movedCount} siswa dipindahkan dari ${sourceCls} ke ${cleanTarget}.`);
    }
  };

  const handleUpdateTp = (idx: number, val: string) => {
    mutateAppState((draft) => {
      const subj = getActiveSubject(draft);
      const clsId = getActiveClassId(draft, subj);
      const cs = getActiveClassSettings(subj, clsId);
      cs.tps[idx] = val;
    });
  };

  const handleApplyAiTps = (items: string[], mode: "replace" | "append") => {
    mutateAppState((draft) => {
      const subj = getActiveSubject(draft);
      const clsId = getActiveClassId(draft, subj);
      const cs = getActiveClassSettings(subj, clsId);
      const students = draft.classStudents[clsId] || [];

      if (mode === "replace") {
        while (cs.tps.length < items.length) cs.tps.push("");
        items.forEach((tp, idx) => {
          cs.tps[idx] = tp;
        });
      } else {
        let ptr = 0;
        for (let i = 0; i < cs.tps.length && ptr < items.length; i++) {
          if (!cs.tps[i] || cs.tps[i].trim() === "") {
            cs.tps[i] = items[ptr];
            ptr++;
          }
        }
        while (ptr < items.length) {
          cs.tps.push(items[ptr]);
          ptr++;
        }
      }

      const neededCols = cs.tps.length;
      if (!subj.scoresByClass[clsId]) subj.scoresByClass[clsId] = {};
      students.forEach((st) => {
        if (!subj.scoresByClass[clsId][st.id]) {
          subj.scoresByClass[clsId][st.id] = { s: [], sas: null, smtLalu: null };
        }
        while (subj.scoresByClass[clsId][st.id].s.length < neededCols) {
          subj.scoresByClass[clsId][st.id].s.push(null);
        }
      });
    });
    showToast(`${items.length} butir TP berhasil diterapkan ke kelas ${activeClassId}.`);
  };

  const handleImportSpreadsheet = async (file: File, mode: "match_or_replace" | "replace_students") => {
    try {
      const buf = await file.arrayBuffer();
      const res = parseSpreadsheetRowsToClass(appState, buf, mode);
      lastSnapshotRef.current = JSON.stringify(res.nextState);
      setUndoStack((prev) => [...prev, JSON.stringify(appState)].slice(-MAX_UNDO_HISTORY));
      setRedoStack([]);
      setAppState(res.nextState);
      persistToBrowser(res.nextState, false);
      if (authUser) scheduleCloudSave(authUser, res.nextState);
      showToast(`${res.importedCount} data siswa berhasil diimpor ke kelas ${res.classId}.`);
    } catch (err) {
      showToast(`Gagal mengimpor file: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleImportJsonFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""));
        if (!parsed.subjects || !parsed.classStudents) {
          showToast("Format file backup JSON tidak valid.");
          return;
        }
        seedInitialScoresIfEmpty(parsed);
        setUndoStack((prev) => [...prev, JSON.stringify(appState)].slice(-MAX_UNDO_HISTORY));
        setRedoStack([]);
        lastSnapshotRef.current = JSON.stringify(parsed);
        setAppState(parsed);
        persistToBrowser(parsed, false);
        if (authUser) scheduleCloudSave(authUser, parsed);
        else if (gasConfigRef.current) scheduleGasSave(gasConfigRef.current, parsed);
        showToast("Backup data RDM berhasil dipulihkan.");
      } catch {
        showToast("Gagal membaca file backup JSON.");
      }
    };
    reader.readAsText(file);
  };

  const normalizeStudentMatchKey = (value: string) =>
    String(value || "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");

  const buildSubjectNaRdmLookup = (sourceState: RdmAppState) => {
    type SubjectNaIndex = {
      byClassStudentId: Map<string, number>;
      byStudentId: Map<string, number>;
      byClassStudentName: Map<string, number>;
      byStudentName: Map<string, number>;
    };

    const bySubjectId = new Map<string, SubjectNaIndex>();
    const bySubjectName = new Map<string, SubjectNaIndex>();

    (sourceState.subjects || []).forEach((subj) => {
      const idx: SubjectNaIndex = {
        byClassStudentId: new Map(),
        byStudentId: new Map(),
        byClassStudentName: new Map(),
        byStudentName: new Map(),
      };

      const classIdSet = new Set<string>();
      getSubjectClasses(sourceState, subj).forEach((c) => classIdSet.add(c.id));
      Object.keys(subj.scoresByClass || {}).forEach((cid) => classIdSet.add(cid));

      classIdSet.forEach((clsId) => {
        const rows = computeClassRows(sourceState, subj, clsId);
        rows.forEach((r) => {
          if (r.naRdm === null || Number.isNaN(Number(r.naRdm))) return;
          const val = Math.round(Number(r.naRdm));
          idx.byClassStudentId.set(`${clsId}::${r.student.id}`, val);
          if (!idx.byStudentId.has(r.student.id)) {
            idx.byStudentId.set(r.student.id, val);
          }
          const normName = normalizeStudentMatchKey(r.student.name);
          if (normName) {
            idx.byClassStudentName.set(`${clsId}::${normName}`, val);
            if (!idx.byStudentName.has(normName)) {
              idx.byStudentName.set(normName, val);
            }
          }
        });
      });

      bySubjectId.set(subj.id, idx);
      const normSubjName = normalizeStudentMatchKey(subj.name);
      if (normSubjName && !bySubjectName.has(normSubjName)) {
        bySubjectName.set(normSubjName, idx);
      }
    });

    return (
      subjectId: string,
      subjectName: string,
      classId: string,
      studentId: string,
      studentName: string,
      origin?: { srcClsId: string; srcStudentId: string; normName: string },
    ): number | null => {
      const subjIdx =
        bySubjectId.get(subjectId) || bySubjectName.get(normalizeStudentMatchKey(subjectName));
      if (!subjIdx) return null;

      if (origin) {
        const fromOriginClassId = subjIdx.byClassStudentId.get(
          `${origin.srcClsId}::${origin.srcStudentId}`,
        );
        if (fromOriginClassId !== undefined) return fromOriginClassId;

        const fromOriginId = subjIdx.byStudentId.get(origin.srcStudentId);
        if (fromOriginId !== undefined) return fromOriginId;

        if (origin.normName) {
          const fromOriginClassName = subjIdx.byClassStudentName.get(
            `${origin.srcClsId}::${origin.normName}`,
          );
          if (fromOriginClassName !== undefined) return fromOriginClassName;

          const fromOriginName = subjIdx.byStudentName.get(origin.normName);
          if (fromOriginName !== undefined) return fromOriginName;
        }
      }

      const bySameClassId = subjIdx.byClassStudentId.get(`${classId}::${studentId}`);
      if (bySameClassId !== undefined) return bySameClassId;

      const byAnyId = subjIdx.byStudentId.get(studentId);
      if (byAnyId !== undefined) return byAnyId;

      const normName = normalizeStudentMatchKey(studentName);
      if (normName) {
        const bySameClassName = subjIdx.byClassStudentName.get(`${classId}::${normName}`);
        if (bySameClassName !== undefined) return bySameClassName;

        const byAnyName = subjIdx.byStudentName.get(normName);
        if (byAnyName !== undefined) return byAnyName;
      }

      return null;
    };
  };

  const applyNaRdmAsSmtLalu = (
    sourceState: RdmAppState,
    targetState: RdmAppState,
    originMap?: Map<string, { srcClsId: string; srcStudentId: string; normName: string }>,
  ): number => {
    const lookupNaRdm = buildSubjectNaRdmLookup(sourceState);
    let updatedCount = 0;

    (targetState.subjects || []).forEach((subj) => {
      if (!subj.scoresByClass) subj.scoresByClass = {};
      getSubjectClasses(targetState, subj).forEach((cls) => {
        if (!subj.scoresByClass[cls.id]) subj.scoresByClass[cls.id] = {};
        const stList = targetState.classStudents[cls.id] || [];
        const sumCount = subj.classSettings?.[cls.id]?.tps?.length || 10;

        stList.forEach((st) => {
          const origin = originMap?.get(`${cls.id}::${st.id}`);
          const prevNa = lookupNaRdm(subj.id, subj.name, cls.id, st.id, st.name, origin);
          if (prevNa === null) return;

          const existingRec = subj.scoresByClass[cls.id][st.id];
          if (existingRec) {
            existingRec.smtLalu = prevNa;
          } else {
            subj.scoresByClass[cls.id][st.id] = {
              s: Array.from({ length: sumCount }, () => null),
              sas: null,
              smtLalu: prevNa,
            };
          }
          updatedCount += 1;
        });
      });
    });

    return updatedCount;
  };

  const getNextSemesterInfo = (
    academicYear: string,
    semester: string,
  ): { academicYear: string; semester: string } | null => {
    const yr = String(academicYear || "").trim();
    const smt = String(semester || "").trim().toLowerCase();
    if (!yr) return null;
    if (smt === "ganjil") {
      return { academicYear: yr, semester: "Genap" };
    }
    if (smt === "genap") {
      const parts = yr.split("/");
      if (parts.length === 2 && !Number.isNaN(Number(parts[0])) && !Number.isNaN(Number(parts[1]))) {
        return {
          academicYear: `${Number(parts[0]) + 1}/${Number(parts[1]) + 1}`,
          semester: "Ganjil",
        };
      }
    }
    return null;
  };

  const handleSaveArchive = (archiveName: string) => {
    setUndoStack((prev) => [...prev, JSON.stringify(appState)].slice(-MAX_UNDO_HISTORY));
    setRedoStack([]);
    const nextState = JSON.parse(JSON.stringify(appState)) as RdmAppState;
    if (!nextState.semesterArchives) nextState.semesterArchives = {};

    const yrSlug = (nextState.academicYear || "2025/2026").replace(/[^a-zA-Z0-9]/g, "_");
    const smtSlug = (nextState.semester || "Ganjil").toLowerCase();
    const archiveId = `tp_${yrSlug}_${smtSlug}`;

    const arcData = JSON.parse(JSON.stringify(nextState)) as RdmAppState;
    delete arcData.semesterArchives;

    nextState.semesterArchives[archiveId] = {
      id: archiveId,
      name: archiveName,
      academicYear: nextState.academicYear,
      semester: nextState.semester,
      updatedAt: new Date().toISOString(),
      data: arcData,
    };

    Object.keys(nextState.semesterArchives).forEach((id) => {
      const arc = nextState.semesterArchives![id];
      if (
        id !== archiveId &&
        arc.academicYear === nextState.academicYear &&
        arc.semester === nextState.semester
      ) {
        delete nextState.semesterArchives![id];
      }
    });

    let syncedNextName = "";
    let syncedNextCount = 0;
    const nextSemInfo = getNextSemesterInfo(nextState.academicYear, nextState.semester);
    if (nextSemInfo) {
      const nextArc = Object.values(nextState.semesterArchives).find(
        (arc) =>
          arc.id !== archiveId &&
          arc.academicYear === nextSemInfo.academicYear &&
          String(arc.semester || "").toLowerCase() === nextSemInfo.semester.toLowerCase(),
      );
      if (nextArc?.data) {
        syncedNextCount = applyNaRdmAsSmtLalu(arcData, nextArc.data);
        if (syncedNextCount > 0) {
          nextArc.updatedAt = new Date().toISOString();
          syncedNextName = nextArc.name;
        }
      }
    }

    lastSnapshotRef.current = JSON.stringify(nextState);
    setAppState(nextState);
    persistToBrowser(nextState, true);
    if (authUser) scheduleCloudSave(authUser, nextState);
    else if (gasConfigRef.current) scheduleGasSave(gasConfigRef.current, nextState);

    if (syncedNextCount > 0) {
      showToast(
        `Arsip "${archiveName}" disimpan & ${syncedNextCount} Nilai Smt Lalu di arsip ${syncedNextName} ikut diperbarui.`,
      );
    } else {
      showToast(`Berhasil menyimpan arsip: ${archiveName}`);
    }
  };

  const handleLoadArchive = (archiveId: string) => {
    const currentState = appStateRef.current;
    const arc = currentState.semesterArchives?.[archiveId];
    if (!arc) return;
    setUndoStack((prev) => [...prev, JSON.stringify(currentState)].slice(-MAX_UNDO_HISTORY));
    setRedoStack([]);
    const currentArchives = JSON.parse(
      JSON.stringify(currentState.semesterArchives || {}),
    ) as NonNullable<RdmAppState["semesterArchives"]>;

    const curYear = currentState.academicYear || "2025/2026";
    const curSmt = currentState.semester || "Genap";
    const curYrSlug = curYear.replace(/[^a-zA-Z0-9]/g, "_");
    const curSmtSlug = curSmt.toLowerCase();
    const currentArcId = `tp_${curYrSlug}_${curSmtSlug}`;
    if (currentArcId !== archiveId && currentArchives[currentArcId]) {
      const snapshotData = JSON.parse(JSON.stringify(currentState)) as RdmAppState;
      delete snapshotData.semesterArchives;
      currentArchives[currentArcId] = {
        ...currentArchives[currentArcId],
        academicYear: curYear,
        semester: curSmt,
        updatedAt: new Date().toISOString(),
        data: snapshotData,
      };
    }

    const restored = JSON.parse(JSON.stringify(arc.data)) as RdmAppState;
    restored.semesterArchives = currentArchives;
    seedInitialScoresIfEmpty(restored);
    lastSnapshotRef.current = JSON.stringify(restored);
    setAppState(restored);
    persistToBrowser(restored, true);
    if (authUser) scheduleCloudSave(authUser, restored);
    else if (gasConfigRef.current) scheduleGasSave(gasConfigRef.current, restored);
  };

  const handleDeleteArchive = (archiveId: string) => {
    setUndoStack((prev) => [...prev, JSON.stringify(appState)].slice(-MAX_UNDO_HISTORY));
    setRedoStack([]);
    const nextState = JSON.parse(JSON.stringify(appState)) as RdmAppState;
    if (nextState.semesterArchives && nextState.semesterArchives[archiveId]) {
      delete nextState.semesterArchives[archiveId];
    }
    lastSnapshotRef.current = JSON.stringify(nextState);
    setAppState(nextState);
    persistToBrowser(nextState, true);
    if (authUser) scheduleCloudSave(authUser, nextState);
    else if (gasConfigRef.current) scheduleGasSave(gasConfigRef.current, nextState);
  };

  const handleApplyArchiveAsSmtLalu = (archiveId: string) => {
    const currentState = appStateRef.current;
    const arc = currentState.semesterArchives?.[archiveId];
    if (!arc?.data) return;

    setUndoStack((prev) => [...prev, JSON.stringify(currentState)].slice(-MAX_UNDO_HISTORY));
    setRedoStack([]);

    const nextState = JSON.parse(JSON.stringify(currentState)) as RdmAppState;
    const updatedCount = applyNaRdmAsSmtLalu(arc.data, nextState);

    lastSnapshotRef.current = JSON.stringify(nextState);
    setAppState(nextState);
    persistToBrowser(nextState, true);
    if (authUser) scheduleCloudSave(authUser, nextState);
    else if (gasConfigRef.current) scheduleGasSave(gasConfigRef.current, nextState);

    if (updatedCount > 0) {
      showToast(`Berhasil mengisi ${updatedCount} Nilai Smt Lalu dari arsip ${arc.name}.`);
    } else {
      showToast(`Belum ada Nilai Akhir (NA RDM) yang cocok di arsip ${arc.name}.`);
    }
  };

  const handleCreateNewSemester = (
    newYear: string,
    newSmt: string,
    promotion: StudentPromotionConfig,
  ) => {
    setUndoStack((prev) => [...prev, JSON.stringify(appState)].slice(-MAX_UNDO_HISTORY));
    setRedoStack([]);
    const currentSnapshot = JSON.parse(JSON.stringify(appState)) as RdmAppState;

    const curYear = currentSnapshot.academicYear || "2025/2026";
    const curSmt = currentSnapshot.semester || "Genap";
    const curYrSlug = curYear.replace(/[^a-zA-Z0-9]/g, "_");
    const curSmtSlug = curSmt.toLowerCase();
    const currentArcId = `tp_${curYrSlug}_${curSmtSlug}`;
    const currentName = `TP ${curYear} - Smt ${curSmt}`;

    const curArcData = JSON.parse(JSON.stringify(currentSnapshot)) as RdmAppState;
    delete curArcData.semesterArchives;
    if (!currentSnapshot.semesterArchives) currentSnapshot.semesterArchives = {};
    currentSnapshot.semesterArchives[currentArcId] = {
      id: currentArcId,
      name: currentName,
      academicYear: curYear,
      semester: curSmt,
      updatedAt: new Date().toISOString(),
      data: curArcData,
    };

    const nextState = JSON.parse(JSON.stringify(currentSnapshot)) as RdmAppState;
    nextState.academicYear = newYear;
    nextState.semester = newSmt;

    const originMap = new Map<string, { srcClsId: string; srcStudentId: string; normName: string }>();

    if (!promotion.carryOverStudents) {
      nextState.classes.forEach((c) => {
        nextState.classStudents[c.id] = [];
      });
    } else if (promotion.mode === "promote") {
      const nextClassStudents: Record<string, Student[]> = {};
      nextState.classes.forEach((c) => {
        nextClassStudents[c.id] = [];
      });

      const ensureTargetClass = (targetId: string, sourceClassId?: string) => {
        if (!targetId || targetId === "__GRADUATE__") return;
        if (!nextClassStudents[targetId]) nextClassStudents[targetId] = [];
        if (!nextState.classes.some((c) => c.id === targetId)) {
          nextState.classes.push({ id: targetId, name: targetId });
        }
        nextState.subjects.forEach((subj) => {
          const clsList = getSubjectClasses(nextState, subj);
          if (!clsList.some((c) => c.id === targetId)) {
            clsList.push({ id: targetId, name: targetId });
          }
          if (!subj.classSettings[targetId]) {
            const srcCs = sourceClassId ? subj.classSettings[sourceClassId] : undefined;
            subj.classSettings[targetId] = srcCs
              ? { ...JSON.parse(JSON.stringify(srcCs)), colKatrol: {} }
              : createDefaultClassSetting(73, 10);
          }
        });
      };

      const sourceClasses = [...currentSnapshot.classes];
      Object.keys(currentSnapshot.classStudents || {}).forEach((clsId) => {
        if (!sourceClasses.some((c) => c.id === clsId)) {
          sourceClasses.push({ id: clsId, name: clsId });
        }
      });

      sourceClasses.forEach((srcCls) => {
        const stList = currentSnapshot.classStudents[srcCls.id] || [];
        const defaultTarget = promotion.classMapping[srcCls.id] || srcCls.id;
        ensureTargetClass(defaultTarget, srcCls.id);

        stList.forEach((st, idx) => {
          const override = promotion.studentOverrides?.[`${srcCls.id}::${st.id}`];
          const targetId = override || defaultTarget;
          if (!targetId || targetId === "__GRADUATE__") return;

          ensureTargetClass(targetId, srcCls.id);
          const exists = nextClassStudents[targetId].some((x) => x.id === st.id);
          const finalId = exists ? `${targetId}_s_${Date.now()}_${idx}` : st.id;
          nextClassStudents[targetId].push({ id: finalId, name: st.name });
          originMap.set(`${targetId}::${finalId}`, {
            srcClsId: srcCls.id,
            srcStudentId: st.id,
            normName: normalizeStudentMatchKey(st.name),
          });
        });
      });

      nextState.classStudents = nextClassStudents;
    } else {
      Object.entries(nextState.classStudents || {}).forEach(([clsId, stList]) => {
        (stList || []).forEach((st) => {
          originMap.set(`${clsId}::${st.id}`, {
            srcClsId: clsId,
            srcStudentId: st.id,
            normName: normalizeStudentMatchKey(st.name),
          });
        });
      });
    }

    nextState.subjects.forEach((subj) => {
      if (!subj.scoresByClass) subj.scoresByClass = {};
      getSubjectClasses(nextState, subj).forEach((cls) => {
        subj.scoresByClass[cls.id] = {};
        const stList = nextState.classStudents[cls.id] || [];
        const cs = subj.classSettings[cls.id];
        const sumCount = cs?.tps?.length || 10;
        stList.forEach((st) => {
          subj.scoresByClass[cls.id][st.id] = {
            s: Array.from({ length: sumCount }, () => null),
            sas: null,
            smtLalu: null,
          };
        });
      });
    });

    let filledSmtLaluCount = 0;
    if (promotion.carryOverStudents && promotion.carryOverSmtLalu !== false) {
      filledSmtLaluCount = applyNaRdmAsSmtLalu(currentSnapshot, nextState, originMap);
    }

    const nextYrSlug = newYear.replace(/[^a-zA-Z0-9]/g, "_");
    const nextSmtSlug = newSmt.toLowerCase();
    const targetArcId = `tp_${nextYrSlug}_${nextSmtSlug}`;

    const targetArcData = JSON.parse(JSON.stringify(nextState)) as RdmAppState;
    delete targetArcData.semesterArchives;
    if (!nextState.semesterArchives) nextState.semesterArchives = {};
    nextState.semesterArchives[targetArcId] = {
      id: targetArcId,
      name: `TP ${newYear} - Smt ${newSmt}`,
      academicYear: newYear,
      semester: newSmt,
      updatedAt: new Date().toISOString(),
      data: targetArcData,
    };

    seedInitialScoresIfEmpty(nextState);
    lastSnapshotRef.current = JSON.stringify(nextState);
    setAppState(nextState);
    persistToBrowser(nextState, true);
    if (authUser) scheduleCloudSave(authUser, nextState);
    else if (gasConfigRef.current) scheduleGasSave(gasConfigRef.current, nextState);

    if (filledSmtLaluCount > 0) {
      showToast(
        `Semester baru TP ${newYear} – Smt ${newSmt} dibuat & ${filledSmtLaluCount} Nilai Smt Lalu terisi otomatis.`,
      );
    } else {
      showToast(`Berhasil membuat Semester Baru: TP ${newYear} – Smt ${newSmt}`);
    }
  };

  return (
    <div className="bg-slate-100 text-slate-800 antialiased min-h-screen flex flex-col pb-9">
      <AppHeader
        faviconUrl={faviconUrl}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onSave={() => persistToBrowser(appState, true)}
        onOpenStudents={() => setStudentsModalOpen(true)}
        onOpenImport={() => setImportModalOpen(true)}
        onOpenRdmTemplateFill={() => setRdmFillModalOpen(true)}
        onExportBackupJson={() => showToast(exportBackupJson(appState))}
        onOpenPindahPerangkat={() => setPindahModalOpen(true)}
        onExportExcelClass={() => showToast(exportExcelClass(appState))}
        onExportExcelAll={() => showToast(exportExcelAllClasses(appState))}
        onDownloadWordDoc={() => showToast(downloadWordDocCurrentClass(appState))}
        onDownloadOfflineHtml={async () => showToast(await downloadOfflineHtml(appState))}
        onDownloadDesktopHta={() => showToast(downloadDesktopInstallerHta(appState))}
        onDownloadExePackage={async () => showToast(await downloadInnoSetupExePackage(appState))}
        onPrint={() => setPrintModalOpen(true)}
        authUser={authUser}
        authReady={authReady}
        cloudSyncState={authUser ? cloudSyncState : gasSyncState}
        gasConnected={Boolean(gasConfig?.webAppUrl)}
        gasLastSyncedAt={gasConfig?.lastSyncedAt}
        onSignInGoogle={handleSignInGoogle}
        onSignOut={handleSignOut}
        onForceSyncCloud={handleForceSyncCloud}
        onOpenGasCloud={() => setGasModalOpen(true)}
        onForceSyncGas={handleForceSyncGas}
        onDownloadGasCloud={handleDownloadGasCloud}
        onDisconnectGas={handleDisconnectGas}
        onOpenSemesterArchives={() => setSemesterArchivesModalOpen(true)}
        isAdmin={isAdmin}
        onOpenAdmin={() => setAdminModalOpen(true)}
        driveTokenReady={driveTokenReady}
        driveBackupBusy={driveBackupBusy}
        driveLastBackupAt={driveLastBackupAt}
        onBackupToPersonalDrive={() => void runDriveJsonBackup(appStateRef.current, false)}
        onRestoreFromPersonalDrive={() => void handleLoadFromPersonalDrive()}
      />

      <main
        id="appZoomWrapper"
        className="flex-1 max-w-[1600px] w-full mx-auto px-3 md:px-4 py-3 space-y-3"
        style={{ zoom: zoom / 100 }}
      >
        <div className="hidden print-only border-b-2 border-slate-900 pb-2 mb-2">
          <div className="flex justify-between items-end">
            <div>
              <h2 className="text-base font-extrabold uppercase">
                {appState.schoolName || "MAS Muhammadiyah Cikaramas"}
              </h2>
              <p className="text-xs font-semibold text-slate-700">
                DAFTAR NILAI SUMATIF &amp; RDM — MAPEL {(activeSubject.name || "").toUpperCase()} — KELAS {activeClassId}
              </p>
            </div>
            <div className="text-right text-[11px] text-slate-700">
              <div>
                Tahun Pelajaran {appState.academicYear || "2025/2026"} • Semester {appState.semester || "Genap"} • Guru:{" "}
                {activeSubject.teacherName || "-"}
              </div>
              <div>
                KKTP Kelas {activeClassId}: {classSettings.kktp} • Bobot Sumatif {classSettings.bobotSumatif}% / SAS{" "}
                {classSettings.bobotSas}%
              </div>
            </div>
          </div>
        </div>

        <SubjectClassNav
          state={appState}
          activeSubject={activeSubject}
          activeClassId={activeClassId}
          subjectClasses={subjectClasses}
          classSettings={classSettings}
          onSelectSubject={handleSelectSubject}
          onAddSubject={handleAddSubject}
          onDeleteSubject={handleDeleteSubject}
          onSelectClass={handleSelectClass}
          onAddClass={handleAddClass}
          onDeleteClass={handleDeleteClass}
          onUpdateMetaField={handleUpdateMetaField}
          onUpdateSubjectMetaField={handleUpdateSubjectMetaField}
          onUpdateClassSetting={handleUpdateClassSetting}
          onResetClassKatrol={handleResetClassKatrol}
          onCopyClassSettings={handleCopyClassSettings}
        />

        <GradesTable
          classId={activeClassId}
          subject={activeSubject}
          classSettings={classSettings}
          rows={computedRows}
          colWidths={appState.colWidths || {}}
          zoom={zoom}
          onSetZoom={(val) => setZoom(Math.max(30, Math.min(160, Math.round(Number(val) || 100))))}
          modalOpen={anyModalOpen}
          onAddSumatifColumn={handleAddSumatifColumn}
          onRemoveSumatifColumn={handleRemoveSumatifColumn}
          onFillSampleData={handleFillSampleData}
          onOpenDistributionModal={() => setDistModalOpen(true)}
          onAddNewStudentRow={handleAddNewStudentRow}
          onResetCurrentClassData={handleResetCurrentClassData}
          onOpenColumnKatrolModal={(colKey) => setColKatrolKey(colKey)}
          onStudentNameChange={handleStudentNameChange}
          onScoreChange={handleScoreChange}
          onRemoveStudentRow={handleRemoveStudentRow}
          onUpdateColWidth={handleUpdateColWidth}
          onBulkSetCells={handleBulkSetCells}
          onSelectionSummaryChange={setSelectionSummary}
          onToast={showToast}
        />

        <IntervalAndTpSection
          classId={activeClassId}
          classSettings={classSettings}
          aiMateriListText={aiMateriListText}
          onAiMateriListChange={setAiMateriListText}
          onOpenAiGenerator={() => setAiModalOpen(true)}
          onCopyTpsToOtherClasses={handleCopyTpsToOtherClasses}
          onUpdateTp={handleUpdateTp}
        />

        <footer className="text-center text-xs text-slate-600 py-2 no-print">
          © 2026 <span className="font-semibold text-slate-800">ip.id</span> <span aria-hidden="true">·</span> Guru{" "}
          <span className="font-semibold text-slate-800">MAS Muhammadiyah Cikaramas, Kab. Sumedang</span>
        </footer>
      </main>

      <StatusBarZoom
        selectionSummary={selectionSummary}
        zoom={zoom}
        onSetZoom={(val) => setZoom(Math.max(30, Math.min(160, Math.round(Number(val) || 100))))}
        isSignedIn={Boolean(authUser || gasConfig?.webAppUrl)}
        cloudSyncState={authUser ? cloudSyncState : gasSyncState}
        cloudProviderLabel={authUser ? "Cloud" : "Google Drive"}
      />

      <ColKatrolModal
        open={Boolean(colKatrolKey)}
        colKey={colKatrolKey}
        classId={activeClassId}
        classSettings={classSettings}
        onClose={() => setColKatrolKey(null)}
        onSave={handleSaveColKatrol}
      />

      <DistributionModal
        open={distModalOpen}
        classId={activeClassId}
        kktp={classSettings.kktp}
        rows={computedRows}
        onClose={() => setDistModalOpen(false)}
      />

      <StudentsModal
        open={studentsModalOpen}
        classId={activeClassId}
        students={activeStudents}
        availableClasses={appState.classes}
        onClose={() => setStudentsModalOpen(false)}
        onSave={handleSaveStudentsList}
        onMoveStudents={handleMoveStudentsToClass}
        onToast={showToast}
      />

      <CustomDialogModal dialog={customDialog} onResolve={handleResolveCustomDialog} />

      <PrintPreviewModal
        open={printModalOpen}
        state={appState}
        activeSubject={activeSubject}
        activeClassId={activeClassId}
        onUpdateMetaField={handleUpdateMetaField}
        onUpdateSubjectMetaField={handleUpdateSubjectMetaField}
        onDownloadWord={() => showToast(downloadWordDocCurrentClass(appState))}
        onClose={() => setPrintModalOpen(false)}
      />

      <PindahPerangkatModal
        open={pindahModalOpen}
        onClose={() => setPindahModalOpen(false)}
        onExportBackup={() => showToast(exportBackupJson(appState))}
        onImportJsonFile={handleImportJsonFile}
      />

      <RdmTemplateFillModal
        open={rdmFillModalOpen}
        state={appState}
        subjectName={activeSubject.name}
        classId={activeClassId}
        onClose={() => setRdmFillModalOpen(false)}
      />

      <ImportDataModal
        open={importModalOpen}
        classId={activeClassId}
        onClose={() => setImportModalOpen(false)}
        onDownloadTemplateExcel={() => showToast(downloadImportTemplateExcel(appState))}
        onDownloadTemplateCsv={() => showToast(downloadImportTemplateCsv(appState))}
        onImportSpreadsheet={handleImportSpreadsheet}
        onImportJsonFile={handleImportJsonFile}
      />

      <AiTpGeneratorModal
        open={aiModalOpen}
        schoolName={appState.schoolName}
        subjectName={activeSubject.name}
        classId={activeClassId}
        semester={appState.semester || "Genap"}
        materiListText={aiMateriListText}
        gasConfig={gasConfig}
        onOpenGasModal={() => {
          setAiModalOpen(false);
          setGasModalOpen(true);
        }}
        onClose={() => setAiModalOpen(false)}
        onApplyTps={handleApplyAiTps}
        onToast={showToast}
      />

      <SemesterArchivesModal
        open={semesterArchivesModalOpen}
        state={appState}
        onClose={() => setSemesterArchivesModalOpen(false)}
        onSaveArchive={handleSaveArchive}
        onLoadArchive={handleLoadArchive}
        onDeleteArchive={handleDeleteArchive}
        onApplyArchiveAsSmtLalu={handleApplyArchiveAsSmtLalu}
        onCreateNewSemester={handleCreateNewSemester}
        onToast={showToast}
      />

      <GasCloudModal
        open={gasModalOpen}
        config={gasConfig}
        isBusy={gasBusy}
        onClose={() => setGasModalOpen(false)}
        onConnect={handleConnectGasCloud}
        onUploadNow={handleForceSyncGas}
        onDownloadNow={handleDownloadGasCloud}
        onUpdateAutoSync={handleUpdateGasAutoSync}
        onDisconnect={handleDisconnectGas}
        onSwitchToFirebase={() => {
          setGasModalOpen(false);
          void handleSignInGoogle();
        }}
        onToast={showToast}
      />

      <AdminModal
        open={adminModalOpen && isAdmin}
        currentUser={authUser}
        onClose={() => setAdminModalOpen(false)}
        onToast={showToast}
      />

      {toastMsg && (
        <div
          id="toastBanner"
          className="fixed bottom-11 right-4 z-50 bg-[#0b1915] text-white text-xs font-semibold px-4 py-2.5 rounded-lg shadow-xl border border-emerald-700/60"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
