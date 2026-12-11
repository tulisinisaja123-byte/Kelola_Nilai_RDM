import type { User } from "firebase/auth";
import {
  Calendar,
  Check,
  ChevronDown,
  ClipboardCheck,
  Cloud,
  Download,
  FileSpreadsheet,
  FileText,
  Folder,
  Globe,
  KeyRound,
  LogOut,
  Menu,
  Monitor,
  Package,
  Printer,
  Redo2,
  RefreshCw,
  Save,
  Settings,
  Shield,
  Smartphone,
  Sparkles,
  Undo2,
  Unplug,
  Upload,
  Users,
  X,
} from "lucide-react";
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

const navBtnCls =
  "bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-slate-100 font-semibold px-2.5 py-1.5 rounded-md flex items-center gap-1.5 whitespace-nowrap transition-colors duration-150 shrink-0";

const dropdownCls =
  "header-dropdown-menu absolute right-0 top-full mt-1.5 w-64 max-w-[calc(100vw-24px)] bg-[#0f1d18] border border-white/15 rounded-lg shadow-xl py-1 z-50 text-left";

const dropdownItemCls =
  "w-full px-3 py-2 text-left text-slate-100 hover:bg-white/[0.08] flex items-center gap-2.5 text-xs font-medium transition-colors duration-150";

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

  const syncDotCls =
    cloudSyncState === "syncing"
      ? "bg-amber-400"
      : cloudSyncState === "offline"
        ? "bg-amber-400"
        : cloudSyncState === "error"
          ? "bg-rose-400"
          : "bg-emerald-400";

  return (
    <>
      <header
        id="mainAppHeader"
        ref={headerRef}
        className="bg-[#0b1915] text-white border-b border-emerald-900/50 sticky top-0 z-[45] no-print"
      >
        <div className="max-w-[1600px] mx-auto px-3 md:px-4 py-2 flex items-center justify-between gap-3">
          {/* Brand Zone */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1 md:flex-initial">
            <div className="w-8 h-8 md:w-9 md:h-9 rounded-md flex items-center justify-center shrink-0 overflow-hidden bg-white p-1 ring-1 ring-emerald-400/30">
              <img
                src={faviconUrl || "/assets/aistudio/Gemini_Generated_Image_vwxpuzvwxpuzvwxp_61c8e3e0.png"}
                alt="Logo ip.id"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-[13px] sm:text-sm font-bold tracking-tight text-white leading-tight truncate">
                Daftar Nilai Sumatif &amp; RDM
              </h1>
              <p className="text-[11px] text-emerald-200 font-medium truncate">
                ip.id <span aria-hidden="true">·</span> MAS Muhammadiyah Cikaramas
              </p>
            </div>
          </div>

          {/* Mobile Quick Controls + Drawer Toggle */}
          <div className="flex md:hidden items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              className="bg-white/[0.06] hover:bg-white/[0.12] disabled:opacity-35 text-slate-200 p-2 rounded-md border border-white/10 transition-colors"
              title="Undo"
              aria-label="Undo"
            >
              <Undo2 className="w-3.5 h-3.5" strokeWidth={1.8} />
            </button>
            <button
              type="button"
              onClick={onSave}
              className="bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 p-2 rounded-md border border-white/10 transition-colors"
              title="Simpan"
              aria-label="Simpan"
            >
              <Save className="w-3.5 h-3.5" strokeWidth={1.8} />
            </button>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-2.5 py-1.5 rounded-md flex items-center gap-1.5 text-xs transition-colors"
              aria-label="Buka menu samping"
            >
              {(authUser || gasConnected) && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${syncDotCls}`} />}
              <Menu className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Menu</span>
            </button>
          </div>

          {/* Desktop Action Toolbar */}
          <div className="hidden md:flex flex-wrap items-center justify-end gap-1.5 text-xs">
            <div className="inline-flex rounded-md overflow-hidden border border-white/10 shrink-0">
              <button
                type="button"
                id="btnUndo"
                onClick={onUndo}
                disabled={!canUndo}
                className="bg-white/[0.06] hover:bg-white/[0.13] disabled:opacity-35 disabled:cursor-not-allowed text-slate-200 font-semibold px-2 py-1.5 flex items-center gap-1 whitespace-nowrap transition-colors"
                title="Batalkan perubahan terakhir (Ctrl+Z)"
              >
                <Undo2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Undo</span>
              </button>
              <button
                type="button"
                id="btnRedo"
                onClick={onRedo}
                disabled={!canRedo}
                className="bg-white/[0.04] hover:bg-white/[0.12] disabled:opacity-35 disabled:cursor-not-allowed text-slate-300 font-semibold px-2 py-1.5 border-l border-white/10 whitespace-nowrap transition-colors"
                title="Ulangi perubahan (Ctrl+Y)"
                aria-label="Redo"
              >
                <Redo2 className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            </div>

            <div className="relative inline-flex rounded-md border border-white/10 shrink-0">
              <button
                type="button"
                onClick={onSave}
                className="bg-white/[0.06] hover:bg-white/[0.13] text-slate-100 font-semibold px-2.5 py-1.5 rounded-l-md flex items-center gap-1.5 whitespace-nowrap transition-colors"
                title="Simpan ke browser"
              >
                <Save className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.75} />
                <span>Simpan</span>
              </button>
              <button
                type="button"
                onClick={(e) => toggleMenu("data", e)}
                className="bg-white/[0.04] hover:bg-white/[0.12] text-slate-200 font-semibold px-2 py-1.5 rounded-r-md border-l border-white/10 flex items-center gap-1 whitespace-nowrap transition-colors"
                title="Opsi Kelola Data, Siswa, Impor & Backup"
              >
                <span>Data</span>
                <ChevronDown className="w-3 h-3 opacity-75" strokeWidth={2} />
              </button>
              {openMenu === "data" && (
                <div className={`${dropdownCls} w-56`}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onOpenStudents();
                    }}
                    className={dropdownItemCls}
                  >
                    <Users className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                    <span>Kelola Daftar Siswa</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onOpenImport();
                    }}
                    className={dropdownItemCls}
                  >
                    <Upload className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                    <span>Impor Excel / CSV / Template</span>
                  </button>
                  <div className="my-1 border-t border-white/10" />
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onOpenRdmTemplateFill();
                    }}
                    className={`${dropdownItemCls} text-emerald-300 font-semibold`}
                  >
                    <ClipboardCheck className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.75} />
                    <span>Isi Template Resmi RDM</span>
                  </button>
                  <div className="my-1 border-t border-white/10" />
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onExportBackupJson();
                    }}
                    className={dropdownItemCls}
                  >
                    <Download className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                    <span>Unduh Cadangan (JSON)</span>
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
              className={navBtnCls}
              title="Pindahkan data ke laptop / HP lain lewat file Cadangan JSON"
            >
              <Smartphone className="w-3.5 h-3.5 text-slate-300" strokeWidth={1.75} />
              <span>Pindah Perangkat</span>
            </button>

            <button
              type="button"
              onClick={onOpenSemesterArchives}
              className={navBtnCls}
              title="Kelola arsip semester dan buat semester baru tanpa menghapus data lalu"
            >
              <Calendar className="w-3.5 h-3.5 text-slate-300" strokeWidth={1.75} />
              <span>Arsip Smt</span>
            </button>

            <div className="relative inline-flex rounded-md shrink-0">
              <button
                type="button"
                onClick={(e) => toggleMenu("export", e)}
                className={navBtnCls}
                title="Opsi Ekspor Excel Kelas, Semua Kelas & Word"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.75} />
                <span>Ekspor</span>
                <ChevronDown className="w-3 h-3 opacity-75" strokeWidth={2} />
              </button>
              {openMenu === "export" && (
                <div className={dropdownCls}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onExportExcelClass();
                    }}
                    className={`${dropdownItemCls} text-emerald-300 font-semibold`}
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.75} />
                    <span>Excel Kelas Aktif (.xlsx)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onExportExcelAll();
                    }}
                    className={dropdownItemCls}
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                    <span>Excel Semua Kelas (.xlsx)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onDownloadWordDoc();
                    }}
                    className={dropdownItemCls}
                  >
                    <FileText className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                    <span>Unduh Microsoft Word (.doc)</span>
                  </button>
                </div>
              )}
            </div>

            <div className="relative inline-flex rounded-md shrink-0">
              <button
                type="button"
                onClick={(e) => toggleMenu("appdist", e)}
                className={navBtnCls}
                title="Pasang App, Unduh Versi Offline, Desktop, atau Paket EXE"
              >
                <Package className="w-3.5 h-3.5 text-slate-300" strokeWidth={1.75} />
                <span>Pasang App</span>
                <ChevronDown className="w-3 h-3 opacity-75" strokeWidth={2} />
              </button>
              {openMenu === "appdist" && (
                <div className={dropdownCls}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onDownloadOfflineHtml();
                    }}
                    className={dropdownItemCls}
                  >
                    <Globe className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                    <span>Unduh HTML Offline Mandiri</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onDownloadDesktopHta();
                    }}
                    className={dropdownItemCls}
                  >
                    <Monitor className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                    <span>Installer Desktop Windows (.hta)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onDownloadExePackage();
                    }}
                    className={dropdownItemCls}
                  >
                    <Settings className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                    <span>Rakit 1 File Installer (.EXE)</span>
                  </button>
                  {!isInstalled && (isInstallable || isIOS) && (
                    <>
                      <div className="my-1 border-t border-white/10" />
                      <button
                        type="button"
                        onClick={handleTriggerInstall}
                        className={`${dropdownItemCls} text-emerald-300 font-semibold`}
                      >
                        <Download className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.75} />
                        <span>Pasang Aplikasi (PWA Offline)</span>
                      </button>
                    </>
                  )}
                  {isInstalled && (
                    <>
                      <div className="my-1 border-t border-white/10" />
                      <div className="px-3 py-1.5 text-[10px] text-emerald-400 font-medium flex items-center gap-1.5">
                        <Check className="w-3 h-3" strokeWidth={2} />
                        <span>Terpasang di Perangkat</span>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5 ml-auto md:ml-0 shrink-0 pl-1 border-l border-white/10">
              {!authUser && !gasConnected && (
                <div className="relative inline-flex rounded-md shrink-0">
                  <button
                    type="button"
                    onClick={(e) => toggleMenu("cloud", e)}
                    className={navBtnCls}
                    title="Login Akun Google (Sinkron Cloud) atau hubungkan Google Drive"
                  >
                    <Cloud className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.75} />
                    <span>Masuk Cloud</span>
                    <ChevronDown className="w-3 h-3 opacity-75" strokeWidth={2} />
                  </button>
                  {openMenu === "cloud" && (
                    <div className={`${dropdownCls} w-64 py-1.5`}>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onSignInGoogle();
                        }}
                        className="w-full px-3 py-2 text-left hover:bg-white/[0.08] transition-colors"
                      >
                        <div className="text-emerald-200 font-semibold flex items-center gap-2 text-xs">
                          <KeyRound className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.75} />
                          <span>Login Google (Cloud Otomatis)</span>
                        </div>
                        <div className="text-[11px] text-slate-300 pl-5 mt-0.5">
                          Sinkron Cloud &amp; cadangan JSON di Google Drive
                        </div>
                      </button>
                      <div className="my-1 border-t border-white/10" />
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onOpenGasCloud();
                        }}
                        className="w-full px-3 py-2 text-left hover:bg-white/[0.08] transition-colors"
                      >
                        <div className="text-slate-100 font-semibold flex items-center gap-2 text-xs">
                          <Folder className="w-3.5 h-3.5 text-slate-300" strokeWidth={1.75} />
                          <span>Google Drive (Apps Script)</span>
                        </div>
                        <div className="text-[11px] text-slate-300 pl-5 mt-0.5">
                          Cadangkan JSON ke Google Drive pribadi
                        </div>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {!authUser && gasConnected && (
                <div className="relative inline-flex rounded-md shrink-0">
                  <button
                    type="button"
                    onClick={(e) => toggleMenu("account", e)}
                    className={navBtnCls}
                    title="Terhubung ke Google Drive via Google Apps Script"
                  >
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${syncDotCls}`} />
                    <span>Drive Cloud</span>
                    <ChevronDown className="w-3 h-3 opacity-75" strokeWidth={2} />
                  </button>
                  {openMenu === "account" && (
                    <div className={`${dropdownCls} w-64 py-2`}>
                      <div className="px-3 pb-2 border-b border-white/10 space-y-0.5">
                        <div className="font-semibold text-white truncate">Google Apps Script</div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {gasLastSyncedAt
                            ? `Terakhir: ${new Date(gasLastSyncedAt).toLocaleString("id-ID", {
                                dateStyle: "short",
                                timeStyle: "short",
                              })}`
                            : "Google Drive Backup"}
                        </div>
                        <div className="text-[10px] font-medium pt-0.5 text-emerald-300">
                          {cloudSyncState === "syncing"
                            ? "Sedang menyimpan ke Google Drive..."
                            : cloudSyncState === "offline"
                              ? "Offline — data tersimpan lokal"
                              : cloudSyncState === "error"
                                ? "Gagal sinkron ke Drive — coba lagi"
                                : "Terhubung ke Google Drive"}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onForceSyncGas();
                        }}
                        className={`${dropdownItemCls} text-emerald-300 font-semibold`}
                      >
                        <Upload className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.75} />
                        <span>Simpan ke Google Drive</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onDownloadGasCloud();
                        }}
                        className={dropdownItemCls}
                      >
                        <Download className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                        <span>Muat Data dari Drive</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onOpenGasCloud();
                        }}
                        className={dropdownItemCls}
                      >
                        <Settings className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                        <span>Pengaturan Google Script</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onSignInGoogle();
                        }}
                        className={dropdownItemCls}
                      >
                        <KeyRound className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                        <span>Login Akun Google (Cloud)</span>
                      </button>
                      <div className="my-1 border-t border-white/10" />
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onDisconnectGas();
                        }}
                        className={`${dropdownItemCls} text-rose-300`}
                      >
                        <Unplug className="w-3.5 h-3.5 text-rose-400" strokeWidth={1.75} />
                        <span>Putuskan Google Script</span>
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
                  className="bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 font-semibold px-2.5 py-1.5 rounded-md flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                  title="Menu Admin: Pantau guru pengguna dari berbagai sekolah"
                >
                  <Shield className="w-3.5 h-3.5 text-amber-300" strokeWidth={1.75} />
                  <span>Admin</span>
                </button>
              )}

              {authReady && authUser && (
                <div className="relative inline-flex rounded-md shrink-0">
                  <button
                    type="button"
                    onClick={(e) => toggleMenu("account", e)}
                    className={navBtnCls}
                    title={`Akun aktif: ${authUser.email || authUser.displayName || "Guru"}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${syncDotCls}`} />
                    <span className="max-w-[96px] truncate">
                      {authUser.displayName?.split(" ")[0] || authUser.email?.split("@")[0] || "Akun"}
                    </span>
                    <ChevronDown className="w-3 h-3 opacity-75" strokeWidth={2} />
                  </button>
                  {openMenu === "account" && (
                    <div className={`${dropdownCls} w-64 py-2`}>
                      <div className="px-3 pb-2 border-b border-white/10 space-y-0.5">
                        <div className="font-semibold text-white truncate">
                          {authUser.displayName || "Guru RDM"}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {authUser.email || ""}
                        </div>
                        <div className="text-[10px] font-medium pt-1 text-emerald-300">
                          {cloudSyncState === "syncing"
                            ? "Menyinkronkan ke cloud..."
                            : cloudSyncState === "offline"
                              ? "Offline — data tersimpan lokal"
                              : cloudSyncState === "error"
                                ? "Gagal sinkron cloud — coba lagi"
                                : "Tersinkron otomatis di Cloud"}
                        </div>
                        <div className="text-[10px] text-slate-400 pt-0.5">
                          {driveBackupBusy
                            ? "Memproses file Google Drive..."
                            : driveLastBackupAt
                              ? `Drive: ${new Date(driveLastBackupAt).toLocaleString("id-ID", {
                                  dateStyle: "short",
                                  timeStyle: "short",
                                })}`
                              : driveTokenReady
                                ? "Google Drive pribadi siap"
                                : "Klik Cadangkan ke Drive untuk izin sesi"}
                        </div>
                      </div>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenu(null);
                            onOpenAdmin();
                          }}
                          className={`${dropdownItemCls} text-amber-300 font-semibold`}
                        >
                          <Shield className="w-3.5 h-3.5 text-amber-400" strokeWidth={1.75} />
                          <span>Menu Admin (Pantau Pengguna)</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onForceSyncCloud();
                        }}
                        className={dropdownItemCls}
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                        <span>Sinkronkan ke Cloud Sekarang</span>
                      </button>
                      <button
                        type="button"
                        disabled={driveBackupBusy}
                        onClick={() => {
                          setOpenMenu(null);
                          onBackupToPersonalDrive();
                        }}
                        className={`${dropdownItemCls} text-emerald-300 font-semibold disabled:opacity-50`}
                      >
                        <Folder className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.75} />
                        <span>
                          {driveTokenReady
                            ? "Cadangkan JSON ke Google Drive"
                            : "Hubungkan & Cadangkan ke Drive"}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={driveBackupBusy}
                        onClick={() => {
                          setOpenMenu(null);
                          onRestoreFromPersonalDrive();
                        }}
                        className={`${dropdownItemCls} disabled:opacity-50`}
                      >
                        <Download className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                        <span>Muat JSON dari Google Drive</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onOpenGasCloud();
                        }}
                        className={dropdownItemCls}
                      >
                        <Sparkles className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                        <span>
                          {gasConnected
                            ? "Pengaturan Apps Script (Aktif)"
                            : "Atur Apps Script (Untuk AI CP/ATP)"}
                        </span>
                      </button>
                      <div className="my-1 border-t border-white/10" />
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onSignOut();
                        }}
                        className={`${dropdownItemCls} text-rose-300`}
                      >
                        <LogOut className="w-3.5 h-3.5 text-rose-400" strokeWidth={1.75} />
                        <span>Keluar Akun (Mode Lokal)</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={onPrint}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-3 py-1.5 rounded-md flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                title="Cetak & Pratinjau Daftar Nilai"
              >
                <Printer className="w-3.5 h-3.5" strokeWidth={1.85} />
                <span>Cetak</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Collapsible Side Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-[55] md:hidden no-print">
          <div
            onClick={() => setMobileDrawerOpen(false)}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs"
          />
          <aside className="absolute top-0 right-0 bottom-0 w-[84vw] max-w-[320px] bg-[#0b1915] text-white border-l border-emerald-900/60 shadow-2xl flex flex-col">
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-md flex items-center justify-center shrink-0 overflow-hidden bg-white p-1">
                  <img
                    src={faviconUrl || "/assets/aistudio/Gemini_Generated_Image_vwxpuzvwxpuzvwxp_61c8e3e0.png"}
                    alt="Logo ip.id"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-bold truncate">Menu Nilai RDM</div>
                  <div className="text-[11px] text-slate-300 truncate">Ketuk luar atau tutup untuk kembali</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="bg-white/[0.08] hover:bg-white/[0.14] text-slate-100 px-2.5 py-1.5 rounded-md font-semibold text-xs flex items-center gap-1 shrink-0 border border-white/15 transition-colors"
                title="Sembunyikan menu"
              >
                <X className="w-3.5 h-3.5" strokeWidth={2} />
                <span>Tutup</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-3 divide-y divide-white/10 text-[13px]">
              {/* Akun & Cloud */}
              <div className="pb-3 space-y-1">
                <div className="text-[11px] font-semibold text-slate-300 px-2 pb-1">
                  Akun &amp; Sinkronisasi
                </div>
                {authReady && authUser ? (
                  <>
                    <div className="px-2.5 py-2 mb-1 bg-white/[0.05] rounded-md border border-white/10 space-y-0.5">
                      <div className="font-semibold text-white truncate">{authUser.displayName || "Guru RDM"}</div>
                      <div className="text-xs text-slate-300 truncate">{authUser.email || ""}</div>
                      <div className="text-xs font-medium text-emerald-300 pt-0.5">
                        {cloudSyncState === "syncing"
                          ? "Menyinkronkan ke Cloud..."
                          : cloudSyncState === "offline"
                            ? "Offline — tersimpan lokal"
                            : cloudSyncState === "error"
                              ? "Gagal sinkron Cloud"
                              : "Tersinkron otomatis di Cloud"}
                      </div>
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => runMobileAction(onOpenAdmin)}
                        className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] text-amber-300 font-semibold flex items-center gap-2.5 transition-colors"
                      >
                        <Shield className="w-3.5 h-3.5 text-amber-400" strokeWidth={1.75} />
                        <span>Menu Admin (Pantau Pengguna)</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => runMobileAction(onForceSyncCloud)}
                      className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] text-slate-200 font-medium flex items-center gap-2.5 transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                      <span>Sinkronkan ke Cloud Sekarang</span>
                    </button>
                    <button
                      type="button"
                      disabled={driveBackupBusy}
                      onClick={() => runMobileAction(onBackupToPersonalDrive)}
                      className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] disabled:opacity-50 text-emerald-300 font-semibold flex items-center gap-2.5 transition-colors"
                    >
                      <Folder className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.75} />
                      <span>{driveTokenReady ? "Cadangkan JSON ke Google Drive" : "Hubungkan & Cadangkan ke Drive"}</span>
                    </button>
                    <button
                      type="button"
                      disabled={driveBackupBusy}
                      onClick={() => runMobileAction(onRestoreFromPersonalDrive)}
                      className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] disabled:opacity-50 text-slate-200 font-medium flex items-center gap-2.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                      <span>Muat JSON dari Google Drive</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => runMobileAction(onOpenGasCloud)}
                      className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] text-slate-200 font-medium flex items-center gap-2.5 transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                      <span>{gasConnected ? "Pengaturan Apps Script (Aktif)" : "Atur Apps Script (AI CP/ATP)"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => runMobileAction(onSignOut)}
                      className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] text-rose-300 font-medium flex items-center gap-2.5 transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5 text-rose-400" strokeWidth={1.75} />
                      <span>Keluar Akun (Mode Lokal)</span>
                    </button>
                  </>
                ) : gasConnected ? (
                  <>
                    <button
                      type="button"
                      onClick={() => runMobileAction(onForceSyncGas)}
                      className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] text-emerald-300 font-semibold flex items-center gap-2.5 transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.75} />
                      <span>Simpan ke Google Drive</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => runMobileAction(onDownloadGasCloud)}
                      className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] text-slate-200 font-medium flex items-center gap-2.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                      <span>Muat Data dari Drive</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => runMobileAction(onOpenGasCloud)}
                      className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] text-slate-200 font-medium flex items-center gap-2.5 transition-colors"
                    >
                      <Settings className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                      <span>Pengaturan Google Script</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => runMobileAction(onSignInGoogle)}
                      className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] text-slate-200 font-medium flex items-center gap-2.5 transition-colors"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                      <span>Login Akun Google (Cloud)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => runMobileAction(onDisconnectGas)}
                      className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] text-rose-300 font-medium flex items-center gap-2.5 transition-colors"
                    >
                      <Unplug className="w-3.5 h-3.5 text-rose-400" strokeWidth={1.75} />
                      <span>Putuskan Google Script</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => runMobileAction(onSignInGoogle)}
                      className="w-full px-2.5 py-2 rounded-md text-left bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-200 font-semibold flex items-center gap-2.5 transition-colors"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.75} />
                      <span>Login Google (Cloud Otomatis)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => runMobileAction(onOpenGasCloud)}
                      className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] text-slate-200 font-medium flex items-center gap-2.5 transition-colors"
                    >
                      <Folder className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                      <span>Google Drive (Apps Script)</span>
                    </button>
                  </>
                )}
              </div>

              {/* Aksi Cepat */}
              <div className="py-3 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={!canUndo}
                  onClick={() => runMobileAction(onUndo)}
                  className="bg-white/[0.06] hover:bg-white/[0.12] disabled:opacity-40 px-2.5 py-2 rounded-md font-semibold flex items-center justify-center gap-1.5 border border-white/10 transition-colors"
                >
                  <Undo2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Undo</span>
                </button>
                <button
                  type="button"
                  disabled={!canRedo}
                  onClick={() => runMobileAction(onRedo)}
                  className="bg-white/[0.06] hover:bg-white/[0.12] disabled:opacity-40 px-2.5 py-2 rounded-md font-semibold flex items-center justify-center gap-1.5 border border-white/10 transition-colors"
                >
                  <Redo2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Redo</span>
                </button>
                <button
                  type="button"
                  onClick={() => runMobileAction(onSave)}
                  className="bg-white/[0.06] hover:bg-white/[0.12] px-2.5 py-2 rounded-md font-semibold flex items-center justify-center gap-1.5 border border-white/10 transition-colors"
                >
                  <Save className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.75} />
                  <span>Simpan</span>
                </button>
                <button
                  type="button"
                  onClick={() => runMobileAction(onPrint)}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-2 rounded-md font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" strokeWidth={1.85} />
                  <span>Cetak</span>
                </button>
              </div>

              {/* Kelola Data */}
              <div className="py-3 space-y-0.5">
                <div className="text-[11px] font-semibold text-slate-300 px-2 pb-1">
                  Kelola Data &amp; RDM
                </div>
                <button
                  type="button"
                  onClick={() => runMobileAction(onOpenStudents)}
                  className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] font-medium flex items-center gap-2.5 transition-colors"
                >
                  <Users className="w-3.5 h-3.5 text-slate-300" strokeWidth={1.75} />
                  <span>Kelola Daftar Siswa</span>
                </button>
                <button
                  type="button"
                  onClick={() => runMobileAction(onOpenImport)}
                  className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] font-medium flex items-center gap-2.5 transition-colors"
                >
                  <Upload className="w-3.5 h-3.5 text-slate-300" strokeWidth={1.75} />
                  <span>Impor Excel / CSV / Template</span>
                </button>
                <button
                  type="button"
                  onClick={() => runMobileAction(onOpenRdmTemplateFill)}
                  className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] text-emerald-300 font-semibold flex items-center gap-2.5 transition-colors"
                >
                  <ClipboardCheck className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.75} />
                  <span>Isi Template Resmi RDM</span>
                </button>
                <button
                  type="button"
                  onClick={() => runMobileAction(onOpenPindahPerangkat)}
                  className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] font-medium flex items-center gap-2.5 transition-colors"
                >
                  <Smartphone className="w-3.5 h-3.5 text-slate-300" strokeWidth={1.75} />
                  <span>Pindah Perangkat</span>
                </button>
                <button
                  type="button"
                  onClick={() => runMobileAction(onOpenSemesterArchives)}
                  className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] font-medium flex items-center gap-2.5 transition-colors"
                >
                  <Calendar className="w-3.5 h-3.5 text-slate-300" strokeWidth={1.75} />
                  <span>Arsip Semester</span>
                </button>
                <button
                  type="button"
                  onClick={() => runMobileAction(onExportBackupJson)}
                  className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] font-medium flex items-center gap-2.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-slate-300" strokeWidth={1.75} />
                  <span>Unduh Cadangan (JSON)</span>
                </button>
              </div>

              {/* Ekspor */}
              <div className="py-3 space-y-0.5">
                <div className="text-[11px] font-semibold text-slate-300 px-2 pb-1">
                  Ekspor Nilai
                </div>
                <button
                  type="button"
                  onClick={() => runMobileAction(onExportExcelClass)}
                  className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] text-emerald-300 font-semibold flex items-center gap-2.5 transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.75} />
                  <span>Excel Kelas Aktif (.xlsx)</span>
                </button>
                <button
                  type="button"
                  onClick={() => runMobileAction(onExportExcelAll)}
                  className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] font-medium flex items-center gap-2.5 transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-slate-300" strokeWidth={1.75} />
                  <span>Excel Semua Kelas (.xlsx)</span>
                </button>
                <button
                  type="button"
                  onClick={() => runMobileAction(onDownloadWordDoc)}
                  className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] font-medium flex items-center gap-2.5 transition-colors"
                >
                  <FileText className="w-3.5 h-3.5 text-slate-300" strokeWidth={1.75} />
                  <span>Microsoft Word (.doc)</span>
                </button>
              </div>

              {/* Pasang App & Offline */}
              <div className="pt-3 space-y-0.5">
                <div className="text-[11px] font-semibold text-slate-300 px-2 pb-1">
                  Pasang App &amp; Offline
                </div>
                {!isInstalled && (isInstallable || isIOS) && (
                  <button
                    type="button"
                    onClick={handleTriggerInstall}
                    className="w-full px-2.5 py-2 rounded-md text-left bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 font-semibold flex items-center gap-2.5 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.75} />
                    <span>Pasang Aplikasi (PWA Offline)</span>
                  </button>
                )}
                {isInstalled && (
                  <div className="px-2.5 py-1.5 text-[11px] text-emerald-400 font-medium flex items-center gap-2">
                    <Check className="w-3.5 h-3.5" strokeWidth={2} />
                    <span>Terpasang di Perangkat</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => runMobileAction(onDownloadOfflineHtml)}
                  className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] font-medium flex items-center gap-2.5 transition-colors"
                >
                  <Globe className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                  <span>Unduh HTML Offline Mandiri</span>
                </button>
                <button
                  type="button"
                  onClick={() => runMobileAction(onDownloadDesktopHta)}
                  className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] font-medium flex items-center gap-2.5 transition-colors"
                >
                  <Monitor className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                  <span>Installer Desktop Windows (.hta)</span>
                </button>
                <button
                  type="button"
                  onClick={() => runMobileAction(onDownloadExePackage)}
                  className="w-full px-2.5 py-2 rounded-md text-left hover:bg-white/[0.08] font-medium flex items-center gap-2.5 transition-colors"
                >
                  <Settings className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                  <span>Rakit 1 File Installer (.EXE)</span>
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
          <div className="bg-white text-slate-800 rounded-xl shadow-xl border border-slate-200 max-w-sm w-full p-5 space-y-3 text-xs">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Pasang Aplikasi di iPhone / iPad
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="text-slate-400 hover:text-slate-700 p-0.5 rounded transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>
            <p className="text-slate-600 leading-relaxed">
              Agar aplikasi <strong>Nilai RDM</strong> dapat dibuka langsung dari layar utama dan dipakai tanpa internet:
            </p>
            <ol className="list-decimal list-inside space-y-1.5 text-slate-700 font-medium bg-slate-50 border border-slate-200 rounded-lg p-3">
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
              className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-2 rounded-lg transition-colors"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};
