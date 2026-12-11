import {
  Check,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  Link2,
  RefreshCw,
  Unplug,
  Upload,
  X,
} from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import {
  buildGoogleAppsScriptCode,
  generateDefaultGasSecret,
  isValidGasWebAppUrl,
  type GasCloudConfig,
} from "../services/gasCloudSync";

interface GasCloudModalProps {
  open: boolean;
  config: GasCloudConfig | null;
  isBusy: boolean;
  onClose: () => void;
  onConnect: (cfg: GasCloudConfig) => Promise<void>;
  onUploadNow: () => Promise<void>;
  onDownloadNow: () => Promise<void>;
  onUpdateAutoSync: (autoSync: boolean) => void;
  onDisconnect: () => void;
  onSwitchToFirebase?: () => void;
  onToast: (msg: string) => void;
}

export const GasCloudModal: React.FC<GasCloudModalProps> = ({
  open,
  config,
  isBusy,
  onClose,
  onConnect,
  onUploadNow,
  onDownloadNow,
  onUpdateAutoSync,
  onDisconnect,
  onSwitchToFirebase,
  onToast,
}) => {
  const [urlInput, setUrlInput] = useState("");
  const [secretInput, setSecretInput] = useState("");
  const [autoSyncInput, setAutoSyncInput] = useState(true);
  const [showCodePreview, setShowCodePreview] = useState(false);

  useEffect(() => {
    if (!open) return;
    setUrlInput(config?.webAppUrl || "");
    setSecretInput(config?.secretKey || generateDefaultGasSecret());
    setAutoSyncInput(config ? config.autoSync : true);
  }, [open, config]);

  const generatedScript = useMemo(
    () => buildGoogleAppsScriptCode(secretInput.trim()),
    [secretInput],
  );

  if (!open) return null;

  const isConnected = Boolean(config?.webAppUrl);

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(generatedScript);
      onToast("Kode Google Apps Script berhasil disalin!");
    } catch {
      setShowCodePreview(true);
      onToast("Silakan salin kode dari kotak pratinjau di bawah.");
    }
  };

  const handleSubmitConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedUrl = urlInput.trim();
    if (!isValidGasWebAppUrl(cleanedUrl)) {
      onToast(
        "URL tidak valid. Pastikan memakai URL Web App dari Google Apps Script yang berakhiran /exec.",
      );
      return;
    }
    await onConnect({
      webAppUrl: cleanedUrl,
      secretKey: secretInput.trim(),
      autoSync: autoSyncInput,
      lastSyncedAt: config?.lastSyncedAt,
    });
  };

  const formattedLastSync = config?.lastSyncedAt
    ? new Date(config.lastSyncedAt).toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 md:p-4 no-print"
    >
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[92vh] flex flex-col text-[13px] text-slate-800 overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#0b1915] border-b border-emerald-900/60 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-md bg-emerald-700/40 border border-emerald-500/40 flex items-center justify-center shrink-0">
              <Cloud className="w-4 h-4 text-emerald-300" strokeWidth={1.85} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-[15px] font-bold tracking-tight truncate">
                Cloud Backup &amp; Mesin AI — Google Apps Script
              </h3>
              <p className="text-xs text-slate-300 mt-0.5 truncate">
                Simpan cadangan ke Google Drive pribadi dan aktifkan Generator AI CP/ATP.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 p-1.5 rounded-md transition-colors shrink-0"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto divide-y divide-slate-200 space-y-4">
          {isConnected && (
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-700" strokeWidth={2.2} />
                  <span className="font-bold text-emerald-950 text-[13px]">
                    Google Apps Script Terhubung
                  </span>
                </div>
                {formattedLastSync && (
                  <span className="text-xs text-emerald-800 font-medium font-num">
                    Terakhir sinkron: {formattedLastSync}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                File cadangan disimpan otomatis di Google Drive Anda pada folder{" "}
                <strong className="font-semibold text-slate-900">RDM Nilai Cloud Backup / rdm_nilai_cloud.json</strong>.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={onUploadNow}
                  className="px-3 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-semibold text-xs inline-flex items-center gap-1.5 transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" strokeWidth={1.85} />
                  <span>{isBusy ? "Memproses..." : "Simpan ke Drive Sekarang"}</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={onDownloadNow}
                  className="px-3 py-1.5 rounded-md bg-white hover:bg-slate-50 border border-slate-300 disabled:opacity-50 text-slate-800 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-slate-600" strokeWidth={1.85} />
                  <span>Muat Data dari Drive</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={onDisconnect}
                  className="px-3 py-1.5 rounded-md bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors ml-auto"
                >
                  <Unplug className="w-3.5 h-3.5" strokeWidth={1.85} />
                  <span>Putuskan Koneksi</span>
                </button>
              </div>
            </div>
          )}

          {/* Langkah 1: Kode Script */}
          <div className={`space-y-3 ${isConnected ? "pt-4" : ""}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-bold text-slate-900 text-[13px]">
                01. Pasang Skrip di Google Apps Script (Sekali Saja)
              </h4>
              <a
                href="https://script.google.com/home"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 hover:underline"
              >
                <span>Buka script.google.com</span>
                <ExternalLink className="w-3 h-3" strokeWidth={2} />
              </a>
            </div>

            <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-700 leading-relaxed">
              <li>
                Buka <strong className="font-semibold text-slate-900">script.google.com</strong> lalu klik{" "}
                <strong className="font-semibold text-slate-900">Proyek Baru (New Project)</strong>.
              </li>
              <li>
                Hapus isi bawaan, salin &amp; tempel kode di bawah, lalu tekan{" "}
                <strong className="font-semibold text-slate-900">Simpan (Ctrl+S)</strong>.
              </li>
              <li>
                <strong className="font-semibold text-slate-900">(Opsional Generator AI):</strong> Buka{" "}
                <strong className="font-semibold text-slate-900">Setelan Proyek</strong>{" "}
                <span aria-hidden="true">→</span> <strong className="font-semibold text-slate-900">Properti Skrip</strong>,
                tambahkan salah satu API Key:{" "}
                <code className="font-num text-[11px] bg-slate-100 px-1 py-0.5 rounded">GROQ_API_KEY</code>,{" "}
                <code className="font-num text-[11px] bg-slate-100 px-1 py-0.5 rounded">OPENAI_API_KEY</code>,{" "}
                <code className="font-num text-[11px] bg-slate-100 px-1 py-0.5 rounded">GEMINI_API_KEY</code>, atau{" "}
                <code className="font-num text-[11px] bg-slate-100 px-1 py-0.5 rounded">OLLAMA_BASE_URL</code>.
              </li>
              <li>
                Klik <strong className="font-semibold text-slate-900">Terapkan (Deploy)</strong>{" "}
                <span aria-hidden="true">→</span> <strong className="font-semibold text-slate-900">Deployment baru</strong>{" "}
                (atau <strong className="font-semibold text-slate-900">Kelola Deployment → Edit → Versi Baru</strong>) dan
                pilih <strong className="font-semibold text-slate-900">Aplikasi Web</strong>.
              </li>
              <li>
                Pilih <strong className="font-semibold text-slate-900">Jalankan sebagai: Saya</strong> dan{" "}
                <strong className="font-semibold text-slate-900">Yang memiliki akses: Siapa saja (Anyone)</strong>, setujui
                izin, lalu salin <strong className="font-semibold text-slate-900">URL Aplikasi Web</strong>.
              </li>
            </ol>

            <div className="rounded-md border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-slate-800 leading-relaxed space-y-1">
              <p>
                <strong className="font-semibold text-amber-950">Catatan izin:</strong> Jika muncul{" "}
                <em>&ldquo;Google hasn&apos;t verified this app&rdquo;</em>, hal itu normal karena skrip milik akun Anda sendiri. Klik{" "}
                <strong className="font-semibold">Advanced → Go to ... → Allow</strong>.
              </p>
              <p>
                <strong className="font-semibold text-amber-950">Pembaruan fitur AI:</strong> Pilih fungsi{" "}
                <code className="font-num text-[11px] bg-amber-100 px-1 rounded">otorisasiIzinSekarang</code> lalu klik{" "}
                <strong className="font-semibold">Jalankan (Run)</strong> sekali sebelum deploy Versi Baru.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end pt-1">
              <div className="sm:col-span-5">
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Kunci Rahasia (Keamanan Akses)
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={secretInput}
                    onChange={(e) => setSecretInput(e.target.value)}
                    placeholder="Contoh: RDM-Rahasia123"
                    className="w-full border border-slate-300 rounded-md px-3 py-1.5 font-num text-xs text-slate-900 bg-white outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                  />
                  {!isConnected && (
                    <button
                      type="button"
                      onClick={() => setSecretInput(generateDefaultGasSecret())}
                      title="Acak ulang kunci rahasia"
                      className="px-2.5 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 transition-colors"
                      aria-label="Acak ulang kunci rahasia"
                    >
                      <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.85} />
                    </button>
                  )}
                </div>
              </div>
              <div className="sm:col-span-7 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyScript}
                  className="px-3.5 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs inline-flex items-center gap-1.5 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" strokeWidth={1.85} />
                  <span>Salin Kode Apps Script</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowCodePreview((v) => !v)}
                  className="px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs transition-colors"
                >
                  {showCodePreview ? "Sembunyikan Kode" : "Lihat Kode"}
                </button>
              </div>
            </div>

            {showCodePreview && (
              <textarea
                readOnly
                rows={10}
                value={generatedScript}
                onFocus={(e) => e.currentTarget.select()}
                className="w-full border border-slate-300 rounded-md p-3 font-num text-[11px] bg-slate-950 text-emerald-300 leading-relaxed"
              />
            )}
          </div>

          {/* Langkah 2: Tempel URL Web App */}
          <form onSubmit={handleSubmitConnect} className="pt-4 space-y-3">
            <h4 className="font-bold text-slate-900 text-[13px]">
              02. Tempel URL Aplikasi Web (Web App URL)
            </h4>
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1">
                URL Web App Google Apps Script
              </label>
              <input
                type="url"
                required
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                className="w-full border border-slate-300 rounded-md px-3 py-2 font-num text-xs text-slate-900 bg-slate-50/70 focus:bg-white outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoSyncInput}
                onChange={(e) => {
                  setAutoSyncInput(e.target.checked);
                  if (isConnected) {
                    onUpdateAutoSync(e.target.checked);
                  }
                }}
                className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
              />
              <span>Sinkronkan otomatis ke Google Drive setiap kali nilai atau data diubah</span>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              {onSwitchToFirebase ? (
                <button
                  type="button"
                  onClick={onSwitchToFirebase}
                  className="text-xs text-slate-600 hover:text-slate-900 underline font-medium"
                >
                  Atau gunakan Login Google (Cloud Otomatis)
                </button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 rounded-md bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-semibold text-xs transition-colors"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={isBusy}
                  className="px-4 py-2 rounded-md bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-semibold text-xs inline-flex items-center gap-1.5 transition-colors"
                >
                  <Link2 className="w-3.5 h-3.5" strokeWidth={1.85} />
                  <span>
                    {isBusy
                      ? "Menghubungkan..."
                      : isConnected
                        ? "Simpan & Uji Koneksi"
                        : "Hubungkan & Sinkronkan"}
                  </span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
