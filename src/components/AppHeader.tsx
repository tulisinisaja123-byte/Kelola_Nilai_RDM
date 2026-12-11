import type { User } from "firebase/auth";
import React, { useEffect, useRef, useState } from "react";
import { usePWAInstall } from "../hooks/usePWA";

export type CloudSyncState = "idle" | "syncing" | "synced" | "offline" | "error";

interface AppHeaderProps {
  faviconUrl: string;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSave: () => void;
  onOpenStudents: () => void;
  onOpenImport: () => void;
  onOpenRdmTemplateFill: () => void;
  onExportBackupJson: () => void;
  onOpenPindahPerangkat: () => void;
  onExportExcelClass: () => void;
  onExportExcelAll: () => void;
  onDownloadWordDoc: () => void;
  onDownloadOfflineHtml: () => void;
  onDownloadDesktopHta: () => void;
  onDownloadExePackage: () => void;
  onPrint: () => void;
  authUser: User | null;
  authReady: boolean;
  cloudSyncState: CloudSyncState;
  gasConnected: boolean;
  gasLastSyncedAt?: string;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onForceSyncCloud: () => void;
  onOpenGasCloud: () => void;
  onForceSyncGas: () => void;
  onDownloadGasCloud: () => void;
  onDisconnectGas: () => void;
  onOpenSemesterArchives: () => void;
  isAdmin: boolean;
  onOpenAdmin: () => void;
  driveTokenReady: boolean;
  driveBackupBusy: boolean;
  driveLastBackupAt: string | null;
  onBackupToPersonalDrive: () => void;
  onRestoreFromPersonalDrive: () => void;
}

type DropdownId = "data" | "export" | "appdist" | "cloud" | "account" | null;

export const AppHeader: React.FC<AppHeaderProps> = ({
  faviconUrl,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSave,
  onOpenStudents,
  onOpenImport,
  onOpenRdmTemplateFill,
  onExportBackupJson,
  onOpenPindahPerangkat,
  onExportExcelClass,
  onExportExcelAll,
  onDownloadWordDoc,
  onDownloadOfflineHtml,
  onDownloadDesktopHta,
  onDownloadExePackage,
  onPrint,
  authUser,
  authReady,
  cloudSyncState,
  gasConnected,
  gasLastSyncedAt,
  onSignInGoogle,
  onSignOut,
  onForceSyncCloud,
  onOpenGasCloud,
  onForceSyncGas,
  onDownloadGasCloud,
  onDisconnectGas,
  onOpenSemesterArchives,
  isAdmin,
  onOpenAdmin,
  driveTokenReady,
  driveBackupBusy,
  driveLastBackupAt,
  onBackupToPersonalDrive,
  onRestoreFromPersonalDrive,
}) => {
  const [openMenu, setOpenMenu] = useState<DropdownId>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenu(null);
        setMobileDrawerOpen(false);
      }
    };
    document.addEventListener("click", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("click", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  const toggleMenu = (id: DropdownId, e: React.MouseEvent) => {
    e.stopPropagation();
    setOpenMenu((prev) => (prev === id ? null : id));
  };

  const handleTriggerInstall = async () => {
    setOpenMenu(null);
    setMobileDrawerOpen(false);
    if (isIOS && !isInstallable) {
      setShowIOSGuide(true);
      return;
    }
    await install();
  };

  const runMobileAction = (fn: () => void) => {
    setMobileDrawerOpen(false);
    fn();
  };

  return (
    <>
      <header id="mainAppHeader" ref={headerRef} className="bg-slate-900 text-white shadow-md sticky top-0 z-[45] no-print">
      <div className="max-w-[1600px] mx-auto px-2.5 sm:px-3 md:px-4 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1 md:flex-initial">
          <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg flex items-center justify-center shrink-0 overflow-hidden shadow-xs ring-1 ring-white/30 bg-white/95 p-0.5">
            <img
              src={faviconUrl || "/assets/aistudio/Logo_Glasis_Biru-Toska_Mengilap__1__ea21c391.png"}
              alt="Logo ip.id"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-xs sm:text-sm font-extrabold tracking-tight leading-none truncate">DAFTAR NILAI SUMATIF &amp; RDM</h1>
            <p className="text-[10px] text-emerald-400 font-medium mt-0.5 truncate">© ip.id • Guru MAS Muhammadiyah Cikaramas Kab. Sumedang</p>
          </div>
        </div>

        <div className="flex md:hidden items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className="bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-white font-bold px-2 py-1.5 rounded-lg border border-slate-700 text-xs transition"
            title="Undo"
          >
            ↶
          </button>
          <button
            type="button"
            onClick={onSave}
            className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-2 py-1.5 rounded-lg border border-slate-700 text-xs transition"
            title="Simpan"
          >
            💾
          </button>
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="bg-sky-600 hover:bg-sky-500 text-white font-extrabold px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 text-xs shadow-sm transition"
            aria-label="Buka menu samping"
          >
            {(authUser || gasConnected) && (
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  cloudSyncState === "syncing"
                    ? "bg-amber-300 animate-pulse"
                    : cloudSyncState === "offline"
                      ? "bg-amber-300"
                      : cloudSyncState === "error"
                        ? "bg-rose-300"
                        : "bg-emerald-300"
                }`}
              />
            )}
            <span>☰</span>
            <span>Menu</span>
          </button>
        </div>

        <div className="hidden md:flex flex-wrap items-center justify-end gap-1.5 text-[11px]">
          <div className="inline-flex rounded-lg overflow-hidden border border-slate-600 shadow-sm shrink-0">
            <button
              type="button"
              id="btnUndo"
              onClick={onUndo}
              disabled={!canUndo}
              className="bg-slate-700 hover:bg-slate-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold px-2 py-1.5 flex items-center gap-1 whitespace-nowrap transition"
              title="Batalkan perubahan terakhir (Ctrl+Z)"
            >
              <span>↶</span> Undo
            </button>
            <button
              type="button"
              id="btnRedo"
              onClick={onRedo}
              disabled={!canRedo}
              className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 font-semibold px-2 py-1.5 border-l border-slate-600 whitespace-nowrap transition"
              title="Ulangi perubahan (Ctrl+Y)"
            >
              <span>↷</span>
            </button>
          </div>

          <div className="relative inline-flex rounded-lg border border-slate-600 shadow-sm shrink-0">
            <button
              type="button"
              onClick={onSave}
              className="bg-slate-700 hover:bg-slate-600 text-white font-semibold px-2.5 py-1.5 rounded-l-lg flex items-center gap-1 whitespace-nowrap transition"
              title="Simpan ke browser"
            >
              <span>💾</span> Simpan
            </button>
            <button
              type="button"
              onClick={(e) => toggleMenu("data", e)}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold px-2 py-1.5 rounded-r-lg border-l border-slate-600 flex items-center gap-1 whitespace-nowrap transition"
              title="Opsi Kelola Data, Siswa, Impor & Backup"
            >
              <span>Data</span> <span className="text-[9px]">▼</span>
            </button>
            {openMenu === "data" && (
              <div className="header-dropdown-menu absolute left-0 md:left-auto md:right-0 top-full mt-1.5 w-52 max-w-[calc(100vw-24px)] bg-slate-800 border border-slate-600 rounded-xl shadow-2xl py-1 z-50 text-left">
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenStudents();
                  }}
                  className="w-full px-3 py-2 text-left text-slate-100 hover:bg-slate-700 flex items-center gap-2 font-semibold transition"
                >
                  <span>👥</span> Kelola Daftar Siswa
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenImport();
                  }}
                  className="w-full px-3 py-2 text-left text-slate-100 hover:bg-slate-700 flex items-center gap-2 font-semibold transition"
                >
                  <span>📥</span> Impor Excel / CSV / Template
                </button>
                <div className="my-1 border-t border-slate-700" />
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenRdmTemplateFill();
                  }}
                  className="w-full px-3 py-2 text-left text-amber-300 hover:bg-slate-700 flex items-center gap-2 font-semibold transition"
                >
                  <span>📋</span> Isi Template Resmi RDM
                </button>
                <div className="my-1 border-t border-slate-700" />
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onExportBackupJson();
                  }}
                  className="w-full px-3 py-2 text-left text-emerald-300 hover:bg-slate-700 flex items-center gap-2 font-semibold transition"
                >
                  <span>📂</span> Unduh Cadangan (JSON)
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              onOpenPindahPerangkat();
            }}
            className="bg-violet-600 hover:bg-violet-500 text-white font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1 whitespace-nowrap transition shrink-0"
            title="Pindahkan data ke laptop / HP lain lewat file Cadangan JSON"
          >
            <span>📱</span> Pindah Perangkat
          </button>

          <button
            type="button"
            onClick={onOpenSemesterArchives}
            className="bg-teal-700 hover:bg-teal-600 text-white font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1 whitespace-nowrap transition shrink-0 shadow-sm"
            title="Kelola arsip semester dan buat semester baru tanpa menghapus data lalu"
          >
            <span>📅</span> Arsip Smt
          </button>

          <div className="relative inline-flex rounded-lg shadow-sm shrink-0">
            <button
              type="button"
              onClick={(e) => toggleMenu("export", e)}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition"
              title="Opsi Ekspor Excel Kelas, Semua Kelas & Word"
            >
              <span>📊</span> <span>Ekspor</span> <span className="text-[9px]">▼</span>
            </button>
            {openMenu === "export" && (
              <div className="header-dropdown-menu absolute left-0 md:left-auto md:right-0 top-full mt-1.5 w-60 max-w-[calc(100vw-24px)] bg-slate-800 border border-slate-600 rounded-xl shadow-2xl py-1 z-50 text-left">
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onExportExcelClass();
                  }}
                  className="w-full px-3 py-2 text-left text-emerald-300 hover:bg-slate-700 flex items-center gap-2 font-bold transition"
                >
                  <span>📊</span> Excel Kelas Aktif (.xlsx)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onExportExcelAll();
                  }}
                  className="w-full px-3 py-2 text-left text-teal-300 hover:bg-slate-700 flex items-center gap-2 font-bold transition"
                >
                  <span>📚</span> Excel Semua Kelas (.xlsx)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onDownloadWordDoc();
                  }}
                  className="w-full px-3 py-2 text-left text-sky-300 hover:bg-slate-700 flex items-center gap-2 font-bold transition"
                >
                  <span>📄</span> Unduh Microsoft Word (.doc)
                </button>
              </div>
            )}
          </div>

          <div className="relative inline-flex rounded-lg border border-slate-600 shadow-sm shrink-0">
            <button
              type="button"
              onClick={(e) => toggleMenu("appdist", e)}
              className="bg-indigo-700 hover:bg-indigo-600 text-white font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition"
              title="Pasang App, Unduh Versi Offline, Desktop, atau Paket EXE"
            >
              <span>📦</span> <span>Pasang App</span> <span className="text-[9px]">▼</span>
            </button>
            {openMenu === "appdist" && (
              <div className="header-dropdown-menu absolute left-0 sm:left-auto sm:right-0 top-full mt-1.5 w-60 max-w-[calc(100vw-24px)] bg-slate-800 border border-slate-600 rounded-xl shadow-2xl py-1 z-50 text-left">
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onDownloadOfflineHtml();
                  }}
                  className="w-full px-3 py-2 text-left text-slate-100 hover:bg-slate-700 flex items-center gap-2 font-semibold transition"
                >
                  <span>🌐</span> Unduh HTML Offline Mandiri
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onDownloadDesktopHta();
                  }}
                  className="w-full px-3 py-2 text-left text-amber-300 hover:bg-slate-700 flex items-center gap-2 font-bold transition"
                >
                  <span>🖥️</span> Installer Desktop Windows (.hta)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onDownloadExePackage();
                  }}
                  className="w-full px-3 py-2 text-left text-purple-300 hover:bg-slate-700 flex items-center gap-2 font-bold transition"
                >
                  <span>⚙️</span> Rakit 1 File Installer (.EXE)
                </button>
                {!isInstalled && (isInstallable || isIOS) && (
                  <>
                    <div className="my-1 border-t border-slate-700" />
                    <button
                      type="button"
                      onClick={handleTriggerInstall}
                      className="w-full px-3 py-2 text-left text-emerald-300 hover:bg-slate-700 flex items-center gap-2 font-bold transition"
                    >
                      <span>📲</span> Pasang Aplikasi (PWA Offline)
                    </button>
                  </>
                )}
                {isInstalled && (
                  <>
                    <div className="my-1 border-t border-slate-700" />
                    <div className="px-3 py-1.5 text-[10px] text-emerald-400 font-semibold flex items-center gap-1.5">
                      <span>✔</span> Terpasang di Perangkat (Offline Ready)
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 md:gap-1.5 ml-auto md:ml-0 shrink-0">
          {!authUser && !gasConnected && (
            <div className="relative inline-flex rounded-lg shadow-sm shrink-0">
              <button
                type="button"
                onClick={(e) => toggleMenu("cloud", e)}
                className="bg-sky-600 hover:bg-sky-500 text-white font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition"
                title="Login Akun Google (Sinkron Cloud) atau hubungkan Google Drive"
              >
                <span>☁️</span> <span>Masuk Cloud</span> <span className="text-[9px]">▼</span>
              </button>
              {openMenu === "cloud" && (
                <div className="header-dropdown-menu absolute right-0 top-full mt-1.5 w-64 max-w-[calc(100vw-24px)] bg-slate-800 border border-slate-600 rounded-xl shadow-2xl py-1.5 z-50 text-left">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onSignInGoogle();
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-slate-700 transition"
                  >
                    <div className="text-sky-300 font-bold flex items-center gap-2">
                      <span>🔑</span> Login Google (Cloud Otomatis)
                    </div>
                    <div className="text-[10px] text-slate-400 pl-6">
                      Sinkron Cloud + cadangan JSON di Google Drive pribadi
                    </div>
                  </button>
                  <div className="my-1 border-t border-slate-700" />
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onOpenGasCloud();
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-slate-700 transition"
                  >
                    <div className="text-emerald-300 font-bold flex items-center gap-2">
                      <span>📁</span> Google Drive (Apps Script)
                    </div>
                    <div className="text-[10px] text-slate-400 pl-6">
                      Cadangkan JSON ke Google Drive pribadi Anda
                    </div>
                  </button>
                </div>
              )}
            </div>
          )}

          {!authUser && gasConnected && (
            <div className="relative inline-flex rounded-lg border border-slate-600 shadow-sm shrink-0">
              <button
                type="button"
                onClick={(e) => toggleMenu("account", e)}
                className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition"
                title="Terhubung ke Google Drive via Google Apps Script"
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    cloudSyncState === "syncing"
                      ? "bg-amber-400 animate-pulse"
                      : cloudSyncState === "offline"
                        ? "bg-amber-400"
                        : cloudSyncState === "error"
                          ? "bg-rose-400"
                          : "bg-emerald-400"
                  }`}
                />
                <span>Drive Cloud</span>
                <span className="text-[9px]">▼</span>
              </button>
              {openMenu === "account" && (
                <div className="header-dropdown-menu absolute right-0 top-full mt-1.5 w-64 max-w-[calc(100vw-24px)] bg-slate-800 border border-slate-600 rounded-xl shadow-2xl py-2 z-50 text-left">
                  <div className="px-3 pb-2 border-b border-slate-700 space-y-0.5">
                    <div className="font-bold text-white truncate">Google Apps Script</div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {gasLastSyncedAt
                        ? `Terakhir: ${new Date(gasLastSyncedAt).toLocaleString("id-ID", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}`
                        : "Google Drive Backup"}
                    </div>
                    <div className="text-[10px] font-semibold pt-1 text-emerald-300">
                      {cloudSyncState === "syncing"
                        ? "⏳ Sedang menyimpan ke Google Drive..."
                        : cloudSyncState === "offline"
                          ? "🟠 Offline — data tersimpan lokal"
                          : cloudSyncState === "error"
                            ? "⚠️ Gagal sinkron ke Drive — coba lagi"
                            : "✔ Terhubung ke Google Drive"}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onForceSyncGas();
                    }}
                    className="w-full px-3 py-2 text-left text-emerald-300 hover:bg-slate-700 flex items-center gap-2 font-bold transition"
                  >
                    <span>⬆️</span> Simpan ke Google Drive
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onDownloadGasCloud();
                    }}
                    className="w-full px-3 py-2 text-left text-sky-300 hover:bg-slate-700 flex items-center gap-2 font-bold transition"
                  >
                    <span>⬇️</span> Muat Data dari Drive
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onOpenGasCloud();
                    }}
                    className="w-full px-3 py-2 text-left text-slate-200 hover:bg-slate-700 flex items-center gap-2 font-semibold transition"
                  >
                    <span>⚙️</span> Pengaturan Google Script
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onSignInGoogle();
                    }}
                    className="w-full px-3 py-2 text-left text-amber-300 hover:bg-slate-700 flex items-center gap-2 font-semibold transition"
                  >
                    <span>🔑</span> Login Akun Google (Cloud)
                  </button>
                  <div className="my-1 border-t border-slate-700" />
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onDisconnectGas();
                    }}
                    className="w-full px-3 py-2 text-left text-rose-300 hover:bg-slate-700 flex items-center gap-2 font-bold transition"
                  >
                    <span>🔌</span> Putuskan Google Script
                  </button>
                </div>
              )}
            </div>
          )}

          {authReady && authUser && isAdmin && (
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                onOpenAdmin();
              }}
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold px-2.5 py-1.5 rounded-lg flex items-center gap-1 whitespace-nowrap shrink-0 shadow-sm transition"
              title="Menu Admin: Pantau guru pengguna dari berbagai sekolah"
            >
              <span>🛡️</span> Admin
            </button>
          )}

          {authReady && authUser && (
            <div className="relative inline-flex rounded-lg border border-slate-600 shadow-sm shrink-0">
              <button
                type="button"
                onClick={(e) => toggleMenu("account", e)}
                className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition"
                title={`Akun aktif: ${authUser.email || authUser.displayName || "Guru"}`}
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    cloudSyncState === "syncing"
                      ? "bg-amber-400 animate-pulse"
                      : cloudSyncState === "offline"
                        ? "bg-amber-400"
                        : cloudSyncState === "error"
                          ? "bg-rose-400"
                          : "bg-emerald-400"
                  }`}
                />
                <span className="max-w-[96px] truncate">
                  {authUser.displayName?.split(" ")[0] || authUser.email?.split("@")[0] || "Akun"}
                </span>
                <span className="text-[9px]">▼</span>
              </button>
              {openMenu === "account" && (
                <div className="header-dropdown-menu absolute right-0 top-full mt-1.5 w-64 max-w-[calc(100vw-24px)] bg-slate-800 border border-slate-600 rounded-xl shadow-2xl py-2 z-50 text-left">
                  <div className="px-3 pb-2 border-b border-slate-700 space-y-0.5">
                    <div className="font-bold text-white truncate">
                      {authUser.displayName || "Guru RDM"}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {authUser.email || ""}
                    </div>
                    <div className="text-[10px] font-semibold pt-1 text-emerald-300">
                      {cloudSyncState === "syncing"
                        ? "⏳ Sedang menyinkronkan ke cloud..."
                        : cloudSyncState === "offline"
                          ? "🟠 Offline — data tersimpan lokal & antre sinkron"
                          : cloudSyncState === "error"
                            ? "⚠️ Gagal sinkron cloud — coba lagi"
                            : "✔ Data tersinkron otomatis di Cloud"}
                    </div>
                    <div className="text-[10px] text-slate-300 pt-0.5">
                      {driveBackupBusy
                        ? "⏳ Memproses file Google Drive..."
                        : driveLastBackupAt
                          ? `📁 Drive: ${new Date(driveLastBackupAt).toLocaleString("id-ID", {
                              dateStyle: "short",
                              timeStyle: "short",
                            })}`
                          : driveTokenReady
                            ? "📁 Google Drive pribadi siap"
                            : "🔒 Klik Cadangkan ke Drive untuk izin sesi ini"}
                    </div>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        onOpenAdmin();
                      }}
                      className="w-full px-3 py-2 text-left text-amber-300 hover:bg-slate-700 flex items-center gap-2 font-bold transition"
                    >
                      <span>🛡️</span> Menu Admin (Pantau Pengguna)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onForceSyncCloud();
                    }}
                    className="w-full px-3 py-2 text-left text-sky-300 hover:bg-slate-700 flex items-center gap-2 font-bold transition"
                  >
                    <span>🔄</span> Sinkronkan ke Cloud Sekarang
                  </button>
                  <button
                    type="button"
                    disabled={driveBackupBusy}
                    onClick={() => {
                      setOpenMenu(null);
                      onBackupToPersonalDrive();
                    }}
                    className="w-full px-3 py-2 text-left text-emerald-300 hover:bg-slate-700 disabled:opacity-50 flex items-center gap-2 font-bold transition"
                  >
                    <span>📁</span>{" "}
                    {driveTokenReady
                      ? "Cadangkan JSON ke Google Drive"
                      : "Hubungkan & Cadangkan ke Drive"}
                  </button>
                  <button
                    type="button"
                    disabled={driveBackupBusy}
                    onClick={() => {
                      setOpenMenu(null);
                      onRestoreFromPersonalDrive();
                    }}
                    className="w-full px-3 py-2 text-left text-teal-300 hover:bg-slate-700 disabled:opacity-50 flex items-center gap-2 font-semibold transition"
                  >
                    <span>⬇️</span> Muat JSON dari Google Drive
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onOpenGasCloud();
                    }}
                    className="w-full px-3 py-2 text-left text-indigo-300 hover:bg-slate-700 flex items-center gap-2 font-semibold transition"
                  >
                    <span>✨</span>{" "}
                    {gasConnected
                      ? "Pengaturan Apps Script (AI ✔)"
                      : "Atur Apps Script (Untuk AI CP/ATP)"}
                  </button>
                  <div className="my-1 border-t border-slate-700" />
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onSignOut();
                    }}
                    className="w-full px-3 py-2 text-left text-rose-300 hover:bg-slate-700 flex items-center gap-2 font-bold transition"
                  >
                    <span>🚪</span> Keluar Akun (Mode Lokal)
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onPrint}
            className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 whitespace-nowrap shrink-0 shadow-sm transition"
            title="Cetak & Pratinjau Daftar Nilai"
          >
            <span>🖨️</span> Cetak
          </button>
          </div>
        </div>
      </div>
      </header>

      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-[55] md:hidden no-print">
          <div
            onClick={() => setMobileDrawerOpen(false)}
            className="absolute inset-0 bg-slate-950/65 backdrop-blur-xs"
          />
          <aside className="absolute top-0 right-0 bottom-0 w-[84vw] max-w-[320px] bg-slate-900 text-white shadow-2xl border-l border-slate-700 flex flex-col">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 overflow-hidden bg-white/95 p-0.5">
                  <img
                    src={faviconUrl || "/assets/aistudio/Logo_Glasis_Biru-Toska_Mengilap__1__ea21c391.png"}
                    alt="Logo ip.id"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold truncate">Menu Nilai RDM</div>
                  <div className="text-[10px] text-slate-400 truncate">Geser atau ketuk luar untuk sembunyikan</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1 rounded-lg font-bold text-xs shrink-0 transition"
                title="Sembunyikan menu"
              >
                ✕ Tutup
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-3.5 text-xs">
              {/* Akun & Cloud */}
              <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-2.5 space-y-1.5">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-1">
                  Akun &amp; Cloud
                </div>
                {authReady && authUser ? (
                  <>
                    <div className="px-2 py-1.5 bg-slate-900/70 rounded-lg border border-slate-700/80 space-y-0.5">
                      <div className="font-bold text-white truncate">{authUser.displayName || "Guru RDM"}</div>
                      <div className="text-[10px] text-slate-400 truncate">{authUser.email || ""}</div>
                      <div className="text-[10px] font-semibold text-emerald-300 pt-0.5">
                        {cloudSyncState === "syncing"
                          ? "⏳ Menyinkronkan ke Cloud..."
                          : cloudSyncState === "offline"
                            ? "🟠 Offline — tersimpan lokal"
                            : cloudSyncState === "error"
                              ? "⚠️ Gagal sinkron Cloud"
                              : "✔ Tersinkron otomatis di Cloud"}
                      </div>
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => runMobileAction(onOpenAdmin)}
                        className="w-full px-2.5 py-2 rounded-lg text-left bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 font-bold flex items-center gap-2 transition"
                      >
                        <span>🛡️</span> Menu Admin (Pantau Pengguna)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => runMobileAction(onForceSyncCloud)}
                      className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-slate-700 text-sky-300 font-bold flex items-center gap-2 transition"
                    >
                      <span>🔄</span> Sinkronkan ke Cloud Sekarang
                    </button>
                    <button
                      type="button"
                      disabled={driveBackupBusy}
                      onClick={() => runMobileAction(onBackupToPersonalDrive)}
                      className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-slate-700 disabled:opacity-50 text-emerald-300 font-bold flex items-center gap-2 transition"
                    >
                      <span>📁</span> {driveTokenReady ? "Cadangkan JSON ke Google Drive" : "Hubungkan & Cadangkan ke Drive"}
                    </button>
                    <button
                      type="button"
                      disabled={driveBackupBusy}
                      onClick={() => runMobileAction(onRestoreFromPersonalDrive)}
                      className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-slate-700 disabled:opacity-50 text-teal-300 font-semibold flex items-center gap-2 transition"
                    >
                      <span>⬇️</span> Muat JSON dari Google Drive
                    </button>
                    <button
                      type="button"
                      onClick={() => runMobileAction(onOpenGasCloud)}
                      className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-slate-700 text-indigo-300 font-semibold flex items-center gap-2 transition"
                    >
                      <span>✨</span> {gasConnected ? "Pengaturan Apps Script (AI ✔)" : "Atur Apps Script (Untuk AI CP/ATP)"}
                    </button>
                    <button
                      type="button"
                      onClick={() => runMobileAction(onSignOut)}
                      className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-slate-700 text-rose-300 font-bold flex items-center gap-2 transition"
                    >
                      <span>🚪</span> Keluar Akun (Mode Lokal)
                    </button>
                  </>
                ) : gasConnected ? (
                  <>
                    <button
                      type="button"
                      onClick={() => runMobileAction(onForceSyncGas)}
                      className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-slate-700 text-emerald-300 font-bold flex items-center gap-2 transition"
                    >
                      <span>⬆️</span> Simpan ke Google Drive
                    </button>
                    <button
                      type="button"
                      onClick={() => runMobileAction(onDownloadGasCloud)}
                      className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-slate-700 text-sky-300 font-bold flex items-center gap-2 transition"
                    >
                      <span>⬇️</span> Muat Data dari Drive
                    </button>
                    <button
                      type="button"
                      onClick={() => runMobileAction(onOpenGasCloud)}
                      className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-slate-700 text-slate-200 font-semibold flex items-center gap-2 transition"
                    >
                      <span>⚙️</span> Pengaturan Google Script
                    </button>
                    <button
                      type="button"
                      onClick={() => runMobileAction(onSignInGoogle)}
                      className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-slate-700 text-amber-300 font-semibold flex items-center gap-2 transition"
                    >
                      <span>🔑</span> Login Akun Google (Cloud)
                    </button>
                    <button
                      type="button"
                      onClick={() => runMobileAction(onDisconnectGas)}
                      className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-slate-700 text-rose-300 font-bold flex items-center gap-2 transition"
                    >
                      <span>🔌</span> Putuskan Google Script
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => runMobileAction(onSignInGoogle)}
                      className="w-full px-2.5 py-2 rounded-lg text-left bg-sky-600/25 hover:bg-sky-600/40 text-sky-200 font-bold flex items-center gap-2 transition"
                    >
                      <span>🔑</span> Login Google (Cloud Otomatis)
                    </button>
                    <button
                      type="button"
                      onClick={() => runMobileAction(onOpenGasCloud)}
                      className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-slate-700 text-emerald-300 font-semibold flex items-center gap-2 transition"
                    >
                      <span>📁</span> Google Drive (Apps Script)
                    </button>
                  </>
                )}
              </div>

              {/* Aksi Cepat */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={!canUndo}
                  onClick={() => runMobileAction(onUndo)}
                  className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 px-2.5 py-2 rounded-lg font-bold flex items-center justify-center gap-1.5 border border-slate-700 transition"
                >
                  <span>↶</span> Undo
                </button>
                <button
                  type="button"
                  disabled={!canRedo}
                  onClick={() => runMobileAction(onRedo)}
                  className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 px-2.5 py-2 rounded-lg font-bold flex items-center justify-center gap-1.5 border border-slate-700 transition"
                >
                  <span>↷</span> Redo
                </button>
                <button
                  type="button"
                  onClick={() => runMobileAction(onSave)}
                  className="bg-slate-800 hover:bg-slate-700 px-2.5 py-2 rounded-lg font-bold flex items-center justify-center gap-1.5 border border-slate-700 transition"
                >
                  <span>💾</span> Simpan
                </button>
                <button
                  type="button"
                  onClick={() => runMobileAction(onPrint)}
                  className="bg-blue-600 hover:bg-blue-500 px-2.5 py-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <span>🖨️</span> Cetak
                </button>
              </div>

              {/* Kelola Data */}
              <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-2 space-y-0.5">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-2 py-1">
                  Kelola Data &amp; RDM
                </div>
                <button
                  type="button"
                  onClick={() => runMobileAction(onOpenStudents)}
                  className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-slate-700 font-semibold flex items-center gap-2 transition"
                >
                  <span>👥</span> Kelola Daftar Siswa
                </button>
                <button
                  type="button"
                  onClick={() => runMobileAction(onOpenImport)}
                  className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-slate-700 font-semibold flex items-center gap-2 transition"
                >
                  <span>📥</span> Impor Excel / CSV / Template
                </button>
                <button
                  type="button"
                  onClick={() => runMobileAction(onOpenRdmTemplateFill)}
                  className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-slate-700 text-amber-300 font-bold flex items-center gap-2 transition"
                >
                  <span>📋</span> Isi Template Resmi RDM
                </button>
                <button
                  type="button"
                  onClick={() => runMobileAction(onOpenPindahPerangkat)}
                  className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-slate-700 text-violet-300 font-bold flex items-center gap-2 transition"
                >
                  <span>📱</span> Pindah Perangkat
                </button>
                <button
                  type="button"
                  onClick={() => runMobileAction(onOpenSemesterArchives)}
                  className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-slate-700 text-teal-300 font-bold flex items-center gap-2 transition"
                >
                  <span>📅</span> Arsip Semester
                </button>
                <button
                  type="button"
                  onClick={() => runMobileAction(onExportBackupJson)}
                  className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-slate-700 text-emerald-300 font-semibold flex items-center gap-2 transition"
                >
                  <span>📂</span> Unduh Cadangan (JSON)
                </button>
              </div>

              {/* Ekspor */}
              <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-2 space-y-0.5">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-2 py-1">
                  Ekspor Nilai
                </div>
                <button
                  type="button"
                  onClick={() => runMobileAction(onExportExcelClass)}
                  className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-slate-700 text-emerald-300 font-bold flex items-center gap-2 transition"
                >
                  <span>📊</span> Excel Kelas Aktif (.xlsx)
                </button>
                <button
                  type="button"
                  onClick={() => runMobileAction(onExportExcelAll)}
                  className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-slate-700 text-teal-300 font-bold flex items-center gap-2 transition"
                >
                  <span>📚</span> Excel Semua Kelas (.xlsx)
                </button>
                <button
                  type="button"
                  onClick={() => runMobileAction(onDownloadWordDoc)}
                  className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-slate-700 text-sky-300 font-bold flex items-center gap-2 transition"
                >
                  <span>📄</span> Microsoft Word (.doc)
                </button>
              </div>

              {/* Pasang App & Offline */}
              <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-2 space-y-0.5">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-2 py-1">
                  Pasang App &amp; Offline
                </div>
                {!isInstalled && (isInstallable || isIOS) && (
                  <button
                    type="button"
                    onClick={handleTriggerInstall}
                    className="w-full px-2.5 py-2 rounded-lg text-left bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-300 font-bold flex items-center gap-2 transition"
                  >
                    <span>📲</span> Pasang Aplikasi (PWA Offline)
                  </button>
                )}
                {isInstalled && (
                  <div className="px-2.5 py-1.5 text-[11px] text-emerald-400 font-semibold flex items-center gap-1.5">
                    <span>✔</span> Terpasang di Perangkat (Offline Ready)
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => runMobileAction(onDownloadOfflineHtml)}
                  className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-slate-700 text-slate-100 font-semibold flex items-center gap-2 transition"
                >
                  <span>🌐</span> Unduh HTML Offline Mandiri
                </button>
                <button
                  type="button"
                  onClick={() => runMobileAction(onDownloadDesktopHta)}
                  className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-slate-700 text-amber-300 font-bold flex items-center gap-2 transition"
                >
                  <span>🖥️</span> Installer Desktop Windows (.hta)
                </button>
                <button
                  type="button"
                  onClick={() => runMobileAction(onDownloadExePackage)}
                  className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-slate-700 text-purple-300 font-bold flex items-center gap-2 transition"
                >
                  <span>⚙️</span> Rakit 1 File Installer (.EXE)
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {showIOSGuide && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowIOSGuide(false);
          }}
          className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 no-print"
        >
          <div className="bg-white text-slate-800 rounded-2xl shadow-2xl border border-slate-200 max-w-sm w-full p-5 space-y-3 text-xs">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-extrabold text-slate-900">
                Pasang Aplikasi di iPhone / iPad
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold leading-none"
              >
                ×
              </button>
            </div>
            <p className="text-slate-600 leading-relaxed">
              Agar aplikasi <strong>Nilai RDM</strong> dapat dibuka langsung dari layar utama dan dipakai tanpa internet:
            </p>
            <ol className="list-decimal list-inside space-y-1.5 text-slate-700 font-medium bg-slate-50 border border-slate-200 rounded-xl p-3">
              <li>
                Ketuk tombol <strong>Bagikan (Share)</strong> di bilah Safari.
              </li>
              <li>
                Pilih <strong>Tambah ke Layar Utama (Add to Home Screen)</strong>.
              </li>
              <li>
                Ketuk <strong>Tambah (Add)</strong> di pojok kanan atas.
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 rounded-lg transition"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};
